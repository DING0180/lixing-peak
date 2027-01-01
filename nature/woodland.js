// Four groups of pine shoots. Needles emerge in pairs from short woody sheaths.
// Build this small atlas once and share it with the crooked pines and distant fans.
window.mountainShoots = function(T) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');
  let seed=1947;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const {sin,cos,PI}=Math;
  const stroke=(x,y,X,Y,bend,w,col)=>{
    ctx.beginPath();ctx.strokeStyle=col;ctx.lineWidth=w;
    ctx.moveTo(x,y);ctx.quadraticCurveTo((x+X)*.5-bend*(Y-y),(y+Y)*.5+bend*(X-x),X,Y);
    ctx.stroke();
  };
  for(let t=0;t<4;t++){
    ctx.save();ctx.translate((t%2)*512,(1-Math.floor(t/2))*512);
    ctx.beginPath();ctx.rect(5,5,502,502);ctx.clip();
    const bend=[-32,41,12,-4][t];
    const center=x=>256+sin(x/376*PI)*bend;
    ctx.lineCap='round';
    for(let j=0;j<18;j++){
      const x=21*j;
      stroke(x,center(x),x+21,center(x+21),0,10-j*.45,'#543822');
      stroke(x,center(x)-2,x+21,center(x+21)-2,0,3-j*.11,'#b99b6b');
    }
    function shoot(sx,sy,len,a,light){
      const w=cos(a),h=sin(a),x=sx+w*len,y=sy+h*len;
      const curve=rand()*.22-.11;
      stroke(sx,sy,x,y,curve,6,'#654630');
      stroke(sx+1,sy-1,x,y,curve,2,'#c8ac7f');
      for(let j=0;j<88;j++){
        const p=.41+.59*rand()**.55, k=2*(1-p)*p*curve;
        const px=sx+(p*w-k*h)*len,py=sy+(p*h+k*w)*len;
        const r=(.51+.56*rand())*(85+18*rand())*(.93+(1-p)*.18);
        const angle=a+(rand()-.5)*(2.91-.64*p)+curve*(1-2*p);
        let lum=(rand()**1.75*85+48+35*p)*light*(j<35?.7:1);
        if(rand()<.087)lum*=1.23;
        const n=rand()<.067;
        const colour='rgb('+Math.round(lum*(n?1.17:.82))+','+Math.round(lum*(n?.78:1.03))+','+Math.round(lum*(n?.37:.52))+')';
        for(let side of [-1,1]){
          const rot=angle+side*(.013+.075*rand());
          const X=px+r*cos(rot),Y=py+r*sin(rot)+r*(.057+.18*(1-p));
          stroke(px,py,X,Y,rand()*.17-.085,1.2+1.4*rand(),colour);
        }
      }
    }
    for(let i=0;i<8;i++){
      const x=47+i*34+rand()*19;
      const a=(i%2===0?-1:1)*(.59+rand()*.49);
      shoot(x,center(x),(1-.32*i/8)*(107+rand()*56),a,.74+.29*rand());
    }
    shoot(281,center(281),93,0,1.09);
    if(t%2===0)shoot(154,center(154),74,-.18,.89);
    ctx.restore();
  }
  const atlas=new T.CanvasTexture(canvas);
  atlas.colorSpace='srgb';atlas.anisotropy=4;
  return atlas;
};

// Leaf veins and margins are shared by the distant groves and the close trees.
window.woodlandLeaves=function(T,willow,single=false){
  const {PI,sin,cos,pow,max}=Math,tau=PI*2;
  const randomFrom=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const canvas=document.createElement('canvas');
  canvas.width=willow?512:1024; canvas.height=1024;
  const ctx=canvas.getContext('2d'), draw=randomFrom(willow?316428:70266);
  const gray=(v,a=1)=>'rgba('+v+','+v+','+v+','+a+')';
  function line(x,y,u,v,w,color){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);
    ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
  }
  function blade(x,y,len,width,direction,kind,light){
    ctx.save();ctx.translate(x,y);ctx.rotate(direction);
    const bend=(draw()-.5)*width*(single?.33:.61);
    const edge=(t,sign)=>{
      let size=pow(max(0,sin(t*PI)),kind===1?.42:.81);
      if(kind===1)size*=single?.788+.173*cos(9*PI*t)+.034*sin(17*PI*t):.79+.19*cos(9*PI*t);
      if(kind===0)size*=1.35-.83*t;
      if(kind===2)size*=.72+.37*cos(t*5*PI);
      return bend*t*t+width*sign*size;
    };
    ctx.beginPath();ctx.moveTo(0,0);
    for(const sign of [1,-1]) for(let j=0;j<=(single?48:24);j++){
      const steps=single?48:24,t=sign>0?j/steps:1-j/steps;
      ctx.lineTo(edge(t,sign)*(j%2&&kind!==4?.92:1),-t*len);
    }
    ctx.closePath();
    const fill=ctx.createLinearGradient(-width,0,width,0);
    if(single){
      fill.addColorStop(0,gray(light*.6));fill.addColorStop(.28,gray(light*.594));
      fill.addColorStop(.474,gray(light*.418));fill.addColorStop(.517,gray(light*.976));
      fill.addColorStop(.71,gray(light*.831));fill.addColorStop(1,gray(light*.668));
    }else{
      fill.addColorStop(0,gray(light*.83));fill.addColorStop(.48,gray(light*.91));
      fill.addColorStop(.53,gray(light));fill.addColorStop(1,gray(light*.87));
    }
    ctx.fillStyle=fill;ctx.fill();
    ctx.strokeStyle=gray(242,.5);ctx.lineWidth=.7;ctx.stroke();
    if(single){
      // Keep the mottling inside the lamina, away from adjacent atlas cells.
      ctx.save();ctx.clip();
      for(let n=0;n<220;n++){
        const x=(2*draw()-1)*width,y=-draw()*len,r=draw()**3*6+.58;
        ctx.fillStyle=draw()<.5?gray(81,.121):gray(255,.19);
        ctx.beginPath();ctx.ellipse(x,y,r*.74,r,.65,0,tau);ctx.fill();
      }
      for(let n=1;n<11;n++)for(const sign of [-1,1]){
        const t=n*.073,x=bend*t*t,tip=edge(t+.133,sign);
        line(x,-t*len,tip*.971,-(t+.133)*len,3.6,gray(71,.174));
        line(x,-t*len,tip*.931,-(t+.139)*len,1.04,gray(237,.64));
      }
      ctx.restore();
    }
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(0,-.48*len,bend,-len);
    ctx.lineWidth=single?3.4:kind===4?.72:1.35;ctx.strokeStyle=gray(255,.56);ctx.stroke();
    if (!single&&kind!==4) for(let i=1;i<6;i++){
      const t=i*.135;
      for(const sign of [-1,1])
        line(bend*t*t,-t*len,edge(t+.17,sign)*.94,-(t+.17)*len,.75,gray(255,.4));
    }
    ctx.restore();
  }
  if(willow) {
    // Four independently swaying sprays. The leaf bases follow the stem;
    // their tips turn back down under their own weight.
    for(let i=0;i<4;i++) {
      ctx.save();ctx.translate(i*128+64,1022);
      const phase=draw()*tau;
      for(let k=0;k<34;k++){
        const t=k/34, y=-t*939, x=sin(phase+t*9)*10*sin(t*PI);
        const side=draw()<.19?-1:(k%2?1:-1);
        const len=(58+draw()*53)*(1-.26*t);
        line(x,y,sin(phase+(t+1/34)*9)*10*sin((t+1/34)*PI),y-28,3-2.2*t,gray(160));
        blade(x,y,len,3.6+draw()*3.4,side*(.06+.37*draw()),4,145+110*draw());
      }
      ctx.restore();
    }
  } else {
    for(let j=0;j<4;j++)for(let i=0;i<4;i++) {
      ctx.save();ctx.translate(i*256+128,j*256+251);
      if(single){
        const w=[72,72,79,39][j]*(1+.043*i);
        line(0,0,0,-40,5,gray(129));
        ctx.translate(0,-28);
        blade(0,0,212,w,0,j,214+draw()*39);
        ctx.restore();continue;
      }
      const tilt=(draw()-.5)*.29;
      let oldX=0,oldY=0;
      for(let n=1;n<=9;n++) {
        const t=n/10,y=-207*t,x=tilt*(-y)+9*sin(t*4);
        const side=n%2 ? 1 : -1;
        line(oldX,oldY,x,y,4-3.1*t,gray(128+50*t));
        oldX=x;oldY=y;
        const length=(1.06-.29*t)*(69+draw()*23);
        const angle=side*(.5+draw()*.58+.23*(1-t));
        const a=sin(angle)*length*.24,b=-cos(angle)*length*.24;
        line(x,y,x+a,y+b,1.8,gray(160));
        blade(x+a,y+b,length*.9,length*((j===3?.11:.22)+draw()*.105),angle,j,179+76*draw());
        if(n<8)blade(x+a,y+b,length*.55,length*(j===3?.08:.157),angle-side*.85,j,155+68*draw());
      }
      blade(oldX,oldY,54,j===3?8:18,tilt,j,242);
      ctx.restore();
    }
  }
  const map=new T.CanvasTexture(canvas);
  map.anisotropy=4;
  return map;
};

