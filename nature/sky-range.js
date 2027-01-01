// Mountain ridges have real depth, with long ribs running down to the fog
// line. Each ring can be seen through the saddles of the next one.
window.makeCloudRange=function(T,camp,maps){
  const {sin,cos,PI,exp,pow,abs,max,min}=Math,turn=PI*2;
  const clock={value:0},day={value:1},dawn={value:0},sun={value:new T.Vector3(.2,.8,.6)};
  const group=new T.Group();
  group.name='山顶近景 · 远岫与云海';
  camp.add(group);
  const ridges=[],clouds=[],gap={value:8};
  function surface(name,cols,rows,point,vs,fs,order,depth,params={},forest=0,from=0,sweep=turn){
    const geometry=new T.BufferGeometry();
    const bed=(cols+1)*(rows+1);
    const ground=params.valleyLight&&forest?new Float32Array(forest*3):null;
    const vertex=new Float32Array((bed+forest*8)*3);
    const tone=new Float32Array(vertex.length),triangles=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const t=j/rows,angle=from+sweep*i/cols;
      const [r,y,h=1,l=1]=point(angle,t),k=j*(cols+1)+i;
      vertex.set([-r*sin(angle),y,-r*cos(angle)],k*3);
      tone.set([t,h,l],k*3);
      if(j<rows&&i<cols)triangles.push(k,k+cols+1,k+1,k+cols+1,k+cols+2,k+1);
    }
    if(forest){
      // Broad stands occupy the sheltered shoulders. Keep the same climate
      // field on the triangles beneath the trees and on the skyline.
      const uv=new Float32Array(vertex.length/3*2);
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const b=j*(cols+1),k=b+i,a=from+i*sweep/cols;
        const windward=stand(a-.048*(1-j/rows));
        const flank=(tone[3*(b+(i+cols-5)%cols)+1]+tone[3*(b+(i+5)%cols)+1])*.5;
        const knob=tone[3*k+1]-flank;
        uv[2*k]=max(.02,min(.99,windward-8.2*knob+.28*(1-j/rows)));
      }
      growSkyline(vertex,tone,triangles,uv,cols,rows,forest,from,sweep,ground);
      geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
    }
    geometry.setAttribute('position',new T.BufferAttribute(vertex,3));
    geometry.setAttribute('climate',new T.BufferAttribute(tone,3));
    geometry.setIndex(triangles);geometry.computeVertexNormals();
    if(params.valleyLight){
      const n=geometry.getAttribute('normal'),base=n.array.slice(0,bed*3);
      // Blend diffuse light across adjoining ribs. The geometry keeps
      // its sharp outline but low sunlight cannot stripe the whole wall.
      const v=new T.Vector3(),adjacent=new T.Vector3();
      for(let i=2;i<bed-2;i++){
        if(i%(cols+1)<2||i%(cols+1)>cols-2)continue;
        v.fromArray(base,i*3).multiplyScalar(4);
        for(const delta of [-2,-1,1,2]){
          adjacent.fromArray(base,(i+delta)*3);
          v.addScaledVector(adjacent,delta*delta===1?2:1);
        }
        v.normalize().toArray(n.array,i*3);
      }
      if(ground)for(let j=0;j<forest;j++)for(let k=0;k<8;k++){
        n.setXYZ(bed+j*8+k,ground[3*j],ground[3*j+1],ground[3*j+2]);
      }
    }
    const material=new T.ShaderMaterial({
      side:T.DoubleSide,transparent:true,depthWrite:depth,fog:false,
      vertexShader:vs,fragmentShader:fs,uniforms:{clock,day,dawn,sun,
        leaves:{value:maps.slope},valleyLight:{value:0},grain:{value:maps.sky},rock:{value:maps.rock},veil:{value:1},...params}
    });
    material.forceSinglePass=true;
    const mesh=new T.Mesh(geometry,material);
    // The solid ground is row-major. Tree indices follow it. In a valley
    // view the shader discards all fragments below t=.635 on each ring.
    if(params.farBelt&&!params.valleyLight)mesh.userData.hiddenRim=Math.floor(.635*rows)*cols*6;
    mesh.name=name;mesh.renderOrder=order;group.add(mesh);
    return mesh;
  }
  const noise=`
    uniform sampler2D grain;
    float turbulence(vec2 uv) {
      mat2 turn=mat2(1.751,1.113,-1.113,1.751);
      float a=.46*texture2D(grain,uv).r;
      uv=turn*uv+.47;a+=.276*texture2D(grain,uv).r;
      uv=turn*uv-.32;a+=.149*texture2D(grain,uv).r;
      uv=turn*uv+.21;a+=.076*texture2D(grain,uv).r;
      return a+.039*texture2D(grain,turn*uv).r;
    }
  `;
  const vertexShader=`
    attribute vec3 climate;
    uniform float radius,valleyLight;
    varying vec2 slopeUV;
    varying vec2 leafUV;
    varying vec3 here,zone,slope;
    void main(){
      slope=normal;here=position;zone=climate;leafUV=uv;
      // Height is the second texture axis on the steep banks. The open
      // valley arc stays clear of the angle discontinuity behind the camp.
      slopeUV=vec2(0.);
      if(valleyLight>.5){
        float a=atan(position.x,position.z),y=position.y/radius;
        float rib=length(position.xz)/radius-1.;
        slopeUV=vec2(4.17,2.58)+vec2(a*1.62+.128*y-.12*rib,y*1.394+.34*rib+.049*a);
      }
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  const fragmentShader=noise+`
    uniform sampler2D rock,leaves;
    varying vec2 slopeUV;
    varying vec2 leafUV;
    uniform float day,dawn,veil,distanceFade,clock,farBelt,radius,valleyLight;
    uniform vec3 sun;
    varying vec3 here,zone,slope;
    void main(){
      // Summit rings sit below the eye. From the valley only the far arc
      // may appear above the horizon, never the near side of the ring.
      // At a high viewpoint the foot of the next spur dissolves into
      // vapour. Its lowest rim can cross the screen near the viewer.
      float visibility=smoothstep(.009,.426,zone.x);
      if(farBelt>.001) {
        float facing=dot(normalize(here.xz),normalize(cameraPosition.xz+vec2(.0001)));
        if(facing>.325&&farBelt>.998)discard;
        visibility*=1.-farBelt*smoothstep(-.45,.325,facing);
        visibility*=mix(1.,smoothstep(.635,.955,zone.x),farBelt);
        if(visibility<.006)discard;
      }
      vec3 N=normalize(slope);
      vec2 axis=normalize(here.xz);
      float h=zone.y;
      // Descending gullies diverge from the spine. Project in plan so there
      // is no texture seam when the view crosses the back of the range.
      vec2 q=here.xz*(.39/length(here.xz)+.61/radius);
      vec2 p=valleyLight>.5 ? slopeUV : q*1.33+axis*(.215*h)+vec2(-.169,.072)*h;
      float basin=turbulence(p*.157+distanceFade);
      float ledge=turbulence(p*.73+basin*.026);
      float crowns=texture2D(grain,p*3.11+ledge*.02).r;
      float tuft=texture2D(grain,p*6.21).r;
      float ore=texture2D(rock,(p+axis*h*.74)*4.17+basin*.05).g;
      float cut=clamp(1.-abs(N.y),0.,1.);
      float high=smoothstep(.4,.99,zone.x);
      float belt=valleyLight>.5&&zone.x>1.5 ? .724:smoothstep(.12,.83,leafUV.x);
      float forested=1.-smoothstep(140.,182.,radius);
      float shelter=forested*belt;
      float bare=.473*cut+.151*high+.19*ledge+.366*basin+.301*ore+.074*crowns-.091;
      float scar=smoothstep(.546,.819,bare-.217*shelter+.039*forested);
      scar*=.82+.18*smoothstep(.13,.62,cut);
      if(valleyLight>.5){
        float mass=.42*basin+.28*ledge+.22*tuft+.16*crowns;
        float wood=smoothstep(.356,.651,mass+.237*shelter-.254*cut);
        scar=clamp((1.-wood)*(.33+.826*cut+.39*ore)+.272*scar-.121,0.,1.);
      }
      float face=dot(N,sun);
      float side=smoothstep(.01,.839,face+.29*(ledge-.5)+.19*(zone.z-.48));
      float crest=smoothstep(.1,.97,zone.z);
      float sunward=side*(.35+.65*crest);
      vec3 canopy=mix(vec3(.009,.024,.029),vec3(.068,.135,.061),
        smoothstep(.14,.96,.57*ledge+.35*crowns+.27*basin));
      canopy*=clamp(.24+tuft*.71+crowns*.72+ledge*.35,.26,1.86);
      canopy*=mix(vec3(.83,.99,1.03),vec3(1.29,1.12,.79),smoothstep(.16,.88,.48*basin+.32*crest+.34*tuft));
      canopy*=1.-.22*shelter;
      vec3 granite=mix(vec3(.102,.118,.16),vec3(.575,.534,.466),smoothstep(.087,.282,ore)*(.56+.56*ledge));
      float rockFace=smoothstep(.17,.4,cut)*smoothstep(.18,.82,crest)*smoothstep(.18,.54,basin);
      // Long seams follow the shoulder. The sheltered slope carries a
      // broken band of crowns that pick up the light above the gully.
      scar=max(scar,rockFace*(1.-.61*shelter)*smoothstep(.38,.78,ledge*.78+ore*.93)*.72);
      float dapple=smoothstep(.43,.73,.66*tuft+.53*crowns+.092*ledge);
      canopy*=mix(vec3(.69,.68,.76),vec3(1.39,1.19,1.07),dapple);
      vec3 land=mix(canopy,granite,scar);
      // Terrain runs from 0 to 1. The crowns are tagged 2 in growSkyline.
      if(zone.x>1.5){
        float cap=smoothstep(2.018,2.281,zone.x);
        vec4 profile=texture2D(leaves,leafUV);
        vec2 leaf=fract(leafUV*vec2(4.,6.))-.5;
        float tips=length((leaf-vec2(0.,.103))*vec2(1.24,1.05));
        if(profile.a<.216+.209*smoothstep(.30,.49,tips))discard;
        vec3 needle=clamp(profile.rgb,vec3(.022,.041,.023),vec3(.18,.202,.093));
        land=mix(canopy,needle,.45)*(.57+.69*cap);
        sunward=valleyLight>.5 ? .113+.483*side+.199*zone.z+.167*max(0.,sun.y):clamp(.11+.69*max(0.,sun.y)+.21*zone.z,0.,.96);
        scar=0.;
      }
      land*=mix(vec3(.21,.36,.48),vec3(1.25,1.14,1.06),sunward);
      land*=clamp(.097+.42*zone.z+.83*basin+.24*ledge+.19*crowns,.19,1.49);
      land+=vec3(.053,.048,.029)*sunward*scar;
      land*=.58+.59*ledge+.38*(crowns-.17);
      float rim=high*high*smoothstep(-.192,.442,face+.12*(ledge-.46));
      land+=vec3(.456,.182,.051)*rim*dawn*(zone.x>1.5?.23:1.)*(.25+scar);
      // Preserve green in the trees at sunrise. Catch the low sun on the
      // exposed shoulders instead of the whole valley wall.
      if(valleyLight>.5){
        float flank=smoothstep(.01,.86,face+.12*(ledge-.5));
        float exposed=flank*(.34+.66*crest);
        vec3 brushed=mix(canopy*.55,granite*.45,scar)*(.27+.42*exposed);
        brushed+=vec3(.17,.071,.032)*exposed*(.52+.48*scar)*high;
        land=mix(land,brushed,dawn*.89);
        land+=vec3(.029,.063,.017)*shelter*(1.-scar)*(.35+.65*flank);
        land+=vec3(.053,.04,.024)*flank*scar*high;
        if(zone.x>1.5){
          float cap=smoothstep(2.034,2.306,zone.x);
          land*=vec3(.764,.896,.741)*(.39+.744*cap)*(.613+.61*zone.z)*(.924+.427*flank);
          float warm=.395+.61*cap;
          vec3 needles=mix(land,brushed*(.36+.695*warm),.706*dawn);
          land=needles+vec3(.048,.056,.029)*warm*dawn*(.222+.79*zone.z);
        }else{
          float fissure=1.-smoothstep(.016,.144,abs(ore-.061)+.024*tuft);
          land*=1.-.29*fissure*scar;
          land+=vec3(.117,.093,.061)*flank*scar*smoothstep(.227,.722,ledge+.21*tuft);
          land*=1.-.27*dawn;
          float cloudShade=.397+.685*smoothstep(.147,.71,basin+.354*(tuft-.38));
          land*=cloudShade;
          land*=.863+.146*flank+.139*tuft;
          float mineralEdge=smoothstep(.20,.64,.55*ledge+.17*fissure+.36*ore-.078*tuft);
          float folded=smoothstep(.14,.81,zone.z+.495*(basin-.47));
          land+=vec3(.237,.182,.106)*mineralEdge*scar*folded*(.46+.53*flank);
          land+=vec3(.078,.112,.041)*(1.-scar)*(.3+flank*.7)*(.32+tuft);
        }
      }
      // Rock and conifer tops just above the cloud deck at the two middle
      // distances. Let the lit ribs show through without lifting the whole bank.
      float alpine=(1.-farBelt)*(1.-valleyLight)*smoothstep(44.,61.,radius)*(1.-smoothstep(98.,126.,radius));
      float exposed=alpine*high*(.34+.66*crest);
      if(exposed>0.&&zone.x<=1.5){
        float flank=.18+.82*smoothstep(.04,.71,face+.18*ledge-.06);
        float ledges=smoothstep(.26,.65,.39*ledge+.47*ore+.41*tuft);
        float rockLight=flank*(.48+.56*ledges);
        float shoulder=smoothstep(.06,.47,cut+.09*ledge+.097*(tuft-.52));
        float seam=smoothstep(.272,.672,ore+.286*ledge+.113*crowns);
        float cliff=shoulder*smoothstep(.08,.62,scar+.31*seam-.124*belt);
        vec3 slate=mix(vec3(.098,.123,.159),vec3(.364,.36,.322),seam);
        float albedo=clamp(.28+.94*sunward+.49*tuft-.092*basin,.29,1.49);
        float tone=alpine*high*(.627+.373*crest);
        land=mix(land,slate*albedo,cliff*tone*.821);
        land+=vec3(.105,.084,.059)*cliff*tone*(.16+.72*dawn);
        land*=1.-.139*tone*(1.-cliff);
        land=mix(land,land*vec3(.75,.817,.88),exposed*(1.-flank));
        vec3 sunTint=mix(vec3(.219,.204,.156),vec3(.407,.19,.072),dawn);
        land+=sunTint*rockLight*scar*exposed;
        land+=vec3(.023,.056,.008)*flank*(1.-scar)*exposed*dapple;
      }
      // Valley haze nestles below a contour that changes with every basin.
      vec2 drift=vec2(.00024*clock,.00013*clock);
      vec2 wind=here.xz*.00092+drift+vec2(.00083,-.00125)*here.y;
      float cloud=turbulence(wind);
      float vapour=turbulence(wind*2.39+cloud*.020);
      float level=zone.y+.166*(cloud-.5)+.082*(vapour-.5)+.021*(zone.z-.5);
      float fog=1.-smoothstep(-.318,-.158,level);
      float air=clamp(distanceFade+.051*(1.-high)+.042*(1.-crest)+farBelt*.046,.07,.94);
      vec3 blue=mix(vec3(.048,.128,.217),vec3(.195,.351,.611),air);
      float glare=pow(max(0.,dot(normalize(here),sun)),6.);
      blue=mix(blue,vec3(.79,.463,.35),dawn*(.023+.062*side+.41*glare)*(1.-.81*valleyLight));
      if(valleyLight>.5){
        float farFold=smoothstep(150.,209.,radius);
        float shoulder=smoothstep(-.165,-.018,level);
        float light=smoothstep(.082,.67,.38+face+.24*(ledge-.5));
        // A veil of warm, low-angle light near the sun, with cool shadows.
        float edge=smoothstep(.14,.65,scar)*shoulder*light;
        land+=vec3(.37,.282,.173)*edge*(.49+.63*tuft)*(1.-.931*dawn);
        land+=canopy*.375*shoulder*light*(1.-scar)*(1.-.72*dawn);
        vec3 haze=mix(vec3(.101,.162,.224),vec3(.218,.356,.527),farFold);
        haze+=vec3(.218,.17,.119)*glare*(.22+.78*light);
        blue=mix(blue,haze,(.25+.344*farFold)*(1.-.81*dawn));
        air+=.049*(1.-farFold)-.022*farFold*shoulder*(1.-dawn);
        float under=1.-smoothstep(.62,.969,zone.x);
        blue+=vec3(.087,.074,.063)*under*(1.-dawn*.61);
        air+=under*.137*(1.-farFold);
        float skyline=smoothstep(230.,246.,radius);
        air=mix(air,.827-.038*shoulder,skyline);
        blue+=vec3(.106,.124,.139)*skyline*(1.-.54*dawn);
        float shadow=smoothstep(.31,.79,ledge*.41+.76*basin+.193*cut);
        float treeline=smoothstep(.756,.994,zone.x)*(1.-farFold);
        land+=vec3(.116,.141,.041)*treeline*(1.-scar)*(.35+.9*side)*(.21+.81*tuft)*(1.-.7*dawn);
        float trough=farFold*(1.-skyline)*(1.-smoothstep(.76,.984,zone.x+.044*zone.z+.194*(cloud-.48)));
        blue+=vec3(.178,.165,.147)*trough*(1.-.44*dawn);
        land*=(.804+.365*shadow)*(1.-.122*dawn);
      }
      vec3 col=mix(land,blue,air);
      vec3 mist=mix(vec3(.752,.825,.98),vec3(1.,.655,.446),dawn*(.173+.47*glare+.094*side));
      float wisps=(1.-smoothstep(.009,.098,abs(level+.21)))*smoothstep(.271,.71,vapour);
      float shade=.859+.62*(vapour-.34)+.44*(cloud-.35);
      col=mix(col,mist*shade,clamp((fog*(.28+.66*vapour)+wisps*.39)*(1.-.347*valleyLight)*(1.-.522*exposed),0.,.95));
      col*=mix(vec3(.146,.193,.279),vec3(1.),day);
      col*=1.-.064*smoothstep(.52,.94,high)*(1.-air);
      // In the long valley view several folded faces overlap on the
      // same ray. Stop the high fog on those folds becoming white bars.
      float shoulder=farBelt*(1.-smoothstep(100.,153.,radius));
      float spur=smoothstep(-.214,-.096,zone.y)*(1.-.48*fog);
      visibility*=mix(1.,.68*spur,shoulder);
      gl_FragColor=vec4(col,veil*visibility);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const crest=(a,w)=>exp(-pow(Math.atan2(sin(a),cos(a))/w,2));
  // Closed one-dimensional noise: broad shoulders recur on long contours,
  // short breaks on spurs. Different periods keep neighbouring skylines distinct.
  let seed=6341;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function profile(period){
    const field=Float32Array.from({length:period},()=>rand()*2-1);
    return angle=>{
      const u=period*(2+angle/turn),i=Math.floor(u),f=u-i;
      const a=field[i%period],b=field[(i+1)%period];
      return a+(b-a)*f*(.62+.38*f*(3-2*f));
    };
  }
  // The windward ridges carry twisted conifers, and the first shelves
  // below them support mixed groups. Choose a triangle of this very slope
  // (the same diagonal as surface), then use its barycentric height.
  function stand(a){
    return .516+.238*sin(34*a+.71*cos(a*25))+.152*cos(61*a-.61)+.116*sin(113*a+.43);
  }
  function growSkyline(xyz,climate,faces,uv,cols,rows,count,from,sweep,ground){
    const firstCorner=new T.Vector3(),normal=new T.Vector3(),edge=new T.Vector3();
    const stride=cols+1,offset=(rows+1)*stride;
    let batch=0,rng=81729+count;
    const pick=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<count;i++){
      // Keep the terrain noise sequence stable across tree edits.
      const v=cols*(i+rand())/count,j=Math.floor(v),t=v-j,a=from+sweep*v/cols;
      if(i%11===0)batch=.11+.89*rand();
      const height=rand(),width=rand(),tilt=rand();
      const cover=uv[(rows*stride+j)*2];
      const crest=pick()<(ground ? .027+.43*cover+.08*batch : .12+.61*cover+.131*batch);
      const drop=crest ? .013*pick() : .019+(1.43-.9*cover)*pow(pick(),1.44);
      const depth=ground&&!crest ? drop*(1.21+1.38*batch) : drop;
      const row=rows-Math.ceil(depth),f=rows-row-depth;
      const base=row*stride+j;
      const p=f+t<1?[base,base+stride,base+1]:[base+stride+1,base+1,base+stride];
      const u=f+t<1?f:1-f,w=f+t<1?t:1-t;
      const sample=(data,c)=>data[3*p[0]+c]*(1.-u-w)+data[3*p[1]+c]*u+data[3*p[2]+c]*w;
      const x=sample(xyz,0),y=sample(xyz,1),z=sample(xyz,2),r=Math.hypot(x,z);
      const light=sample(climate,2),level=sample(climate,1),first=offset+i*8;
      const broad=!crest&&pick()<.35+.48*cover;
      let h=r*(.0029+.0063*height*(.52+.49*batch))*(.51+.74*cover)*(crest?.84:1.05);
      if(ground){
        firstCorner.fromArray(xyz,p[0]*3);
        normal.fromArray(xyz,p[1]*3).sub(firstCorner);
        edge.fromArray(xyz,p[2]*3).sub(firstCorner);
        normal.cross(edge).normalize().toArray(ground,i*3);
        const foothold=max(0,min(1,(normal.y-.125)/.177));
        h*=crest?1.04:.54+.591*foothold*foothold*(3-2*foothold);
      }
      // Pines along exposed shoulders share their root with the shelf.
      // Keep the valley stands and their surveyed normals unchanged.
      const ridge=!ground&&depth<1.38;
      const buried=ridge?.235:.14;
      if(ridge)h*=1.105+.244*batch;
      const widthScale=h*(ridge ? .9+.325*width : broad ? 1.74+.91*width : 1.23+.51*width);
      const lean=((tilt-.5)*.38+.19-.13*cover)*h*(ridge?.61:1);
      const yaw=a+(pick()-.5)*.63;
      const slot=broad ? (pick()<.51?4:6) : (pick()<.29?3:pick()<.55?0:2);
      const shade=light*.45+.28+.21*pick();
      // Two profiles share the same root and lean. One follows the ridge,
      // the second catches oblique views from the trail and the valley.
      for(let k=0;k<2;k++){
        const direction=yaw+k*PI*.5,dx=cos(direction),dz=-sin(direction);
        const tile=(ridge&&(broad||slot===3||width<.44)?2:slot)+8*k,base=first+k*4;
        for(let j=0;j<4;j++){
          const a=j%2,b=j>>1,index=base+j;
          const width=(a-.5)*widthScale;
          xyz.set([x+dx*width+b*lean,y+(b*1.221-(ground ? .184 : buried))*h,z+dz*width+.37*b*lean],index*3);
          climate.set([2+b*.32,level+(b-buried)*h/r,shade*(.64+.67*b)],index*3);
          uv.set([((tile%4)+.006+a*.988)*.25,(5-Math.floor(tile/4)+.006+b*.988)/6],index*2);
        }
        faces.push(base,base+1,base+3,base,base+3,base+2);
      }
    }
  }
  // Radius, relative crest height, atmospheric tint, skyline trees and
  // the drop needed to clear the horizon when looking up from a trail.
  const bands=[
    [302,-.084,.863,   0, 4.6], [208,-.099,.696,   0,10],
    [139,-.124,.482,1450,19  ], [ 96,-.169,.278,1750,25.1],
    [ 65,-.191,.176,1920,12  ], [ 42,-.245,.131,2100,11]
  ];
  for(const [k,[radius,level,air,trees]] of bands.entries()){
    const [mass,fold,spur,chip,scree,fine,track]=[13,31,93,196,391,733,23].map(f=>profile(f+3*k));
    const edge=(a,t)=>{
      // Break up long, straight edges on the two ridges above the mist.
      // Both offsets vanish at the surveyed skyline.
      const q=1-t,folded=k===3||k===4;
      const w=a+.092*q*track(a)-.033*q+(folded?.0114*sin(46*q+1.4*spur(a+.088*q))*min(1,6*q):0);
      const shoulder=mass(w),rib=fold(w),knoll=spur(w);
      const crag=.48*knoll+.24*chip(w)+.161*scree(w)+.119*fine(w);
      const lip=.43*rib+.39*knoll+.18*chip(w);
      let top=level+(.029*shoulder+.024*rib+(.045+.009*rib)*crag)*(.631+k*.089);
      if(k===2)top+=.037*crest(w-1.154,.183)+.023*crest(w-.11,.15);
      if(k===3)top+=.094*crest(w-.396,.111)+.024*crest(w-.407,.032)+.081*crest(w+.145,.166);
      if(k===4)top+=.112*crest(w-.129,.133)+.025*crest(w-.105,.029)+.132*crest(w-.93,.172);
      if(k===5)top+=.112*crest(w+.104,.173)+.105*crest(w-.96,.201)+.064*crest(w-.405,.131);
      // From the summit the western spur rises behind the campsite.
      if(k===3)top+=.056*crest(w-.679,.116)+.017*crest(w-.697,.021);
      if(k===4)top+=.066*crest(w-.222,.086)+.023*crest(w-.239,.018)+.019*crest(w-.294,.022);
      const fluting=folded?.014*min(1,6*q)*fold(a+.041*q)*sin(32*q-3*knoll):0;
      const r=radius*(1-.262*q+.052*track(a)-.024*lip+.043*shoulder+fluting);
      const h=top-.31*q*(1-.31*lip)+.035*crag*q+(folded?.0097*min(1,6*q)*chip(a-q*.23):0);
      return [r,h*radius,h,lip*.55+.49];
    };
    // Only the horizon forms a solid backdrop. Do not write depth for
    // a dissolving foothill, which would cut holes in the valley mist.
    ridges.push(surface('云中山脊 '+(k+1),k<2?1024:1440,k<2?5:8,edge,vertexShader,fragmentShader,
      -26+k,k<2,{distanceFade:{value:air},farBelt:{value:0},radius:{value:radius}},trees));
  }
  // Two sloping sheets carry wind across the valleys. The gentle lift
  // towards the horizon keeps the cloud tops soft at shallow view angles.
  const cloudVS=noise+`
    uniform float clock,layer;
    varying vec3 pos;
    varying float slant;
    varying float billow;
    void main(){
      vec2 p=position.xz*.00106+vec2(clock*.000311,.00013*clock)+layer;
      billow=turbulence(p);
      pos=position;
      pos.y+=1.83*(billow-.5);
      vec4 eye=modelViewMatrix*vec4(pos,1.);
      slant=length(eye.xyz);
      gl_Position=projectionMatrix*eye;
    }`;
  const cloudFS=noise+`
    uniform float day,dawn,veil,layer,clock,gap;
    uniform vec3 sun;
    varying vec3 pos;
    varying float slant;
    varying float billow;
    void main(){
      float d=length(pos.xz);
      vec2 p=pos.xz*.00095+vec2(.00044*clock,.00014*clock)+layer;
      p=mat2(.973,-.32,.32,.973)*p;
      float mass=turbulence(p*1.08+billow*.022);
      float luma=turbulence(p*4.23-mass*.026);
      float puff=billow*.34+.469*mass+.191*luma;
      float haze=smoothstep(.42,.651,puff);
      float opacity=smoothstep(11.,31.,d)*(1.-smoothstep(52.,92.,d));
      opacity*=smoothstep(gap,gap+6.2,slant);
      float glare=pow(max(0.,dot(normalize(pos),sun)),5.);
      vec3 shade=mix(vec3(.105,.193,.347),vec3(1.,.997,1.),smoothstep(.451,.657,puff+.096*(luma-.5)));
      shade=mix(shade,vec3(1.,.717,.548),dawn*(.32+.36*glare));
      shade*=mix(vec3(.13,.175,.283),vec3(1.),day);
      gl_FragColor=vec4(shade,opacity*veil*min(1.,haze*.96+.03));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  for(let i=0;i<2;i++){
    clouds.push(surface('山腰流云 '+(i+1),172,37,(a,t)=>{
      const r=9+103*t;
      return [r,-28.7+i*7.2+.154*r+ .64*sin(7*a+2.38*t)+.28*cos(13*a-.093*r+i*2)];
    },cloudVS,cloudFS,-14+i,false,{layer:{value:.64*i},gap}));
  }
  const smooth=n=>(n=max(0,min(1,n)),n*n*(3-2*n));
  // Three fixed folds beyond the footbridge. At river level the near
  // sides of the summit rings are deliberately hidden. These shorter
  // ridges sit farther up the valley, beyond the last navigable shore.
  const valley=[];
  for(const distant of [true,false]){
    const radius=distant?216:146,air=distant ? .61 : .232;
    const [wind,knoll,fold,chip]=[34,67,153,439].map(profile);
    // A finer break along the crest. Do not displace the continuous ribs
    // in the rock face or change the subsequent sapling pattern.
    const previous=seed;
    const cracks=profile(distant?1206:1461);
    seed=previous;
    const bank=(a,t)=>{
      const q=1-t,w=a+.051*q*wind(a)+.029*q;
      const A=wind(w),B=knoll(w),C=fold(w),F=chip(w);
      const lip=.49*B+.29*C+.22*F;
      const peaks=distant?
        35*crest(w-3.08,.261)+12*crest(w-3.011,.067)+5*crest(w-3.083,.024)+41*crest(w-3.598,.173)+32*crest(w-2.746,.189)+20*crest(w-3.31,.092)+12*crest(w-3.258,.062)+12*crest(w-3.401,.063):
        25*crest(w-3.477,.195)+18*crest(w-3.136,.159)+11*crest(w-3.749,.107)+17*crest(w-2.886,.128);
      // A staggered saddle beyond the bridge. Keep the nearer band below
      // the higher folds so the tops read separately in the willow gap.
      const saddle=distant?
        15.7*crest(w-3.42,.102)+9.8*crest(w-3.254,.089)+12.5*crest(w-3.578,.076)+
        5.1*crest(w-3.308,.034)+2.76*crest(w-3.487,.026):
        5.9*crest(w-3.526,.098)+6.94*crest(w-3.295,.095)+2.45*crest(w-3.396,.046);
      const notch=distant?
        28.87*crest(w-3.291,.167)+8.1*crest(w-3.367,.058)+5.8*crest(w-3.055,.067)-
        2.8*crest(w-3.282,.036)-9.51*crest(w-3.176,.078)-8.6*crest(w-3.353,.081)+2.35*crest(w-3.242,.026):
        13.32*crest(w-3.359,.169)+2.72*crest(w-3.435,.04)-3.72*crest(w-3.251,.057)+2.85*crest(w-3.29,.034);
      const rise=(distant?15.7:10.9)+peaks+saddle-notch+4.68*A+3.47*B+2.06*C+1.81*F+
        (distant?1.314:.486)*t*t*cracks(w+.002*C);
      const shoulder=smooth((w-2.234)/.519)*smooth((4.177-w)/.485);
      const r=radius*(1-.176*q+.036*wind(a)-.019*B-.023*lip);
      const y=(rise+28)*shoulder-28-q*(distant?110:74)*(1.-.18*lip);
      const level=-.051-.231*q+.014*lip-.14*(1-shoulder)+.389*(rise-24-.69*saddle)/radius;
      return [r,y-camp.position.y,level,.525+.493*lip];
    };
    valley.push(surface(distant?'云溪 · 远嶂':'云溪 · 林岭',distant?637:673,distant?8:12,bank,vertexShader,fragmentShader,
      distant?-22:-21,false,{distanceFade:{value:air},farBelt:{value:0},radius:{value:radius},valleyLight:{value:1}},
      distant?0:1630,2.201,2.024));
  }
  // A pale saddle behind the notch between the creek ridges.
  // The two nearer contours keep their original wind seed.
  {
    const radius=249;
    const [spur,rift,chip]=[78,213,584].map(profile);
    const skyBank=(a,t)=>{
      const q=1-t,w=a+.018*q*spur(a),A=spur(w),B=rift(w),C=chip(w);
      const roll=4.04*A+2.39*B+1.7*C;
      const notch=19.8*crest(w-3.195,.168)+10.56*crest(w-3.116,.054)+3.8*crest(w-3.23,.062)-2.39*crest(w-3.153,.033)-
        6.8*crest(w-3.158,.048)-5.86*crest(w-3.31,.047);
      const crestY=39-notch+27.1*crest(w-3.276,.116)+39.4*crest(w-3.126,.122)+7.1*crest(w-3.095,.039)+10.7*crest(w-3.41,.112)+
        7.74*crest(w-3.246,.046)+roll;
      const coverage=smooth((w-2.811)/.22)*smooth((3.807-w)/.279);
      return [radius*(1-.066*q+.017*A),crestY*coverage-74*q-camp.position.y,
        -.068-.182*q+.007*roll,.5+.25*A+.17*B];
    };
    valley.push(surface('云溪 · 天际山口',251,5,skyBank,vertexShader,fragmentShader,-23,false,
      {distanceFade:{value:.793},farBelt:{value:0},radius:{value:radius},valleyLight:{value:1}},0,2.785,1.04));
  }
  return (cam,elapsed,light,focus,span,direction)=>{
    const y=cam.position.y;
    const distance=cam.position.distanceTo(camp.position);
    const h=smooth((y-37)/9.7)*smooth((focus.y-35)/9)*(1-smooth((distance-31)/46));
    const broad=(1-smooth((distance-168)/84))*(1-smooth((span-108)/33));
    group.visible=(h+broad)>.004;
    if(!group.visible)return;
    day.value=light;clock.value=elapsed;
    gap.value=Math.min(59,Math.max(5.4,distance*.924));
    if(direction)sun.value.copy(direction);
    dawn.value=exp(-abs(sun.value.y-.055)*5.2);
    const adjust=1-smooth((y-5)/49);
    const arc=broad*(1-h)*smooth((distance-43)/45);
    const {x,z}=cam.position;
    const reach=smooth((x-6)/24)*(1-smooth((x-64)/23))*(1-smooth((z-68)/20))
      *smooth((z+72)/30)*(1-smooth((y-6)/16))*(1-smooth((span-32)/58));
    for(const mesh of valley){
      mesh.visible=reach>.004;
      mesh.material.uniforms.veil.value=reach;
    }
    for(let i=0;i<ridges.length;i++){
      const obj=ridges[i];
      // Fade a close ring before the moving camera reaches its near slope.
      const ratio=distance/bands[i][0];
      const fade=i<2?broad:i<4?Math.min(1,h+arc*(i===3?.84:1)):h*(1-smooth((ratio-.48)/.35));
      obj.visible=fade>.005;
      if(!obj.visible)continue;
      obj.position.y=-adjust*(i<2?15.8:21.6)-bands[i][4]*(1-h);
      const belt=Math.max(1-h,smooth((ratio-.5)/.31));
      const start=belt===1?obj.userData.hiddenRim:0;
      obj.geometry.setDrawRange(start,obj.geometry.index.count-start);
      obj.material.uniforms.farBelt.value=belt;
      obj.material.uniforms.veil.value=fade;
    }
    for(let i=0;i<clouds.length;i++){
      clouds[i].visible=h>.005;
      clouds[i].material.uniforms.veil.value=h*(i===0?.849:.715);
    }
  };
};