// Trees grow in the same world coordinates as the bank triangles and the
// student's original tree tag. A branch carries clusters of individually
// drawn, veined leaves, so the silhouette has gaps even at arm's length.
window.createMountainWoodland = function({model, THREE:T, forest, groundAt, kit}) {
  const {sin,cos,PI,hypot,max,min,pow} = Math, tau=PI*2;
  const {maps}=forest;
  const randomFrom=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const vector=(x,y,z)=>new T.Vector3(x,y,z);
  const offset=(a,x,y,z)=>vector(a.x+x,a.y+y,a.z+z);
  const along=(a,b,t)=>a.clone().lerp(b,t);
  const wind={value:0};
  const grove=new T.Group();
  grove.name='溪谷 · 杂木林与柳岸';
  const colour=new T.Color();
  const palettes = [
    [0x8aa447,0xa2ae46,0xbfc354,0x708b3e,0x778937], // birch
    [0x4a7335,0x557f32,0x668b35,0x95a941,0x81983b], // oak
    [0xa24c1b,0xd97721,0xf0ab32,0xc65b18,0xf9b941], // maple
    [0x436f38,0x668f42,0x52904b,0x779d4b,0x84a243], // poplar
    [0x82923a,0x668536,0x9daa48,0x879f40,0x526f2b], // willow
    [0xd8a331,0xb49734,0xc8b649,0xa6832b,0xe3b439]
  ];
  function foliage(willow,solid=false){
    const m=new T.MeshLambertMaterial({map:solid?null:willow?window.woodlandLeaves(T,true):maps.hardwood,vertexColors:true,
      side:T.DoubleSide,alphaTest:solid?0:willow?.28:.34,emissive:0x080e02});
    m.alphaToCoverage=!solid;
    m.customProgramCacheKey=()=>solid?'willow-blade-2':willow?'stream-sprays-2':'grove-sprays-1';
    m.onBeforeCompile=shader=>{
      shader.uniforms.boughTime=wind;
      const varying=(willow?'varying float opening;\n':'')+(solid?'varying float rib;\n':'');
      shader.vertexShader=varying+'uniform float boughTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 pB=(modelMatrix*vec4(position,1.)).xyz;
        ${solid?'rib=uv.x;':''}
        ${willow?`
          // Sample shade at rest so a gust never causes the foliage to flicker.
          float flick=.53*sin(dot(pB,vec3(4.2,-1.38,2.61)))+.32*sin(dot(pB,vec3(6.86,3.27,-6.24)))+
                      .15*cos(dot(pB,vec3(9.81,4.1,13.74)));
          opening=.23+.93*smoothstep(-.66,.79,flick);
        `:''}
        float phaseB=pB.x*.87+pB.z*1.15+pB.y*.61;
        float rippleB=sin(boughTime*1.24+phaseB)+.41*sin(2.23*boughTime+phaseB*1.52);
        float fB=${willow?'uv.y*uv.y*.103':'(.25+.75*fract(uv.y*4.))*.033'};
        transformed.xz+=fB*vec2(rippleB,cos(boughTime*.91+phaseB)*.53);
      `);
      shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        // Light transmitted by a backlit leaf carries the local pigment.
        totalEmissiveRadiance+=diffuseColor.rgb*(gl_FrontFacing?.094:.24);
        ${solid?`
          float pixels=fwidth(rib);
          float line=(1.-smoothstep(.023,.101,abs(rib)))*(1.-smoothstep(.1,.41,pixels));
          diffuseColor.rgb*=1.+line*vec3(.54,.39,.17);`:''}
        ${willow?`
        #if NUM_DIR_LIGHTS > 0
          // Green light travels through the thin blades and turns gold
          // when the sun is behind them. The effect follows the eye.
          vec3 source=directionalLights[0].direction;
          float back=clamp(dot(-normalize(vViewPosition),source),0.,1.);
          float trans=(.018+.33*back*back)*(.26+.74*abs(dot(source,normalize(vNormal))))*opening;
          totalEmissiveRadiance+=trans*directionalLights[0].color*diffuseColor.rgb*vec3(1.31,1.,.49);
        #endif`:''}
      `);
    };
    return m;
  }
  const leaves=foliage(false),curtains=foliage(true),bladeMat=foliage(true,true);
  const timber=new T.MeshStandardMaterial({map:maps.bark,normalMap:maps.barkN,vertexColors:true,roughness:.97});
  timber.normalScale.set(1.34,1.34);
  // Bark texture, cuticle, cork edges and the finest cracks use different
  // scales. The pale islands are brightest on the older raised scales.
  timber.customProgramCacheKey=()=> 'pine-bark-erosion-2';
  timber.onBeforeCompile=shader=>{
    shader.uniforms.granules={value:maps.gravel};
    shader.fragmentShader='uniform sampler2D granules;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 bUV=vMapUv;
        vec3 crust=texture2D(granules,bUV*vec2(4.3,3.1)).rgb;
        float patina=texture2D(map,bUV*vec2(1.85,.917)+.24*(crust.rb-.17)).g;
        vec3 micro=texture2D(map,bUV*vec2(6.3,4.91)+.043*crust.rb).rgb;
        float speck=dot(micro,vec3(.32,.5,.18));
        float microFade=1.-smoothstep(.005,.049,length(fwidth(bUV)));
        float cork=smoothstep(.035,.108,patina+.38*crust.g-.05);
        float seam=smoothstep(.017,.075,speck*.73+.21*crust.g);
        float cleft=clamp(.53+2.06*crust.g+2.25*speck,.39,1.65);
        float grey=dot(diffuseColor.rgb,vec3(.31,.52,.17));
        vec3 raised=mix(diffuseColor.rgb*vec3(.81,1.04,1.02),
          vec3(grey)*vec3(1.26,1.23,1.18),.19+.68*cork);
        diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.89,.99,1.02),raised,.88)*
          mix(1.,cleft*(.68+.42*seam),microFade)*(.82+.46*cork);
        float bloom=smoothstep(.164,.237,crust.g+patina*.41-speck*.29);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.183,.204,.114)*(.46+speck*5.1),bloom*microFade*.46);
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 barkGrain=texture2D(normalMap,vNormalMapUv*vec2(4.76,3.43)).xyz*2.-1.;
        vec3 dt=vec3(dFdx(speck),dFdy(speck),0.);
        normal=normalize(normal+.364*microFade*(tbn*barkGrain-normal)-dt*1.44*microFade);
      `);
  };
  const silver=timber.clone();
  silver.customProgramCacheKey=()=> 'birch-flecks-1';
  silver.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float scar=texture2D(map,vMapUv*vec2(.48,2.65)).g;
      float grain=dot(diffuseColor.rgb,vec3(.33,.51,.16));
      diffuseColor.rgb=vec3(.70,.68,.60)*clamp(grain*1.65+.51,.16,.97);
      diffuseColor.rgb*=.24+.76*smoothstep(.031,.074,scar);
    `);
  };
  // Tubes use a parallel-transport frame: the bark runs continuously along
  // the trunk even when a fork bends from vertical to nearly horizontal.
  function batch(){
    return {pos:[],uv:[],rgb:[],index:[]};
  }
  function vertex(b,p,u,v,col,k){
    b.pos.push(p.x,p.y,p.z);b.uv.push(u,v);
    colour.setHex(col);b.rgb.push(k*colour.r,k*colour.g,k*colour.b);
  }
  function finish(b,mat,name,parent,cast=true) {
    if(!b.index.length)return;
    const geo=new T.BufferGeometry();
    for (const [key,data,n] of [['position',b.pos,3],['uv',b.uv,2],['color',b.rgb,3]]) {
      geo.setAttribute(key,new T.BufferAttribute(Float32Array.from(data),n));
    }
    geo.setIndex(b.index);geo.computeVertexNormals();geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,mat);
    mesh.name=name;mesh.castShadow=cast;mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }
  function limb(b,path,radii,steps,tone,seed,brightness=1,rooted=false) {
    let distance=0,axis=vector(1,0,0);
    const relief=steps>7?.11:.042;
    for(let i=0;i<path.length;i++){
      const p=path[i],start=b.pos.length/3;
      if(i)distance+=p.distanceTo(path[i-1]);
      const dir=path[min(path.length-1,i+1)].clone().sub(path[max(0,i-1)]).normalize();
      if(Math.abs(axis.dot(dir))>.98)axis=vector(0,0,1);
      const side=dir.clone().cross(axis).normalize();
      axis=side.clone().cross(dir).normalize();
      for(let j=0;j<=steps;j++){
        const a=tau*j/steps;
        const ribs=sin(a*5+.41*i+seed)+.58*cos(a*3+seed)+.29*sin(a*9-i);
        const r=radii[i]*(1+relief*ribs);
        const next=p.clone().addScaledVector(axis,r*cos(a)).addScaledVector(side,r*sin(a));
        const exposure=brightness*(1+.115*ribs)*(i===0?.67:1);
        let buried=0;
        if(rooted&&i===0){
          // A root collar crosses several slope triangles. Sink every point
          // of its open rim individually, extending the bark UV with it.
          const y=groundAt(next.x,next.z,-1);
          if(Number.isFinite(y)){
            buried=max(0,next.y-y+.123);
            next.y-=buried;
          }
        }
        vertex(b,next,seed+j/steps*max(.32,radii[0]*4.2),seed+(distance-buried)*.66,tone,exposure);
        if(i && j){
          const k=start+j,prev=k-steps-1;
          b.index.push(prev-1,prev,k,k, k-1,prev-1);
        }
      }
    }
  }
  // The little maple just below the talus is within arm's reach of
  // the cliff camera. Turn its sprays into paired leaves on real twigs.
  const autumn=[],willowGroups=[];
  function mapleTip(b,base,tip,shade,draw){
    const axis=tip.clone().sub(base),length=axis.length(),u=axis.clone().normalize();
    const v=u.clone().cross(Math.abs(u.y)<.92?vector(0,1,0):vector(1,0,0)).normalize();
    const w=v.clone().cross(u),phase=draw()*tau;
    function stem(start,end,r){
      const k=b.pos.length/3;
      for(const p of [start,end])for(const side of [-1,1]){
        vertex(b,p.clone().addScaledVector(v,side*r),0,-1,0x874327,.73*shade);
      }
      b.index.push(k,k+1,k+2,k+1,k+3,k+2);
    }
    stem(base,tip,.0024);
    for(let j=0;j<7;j++){
      const f=.27+.224*(j>>1),a=phase+j*PI+(j>>1)*1.26+.46*draw();
      const toward=v.clone().multiplyScalar(cos(a)).addScaledVector(w,sin(a));
      const vein=toward.clone().addScaledVector(u,j===6?2.31:.36+.72*draw());
      vein.y+=.43*draw()-.18;vein.normalize();
      const across=vein.clone().cross(vector(0,1,.13)).normalize();
      const back=vector(0,0,0);
      across.applyAxisAngle(vein,(draw()-.5)*1.27);
      back.crossVectors(vein,across);
      const sz=min(.104,max(.042,length*(.226+.151*draw())));
      const stalk=along(base,tip,f),hub=stalk.clone().addScaledVector(vein,.32*sz);
      stem(stalk,hub,.0011);
      const col=[0xb44512,0xb45019,0xc77215,0xe48314,0xd59025,0xe8af38,0xb32b0e][Math.floor(draw()*7)];
      const light=shade*(.72+.41*draw());
      const centre=b.pos.length/3;
      vertex(b,hub,0,0,0x98441b,light);
      for(let l=-2;l<=2;l++){
        const angle=l*.705,scale=sz*(1-.211*Math.abs(l))*(.94+.101*draw());
        const pitch=draw()*.32-.124;
        const point=(a,r,h)=>hub.clone().addScaledVector(vein,scale*r*cos(angle+a))
          .addScaledVector(across,scale*r*sin(angle+a)).addScaledVector(back,scale*(h+pitch*r));
        const k=b.pos.length/3;
        // Fold the two halves along the midrib. Small teeth break the edge.
        vertex(b,point(0,.64,.061),0,.64,col,light*1.15);
        for(const side of [-1,1]){
          const p=b.pos.length/3;
          for(const [d,r,h,c] of [[.361,.312,.015,.55],[.255,.68,-.038,.81],[.178,.592,-.02,.86],[0,1,-.042,1.12]]){
            vertex(b,point(side*d,r,h),side*r*sin(d),r*cos(d),col,light*c);
          }
          if(side<0)b.index.push(centre,p,k,k,p,p+1,k,p+1,p+2,k,p+2,p+3);
          else b.index.push(centre,k,p,k,p+1,p,k,p+2,p+1,k,p+3,p+2);
        }
      }
    }
  }
  function sprig(b,start,end,azimuth,width,fold,palette,kind,random,level){
    const i=b.pos.length/3;
    const dir=end.clone().sub(start).normalize(),across=vector(cos(azimuth),.19*cos(azimuth*5),sin(azimuth));
    across.addScaledVector(dir,-across.dot(dir)).normalize();
    const col=palette[Math.floor(random()*palette.length)],u=Math.floor(4*random())*.25,v=(3-kind)*.25;
    const mid=along(start,end,.57);mid.y+=fold;
    for(const [n,p] of [start,mid,end].entries()){
      const w=width*(n===1?1:.76);
      for(const side of [-1,1]){
        const pt=p.clone().addScaledVector(across,side*w);
        vertex(b,pt,u+(side===1?.247:.003),v+.002+.123*n,col,(.66+.19*n)*level);
      }
    }
    for(const k of [i,i+2])b.index.push(k,k+1,k+2,k+2,k+1,k+3);
  }
  function rootFan(b,origin,radius,world,rand,tint,thick=false,scoured=false){
    const count=thick?12:6;
    for(let i=0;i<count;i++) {
      const yaw=tau*(i+rand()*.55)/count, reach=radius*(thick?3.8+rand()*3.9:2.7+rand()*2.7);
      const path=[],radii=[];
      // The two old willows by the bridge spread across steep banks.
      // Wrap its buttresses round the slope, sinking the uphill tips early.
      const rings=scoured?16:5;
      for(let j=0;j<=rings;j++){
        const t=j/rings,angle=yaw+.18*sin(5*t+i);
        const run=scoured?reach*t*(.922-.146*max(0,sin(yaw))+.056*sin(3*i+4*t)):reach*t;
        const dx=run*cos(angle),dz=run*sin(angle);
        const h=groundAt(world.x+dx,world.z+dz,-1);
        const y=Number.isFinite(h)?h-world.y:0;
        const fall=scoured?radius*(2.02*pow(1-t,5)+.069-.22*t+.101*sin(11*t+i))-max(0,y)*.81-.224*min(1,max(0,y)*4):
                          radius*(1.78*pow(1-t,5)+.18-t*.27);
        path.push(offset(origin,dx,y+fall,dz));
        radii.push(radius*(.54-.49*t)*(1+.15*sin(i*3+5*t)));
      }
      if(thick&&path.some((p,j)=>window.creekWalk.occupied(p.x,p.z,radii[j]+.065)))continue;
      if(path.some((p,j)=>j && Math.abs(p.y-path[j-1].y)>radius*(j===1?2.9:1.53)))continue;
      limb(b,path,radii,thick?8:5,tint,i*.714,.82);
      if(scoured){
        if(path[7].y>world.y-.08)continue;
        const fork=path[5+i%4],branch=[fork],width=[radius*.253];
        for(let j=1;j<9;j++){
          const t=j/8,a=yaw+(i%2?1:-1)*(.85-.74*t+.21*sin(9*t+i));
          const p=offset(fork,1.37*t*cos(a),0,1.37*t*sin(a));
          p.y=groundAt(p.x,p.z,-1)+.055-.114*t;
          if(!Number.isFinite(p.y)||window.creekWalk.occupied(p.x,p.z,.157))break;
          branch.push(p);width.push(radius*(.211-.198*t));
        }
        if(branch.length>3)limb(b,branch,width,7,0xe1d3c0,i,.84);
      }else if(thick && i%2===0){
        const fork=path[2],toe=offset(path[4],cos(yaw+.9)*radius*1.6,0,sin(yaw+.9)*radius*1.6);
        const h=groundAt(toe.x,toe.z,-1);
        if(Number.isFinite(h)&&!window.creekWalk.occupied(toe.x,toe.z,.103)) {
          toe.y=h-.022;
          limb(b,[fork,along(fork,toe,.53),toe],[radius*.23,radius*.12,.008],6,tint,i);
        }
      }
    }
  }
  function broadleaf(parent,world,height,kind,seed,plaque=false,bank=false){
    const palette=bank&&kind===2?[0xc63713,0xe96818,0xf4931a,0xb83e0d,0xfa9c20]:palettes[kind];
    const rand=randomFrom(seed),wood=batch(),leaf=batch();
    const origin=plaque?vector(0,0,0):world;
    const lobes=kind===2&&!plaque&&!bank&&hypot(world.x-8.55,world.z-36.28)<.5?batch():null;
    const detail=lobes&&randomFrom(seed+1327);
    const species=kind===5?1:kind, birch=species===0;
    const tint=birch?0xf2eee8:[0xeadabb,0xd7d7c6,0xc7b5ab,0xc7c3af][species];
    const girth=height*(.033+rand()*.014)*(birch?.79:1);
    const radius=height*(.26+rand()*.113)*(birch?.83:1)*(plaque?.84:1);
    const lean=rand()*tau,dx=height*(rand()*.08+.024)*cos(lean),dz=height*.062*sin(lean);
    const trunk=t=>{
      const turn=plaque?Math.max(0,t-.27):t;
      return offset(origin,turn*(dx+height*.028*sin(t*7+seed)),height*t,
        turn*(dz+height*.036*sin(t*6+seed*.23)));
    };
    const levels=[-.072,.025,.11,.3,.43,.56,.69,.8,.91];
    limb(wood,levels.map(trunk),[1.29,1.45,1.01,.91,.84,.67,.46,.32,.1].map(v=>girth*v),
      plaque?10:7,tint,rand()*8,1,bank);
    if(plaque||height>3.4)rootFan(wood,origin,girth,world,rand,tint);
    const n=plaque?12+seed%4:10+seed%3;
    for(let j=0;j<n;j++){
      const f=(j+rand()*.42)/n, yaw=lean+j*2.39996+.36*rand();
      const t=.315+f*.534,base=trunk(t);
      const length=(.61+.37*rand())*radius*(.64+.36*sin(f*4.03));
      const dx=cos(yaw)*length,dz=sin(yaw)*length;
      const dy=height*(.115+rand()*.14)*(1-.31*f);
      const elbow=offset(base,dx*.52,dz*.13+.38*dy,dz*.47);
      const tip=offset(base,dx,dy,dz);
      const r=girth*(.41-.21*f);
      limb(wood,[base,elbow,tip],[r,r*.61,.009],5,tint,rand()*7);
      for(let k=0;k<3;k++) {
        const u=yaw+(k-1)*(.9+rand()*.67);
        const d=radius*(.27+.30*rand()),v=height*(.014+.11*rand());
        const joint=along(elbow,tip,k===1?.84:.37+rand()*.28);
        const apex=offset(joint,cos(u)*d,v,sin(u)*d);
        limb(wood,[joint,apex],[r*.44,.004],4,tint,rand()*8);
        const length=radius*(.42+rand()*.28);
        const count=plaque?6:4;
        for(let s=0;s<count;s++){
          const a=s*tau/count+u+rand()*.8;
          const rise=s===0?.88:rand()*1.53-.59;
          const end=offset(apex,cos(a)*length*(1-.36*rise),length*rise,sin(a)*length*(1-.36*rise));
          sprig(leaf,apex,end,a+1.05+.86*rand(),length*(.43+rand()*.18),length*.12,
            palette,species,rand,(.72+.42*f)*(.82+.29*rand()));
          if(lobes)mapleTip(lobes,apex,end,.72+.45*f,detail);
        }
      }
    }
    const title=['白桦','山栎','红枫','山杨','垂柳','金栎'][kind];
    finish(wood,birch?silver:timber,title+' · 根与枝',parent);
    if(lobes){
      const small=finish(leaf,leaves,title+' · 叶簇',grove);
      const matte=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x190c02});
      matte.customProgramCacheKey=()=>'maple-lobe-1';
      matte.onBeforeCompile=shader=>{
        shader.uniforms.gust=wind;
        shader.vertexShader='varying vec2 lobe; uniform float gust;\n'+shader.vertexShader
          .replace('#include <begin_vertex>',`
            #include <begin_vertex>
            lobe=uv;
            float reach=max(0.,uv.y);
            float phase=gust*1.76+dot(position,vec3(2.72,4.12,6.63));
            transformed+=reach*reach*vec3(.005*sin(phase),.007*cos(phase*1.19),.002*sin(phase*1.6));
          `);
        shader.fragmentShader='varying vec2 lobe;\n'+shader.fragmentShader
          .replace('#include <color_fragment>',`
            #include <color_fragment>
            float t=lobe.y, u=abs(lobe.x);
            float width=max(.0001,fwidth(lobe.x));
            float fine=(1.-smoothstep(.019,.064,width))*smoothstep(.0,.08,t);
            float mid=1.-smoothstep(.0,.014-.011*t+width,u);
            float lateral=abs(fract((t-.81*u)*7.2)-.5);
            float branch=1.-smoothstep(.0,.056+width*4.,lateral);
            vec3 gold=vec3(1.13,.558,.105);
            diffuseColor.rgb=mix(diffuseColor.rgb,gold,(.209*mid+.097*branch)*fine);
            totalEmissiveRadiance+=diffuseColor.rgb*(gl_FrontFacing?.051:.104);
          `);
      };
      const full=finish(lobes,matte,'溪谷 · 槭叶',grove);
      autumn.push({small,full,world});
    }else finish(leaf,leaves,title+' · 叶簇',parent);
    forest.shade(world.x,world.z,radius*1.62,.74);
    forest.shade(world.x,world.z,girth*4.9,.96);
  }
  function memorial(tree,index){
    // The numbers, transforms of the tree bases and photo assignments stay
    // stable. All twenty-eight crowns have independently generated scaffolds.
    const kind=[1,0,5,3,2,1,3,1,5,0,1,2,0,5,1,3,1,3,2,1,0,5,1,1,5,3,0,2][index];
    const seed=8231361+index*81341;
    const height=2.81+.72*randomFrom(seed)()+(kind===0?.56:0)+.44*index/28;
    for(const part of tree.children.slice())if(part.name.startsWith('枝叶'))tree.remove(part);
    tree.quaternion.identity();tree.scale.setScalar(1);
    const p=tree.position;
    broadleaf(tree,p,height,kind,seed,true);
    const {box,rod,ball,ring,finish}=kit(tree,'树牌 · 榫边与挂环');
    const wood=[0x7c4429,0x945529,0x6f4028,0x8c5338][index%4],brass=0xd3a158;
    box(wood,0,.68,.148,.494,.866,.072,'wood');
    for(const side of [-1,1]){
      box(wood,side*.233,.68,.188,.021,.843,.04,'wood');
      box(brass,side*.226,.68,.207,.006,.836,.008,'metal');
      box(wood,0,.68+side*.421,.188,.491,.023,.042,'wood');
      for(const h of [.289,1.063])ball(brass,side*.207,h,.201,.009,.009,.007,'metal',6);
    }
    rod(0x81412a,[0,1.118,.037],[0,1.118,.181],.027,.027,'wood');
    ring(brass,0,1.119,.187,.043,.009,'metal','z',10);
    finish();
  }
  const shortWillows=new Set([439,81,569,625]);
  function willow(x,z,height,lean,seed) {
    const base=vector(x,groundAt(x,z,-1),z),r=height*.077;
    if(!Number.isFinite(base.y))return;
    const rand=randomFrom(seed),wood=batch(),crown=batch(),sprays=batch(),tint=0xffeddb;
    const sweep=seed===439?.414:seed===224?.302:.256;
    const trunk=t=>offset(base,lean*height*(sweep*t-.071*sin(t*6.65)),height*t,height*.034*sin(t*5.4));
    const levels=[-.09,0,.042,.09,.16,.22,.28,.33,.39,.46,.53,.66,.74];
    const shaft=levels.map(trunk);
    const girths=[1.36,1.56,1.36,1.16,1,.94,.9,.84,.82,.75,.65,.35,.1].map(x=>r*x);
    limb(wood,shaft,girths,23,tint,seed*.085,1.25,true);
    // Follow the ridges of the old bark around the bend. The taper at each
    // end lets the raised wood sink back into the bole at the roots and fork.
    for(let i=0;i<7;i++){
      const rib=[],width=[];
      for(let j=1;j<shaft.length-1;j++){
        const a=tau*i/7+.78*levels[j]+.13*sin(j*.8+i);
        const slope=shaft[j+1].clone().sub(shaft[j-1]).normalize();
        const radial=vector(cos(a),0,sin(a));
        radial.addScaledVector(slope,-radial.dot(slope)).normalize();
        const taper=sin((j-1)*PI/(shaft.length-3));
        rib.push(shaft[j].clone().addScaledVector(radial,girths[j]*(.65+.27*taper)));
        width.push(girths[j]*(.03+.159*taper));
      }
      limb(wood,rib,width,6,0xf7d6aa,seed*.18+i,1.39);
    }
    if(seed===903){
      // Knots relative to the trunk, surveyed along the crown of the bank stones.
      // Start within the standing fibres. Bury the narrow toes in the joints.
      const roots=[
        [[-0.163,1.409,0.091,0.079],[-0.256,1.209,0.104,0.111],[-0.291,1.054,0.087,0.119],
         [-0.336,0.917,0.074,0.132],[-0.398,0.822,0.053,0.119],[-0.47,0.753,0.037,0.103],
         [-0.519,0.704,0.046,0.088],[-0.558,0.619,0.066,0.078],[-0.578,0.531,0.104,0.067],
         [-0.586,0.434,0.152,0.048],[-0.59,0.318,0.165,0.033],[-0.579,0.236,0.157,0.012]],
        [[0.025,1.294,0.102,0.085],[-0.106,1.157,0.004,0.121],[-0.173,1.04,-0.072,0.118],
         [-0.248,0.899,-0.112,0.117],[-0.315,0.836,-0.143,0.101],[-0.42,0.777,-0.147,0.089],
         [-0.509,0.731,-0.173,0.08],[-0.568,0.716,-0.199,0.071],[-0.599,0.679,-0.224,0.055],
         [-0.611,0.596,-0.224,0.031],[-0.599,0.499,-0.196,0.009]],
        [[-0.123,1.259,0.216,0.101],[-0.19,1.107,0.245,0.105],[-0.216,0.956,0.283,0.114],
         [-0.271,0.838,0.282,0.095],[-0.337,0.749,0.268,0.083],[-0.409,0.664,0.25,0.073],
         [-0.458,0.565,0.252,0.064],[-0.469,0.483,0.28,0.046],[-0.441,0.416,0.29,0.026],
         [-0.407,0.386,0.262,0.009]],
        [[-0.47,0.73,0.042,0.065],[-0.508,0.714,-0.017,0.045],[-0.559,0.681,-0.077,0.033],
         [-0.595,0.613,-0.105,0.032],[-0.599,0.552,-0.109,0.016],[-0.585,0.484,-0.138,0.008]],
        [[-0.513,0.696,0.05,0.056],[-0.49,0.67,0.126,0.042],[-0.489,0.597,0.184,0.035],
         [-0.476,0.492,0.228,0.027],[-0.431,0.404,0.21,0.008]]
      ];
      roots.forEach((knots,i)=>{
        const p=knots.map(([a,h,b])=>offset(base,a,h,b));
        limb(wood,p,knots.map(k=>k[3]),i<3?12:8,tint,seed*.53+i,1.1);
      });
    }
    // In the four narrow pockets, long roots would cross the flagstones.
    // Fan shorter flutes down the trunk and along the shoulder of the lane.
    if(shortWillows.has(seed)){
      const walk=window.creekWalk,near=walk.locate(x,z);
      const [px,,pz]=walk.point(near.side,near.z,0);
      const front=Math.atan2(pz-z,px-x);
      for(const [i,delta] of [-1.39,-.84,-.18,.31,1.064,1.54].entries()){
        const age=.76+.206*sin(i*4.151+seed),width=.291*r*age;
        const phase=sin(seed+i*3.21),angle=front+delta+.1*phase;
        const foot=groundAt(x+1.48*r*cos(angle),z+1.48*r*sin(angle),-1);
        if(!Number.isFinite(foot))continue;
        const collar=trunk(r*(1.42+.47*phase)/height);
        const path=[collar],sizes=[width*.65];
        for(let j=0;j<=12;j++){
          const t=j/12,d=r*(.76+.621*Math.sqrt(t)+.379*t+(.075+.366*delta*delta)*t*t);
          const a=angle+.147*sin(6*t+seed+i)+delta*.24*t;
          const sx=x+d*cos(a),sz=z+d*sin(a),sy=groundAt(sx,sz,-1);
          if(!Number.isFinite(sy)||walk.occupied(sx,sz,.048))break;
          const w=width*(1.22-1.105*Math.pow(t,1.28));
          const rise=(collar.y-foot)*.764*(1-t)*(1-t)+.027;
          const y=sy+rise-.169*t*t;
          if(j>=4&&y>path[path.length-1].y+.056)break;
          path.push(vector(sx,y,sz));sizes.push(w);
        }
        if(path.length<8)continue;
        const toe=path[path.length-1],low=groundAt(toe.x,toe.z,-1);
        toe.y=low-.096;sizes[sizes.length-1]=.009;
        const knee=path[path.length-2];
        knee.y=Math.min(knee.y,low+.011);sizes[sizes.length-2]*=.62;
        for(let j=1;j<path.length-1;j++)path[j].lerp(along(path[j-1],path[j+1],.5),.47);
        if(path.some((p,j)=>walk.occupied(p.x,p.z,1.18*sizes[j])))continue;
        limb(wood,path,sizes,10,tint,seed*.25+i,1.06);
      }
    }
    rootFan(wood,base,r,base,rand,tint,true,seed===117||seed===778);
    // Where the bank falls too quickly for spreading surface roots, run
    // a few shorter roots down its face. Stop at the edge of the footway.
    const grip=randomFrom(seed+1843);
    for(let i=0;i<12;i++){
      const a=(i+.62*grip())*tau/12,turn=(grip()-.5)*.48,taper=.72+.41*grip();
      const toe=offset(base,r*1.55*cos(a),0,r*1.55*sin(a));
      const y=groundAt(toe.x,toe.z,-1);
      if(!Number.isFinite(y)||y>base.y-r)continue;
      // Start inside the bent trunk. Stagger each junction and round
      // the turn over the lip of the slope before the root disappears.
      const root=[],radii=[];
      const collar=trunk(.084+.036*sin(3.72*i+seed));
      const start=offset(collar,.127*r*cos(a),0,.127*r*sin(a));
      for(let j=0;j<=16;j++){
        const t=j/16,dir=a+t*turn+.146*sin(t*7.32+i);
        const reach=r*(.71+1.62*Math.sqrt(t)+.61*t*t);
        const p=offset(base,reach*cos(dir),0,reach*sin(dir));
        const radius=r*taper*(.382-.354*t);
        if(window.creekWalk.occupied(p.x,p.z,radius+.055))break;
        const g=groundAt(p.x,p.z,-1);
        if(!Number.isFinite(g))break;
        p.y=g+radius*(.52-.45*t);
        if(j===0)p.copy(start);
        if(j===1)p.lerp(start,.42);
        if(j===2)p.lerp(start,.082);
        if(j>2&&p.y>root[j-1].y+r*.48)break;
        root.push(p);radii.push(j===0?r*.236:radius);
      }
      if(root.length<4)continue;
      const foot=root[root.length-1];
      foot.y=groundAt(foot.x,foot.z,-1)-.096;
      radii[radii.length-1]=.018;
      for(let pass=0;pass<3;pass++){
        let previous=start;
        for(let k=1;k<root.length-1;k++){
          const p=root[k];
          root[k]=p.clone().lerp(along(previous,root[k+1],.5),.561);
          previous=p;
        }
      }
      limb(wood,root,radii,9,tint,seed*.09+i,.909);
    }
    // Narrow folded blades on the long outer shoots. Use the same stem
    // coordinates and wind weights as the underlying sprays.
    const tips=batch(),bud=randomFrom(6789+seed);
    function willowBlades(start,yaw,length) {
      const stem=[];
      for(let i=start*3;i<=start*3+36;i+=6)
        stem.push(vector(0,0,0).fromArray(sprays.pos,i).lerp(vector(0,0,0).fromArray(sprays.pos,i+3),.5));
      const count=Math.ceil(length*(seed===117?13:11)),tints=[0xaab645,0xbec453,0x94ae38,0x82a032,0xb5b743];
      for(let j=0;j<count;j++){
        const t=(.24+j+.51*bud())/count*.92,i=Math.floor(t*6);
        const joint=along(stem[i],stem[i+1],6*t-i);
        const a=yaw+j*2.72+bud()*.56,dx=cos(a),dz=sin(a);
        const len=(.134+.115*bud())*(1-.26*t),w=len*(.062+.024*bud());
        const reach=.25+.32*bud(),hue=tints[Math.floor(bud()*tints.length)];
        const first=tips.pos.length/3;
        vertex(tips,joint,0,t,hue,.57);
        for(const u of [.34,.69]){
          const run=len*reach*sin(u*1.89),drop=len*(.53*u+.44*u*u);
          const p=offset(joint,dx*run,-drop,dz*run);
          const width=w*(u<.5?1:.77);
          for(const r of [-1,0,1]){
            const q=offset(p,-dz*width*r,r===0?.4*width:0,dx*width*r);
            vertex(tips,q,r,t,hue,(r===0?1.25:r<0?.69:.94)*(.82+.27*t));
          }
        }
        vertex(tips,offset(joint,dx*reach*len*.79,-len,dz*reach*len*.79),0,t,hue,1.18);
        for(let l=first+1;l<=first+2;l++)
          tips.index.push(first,l,l+1,l,l+3,l+1,l+1,l+3,l+4,l+3,first+7,l+4);
      }
    }
    function pendant(tip,yaw,length,width,outer=-1) {
      const phase=rand()*tau, dx=cos(yaw),dz=sin(yaw),u=Math.floor(rand()*4)/4;
      const windward=.035+rand()*.04;
      const k=sprays.pos.length/3, col=palettes[4][Math.floor(rand()*5)];
      const p0=offset(tip,0,0,0);
      const yWater=-2.193-.019*z;
      length=Math.min(length,Math.max(.58,tip.y-yWater-.024-rand()*.15));
      // A high trailing shoot follows the arch above the eastern bend.
      if(seed===1831&&outer<0&&tip.x<45.09&&tip.z<28.86)
        length=min(length,max(.3,tip.y-.06-.23*sin(phase)));
      // Let the branch fall to either side, clear of the reading surface.
      if(seed===218||seed===81){
        const center=Math.abs(tip.x-(45.4-.228*(tip.z-24.3)));
        const open=seed===218?center<4.4:center<3.45;
        if(open&&!(seed===218&&outer>=0&&tip.x>40.23))length=Math.min(length,Math.max(.24,tip.y-yWater-(seed===218?3.96:3.52)-.26*sin(3*phase)));
      }
      const verge=window.creekWalk.locate(tip.x,tip.z);
      if(verge&&window.creekWalk.occupied(tip.x,tip.z,.63)){
        const clearance=tip.y-window.creekWalk.level(verge.z)-2.48;
        if(clearance<.18)return;
        length=Math.min(length,clearance);
      }
      if(window.inCreekReadingBay(tip.x,tip.z,.54))
        length=Math.min(length,Math.max(.16,tip.y-yWater-3.43-.35*windward));
      for(let s=0;s<=6;s++) {
        const t=s/6, bow=length*(.11*sin(t*PI*.9)+windward*t)+(seed===117&&outer>=0?.124*sin(phase)*sin(PI*t*1.84):0);
        const p=offset(p0,dx*bow+.042*sin(phase+8*t)*t,-length*t*(.88+.12*t),dz*bow);
        const angle=yaw+phase+t*.91;
        for(const side of [-1,1]){
          const w=width*(.97-.18*t)*side;
          vertex(sprays,offset(p,w*cos(angle),0,w*sin(angle)),u+(side===1?.248:.002),t,col,.76+.62*t);
        }
        if(s){
          const j=k+s*2;
          sprays.index.push(j-2,j-1,j,j,j-1,j+1);
        }
      }
      if((outer===2||outer===4)&&length>.55)willowBlades(k,yaw,length);
    }
    for(let i=0;i<12;i++){
      const f=i/12,yaw=i*2.4+rand()*.65,arm=height*(.28+rand()*.26)*(1-.29*f);
      const dx=arm*cos(yaw),dz=arm*sin(yaw);
      const start=trunk(.244+f*.46);
      const elbow=offset(start,dx*.49+lean*height*.115,height*(.18+rand()*.13),dz*.43);
      const tip=offset(elbow,dx*.53,height*(.074+rand()*.16),dz*.56);
      const rail=along(start,elbow,.4);rail.y+=height*.048;
      const scale=r*(.47-.18*f);
      limb(wood,[start,rail,elbow,tip],[scale,scale*.83,scale*.46,.026],10,tint,rand()*3);
      for(let j=0;j<7;j++){
        const a=yaw+(j-3)*.571+.15*rand(), reach=height*(.092+.153*rand());
        const begin=along(elbow,tip,.22+.78*rand());
        const end=offset(begin,reach*cos(a),height*(rand()*.144-.065),reach*sin(a));
        const arch=along(begin,end,.6);arch.y+=reach*.178;
        limb(wood,[begin,arch,end],[.051,.026,.008],5,tint,rand());
        for(let v=0;v<5;v++){
          const b=a+v*1.27,span=height*(.092+.073*rand());
          const p=along(arch,end,rand());
          sprig(crown,p,offset(p,span*cos(b),span*(rand()-.56),span*sin(b)),b+1.6,span*.41,.074,palettes[4],3,rand,.87+rand()*.17);
        }
        const speed=.198+.217*rand()+.077*(cos(a)*lean);
        for(let v=0;v<7;v++){
          const place=along(arch,end,v/7+.12*rand());
          const a0=a+v*2.38;
          const length=height*speed*(.51+.84*rand()),width=.096+.092*rand();
          if(seed===117 && place.x>36.6 && place.y-length<1.8) continue;
          if(seed===569 && place.x<54.93) continue;
          if(seed===903 && place.x>54.5) continue;
          if(seed===224 && place.x>49.28) continue;
          pendant(place,a0,length,width);
        }
        if(lean*cos(a)>.3 && j%3===0 && seed!==117 && seed!==224)pendant(end,a,height*.67,.16);
      }
    }
    // The two old willows frame the open reach. Their outer forks arch
    // above the path before the tips spill down over the channel.
    if(seed===218||seed===1831){
      const east=seed===1831,fork=trunk(east?.534:.57);
      const reach=east?vector(44.91,1.51,28.46):vector(40.97,1.66,28.67);
      const arch=along(fork,reach,.38),knee=along(fork,reach,.72);
      arch.y+=.52;knee.y+=.37;arch.z+=.24;knee.z-=.19;
      limb(wood,[fork,arch,knee,reach],[.139,.098,.076,.039],10,tint,seed*.12);
      for(let i=0;i<16;i++){
        const joint=i<8?along(arch,knee,i*.125):along(knee,reach,(i-7)/8);
        const end=offset(joint,lean*(.39+.76*rand()),-.095-.201*rand(),(i%2?.83:-.61)*(.39+.61*rand()));
        // The end of a drooping bough bows under the leaves. Use the
        // very same joints for bark, side shoots and the hanging stems.
        const arc=[],taper=[];
        for(let j=0;j<=8;j++){
          const t=j/8,p=along(joint,end,t);
          p.y+=t*(1.-t)*(.385+.18*sin(i*1.62));
          p.z+=t*(1.-t)*.247*cos(i*2.16);
          arc.push(p);taper.push(.004+.038*(1-t)**1.31);
        }
        limb(wood,arc,taper,6,tint,i*.58);
        for(let j=0;j<5;j++){
          const tip=arc[j+4];
          const low=.322*(tip.z-reach.z)+.255+rand()*.63-.371*Math.abs(tip.x-43.1);
          const length=min(1.97,max(.28,tip.y-max(-.201,low)));
          pendant(tip,i*1.79+j*2.38,length,.079+.091*rand(),j);
        }
      }
    }
    if(seed===117){
      // A low waterside spur frames the first pier, clear of the name board.
      const fork=trunk(.45);
      const shoulder=offset(fork,.74,.68,.9);
      const reach=offset(shoulder,1.21,.36,.64);
      limb(wood,[fork,shoulder,reach],[.138,.084,.028],8,tint,5.2);
      for(let i=0;i<6;i++){
        const joint=along(shoulder,reach,.32+i*.134);
        const tip=offset(joint,.41+.24*rand(),-.13-.24*rand(),.28+.19*sin(i*3));
        limb(wood,[joint,tip],[.044,.009],5,tint,i);
        for(let j=0;j<4;j++){
          const begin=along(joint,tip,.3+j*.223);
          pendant(begin,i+j*2.4,.63+1.53*rand()+.8*(i===3&&j===3),.128+.068*rand());
        }
      }
      // Split the low branch into irregular fans of hanging leaves.
      const arch=[trunk(.132),offset(base,.52,1.176,.175),offset(base,.91,1.439,.33),
        offset(base,1.32,1.654,.46),offset(base,1.66,1.74,.58),
        offset(base,2.02,1.682,.67),offset(base,2.31,1.48,.736)];
      limb(wood,arch,[.197,.164,.127,.106,.088,.062,.021],10,tint,7.23,1.11);
      const lengths=[1.41,.966,2.05,2.31,1.19,1.71,1.95,1.17];
      for(let i=0;i<8;i++){
        const start=arch[2+Math.floor(i/2)];
        const mid=offset(start,.26+.17*rand(),.094+.18*rand(),i%2?.16:-.22);
        const end=offset(mid,.26+.25*rand(),-.26-.13*rand(),i%2?.18:-.36);
        limb(wood,[start,mid,end],[.046,.024,.007],6,tint,i);
        for(let j=0;j<5;j++){
          const begin=along(mid,end,.12+j*.22);
          pendant(begin,i*1.623+j*2.3,lengths[i]*(.53+.65*rand()),.081+.046*rand(),j%2?j:2);
        }
      }
    }
    // Train the low boughs over the steps. Bend all batches about
    // the same collar so that small twigs stay attached, and the roots,
    // brush tips by the water and topmost branches keep their height.
    const rise=seed===569?.724:seed===439?.238:seed===218?.187:seed===903?.124:0;
    if(rise){
      const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
      for(const part of [wood,crown,sprays,tips]){
        const p=part.pos;
        for(let j=1;j<p.length;j+=3){
          const v=p[j]-base.y;
          p[j]+=rise*ease((v-.28)/1.34)*(1-ease((v-2.62)/1.65));
        }
      }
    }
    const group=new T.Group();
    group.name='溪岸垂柳 · '+seed;
    finish(wood,timber,'柳干 · 纵裂老皮',group);
    finish(crown,leaves,'柳冠 · 新梢',group);
    const drapes=finish(sprays,curtains,'垂条 · 细叶',group,false);
    const blades=finish(tips,bladeMat,'柳尖 · 折叶',group,false);
    willowGroups.push({x,z,drapes,blades});
    forest.shade(x,z,height*.59,.78);forest.shade(x,z,r*3,.96);
    grove.add(group);
  }
  const hardwoods=[];
  model.traverse(node=>{
    if(node.isMesh && /^(山杨|秋栎)$/.test(node.userData.plant))hardwoods.push(node);
  });
  hardwoods.forEach((tree,i)=>{
    const origin=tree.getWorldPosition(vector(0,0,0));
    const size=tree.geometry.boundingBox.max.y*tree.getWorldScale(vector(0,0,0)).y;
    const y=groundAt(origin.x,origin.z,-1);
    if(Number.isFinite(y)&&Math.abs(y-origin.y)<.6)origin.y=y;
    broadleaf(model,origin,Math.max(size,1.33),tree.userData.plant==='秋栎'?(i%4?5:2):[0,3,1][i%3],9304+i*781);
    tree.removeFromParent();
  });
  const willowSites=[
    [34.88,63.27,6.17,1,117],[44.69,54.82,5.23,-1,778],
    [36.53,48.28,5.66,1,439],[46.56,37.56,5.7,-1,81],
    [39.09,27.13,4.5,1,218],[56.16,13.37,3.53,-1,569],
    [48.89,9.66,4.87,1,224],[55.65,-9.22,4.63,-1,903],
    [43.14,-17.89,5.46,1,625],[52.73,-20.38,5.25,-1,917]
  ];
  const [eastX,,eastZ]=window.creekWalk.point(1,28.23,2.76);
  willowSites.push([eastX,eastZ,4.85,-1,1831]);
  for(const pose of willowSites){
    const [x,z,h]=pose,s=window.creekWalk.locate(x,z);
    if(pose[4]===218){
      const [a,,b]=window.creekWalk.point(-1,window.creekWalk.willowBench,2.48);
      pose[0]=a;pose[1]=b;
    }else if(pose[4]!==1831&&s&&s.z<56.6&&s.z>-39.8&&s.d<2.9){
      const [a,,b]=window.creekWalk.point(s.side,s.z,2.81+h*.06);
      pose[0]=a;pose[1]=b;
    }
    willow(...pose);
  }
  forest.willowRoots=willowSites.map(([x,z,h,,seed])=>[x,z,h*.135,shortWillows.has(seed)]);
  // Sloping, landward pockets between the writing bays.
  for(const [side,z,d,h,kind] of [
    [-1,33.56,2.21,3.58,2],[-1,40.62,2.78,2.65,1],
    [1,34.76,2.66,3.26,2],
    [1,41.15,2.59,2.6,5],[-1,15.29,2.57,2.8,2],
    [-1,55.842,4.29,2.92,2],[1,-4.872,3.837,2.216,3],
    [1,-40.729,4.071,3.52,2],[1,-29.157,4.23,2.57,1]
  ]){
    const [x,deck,w]=window.creekWalk.point(side,z,d),y=groundAt(x,w,-1);
    if(!Number.isFinite(y)||y<deck-.46||y>deck+3.25)continue;
    broadleaf(model,vector(x,y,w),h,kind,91736+Math.round(z*429),false,true);
  }
  // Mature pines: a tapering fluted trunk, shallow radial roots, and
  // horizontal branches with lifted ends. Only the near tree has cones and
  // needle fascicles large enough to inspect individually.
  const jagged=new T.MeshLambertMaterial({map:maps.shoots,side:T.DoubleSide,
    alphaTest:.15,vertexColors:true,emissive:0x111604});
  jagged.alphaToCoverage=true;
  jagged.customProgramCacheKey=()=> 'pine-shoots';
  jagged.onBeforeCompile=shader=>{
    shader.uniforms.branchClock=wind;
    shader.vertexShader='uniform float branchClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float strength=fract(uv.x*2.);
      transformed.x+=.022*strength*sin(branchClock*1.7+position.z+.9*position.x);
      transformed.y+=.012*strength*cos(branchClock+1.4*position.z+.5*position.y);`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*(gl_FrontFacing?.136:.31);`);
  };
  const needles=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const stands=new T.Group();
  stands.name='古松 · 瘦枝与岩根';
  let macroTree,macroBase;
  // Surface coordinates interpolate the actual triangles of a trunk ring.
  // Keep scales anchored when the centreline leans, narrows or twists.
  function barkSurface(trunk,steps,offset=0){
    const point=(x,y)=>{
      const index=3*(offset+(steps+1)*y+x);
      return vector(trunk.pos[index],trunk.pos[index+1],trunk.pos[index+2]);
    };
    function bark(u,v,height){
      u=(u+steps)%steps;
      const x=Math.floor(u),y=Math.floor(v),a=u-x,b=v-y;
      const p=point(x,y),q=point(x+1,y+1);
      const d=a>b?point(x+1,y):point(x,y+1);
      const edge=d.clone().sub(p),diag=q.sub(p);
      const normal=edge.clone().cross(diag).normalize();
      if(a<b)normal.negate();
      return p.addScaledVector(edge,Math.abs(a-b)).addScaledVector(diag,min(a,b))
        .addScaledVector(normal,height);
    }
    return bark;
  }
  function roughBark(trunk,steps,seed,parent,start=1.6,roots=[]){
    const flakes=batch(),moss=batch(),rand=randomFrom(seed+540);
    const bark=barkSurface(trunk,steps);
    const palette=[0xceab95,0xe4c6af,0xe8d9c3,0xe8b78c,0xcac1b1,0xb09e92];
    for(let j=0;j<steps*2;j++){
      const off=.39*sin(j*.74);
      let v=start+rand()*.46;
      while(v<8.85){
        const u=j*.5+off+.15*sin(v*2.8+j),w=.201+.245*rand();
        const h=.056+rand()*.157;
        const relief=.0045+rand()*.013,skew=.53*rand()-.18;
        const index=flakes.pos.length/3,tone=palette[Math.floor(rand()*palette.length)];
        vertex(flakes,bark(u,v,relief),u*.072,v*.31,tone,1.16+rand()*.33);
        const n=16;
        const points=[];
        for(let i=0;i<n;i++){
          const a=i*tau/n+rand()*.28;
          const r=.54+.56*rand(),t=sin(a)*h*r;
          points.push([u+cos(a)*r*w+t*skew,v+t]);
        }
        for(let rim=0;rim<2;rim++){
          for(let i=0;i<n;i++){
            const [a,b]=points[i];
            const k=rim?1.024:.86,H=rim?-.002:relief*(.37+.57*rand());
            vertex(flakes,bark(u+(a-u)*k,v+(b-v)*k,H),a*.072,b*.31,tone,rim?.36:.83+rand()*.42);
          }
        }
        for(let i=0;i<n;i++){
          const a=index+1+i,b=index+1+(i+1)%n;
          flakes.index.push(index,a,b,a,a+n,b+n,a,b+n,b);
        }
        // Short, branching colonies of lichen follow the wetter fissures.
        if(rand()<.082){
          for(let i=0;i<18;i++){
            const k=moss.pos.length/3,angle=rand()*tau;
            const x=u+cos(angle)*rand()*.49,t=v+sin(angle)*rand()*.062;
            const l=.043+.111*rand(),c=[0x778157,0xa1a880,0x767f50,0xa8b082][i%4];
            vertex(moss,bark(x,t,.014),0,0,c,.58);
            for(let h=0;h<7;h++){
              const r=(.55+.48*rand())*l,a=h*tau/7;
              vertex(moss,bark(x+cos(a)*r,t+sin(a)*r*.16,.011+rand()*.005),0,0,c,.97);
              moss.index.push(k,k+1+h,k+1+(h+1)%7);
            }
          }
        }
        v+=h*1.55+.039;
      }
    }
    // Narrow, overlapping scales taper down the exposed root ridges.
    // Both the lip and the recessed rim follow the triangles of the root.
    for(const first of roots){
      const at=barkSurface(trunk,11,first);
      for(let j=0;j<17;j++)for(let v=.69+.43*rand();v<6.9;v+=.34+.36*rand()){
        const u=j*11/17+.19*sin(v*2+j),p=at(u,v,0);
        if(p.y<groundAt(p.x,p.z,-1)+.012||at(u,v,.01).y<p.y-.001)continue;
        const w=.26+rand()*.26,h=.19+.32*rand(),lift=(.006+.009*rand())*(1-.077*v);
        const ix=flakes.pos.length/3,tone=palette[Math.floor(rand()*palette.length)];
        vertex(flakes,at(u,v,lift),u*.055,v*.13,tone,1.1);
        for(let k=0;k<8;k++){
          const a=k*tau/8+.24*rand(),r=.65+rand()*.52;
          const x=u+w*cos(a)*r,z=v+h*sin(a)*r;
          vertex(flakes,at(x,z,k%2 ? -lift*.36 : .13*lift),x*.055,z*.13,tone,.47+.41*rand());
          flakes.index.push(ix,ix+1+k,ix+1+(k+1)%8);
        }
      }
    }
    finish(flakes,timber,'赤松 · 层叠鳞皮',parent,false);
    finish(moss,needles,'树干 · 枝状地衣',parent,false);
    return bark;
  }
  function pineBrush(pads,a,b,w,twist,tint,exposure=1) {
    const dir=b.clone().sub(a).normalize(),across=vector(0,1,0).cross(dir).normalize();
    across.applyAxisAngle(dir,twist);
    const start=pads.pos.length/3,mid=along(a,b,.52);
    const tile=(start/6+Math.floor(Math.abs(a.y*41)))%4;
    const u=.5*(tile%2),v=.5*Math.floor(tile/2);
    mid.y-=w*.16;
    for(const [j,p] of [a,mid,b].entries())for(const k of [-1,1]){
      const q=p.clone().addScaledVector(across,(j===1?w:w*.76)*k);
      vertex(pads,q,u+.004+j*.246,v+(k===1?.496:.004),tint,exposure*(.76+.38*j));
    }
    for(const k of [start,start+2])pads.index.push(k,k+1,k+2,k+2,k+1,k+3);
  }

  // A wind-shaped spine carries a few widely separated pads. It grows straight
  // out of a crevice before turning up. Branch tips, dry stubs and root trails
  // are attached at the same world-space knots used by the bark rings.
  const gatePines=[],highPines=[],summitBark=new T.Group(),stairBark=new T.Group();
  summitBark.name='峰顶松 · 鳞皮与地衣';
  function rockSurface(mesh,minY=46,minZ=.2,maxZ=6.4){
    // The summit and the outcrop by the gate are built after the terrain
    // grid. Index only faces around the pine roots, including steep lips.
    mesh.updateWorldMatrix(true,false);
    const ps=mesh.geometry.attributes.position,ix=mesh.geometry.index;
    const bins=new Map(),p=vector(0,0,0),a=vector(0,0,0),b=vector(0,0,0);
    const at=(v,k)=>v.fromBufferAttribute(ps,ix?ix.getX(k):k).applyMatrix4(mesh.matrixWorld);
    const key=(x,z)=>Math.floor(x)*1024+Math.floor(z);
    for(let i=0;i<(ix?ix.count:ps.count);i+=3){
      at(p,i);at(a,i+1);at(b,i+2);
      if(max(p.y,a.y,b.y)<minY||max(p.z,a.z,b.z)<minZ||min(p.z,a.z,b.z)>maxZ)continue;
      const x0=Math.floor(min(p.x,a.x,b.x)),x1=Math.floor(max(p.x,a.x,b.x));
      const z0=Math.floor(min(p.z,a.z,b.z)),z1=Math.floor(max(p.z,a.z,b.z));
      a.sub(p);b.sub(p);
      const det=a.x*b.z-a.z*b.x;
      if(Math.abs(det)<1.e-6)continue;
      const face=[p.x,p.y,p.z,a.x,a.y,a.z,b.x,b.y,b.z,1/det];
      for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
        const k=key(x,z);
        if(!bins.has(k))bins.set(k,[]);
        bins.get(k).push(face);
      }
    }
    return (x,z)=>{
      let top=-Infinity;
      for(const f of bins.get(key(x,z))||[]){
        const dx=x-f[0],dz=z-f[2];
        const u=(dx*f[8]-dz*f[6])*f[9],v=(dz*f[3]-dx*f[5])*f[9];
        if(u>=-.0001&&v>=-.0001&&u+v<=1.0001)top=max(top,f[1]+u*f[4]+v*f[7]);
      }
      return top;
    };
  }
  // Find the collar where the sloping trunk actually leaves the rock.
  // A root follows the chipped surface only up to its first deep fissure.
  function anchorGate(mesh){
    const surface=rockSurface(mesh,.46,35.47,41.87),roots=batch();
    // Project the actual root runs onto the two small supporting rocks.
    // Red records contact, green the wider soil pocket between forks.
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    canvas.width=192;canvas.height=768;
    ctx.fillStyle='black';ctx.fillRect(0,0,192,768);
    ctx.setTransform(120,0,0,120,-10.15*120,-35.36*120);
    ctx.lineCap=ctx.lineJoin='round';
    ctx.globalCompositeOperation='lighten';
    function trace(p,w){
      for(let i=1;i<p.length;i++){
        const a=p[i-1],b=p[i],r=(w[i-1]+w[i])*.5;
        ctx.beginPath();ctx.moveTo(a.x,a.z);ctx.lineTo(b.x,b.z);
        for(const [scale,tone] of [[6.3,'#005000'],[4.1,'#47bb00'],[2.9,'#a9ef00'],[1.89,'#ffff00']]){
          ctx.lineWidth=r*scale+.009;ctx.strokeStyle=tone;ctx.stroke();
        }
      }
    }
    for(const {path,widths,seed} of gatePines){
      const small=seed===7131,rand=randomFrom(seed+45);
      let j=1;
      while(j<path.length&&path[j].y<surface(path[j].x,path[j].z))j++;
      if(j>=path.length)continue;
      let a=0,b=1;
      for(let k=0;k<10;k++){
        const t=(a+b)*.5,p=along(path[j-1],path[j],t);
        if(p.y>surface(p.x,p.z))b=t;else a=t;
      }
      const centre=along(path[j-1],path[j],a);
      const r=widths[j-1]*(1-a)+widths[j]*a;
      const dir=path[j].clone().sub(path[j-1]).normalize();
      const runs=small ? [[3.17,5.52],[3.98,6.33],[4.83,5.43],[.29,4.17],[2.56,3.46]] :
        [[.77,2.57,false],[1.72,3.54,false],[2.53,4.09],[3.38,5.18,false],[4.07,3.52],[5.34,4.24]];
      for(const [angle,length,branch=true] of runs){
        const base=centre.clone().addScaledVector(dir,r*(1.23+.69*rand()));
        const age=.86+.28*rand(),twist=.99*(rand()-.5),p=[base],w=[r*.435];
        for(let i=0;i<=15;i++){
          const t=i/15,yaw=angle+twist*t+.073*sin(angle+7*t);
          const d=r*(.69+(length-.69)*t),u=centre.x+d*cos(yaw),v=centre.z+d*sin(yaw);
          const h=surface(u,v),last=p[p.length-1];
          if(!Number.isFinite(h)||h-centre.y>r*1.14||i>1&&Math.abs(last.y-h)>r*.83)break;
          const thick=r*age*(.025+.365*pow(1-t,1.43))*(1+.153*sin(12*t+angle));
          const rise=thick*(.033+.34*cos(angle+11*t))+r*(.586*pow(1-t,10)+.046*sin(11*t+angle)*(1-t)-.084*t*t);
          // End each root at the first split to avoid a detached strip
          // beyond the step. The last open ring lies inside the stone.
          if(i>2){
            const mid=surface((u+last.x)*.5,(v+last.z)*.5);
            if(Math.abs(mid-(last.y+h)*.5)>r*.305||h-last.y>r*.38||rise<-.74*thick)break;
          }
          p.push(vector(u,h+rise,v));w.push(thick);
        }
        if(p.length<6)continue;
        const toe=p[p.length-1];
        toe.y=surface(toe.x,toe.z)-1.62*w[w.length-1]-.029;
        trace(p,w);
        limb(roots,p,w,11,0xc8b598,angle,.861);
        if(!branch||p.length<11)continue;
        const fork=p[6],shoot=[fork],sizes=[w[6]*.68];
        for(let i=1;i<=7;i++){
          const u=angle+(twist>0?-.65:.8)+.19*sin(i*.85);
          const x=fork.x+r*i*.28*cos(u),z=fork.z+r*i*.28*sin(u),y=surface(x,z);
          if(!Number.isFinite(y)||Math.abs(y-shoot[i-1].y)>r*.53)break;
          shoot.push(vector(x,y+r*.009,z));sizes.push(sizes[0]*(1-i*.127));
        }
        if(shoot.length>4){
          shoot[shoot.length-1].y-=r*.256;
          trace(shoot,sizes);
          limb(roots,shoot,sizes,7,0xc4b294,angle*2.59,.75);
        }
      }
    }
    finish(roots,timber,'崖脚松 · 盘根',stands,true);
    const map=new T.CanvasTexture(canvas);
    map.flipY=false;map.name='崖脚松 · 石缝积土';
    mesh.material.pineShade=map;
    gatePines.length=0;
  }
  function anchorSummit(mesh){
    const surface=rockSurface(mesh),roots=batch();
    for(const {path,widths,seed} of highPines){
      const base=path[1],height=surface(base.x,base.z);
      if(!Number.isFinite(height)||Math.abs(height-base.y)>widths[1]*1.47)continue;
      const rand=randomFrom(seed+713),r=widths[1],count=r>.4?9:5;
      for(let i=0;i<count;i++){
        const a=tau*(i+.73*rand())/count,twist=.83*(rand()-.5);
        const start=along(base,path[2],.59+.36*rand());
        const run=r*(1.43+1.89*rand()),age=.43+.68*rand();
        const p=[start],w=[.34*r*age];
        for(let j=1;j<=11;j++){
          const t=j/11,yaw=a+t*twist+.084*sin(6.24*t+i),d=run*(.17+.83*t);
          const x=base.x+d*cos(yaw),z=base.z+d*sin(yaw),h=surface(x,z);
          if(!Number.isFinite(h)||Math.abs(h-height)>r*1.84)break;
          if(j>2&&(h-p[j-1].y>r*.32||p[j-1].y-h>r*(j<5?.65:.42)))break;
          const swelling=r*(.56*pow(1.-t,3)+.064*sin(9*t+i)-.047-.081*t*t);
          p.push(vector(x,h+swelling,z));w.push(age*r*(.33-.301*t)*(.87+.18*rand()));
        }
        // Stop at the first stone lip. A submerged tip carried across
        // two separate slabs would poke out a second time on the cliff.
        for(let j=5;j<p.length;j++){
          const drop=p[j-1].y-p[j].y;
          if(drop>r*.22||p[j].y+w[j]<surface(p[j].x,p[j].z)){
            p.length=w.length=j;break;
          }
        }
        if(p.length<6)continue;
        const toe=p[p.length-1];toe.y=surface(toe.x,toe.z)-w[w.length-1]-.025;
        limb(roots,p,w,10,0xb6a18c,i*2.41,.91);
        if(i%3===1||p.length<9)continue;
        const fork=p[4],b=offset(fork,r*.86*cos(a+.55),0,r*.86*sin(a+.55));
        const tip=offset(b,r*.75*cos(a+.79),0,r*.75*sin(a+.79));
        b.y=surface(b.x,b.z)+r*.025;tip.y=surface(tip.x,tip.z)-.042;
        if(Math.abs(fork.y-b.y)<r*.29&&Math.abs(tip.y-b.y)<r*.29)
          limb(roots,[fork,b,tip],[r*.107,r*.067,.008],7,0xbda689,a,.82);
      }
    }
    finish(roots,timber,'石隙盘根',stands,true);
    highPines.length=0;
  }
  function cragPine(points,widths,arms,seed,compact=false,roots){
    const rand=randomFrom(seed),path=points.map(p=>vector(...p));
    const trunk=batch(),pads=batch(),tree=new T.Group();
    tree.name='岩隙松 · '+seed;
    const timberTone=0xc2b6a4;
    limb(trunk,path,widths,19,timberTone,seed*.71,1.19);
    if(!compact&&path[0].y>46&&path[0].z>0){
      highPines.push({path,widths,seed});
      if(widths[0]>.4){
        roughBark(trunk,19,seed,summitBark,1.02);
        tree.add(summitBark);
      }
    }
    const rootRings=roots?.(trunk);
    if(seed===4217)rootFan(trunk,path[1],widths[1],path[1],randomFrom(seed+358),timberTone);
    if(seed===1631||seed===7131)gatePines.push({path,widths,seed});
    const stairPine=seed===3507;
    if(stairPine){
      roughBark(trunk,19,seed,stairBark,.93,rootRings);
      tree.add(stairBark);
    }
    const windswept=!compact&&(path[0].y>46||stairPine);
    const tuft=randomFrom(seed+819),tips=batch(),light=randomFrom(seed+7136);
    // Sparse shoots break up the horizontal lines of an old, wind-pruned limb.
    function shoots(a,b,heading,size){
      for(let i=0;i<5;i++){
        const base=along(a,b,.14+(i+.51*tuft())*.158);
        const azimuth=heading+(i%2?1:-1)*(.56+.83*tuft());
        const length=size*(.19+.35*tuft());
        const end=offset(base,cos(azimuth)*length,.11*size+.29*length,sin(azimuth)*length);
        const hinge=along(base,end,.68);hinge.y-=.095*size;
        limb(trunk,[base,hinge,end],[.023*size,.013*size,.003],5,0xd9ae7f,i+.44,1.17);
        for(let j=0;j<6;j++){
          const a=azimuth+(tuft()-.5)*3.43,s=size*(.16+.31*tuft());
          const tip=offset(end,cos(a)*s,s*(.27+.48*tuft()),sin(a)*s);
          pineBrush(pads,end,tip,s*(.28+.29*tuft()),j*1.71,0xe4eca9,1.33);
        }
      }
    }
    // At the bright outer edge, the last bundles separate from the atlas.
    function fascicles(base,tip){
      const dir=tip.clone().sub(base).normalize(),u=vector(0,1,0).cross(dir).normalize();
      const v=dir.clone().cross(u),color=[0x727634,0xa2a74c,0xc0ad4d,0xafb858,0x869d3e];
      for(let j=0;j<19;j++){
        const a=j*2.4+light()*.85,r=.034+.078*light();
        const f=along(base,tip,.84+light()*.105);
        const e=offset(f,0,.014,0).addScaledVector(dir,.037+.077*light())
          .addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a));
        const tint=color[Math.floor(light()*color.length)],k=tips.pos.length/3;
        vertex(tips,f,0,0,tint,.4);
        vertex(tips,f.clone().addScaledVector(u,.005*cos(a)).addScaledVector(v,.005*sin(a)),0,0,tint,.9);
        vertex(tips,e,0,0,tint,1.76);tips.index.push(k,k+1,k+2);
      }
    }
    function crown(p,dir,size,brightness){
      for(let j=0;j<(compact?6:10);j++){
        const yaw=dir+(j===0?0:4.67*(rand()-.5));
        const span=size*(.17+rand()*.56);
        const tip=offset(p,cos(yaw)*span,span*(.18+.43*rand()),sin(yaw)*span);
        const knee=along(p,tip,.58);
        knee.y-=span*.18;
        limb(trunk,[p,knee,tip],[.023*size,.017*size,.006*size],5,0xd1a073,seed+j);
        for(let n=0;n<(compact?6:8);n++){
          const a=yaw+(rand()-.5)*3.8,r=(.31+.42*rand())*size;
          const start=along(knee,tip,.12+.88*rand());
          const end=offset(start,cos(a)*r,(.08+.46*rand())*r,sin(a)*r);
          const col=[0xdcdfbb,0xecf7b2,0xdbeab5,0xd6e9d2,0xf3e9b3][Math.floor(5*rand())];
          pineBrush(pads,start,end,r*(.31+.19*rand())*(compact?1.28:1),
              (n%2?1.21:.11)+rand()*.72-.31,col,brightness*(compact?1.32:windswept?1.19:1));
          if(windswept&&(stairPine?r>.41:widths[0]>.4&&r>.46)&&n%2===0)fascicles(start,end);
        }
      }
    }
    for(const [i,x,y,z,size] of arms){
      const p=path[i],end=vector(x,y,z),r=widths[i],dir=Math.atan2(z-p.z,x-p.x);
      const a=along(p,end,.32),b=along(p,end,.69);
      const off=(rand()-.5)*.34;
      a.y-=.065;a.x+=sin(dir)*off;a.z-=cos(dir)*off;
      b.y-=.21*size;b.x-=sin(dir)*off;b.z+=cos(dir)*off;
      if(windswept&&size>.1){
        const left=along(p,a,.49),center=along(a,b,.47),right=along(b,end,.52);
        left.y+=.096*size;center.y+=.047*size;right.y-=.054*size;
        limb(trunk,[p,left,a,center,b,right,end],[r*.57,r*.446,r*.41,r*.34,r*.256,r*.14,r*.056],11,0xc9b4a1,rand()*6);
      }else limb(trunk,[p,a,b,end],[r*.55,r*.424,r*.256,r*.058],9,0xc4b7a3,rand()*6);
      if(size<.1)continue;
      if(windswept)shoots(a,b,dir,size);
      crown(end,dir,size,.83+.23*rand());
      const side=dir+(rand()>.5?1:-1)*1.18;
      const fork=offset(b,size*.6*cos(side),.11*size,size*.6*sin(side));
      limb(trunk,[b,fork],[r*.168,r*.055],6,timberTone,rand()*12);
      crown(fork,side,size*.56,.89);
    }
    for(let j=2;j<path.length-1;j++){
      const base=path[j],a=rand()*tau,r=widths[j];
      const scar=offset(base,r*1.4*cos(a),r*.69,r*1.4*sin(a));
      const end=offset(scar,r*.35*cos(a+.23),r*.74,r*.35*sin(a+.23));
      limb(trunk,[base,scar,end],[r*.48,r*.22,r*.128],7,0xaf8f73,rand()*tau);
    }
    if(tips.index.length)finish(tips,needles,'向阳针束',stairPine?stairBark:summitBark,false);
    finish(trunk,timber,'倚壁盘枝',tree,true);
    finish(pads,jagged,'层枝针叶',tree,true);
    if(!compact)stands.add(tree);
    return tree;
  }
  cragPine([
    // Turn over the walking lane only after the trunk clears the stair noses.
    [7.49,31.26,10.64],[7.66,32.083,10.82],[7.785,32.747,11.054],
    [7.78,33.361,11.102],[7.803,33.98,11.306],[8.053,34.402,11.65],
    [8.35,34.539,12.087],[8.74,34.587,12.366],[9.06,34.657,12.70],
    [9.25,34.787,13.01],[9.31,34.94,13.31]
  ],[.34,.32,.245,.208,.183,.151,.122,.081,.061,.046,.028],[
    [3,7.631,33.726,11.416,0],[4,8.051,34.933,10.536,.84],
    [5,8.72,35.273,11.32,.67],[6,9.425,35.315,11.958,.82],
    [7,8.37,35.025,12.94,.63],[8,9.91,34.863,12.88,.51],
    [9,9.21,35.36,13.14,.58],[10,9.41,35.153,13.82,.71]
  ],3507,false,wood=>{
    // The low roots descend over separate stones inside the bend.
    const rings=[];
    for(const [i,[r,...course]] of [
      [0.085,[7.775,32.652,11.038],[7.818,32.513,11.142],[7.901,32.367,11.216],[7.93,32.217,11.244],[7.947,32.114,11.305],[7.974,32.009,11.397],[7.966,31.923,11.447],[7.929,31.824,11.465],[7.841,31.759,11.488]],
      [0.117,[7.713,32.703,11.1],[7.686,32.548,11.169],[7.698,32.405,11.251],[7.707,32.278,11.344],[7.657,32.256,11.42],[7.583,32.169,11.464],[7.554,31.943,11.525],[7.452,31.909,11.564],[7.396,31.876,11.619],[7.399,31.74,11.701]],
      [0.084,[7.714,32.386,11.076],[7.599,32.317,11.173],[7.553,32.224,11.197],[7.469,32.131,11.193],[7.394,32.093,11.26],[7.346,32.104,11.309],[7.326,32.018,11.409],[7.352,31.938,11.469],[7.315,31.795,11.503],[7.201,31.707,11.525]],
      [0.104,[7.798,32.74,10.978],[7.879,32.544,11.032],[7.97,32.471,11.047],[8.053,32.381,11.099],[8.114,32.335,11.06],[8.18,32.311,10.967],[8.256,32.224,10.958],[8.304,32.109,10.986],[8.296,31.984,10.942]],
      [0.082,[7.64,32.574,11.037],[7.53,32.309,11.061],[7.435,32.246,11.088],[7.36,32.247,11.033],[7.269,32.231,11.079],[7.207,32.212,11.097],[7.151,32.118,11.15],[7.121,32.067,11.138]],
      [0.073,[7.815,32.65,10.935],[7.932,32.512,10.942],[8.018,32.409,10.875],[8.123,32.348,10.795],[8.162,32.409,10.739],[8.192,32.483,10.716],[8.238,32.524,10.654],[8.32,32.487,10.578],[8.374,32.348,10.563]],
      [0.029,[7.636,32.246,11.42],[7.706,32.221,11.464],[7.752,32.211,11.487],[7.759,32.082,11.516],[7.746,31.945,11.51]],
      [0.028,[7.35,31.938,11.46],[7.433,31.913,11.482],[7.426,31.931,11.55],[7.366,31.906,11.581],[7.345,31.819,11.623]]
    ].entries()){
      const path=course.map(p=>vector(...p));
      const radii=path.map((_,j)=>.006+r*pow(1-j/path.length,1.32));
      if(path.length>8)rings.push(wood.pos.length/3);
      limb(wood,path,radii,11,0xa39888,82+i,.917);
    }
    return rings;
  });
  cragPine([
    [-7.67,53.14,2.28],[-7.71,53.86,2.36],[-7.84,54.44,2.55],
    [-8.19,54.94,2.69],[-8.37,55.56,2.94],[-8.34,56.23,3.16],
    [-8.61,56.85,3.23],[-8.83,57.51,3.06],[-8.73,58.05,2.92],
    [-8.43,58.61,2.73],[-7.89,58.99,2.61],[-7.28,59.32,2.54]
  ],[.55,.487,.379,.341,.294,.258,.211,.173,.153,.123,.093,.032],[
    [3,-9.24,55.12,2.81,.82],[4,-7.96,55.9,2.53,0],
    [5,-6.26,56.24,2.79,.84],[6,-9.25,57.19,1.81,1.08],
    [7,-10.16,57.63,3.48,1.23],[8,-8.74,58.96,4.03,1.01],
    [9,-6.91,58.51,2.63,1.13],[10,-7.49,59.25,1.65,1.04],
    [11,-6.41,59.68,2.85,1.12],[11,-7.34,60.27,2.18,1.38]
  ],5772);
  cragPine([
    [-4.38,47.42,5.14],[-4.27,48.02,5.06],[-4.32,48.51,5.14],
    [-4.65,48.93,5.01],[-4.93,49.34,4.98],[-5.22,49.49,5.12],[-5.66,49.71,5.26]
  ],[.19,.135,.104,.087,.062,.038,.016],[
    [2,-5.07,48.56,5.37,.48],[3,-4.12,49.2,4.79,.48],
    [4,-5.39,49.57,4.62,.43],[5,-5.34,50.05,4.72,.52],[6,-6.05,49.93,5.44,.55]
  ],12008);
  cragPine([
    [-4.93,51.62,-1.53],[-4.86,52.08,-1.55],[-4.945,52.39,-1.51],
    [-5.09,52.62,-1.47],[-4.994,52.87,-1.58],[-4.58,53.08,-1.57],
    [-4.369,53.361,-1.5],[-4.17,53.499,-1.481],[-3.85,53.62,-1.65]
  ],[.226,.174,.141,.128,.102,.084,.071,.044,.026],[
    [2,-4.23,52.59,-1.32,.23],[3,-5.93,52.83,-1.07,.485],
    [4,-4.66,53.12,-2.23,.346],[5,-3.33,53.021,-1.81,.49],
    [6,-5.59,53.62,-1.29,.631],[7,-4.46,53.763,-1.46,.521],
    [8,-3.72,53.772,-1.63,.586],[6,-4.83,53.39,-.77,.43]
  ],423);
  // Pied pines follow the two newly exposed shelves below the summit.
  cragPine([
    [-10.62,48.43,3.12],[-10.79,48.97,3.13],[-10.81,49.26,3.08],
    [-11.04,49.52,3.01],[-11.35,49.71,3.14],[-11.79,49.74,3.06],
    [-12.06,49.94,3.1],[-12.44,50.09,3.23],[-12.78,50.06,3.33]
  ],[.23,.178,.161,.135,.108,.08,.065,.033,.017],[
    [2,-11.73,49.58,4.11,.52],[3,-11.97,49.85,2.28,.41],
    [4,-10.81,50.18,3.63,.54],[5,-11.82,50.41,2.92,.53],
    [6,-12.62,50.25,3.92,.53],[7,-12.57,50.65,3.22,.5],
    [8,-13.39,50.3,3.16,.63]
  ],14677);
  cragPine([
    [5.15,47.45,2.52],[5.21,47.96,2.51],[5.49,48.19,2.58],
    [5.81,48.34,2.82],[6.05,48.62,3.01],[6.11,48.95,3.19],
    [6.45,49.07,3.31],[6.83,49.17,3.45]
  ],[.161,.14,.105,.1,.074,.054,.033,.018],[
    [2,5.45,48.21,3.34,.381],[3,6.31,48.49,2.26,.53],
    [4,6.88,48.71,3.04,.53],[4,5.49,48.82,3.25,.57],
    [5,6.22,49.29,3.07,.47],[6,6.37,49.61,3.32,.47],[7,7.25,49.36,3.39,.49]
  ],16533);
  // Two small pines take root on the exposed western shoulder at the gate.
  cragPine([
    [10.92,.575,36.577],[10.95,.997,36.543],[11.056,1.288,36.491],
    [11.162,1.566,36.547],[11.134,1.782,36.661],[10.981,1.884,36.753],
    [10.816,2.031,36.71],[10.752,2.17,36.78]
  ],[.184,.151,.118,.087,.068,.057,.038,.022],[
    [2,11.37,1.39,36.51,0],[3,10.879,1.739,36.863,.274],
    [4,11.383,1.89,36.315,.418],[5,11.086,2.127,36.321,.261],
    [6,10.36,2.03,36.801,.46],[7,10.735,2.311,36.677,.433]
  ],1631);
  cragPine([
    [10.993,.773,40.665],[10.994,1.157,40.684],[10.986,1.398,40.756],
    [10.888,1.626,40.732],[10.683,1.873,40.796],
    [10.72,2.09,40.798],[10.62,2.262,40.779]
  ],[.116,.086,.067,.049,.037,.025,.013],[
    [2,11.051,1.487,40.4,.184],[3,10.661,1.71,40.917,.277],
    [4,10.366,1.976,40.826,.26],[5,10.922,2.148,40.719,.227],
    [6,10.489,2.311,40.72,.32]
  ],7131);
  // This low pine grows out of the shoulder above the ink-plum panel.
  // Its first fork reaches along the slope; the top turns into the sun.
  const pineBank=groundAt(50.47,31.37,-1);
  if(Number.isFinite(pineBank)){
    const p=(x,y,z)=>[x,pineBank+y,z];
    cragPine([
      p(50.47,-.29,31.37),p(50.41,.001,31.36),p(50.21,.16,31.37),
      p(50.09,.39,31.52),p(49.83,.52,31.64),p(49.57,.62,31.91),
      p(49.42,.83,32.02),p(49.451,1.109,32.13),p(49.56,1.21,32.19),
      p(49.475,1.38,32.35),p(49.32,1.56,32.58)
    ],[.215,.196,.16,.131,.109,.091,.078,.061,.04,.03,.017],[
      [2,...p(50.277,.407,31.04),0],[3,...p(49.75,.494,30.52),.582],
      [4,...p(49.198,.699,31.34),.555],[5,...p(49.89,1.025,32.81),.637],
      [6,...p(48.85,.945,32.461),.489],[7,...p(49.195,1.354,31.42),.524],
      [8,...p(49.897,1.48,32.516),.591],[9,...p(49.374,1.619,33.02),.47],
      [10,...p(49.049,1.759,32.49),.614]
    ],7392);
  }
  // The exposed upper bend holds one narrow, split pine. The lower
  // boughs run along the bank; only the high, windward sprays cross it.
  const shelf=groundAt(56.165,-35.706,-1);
  if(Number.isFinite(shelf)){
    const p=(x,y,z)=>[56.165+x,shelf+y,-35.706+z];
    cragPine([
      p(0,-.41,0),p(-.063,.003,-.03),p(-.102,.276,-.096),
      p(-.268,.495,-.026),p(-.524,.751,.096),p(-.667,1.093,.107),
      p(-.949,1.374,.293),p(-1.256,1.506,.537),p(-1.445,1.721,.717),
      p(-1.532,2.057,.721),p(-1.709,2.224,.623),p(-2.055,2.51,.618)
    ],[.283,.259,.232,.189,.168,.142,.117,.101,.084,.064,.046,.023],[
      [2,...p(-.349,.519,-.304),0],[4,...p(-1.231,1.127,-.721),.639],
      [5,...p(-.764,1.416,1.498),.952],[5,...p(.081,1.32,.679),.556],
      [6,...p(-1.809,1.489,-.477),.912],[7,...p(-1.955,1.704,1.441),.769],
      [8,...p(-.704,2.147,.41),.893],[9,...p(-2.821,2.17,1.335),.971],
      [10,...p(-2.043,2.383,-.558),.717],[11,...p(-1.997,2.708,.594),1.08]
    ],4217);
  }

  // A joint in the sheer west bank holds an old, low-spreading pine.
  // Its first elbow pushes out of the cliff above head height, and its
  // long arm follows the stone walk downstream towards the bridge.
  {
    const p=(run,out,y)=>[43.4+.486*run+.874*out,y,-7.835+.874*run-.486*out];
    const tree=cragPine([
      p(0,-.342,1.02),p(.031,-.072,1.198),p(-.012,.252,1.262),p(.041,.489,1.307),
      p(.112,.765,1.462),p(.182,.942,1.678),p(.437,1.108,1.819),
      p(.706,1.194,2.051),p(.996,1.303,2.117),p(1.24,1.448,2.308),
      p(1.328,1.501,2.583),p(1.517,1.544,2.832),p(1.891,1.698,3.017)
    ],[.251,.233,.19,.177,.154,.133,.11,.097,.079,.064,.052,.041,.014],[
      [3,...p(-.352,.682,1.57),0],[5,...p(-1.129,1.095,1.654),.823],
      [5,...p(.544,1.86,1.903),.73],[6,...p(-.495,1.861,2.246),.932],
      [7,...p(1.611,.814,2.088),.777],[8,...p(1.442,2.53,2.282),.792],
      [9,...p(2.577,1.68,2.419),.744],[10,...p(.683,1.214,2.622),.671],
      [11,...p(1.494,2.013,2.916),.668],[12,...p(1.973,1.649,3.055),.865]
    ],5413);
    const roots=batch();
    // The split runs under the elbow; the right-hand foot curls over its edge.
    for(const [i,points] of [
      [[.168,.398,1.354],[.226,.365,1.147],[.283,.363,1.005],[.374,.46,.836],[.402,.55,.726],[.451,.588,.568],[.412,.628,.361],[.448,.604,.296]],
      [[.211,.49,1.313],[.169,.347,1.136],[.116,.369,1.026],[.034,.406,.931],[-.068,.493,.849],[-.148,.549,.863],[-.186,.618,.847],[-.242,.702,.69],[-.227,.714,.609],[-.248,.691,.505]],
      [[.004,.364,1.291],[-.113,.342,1.248],[-.255,.374,1.172],[-.354,.429,1.13],[-.479,.436,1.069],[-.561,.503,.875],[-.665,.551,.693],[-.721,.568,.606],[-.772,.531,.414]],
      [[-.018,.202,1.299],[-.189,.128,1.271],[-.271,.15,1.266],[-.409,.199,1.207],[-.534,.142,1.203],[-.608,.067,1.234],[-.647,.034,1.109]],
      [[.041,.161,1.249],[.236,.129,1.154],[.356,.177,1.077],[.492,.202,1.082],[.643,.294,1.056],[.784,.357,.955],[.886,.382,.772]],
      [[.291,.379,1.035],[.388,.362,1.02],[.481,.411,.924],[.564,.497,.817],[.599,.483,.716]]
    ].entries()){
      const r=i===5?.036:.102-.011*i;
      const path=points.map(q=>vector(...p(...q)));
      limb(roots,path,path.map((_,j)=>r*pow(1-j/path.length,1.36)+.006),8,0xc0a381,71+i,.96);
    }
    finish(roots,timber,'溪松 · 临崖盘根',tree,true);
  }
  // A young pine on the sunlit shelf above the amber maple.
  {
    const x=46.828,z=45.491,y=-1.183;
    const p=(run,out,h)=>[x+.577*run-.817*out,y+h,z-.817*run-.577*out];
    cragPine([
      p(0,0,-.486),p(.031,.059,-.012),p(.065,.299,.208),p(.257,.479,.327),
      p(.513,.568,.522),p(.661,.711,.814),p(.84,.715,1.053),p(1.16,.789,1.168),
      p(1.486,.852,1.235),p(1.596,.935,1.428),p(1.633,.907,1.661),p(1.774,.963,1.83)
    ],[.187,.156,.134,.127,.11,.086,.071,.059,.048,.036,.027,.012],[
      [2,...p(-.215,.62,.274),0],[3,...p(-.586,.83,.595),.661],
      [4,...p(1.253,1.194,.704),.632],[5,...p(.518,-.255,1.053),.517],
      [6,...p(.324,1.355,1.258),.655],[7,...p(1.96,.17,1.223),.608],
      [8,...p(2.417,1.23,1.573),.746],[9,...p(1.551,1.627,1.562),.479],
      [10,...p(1.163,.801,1.841),.446],[11,...p(1.965,.934,1.915),.812]
    ],17674,false,trunk=>{
      // Follow the exposed face of the joint and tuck the ends under
      // the lower ledge. Heights are relative to the seated trunk.
      for(const [i,[heading,r,heights]] of [
        [-.675,.076,[.197,.118,.045,.002,-.031,-.081,-.303,-.66]],
        [-.307,.058,[.141,.106,.018,-.023,-.064,-.194,-.394]],
        [.313,.075,[.269,.152,.047,-.042,-.189,-.318,-.484,-.551,-.731]],
        [.653,.048,[.194,.105,.007,-.063,-.141,-.272,-.401]],
        [1.251,.061,[.214,.103,.017,-.014,-.038,-.066,-.156,-.221]],
        [1.899,.053,[.176,.128,.078,.033,.051]]
      ].entries()){
        const path=heights.map((h,j)=>{
          const a=heading+.067*sin(j*2.017+i);
          const t=.082*j-(j===heights.length-1?.126:0);
          return vector(...p(.031+t*sin(a),.059+(t-.048)*cos(a),h));
        });
        limb(trunk,path,path.map((_,j)=>r*pow(1-j/path.length,1.32)+.006),8,
          0xc3a578,347+i,.952);
      }
    });
  }
  // The sloping shoulder beyond the last memorial tree. Keep the open
  // view down the valley below the branch that reaches out over the scree.
  {
    const y=groundAt(62.49,57.836,-1);
    const p=(x,h,z)=>[62.49+x,y+.841*h,57.836+.816*z];
    cragPine([
      p(0,-.46,0),p(-.031,.012,.056),p(-.103,.271,.179),p(-.28,.653,.256),
      p(-.41,.879,.529),p(-.44,1.127,.951),p(-.636,1.324,1.131),
      p(-.749,1.669,1.227),p(-.84,1.811,1.479),p(-.791,2.052,1.671),
      p(-.652,2.215,1.543),p(-.618,2.482,1.226),p(-.696,2.799,.864)
    ],[.271,.255,.227,.203,.173,.148,.129,.102,.086,.073,.058,.036,.015],[
      [2,...p(-.391,.459,.032),0],[4,...p(-.221,.933,-.585),.814],
      [5,...p(-1.483,1.143,1.103),.717],[6,...p(-.271,1.409,2.259),.886],
      [7,...p(-1.557,1.926,.18),.836],[7,...p(.321,1.896,.934),.931],
      [8,...p(-1.644,2.094,2.115),.776],[9,...p(-.308,2.247,2.46),.604],
      [10,...p(-.183,2.498,.482),.63],[11,...p(-1.208,2.664,1.781),.602],
      [12,...p(-.689,2.951,.973),.839]
    ],19886);
  }

  function buttress(trunk,base,root,r,rand) {
    const roots=[];
    // Anchor the shoulder of each root on the actual bent stem. Bury the toe
    // progressively, using the sampled slope at every turn of its centreline.
    for(let i=0;i<9;i++){
      const downhill=i===3||i===4;
      const a=tau*(i+rand()*.43)/9,reach=r*(3.05+rand()*3.65)*(downhill?1.46:1);
      const age=.57+rand()*.49,h=.58*age;
      const shoulder=root(h/5.96),path=[shoulder],radii=[.39*r*age];
      const turn=(rand()-.5)*.54;
      for(let j=0;j<10;j++){
        const t=j/9,angle=a+sin(t*5+i*.8)*.104+turn*t;
        const dist=r*.61+reach*t,x=base.x+dist*cos(angle),z=base.z+dist*sin(angle);
        const y=groundAt(x,z,-1);
        if(!Number.isFinite(y))break;
        const ridge=h*.62*pow(1-t,5.8)+r*(.046+sin(t*7+i)*.06-.33*t*t);
        const p=vector(x,y+ridge,z);
        if(j<4){
          const q=root(Math.max(0,p.y-base.y)/5.96);
          p.x+=(q.x-base.x)*.87;p.z+=(q.z-base.z)*.87;
        }
        const surface=j<4?groundAt(p.x,p.z,-1):y;
        if(!Number.isFinite(surface))break;
        // Old roots break out of the bank between bends before diving into soil.
        const radius=r*age*(.558-.509*pow(t,.591))*(downhill?1+.19*sin(PI*t):1);
        p.y=surface+ridge+sin(t*PI)*(downhill ? .032+.025*sin(9*t) : .019);
        if(t<.74)forest.shade(p.x,p.z,radius*2.6,.54);
        path.push(p);radii.push(radius);
      }
      if(path.length<5)continue;
      if(path.length>=9)roots.push(trunk.pos.length/3);
      limb(trunk,path,radii,11,0xbba998,1.37*i,.97);
      const first=path[4];
      const knee=offset(first,cos(a+.43)*.29,.01,sin(a+.43)*.29);
      const toe=offset(knee,cos(a+.8)*.31,.01,sin(a+.8)*.31);
      knee.y=groundAt(knee.x,knee.z,-1);toe.y=groundAt(toe.x,toe.z,-1)-.082;
      if(Number.isFinite(knee.y)&&Number.isFinite(toe.y))
        limb(trunk,[first,knee,toe],[r*.172,r*.078,r*.024],7,0xae9684,rand()*6);
    }
    return roots;
  }
  function veteran(x,z,height,angle,seed,hero=false){
    const base=vector(x,groundAt(x,z,-1),z);
    if(!Number.isFinite(base.y))return;
    const trunk=batch(),pads=batch(),twigs=batch(),cones=batch();
    const rand=randomFrom(seed),r=height*(hero?.053:.044);
    const tree=new T.Group();tree.name='迎风松 · '+seed;
    const root=t=>offset(base,cos(angle)*height*(.24*t+.071*sin(t*6.3)),height*t,
      sin(angle)*height*.23*t+.048*height*sin(t*6.3)*(1.-t));
    const ts=[-.1,0,.032,.067,.16,.23,.31,.41,.49,.6,.74,.87,.99];
    const radii=[1.24,1.49,1.27,1.08,.93,.84,.73,.62,.53,.43,.3,.19,.052];
    limb(trunk,ts.map(root),radii.map(v=>r*v),hero?23:13,0xc7c0ac,seed*.17,1.22);
    forest.shade(x,z,r*5.7,.84);
    let roots;
    if(hero)roots=buttress(trunk,base,root,r,randomFrom(seed+13));
    else rootFan(trunk,base,r,base,rand,0xabaeb4,true);
    function spray(a,b,w,twist,tint){
      pineBrush(pads,a,b,w*1.77,twist,tint,1.19);
    }
    for(let i=0;i<16;i++){
      const t=hero?.486+.49*i/16:.352+.627*i/16,a=angle+i*2.401+rand()*.32;
      const span=height*(.144+rand()*.202)*(1.26-.78*t)*(hero?.86:1);
      const origin=root(t),dx=span*cos(a),dz=span*sin(a);
      const elbow=offset(origin,dx*.59,-span*.091,dz*.62);
      const reach=offset(origin,dx,span*(.066+rand()*.22),dz);
      limb(trunk,[origin,elbow,reach],[r*(.37-.2*t),r*.108,r*.045],7,0xaf9178,rand()*5);
      for(let j=0;j<6;j++){
        const start=along(elbow,reach,rand()),dir=a+rand()*3.86-1.93;
        const s=height*(.041+.057*rand());
        const p=offset(start,cos(dir)*s,.51*s,sin(dir)*s);
        limb(trunk,[start,p],[r*.058,r*.021],4,0xbb8067,rand()*7);
        for(let k=0;k<10;k++){
          const yaw=dir+rand()*tau;
          const length=height*(.082+rand()*.106);
          const top=offset(p,cos(yaw)*length,length*(rand()*.65-.05),sin(yaw)*length);
          spray(p,top,length*(.12+rand()*.094),yaw+1.17+rand()*.84,
            [0xbed087,0xa9b67d,0xd4dc97,0x859d75,0xbec279][Math.floor(rand()*5)]);
        }
      }
    }
    if(hero){
      macroTree=new T.Group();macroBase=base;
      const surface=roughBark(trunk,23,seed,macroTree,1.6,roots);
      // An old fork follows the bend of the trunk. The leader, a new
      // spring shoot and a shaded lateral have different growth directions.
      const start=root(.193);
      const arm=[
        start,offset(start,-.201,.054,.124),offset(start,-.302,.066,.186),
        offset(start,-.38,.115,.226),offset(start,-.465,.114,.249),
        offset(start,-.538,.131,.251),offset(start,-.62,.17,.263),
        offset(start,-.704,.205,.241),offset(start,-.787,.201,.244),
        offset(start,-.926,.234,.271),offset(start,-1.014,.241,.285)
      ];
      const rad=[.103,.078,.055,.037,.031,.024,.022,.019,.014,.012,.005];
      limb(trunk,arm,rad,13,0xd9cec1,48,1.219);
      const collar=along(arm[1],arm[2],.29);
      limb(trunk,[offset(collar,.017,-.149,.039),offset(collar,.002,-.076,.05),collar,offset(collar,.02,.084,-.024)],
        [.031,.069,.091,.04],16,0xc8ab91,29);
      // Keys for the nearest small bark scales follow the branch axis.
      const knots=batch();
      for(let i=1;i<arm.length-1;i++){
        const from=arm[i],to=arm[i+1],dir=to.clone().sub(from).normalize();
        const u=dir.clone().cross(vector(0,0,1)).normalize(),v=u.clone().cross(dir).normalize();
        for(let j=0;j<62;j++){
          const a=rand()*tau,t=rand(),radius=rad[i]+(rad[i+1]-rad[i])*t;
          const point=along(from,to,t),w=radius*(.12+.17*rand());
          const axis=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a));
          const side=axis.clone().cross(dir);
          const tone=[0x73533d,0x442d20,0x8a6b51,0x69462f,0x927754][j%5];
          const j0=knots.pos.length/3;
          for(const [s,l,h,c] of [[0,-1.6,.85,.54],[-1,.53,.94,.73],[0,.12,1.17,.87],[1,.04,.98,1],[.1,1.6,.89,.68]]){
            const p=point.clone().addScaledVector(side,s*w).addScaledVector(dir,l*w).addScaledVector(axis,h*radius);
            vertex(knots,p,0,0,tone,c);
          }
          for(const [m,n] of [[0,1],[1,4],[4,3],[3,0]])knots.index.push(j0+m,j0+n,j0+2);
        }
      }
      function bud(base,direction,scale,count,mature=false){
        const d=vector(...direction).normalize(),bend=vector(.035*rand(),.082*rand(),-.015*rand());
        const q=base.clone().addScaledVector(d,.065*scale);
        const tip=base.clone().addScaledVector(d,.128*scale).addScaledVector(bend,scale);
        limb(twigs,[base,q,tip],[.009*scale,.005*scale,.002*scale],7,0xc3ab88,seed*rand(),1.12);
        limb(twigs,[along(q,tip,.87),tip,tip.clone().addScaledVector(d,.025*scale)],
          [.005*scale,.0075*scale,.001*scale],7,0xedb764,rand()*22,1.71);
        const u=d.clone().cross(vector(.13,0,1)).normalize(),v=d.clone().cross(u);
        for(let j=0;j<count*1.83;j++){
          const t=rand(),origin=t<.5?along(base,q,t*2):along(q,tip,(t-.5)*2);
          const a=j*2.39996+rand()*.51;
          const old=t<.34&&rand()<.18;
          const tint=old?0xab6e2f:(mature?[0x56642d,0x465729,0x869648,0x656f34,0x435834]:
            [0x879443,0x536930,0x708c3c,0x9a9e3c,0x697c2f])[Math.floor(rand()*5)];
          const reach=scale*(.137+rand()*.121);
          const pitch=(mature?.83:.66)+(.46-t)*1.29+rand()*.35;
          for(let k=0;k<2;k++){
            const theta=a+k*(.046+rand()*.14);
            const side=u.clone().multiplyScalar(cos(theta)).addScaledVector(v,sin(theta));
            const blade=side.clone().multiplyScalar(sin(pitch)).addScaledVector(d,cos(pitch));
            const L=reach*(.89+.19*rand());
            const end=origin.clone().addScaledVector(blade,L);
            end.y-=L*(mature?.26:.095)*(1.35-t);
            const mid=along(origin,end,.52).addScaledVector(side,L*.05);
            mid.y+=L*.061;
            const across=side.clone().cross(d).normalize();
            across.addScaledVector(side,rand()*1.42-.71).normalize();
            const w=scale*(.00157+rand()*.00111);
            const first=cones.pos.length/3;
            for(const [p,g,lit] of [[origin,.73,.53],[mid,1,1.04]]){
              for(const sign of [-1,1]){
                const q=p.clone().addScaledVector(across,g*sign*w);
                vertex(cones,q,0,0,tint,lit);
              }
            }
            vertex(cones,end,0,0,!mature&&t>.54?0xc4c853:tint,1.34);
            cones.index.push(first,first+1,first+2,first+1,first+3,first+2,first+2,first+3,first+4);
          }
        }
      }
      const sprays=[
        [10,-.084,.026,.012, -1,.1,.22,1.17,71,1],
        [9,-.077,.02,-.053, -.55,.83,-.14,.91,53],
        [9,-.093,-.015,-.032, -.95,-.46,.38,.96,57,1],
        [8,-.064,.045,.067, -.29,.89,.21,.76,39],
        [8,-.066,.039,.049, -.57,.71,.69,.56,33],
        [8,-.123,-.104,.062, -1,-.21,.22,1.01,61,1],
        [7,-.105,-.127,.047, -.64,-.44,.29,.86,41,1],
        [6,-.081,.108,-.029, -.076,.97,-.28,.71,54],
        [6,-.003,.083,-.081, -.37,.67,-.25,.76,37],
        [5,-.096,-.034,-.028, -.34,-.56,.14,.79,49,1],
        [4,-.073,.123,-.085, -.51,.81,-.17,.48,33]
      ];
      for(const [i,x,y,z,a,b,c,size,count,mature] of sprays){
        const origin=arm[i],terminal=offset(origin,x,y,z);
        const bend=offset(along(origin,terminal,.42),.009,-.019,.014);
        limb(twigs,[origin,bend,terminal],[.011,.008,.006],9,0xb79162,seed+i,1.26);
        bud(terminal,[a,b,c],size,count,mature);
      }
      // Bracts overlap around a tilted cone. Each has a dark socket, a
      // rounded edge, a lighter exposed lip and its own raised umbo.
      function cone(stem,scale,dx,dy,dz){
        const d=vector(dx,dy,dz).normalize();
        const u=d.clone().cross(vector(0,0,1)).normalize(),v=d.clone().cross(u);
        const alongAxis=t=>stem.clone().addScaledVector(d,t*scale);
        limb(twigs,[stem,alongAxis(.057),alongAxis(.118),alongAxis(.164)],
          [.012*scale,.027*scale,.028*scale,.004*scale],9,0xc69063,seed);
        const look=[0x573622,0x3c2719,0x7c523b,0x553727,0x784528];
        const colors=[0xa97a55,0xc88c63,0x997153,0x896349,0xc5a884];
        for(let i=0;i<106;i++){
          const a=2.4*i+rand()*.064,t=(i+.32)/106;
          const rad=.0625*scale*pow(sin(PI*t),.53)*(1.09-.37*t)*(.944+.092*rand());
          const point=alongAxis(.029+.147*t),normal=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a));
          const side=normal.clone().cross(d);
          const start=knots.pos.length/3,w=rad*.326;
          const p=(x,y,z)=>point.clone().addScaledVector(side,w*x).addScaledVector(d,y*scale).addScaledVector(normal,z*rad);
          const color=look[i%5],tip=colors[(i+Math.floor(rand()*4))%5];
          vertex(knots,p(0,.003,.961),0,0,tip,1.08);
          const outline=[[-.21,-.023,.33],[-.85,-.011,.67],[-.92,.004,.832],[-.54,.011,.925],
            [.11,.014,.977],[.69,.01,.903],[.93,-.003,.76],[.62,-.014,.53]];
          for(const [x,y,z] of outline)vertex(knots,p(x,y,z),0,0,color,y>0?.83:.46);
          for(let j=0;j<8;j++)knots.index.push(start,start+j+1,start+(j+1)%8+1);
          for(const [x,y,z,k] of [[-.59,.007,.928,.72],[.65,.006,.931,.86],[0,.015,.992,.97],[.04,.008,1.084,1.09]])
            vertex(knots,p(x,y,z),0,0,tip,k);
          knots.index.push(start+9,start+10,start+12,start+10,start+12,start+11,start+11,start+9,start+12);
        }
      }
      cone(offset(arm[8],.006,.002,.015),.918,-.533,-.73,.722);
      const {ball,cord,finish:done}=kit(macroTree,'松脂 · 凝珠');
      const bead=surface(16.11,4.42,.018);
      const amber=0xd38329;
      cord(0xae671b,[surface(16.23,4.54,-.002).toArray(),surface(16.16,4.49,.011).toArray(),bead.toArray()],.004,'metal',9);
      ball(amber,bead.x,bead.y-.008,bead.z,.014,.022,.014,'metal',16);
      ball(0xffe09f,bead.x-.009,bead.y-.004,bead.z+.009,.003,.004,.003,'glow',7);
      done();
      finish(knots,needles,'松果鳞片与斑驳枝皮',macroTree,false);
      finish(twigs,timber,'松枝 · 芽鳞',macroTree,false);
      finish(cones,needles,'新芽与成对的松针',macroTree,false);
      tree.add(macroTree);
    }
    finish(trunk,timber,'根系 · 岩上赤松',tree);
    finish(pads,jagged,'树冠 · 针叶长枝',tree);
    stands.add(tree);
  }
  veteran(-49.68,27.32,5.96,.32,356,true);
  // Mature pines stand farther apart here on the light-facing shoulder.
  // Slender stems and broken lower whorls leave a window along the forest floor.
  function slopePines(){
    const stems=batch(),pads=batch(),rand=randomFrom(854);
    const sites=[
      [-52.34,26.08,7.71,.195,-.28,.38],[-51.33,24.4,6.84,.153,.133,-.56],
      [-49.56,23.41,7.85,.206,.41,-.02],[-46.12,24.61,9.14,.22,.19,.48],
      [-47.66,22.34,6.61,.16,.31,-.4],[-47.91,26.11,7.48,.183,-.06,.16],
      [-52.57,21.53,4.93,.112,-.53,-.29],[-50.51,20.12,5.82,.139,-.11,.18],
      [-45.12,20.76,8.33,.181,-.54,.24],[-43.32,23.11,8.19,.164,.2,.09],
      [-46.28,16.96,7.31,.206,.13,.05],[-42.16,19.4,5.32,.121,.43,-.23],
      [-44.32,17.1,6.41,.133,.16,.03],[-40.57,15.89,7.11,.177,.58,-.14],
      [-49.47,17.13,5.3,.155,-.36,.17],[-48.8,14.35,6.67,.165,.45,.53],
      [-42.9,15.34,8.77,.192,.21,.09],[-44.32,26.57,9.14,.236,-.33,.84],
      [-54.19,27.52,7.94,.182,.42,.18],[-53.32,24.47,6.47,.13,.15,-.13]
    ];
    for(const [x,z,h,r,lean,rake] of sites){
      const y=groundAt(x,z,-1);
      if(!Number.isFinite(y))continue;
      const base=vector(x,y,z),phase=rand()*tau;
      const at=t=>offset(base,lean*t+.087*sin(t*7+phase)*t,h*t,rake*t+.13*sin(t*5+phase)*t);
      const rows=[-.085,.006,.024,.069,.18,.36,.52,.676,.795,.94,1.02];
      const barkColor=[0xe2d3c8,0xbfc1bb,0xe8d5b8,0xc3c2a3][Math.floor(rand()*4)];
      const firstBole=stems.pos.length===0;
      limb(stems,rows.map(at),[1.12,1.42,1.27,1.08,.92,.82,.68,.52,.39,.19,.026].map(s=>s*r),10,barkColor,phase,1.32);
      // The closest straight pine is the first bole in this batch. Its long
      // grey plates and hair roots are visible only at the woodland stop.
      if(firstBole){
        roughBark(stems,10,230,macroTree,1.13);
        const split=randomFrom(8142);
        for(let i=0;i<8;i++){
          const a=tau*(i+split()*.59)/8,reach=.55+split()*.57;
          const path=[],radii=[];
          for(let j=0;j<10;j++){
            const t=j/9,u=a+.092*sin(7*t+i),d=t*reach;
            const px=x+d*cos(u),pz=z+d*sin(u),h=groundAt(px,pz,-1);
            if(!Number.isFinite(h))break;
            path.push(vector(px,h+.32*pow(1-t,6)+.037*sin(4*t)-.018*t,pz));
            radii.push(.089*pow(1-t,.87)+.004);
            if(j<6)forest.shade(px,pz,.24-.018*j,.46);
          }
          if(path.length>3)limb(stems,path,radii,7,0xc2ac92,.82*i,.86);
        }
      }
      forest.shade(x,z,r*6.32,.79);
      if(z>21)rootFan(stems,base,r,base,rand,0xd9cfb7);
      const low=.44+rand()*.19;
      for(let j=0;j<19;j++){
        const t=j<4?.19+(j+rand())*.055:low+(.99-low)*(j+rand()-4)/15;
        const a=j*2.4+phase+rand()*.59;
        const scale=Math.max(.11,h*(.22+rand()*.19)*(1.27-t));
        const spread=j<4?.13+.24*rand():scale;
        const p=at(t),q=offset(p,.54*spread*cos(a),-.1*spread,.54*spread*sin(a));
        const e=offset(p,spread*cos(a),spread*(rand()*.39-.07),spread*sin(a));
        limb(stems,[p,q,e],[r*.227,r*.132,r*(j<4?.079:.036)],5,0xac9275,phase+j);
        if(j<4)continue;
        for(let i=0;i<8;i++){
          const az=a+3.04*(rand()-.5),len=h*(.071+.081*rand());
          const foot=along(q,e,rand()),end=offset(foot,cos(az)*len,len*(.08+.43*rand()),sin(az)*len);
          const col=[0xc1cd96,0xefdb91,0xe1ecb7,0x93b376,0xcad2a5][Math.floor(rand()*5)];
          pineBrush(pads,foot,end,len*(.28+rand()*.16),.12+.94*(i%2)+rand()*.48,col,1.23);
        }
      }
    }
    finish(stems,timber,'疏林 · 高干松与根须',stands);
    finish(pads,jagged,'疏林 · 层生松冠',stands);
  }
  slopePines();
  // The pines on the exposed shoulder have a different habit from the tall
  // trees under the cliff. A short, knee-shaped leader turns back into the
  // light. Side boughs make flat fans, with broken stubs on the windward side.
  function shoulderPines(){
    const sapwood=batch(),needles=batch();
    // x, z, height, direction downhill, leader overhang, salt
    const ledges=[
      [-4.875,3.75,1.41,2.99,.91,372],[-6.75,4.875,2.36,2.88,.85,381],
      [-10.125,6.75,2.57,2.26,.67,419],[-8.625,.75,1.13,3.37,.85,396],
      [-4.875,6.375,1.27,1.51,.57,443],[-2.25,10.125,1.63,2.18,.77,397],
      [3.375,6.75,1.79,1.73,.84,422],[6.375,4.5,1.31,.78,.54,487],
      [8.625,4.125,1.36,.18,.8,491],[7.125,6.75,2.04,.63,.81,503],
      [9.375,-3,2.05,-.37,.79,536],[5.625,-5.25,1.34,-.42,.49,532],
      [3.375,-6.375,1.66,-1.69,.64,563],[-1.875,-5.625,1.89,-2.06,.68,598],
      [4.5,8.25,.82,.85,.55,773],[-3.75,10.875,.96,1.49,.67,881],
      [-8.25,-1.875,1.96,3.26,.86,606],[-10.97,-5.84,1.26,5.73,.31,614]
    ];
    for(const [x,z,h,az,sweep,seed] of ledges) {
      const hit=groundAt(x,z,.55);
      if(!hit||hit[2]<.49)continue;
      const y=hit[0],rand=randomFrom(seed);
      const p=vector(x,y,z),r=h*(.039+.021*rand()), arch=.23*(rand()-.5);
      const at=(t,reach,s=0)=>offset(p,h*(reach*sweep*cos(az)-s*sin(az)),t*h,h*(reach*sweep*sin(az)+s*cos(az)));
      const leader=[at(-.23,-.18),p,at(.18,.33,arch),at(.30,.58,arch+.095),
        at(.475,.7,-arch),at(.655,.73,arch),at(.767,.88,arch+.031),at(.96,1.02,-arch)];
      const girths=[1.2,1.32,1,.82,.65,.49,.29,.063].map(v=>r*v);
      limb(sapwood,leader,girths,7,0xb8aa95,seed,1.17);
      forest.shade(x,z,h*.41,.86);
      for(let j=0;j<4;j++){
        const a=az+1.57*j+rand()*.73;
        const dx=cos(a)*r*4.34,dz=sin(a)*r*4.34;
        const dy=max(-3.1*r,min(2*r,-(hit[1]*dx+hit[3]*dz)/hit[2]));
        const knuckle=offset(p,.57*dx,.52*dy+.46*r,.57*dz);
        const root=offset(p,dx,dy-1.21*r,dz);
        limb(sapwood,[p,knuckle,root],[.71*r,.46*r,.12*r],5,0x938878,a);
      }
      const tone=[0xb6cc89,0xccd98f,0xbed0a2,0xe3e596,0xafc88d,0x9fbe86];
      for(let j=0;j<9;j++) {
        const k=j<2?2+j:Math.min(7,2+Math.floor(.68*j));
        const phase=az+(j%2===0?1:-1)*(1.67-rand()*1.45)+(j===4?2.04:0);
        const base=leader[k],l=h*(j<2?.24:.526)*(.68+.48*rand())*(1.-.55*(k/7)**3);
        const tip=offset(base,l*cos(phase),l*(rand()*.43-.05),l*sin(phase));
        const elbow=along(base,tip,.43);
        elbow.y-=.087*l;
        elbow.z+=.092*l*cos(phase);
        const w=r*(.67-.052*j);
        limb(sapwood,[base,elbow,tip],[w,w*.58,w*.127],5,0xc6aa86,phase);
        if(j===0||(j===1&&seed%3))continue;
        // Fork along the woody limb before fanning into shorter terminal sprays.
        const count=4+Math.floor(rand()*3);
        for(let t=0;t<count;t++) {
          const u=t/(count-1),a=phase+(u-.5)*3.73+.28*rand();
          const f=along(elbow,tip,.43+.57*rand()),d=h*(.152+.206*rand())*(1.-.31*u);
          const end=offset(f,d*cos(a),d*(.033+rand()*.273),d*sin(a));
          const mid=along(f,end,.51);mid.y-=d*.094;
          const br=(.76+.077*j)*(.85+rand()*.55);
          for(let m=0;m<3;m++) {
            const b=a+(m-1)*1.46+rand()*.44;
            const e=offset(end,cos(b)*d*.58,d*(.017+.37*rand()),sin(b)*d*.58);
            pineBrush(needles,m===1?f:mid,e,d*(.41+.16*rand()),rand()*.63+(m===1?1.14:-.29),tone[Math.floor(rand()*tone.length)],br*1.18);
          }
        }
      }
    }
    finish(sapwood,timber,'峰肩 · 贴石虬枝与根脚',stands);
    finish(needles,jagged,'峰肩 · 迎风扇形松针',stands);
  }
  shoulderPines();

  veteran(58.99,9.22,5.5,2.39,691);
  veteran(58.39,-6.01,6.2,3.52,695);
  veteran(3.48,12.43,4.91,.95,814);
  veteran(-1.31,39.33,6.35,2.23,19);
  veteran(17.13,48.07,5.73,2.18,882);
  veteran(-4.02,4.18,3.57,2.73,702);
  grove.add(stands);
  const views={
    pine:[-50.416,1.48,27.066,-.122364,.122956,3.23,3.751],
    willow:[37.349,-2.154,63.31,0.154605,0.052728,3.181,2.997874],
    orchard:[52.86,1.039,60.016,-1.29,.173,4.75,5.55],
    pinebark:[-49.611,macroBase.y+1.189,27.742,-.395,.068,1.352,2.097],
    cliff:[11.397,1.31,38.369,-2.3458,.087,3.633,3.623],
    grit:[10.819,.711,38.546,-2.867,.098,.392,.537],
    waysign:[3.158,30.062,14.135,-.336,.301,4.343,6.558],
    motto:[-1.81,49.1,5.08,.298,.076,4.25,6.83],
    flag:[-.934,56.044,1.26,.307,.072,9.694,16.68]
  };
  function update(camera,time) {
    wind.value=time;
    for(const {small,full,world} of autumn){
      full.visible=camera.position.distanceToSquared(world)<169;
      small.visible=!full.visible;
    }
    macroTree.visible=camera.position.distanceTo(macroBase)<14;
    stairBark.visible=hypot(camera.position.x-8,camera.position.y-33,camera.position.z-11)<13;
    summitBark.visible=hypot(camera.position.x+8,camera.position.y-56,camera.position.z-2.6)<26;
    for(const {x,z,drapes,blades} of willowGroups){
      const distance=hypot(camera.position.x-x,camera.position.z-z,camera.position.y+1);
      if(drapes)drapes.visible=distance<70;
      if(blades)blades.visible=distance<24;
    }
  }
  return {grove,memorial,update,views,cragPine,anchorSummit,anchorGate};
};
