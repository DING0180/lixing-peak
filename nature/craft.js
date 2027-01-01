// Small architectural components stay in the parent model's local coordinates.
// Bake once per finish: one indexed mesh per surface, including the UVs and stain colours.
window.createMountainKit = function(T,maps={}) {
  const materials = new Map(), transform = new T.Object3D(), tint = new T.Color();
  const pi=Math.PI, tau=2*pi, {sin,cos,hypot}=Math;
  const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
  const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
  const unit=v=>v.map(a=>a/(hypot(...v)||1));
  const len=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  function grain(kind){
    if(typeof document==='undefined')return null;
    const canvas=document.createElement('canvas'), n=kind==='wood'||kind==='paving'?512:256;
    canvas.width=canvas.height=n;
    const ctx=canvas.getContext('2d');
    if(!ctx?.createImageData)return null;
    const img=ctx.createImageData(n,n), d=img.data;
    let seed=23913;
    function noise(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296-.5}
    // Periodic noise in board coordinates. A fine split follows the same growth
    // ring past a knot, even when a long handrail spans several texture repeats.
    const field=kind==='wood'?Float32Array.from({length:128*512},noise):null;
    function band(u,v,cols,rows){
      const ix=Math.floor(u),iy=Math.floor(v);
      const a=(ix&(cols-1)),b=(ix+1)&(cols-1);
      const l=(iy&(rows-1))<<7,m=((iy+1)&(rows-1))<<7;
      let x=u-ix,y=v-iy;
      x*=x*(3-2*x);y*=y*(3-2*y);
      return (1-y)*((1-x)*field[l+a]+x*field[l+b])+y*((1-x)*field[m+a]+x*field[m+b]);
    }
    for(let i=0;i<d.length;i+=4){
      const x=((i/4)%n)*tau/n, y=Math.floor(i/4/n)*tau/n;
      const v=y+.051*sin(x+sin(y*4))+.017*sin(2*x+7*y)+.006*sin(x*5-y*19);
      const grit=noise(), blotch=sin(x*3+sin(y*2))+cos(y*7+sin(x*4))*sin(x*9-y*3);
      let value;
      if(kind==='wood'){
        // The growth rings curve around two knots, then split into fine fibres.
        const knot=hypot(1.28*sin((x-2.16)*.5),3.63*sin((y-1.75)*.5));
        const second=hypot(1.86*sin((x-5.4)*.5),4.27*sin((y-4.86)*.5));
        const radial=Math.min(knot,second);
        const u=x/tau;
        const warp=v+.38*sin(8*radial)*Math.exp(-6.1*radial)
          +.068*band(u*4,y*8/tau,4,8)+.009*band(u*32,y*16/tau,32,16);
        const w=warp/tau;
        const fibre=band(u*8,w*256,8,256),stain=band(u*4,w*16,4,16);
        const vein=band(u*32,w*512,32,512),grain=band(u*16,w*64,16,64);
        const line=Math.pow(.5+.5*cos(31*warp+1.17*sin(warp*11)+grain*.34),8);
        const check=Math.max(0,fibre+vein*.29-.23);
        value=201+47*grit+59*stain+68*grain+58*vein+62*fibre+9*sin(warp*201)
          -48*line-277*check-Math.exp(-radial*9)*(114+73*cos(118*radial));
        d[i]=value+7;d[i+1]=value*(.98-.15*line);d[i+2]=value*(.938-.31*line);
        d[i+3]=255;continue;
      }
      else if(kind==='paving'){
        const row=Math.floor(y*5/tau),u=x*5/tau+.39*(row%2),v=y*5/tau;
        const col=Math.floor(u),f=u-col,g=v-row;
        const id=sin((col%5)*7.83+row*17.61);
        const joint=Math.min(f,1-f,g,1-g)+grit*.019+.012*sin(29*x+11*y)+.005*sin(67*y);
        const edge= Math.max(0,Math.min(1,(joint-.008)*32));
        value=72+edge*(112+id*27+blotch*16+grit*76)+(1-edge)*grit*34;
      }
      else if(kind==='leather'){
        const row=Math.floor(y*56/tau),u=x*100/tau+.5*(row%2),v=y*56/tau;
        const pebble=hypot(u-Math.floor(u)-.5,v-row-.5);
        value=176+59*Math.max(0,1-pebble*1.85)+34*grit;
      }
      else if(kind==='cloth') value=219+14*sin(x*97)+13*cos(y*97)+26*grit
        +10*sin(x*48+sin(y*97))+9*sin(y*48+cos(x*97));
      else if(kind==='metal')value=234+6*blotch+38*grit+6*sin(96*y+3*sin(7*x))-(grit>.483?43:0);
      else value=kind==='tile'?224+10*blotch+40*grit:206+18*blotch+79*grit-38*(grit<-.42);
      d[i]=d[i+1]=d[i+2]=value;d[i+3]=255;
    }
    ctx.putImageData(img,0,0);
    const map=new T.CanvasTexture(canvas);
    map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
    return map;
  }
  // Reflection of a bright sky, a broken tree line and a darker stone floor.
  // The reflected light rotates with the surface and follows the time of day.
  function polish(m,kind) {
    const metal=kind==='metal',wood=kind==='wood',tile=kind==='tile',lacquer=kind==='maple';
    m.customProgramCacheKey=()=> 'mountain-varnish-'+kind;
    m.onBeforeCompile=program=>{
      program.fragmentShader=program.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 Vpolish=normalize(vViewPosition);
        vec3 rWorld=inverseTransformDirection(reflect(-Vpolish,normal),viewMatrix);
        float fresnel=pow(1.-clamp(dot(normal,Vpolish),0.,1.),4.);
        float wave=.062*sin(6.*rWorld.x+3.*rWorld.z)+.024*sin(16.*rWorld.z+9.*rWorld.x);
        float shore=rWorld.y-wave;
        float ceiling=smoothstep(-.14,.39,shore);
        vec3 glint=mix(vec3(.105,.083,.061),vec3(.038,.046,.026),
             smoothstep(-.47,-.08,shore));
        glint=mix(glint,mix(vec3(1.24,1.32,1.41),vec3(.23,.38,.70),
              smoothstep(.24,.94,rWorld.y)),ceiling);
        glint+=.24*vec3(1.,.77,.45)*exp(-abs(shore+.27)*13.);
        #if NUM_DIR_LIGHTS > 0
          vec3 shine=directionalLights[0].color;
          float horizonEnergy=clamp(dot(shine,vec3(.09,.16,.05)),.04,1.);
        #else
          float horizonEnergy=.6;
        #endif
        ${lacquer?`
          // Varnished stage planks and the maple court catch the open sky.
          // Break the reflection on the rougher wood fibres and at the seams.
          float sheen=(.113+fresnel*.74)*smoothstep(.38,.99,diffuseColor.r);
          float gleam=pow(max(0.,1.-abs(shore-.27)),6.);
          outgoingLight+=glint*horizonEnergy*sheen*(.27+gleam*.92);
        `:metal?`
          vec3 brassTint=diffuseColor.rgb*vec3(1.12,1.19,1.21);
          outgoingLight+=horizonEnergy*glint*mix(brassTint,vec3(1.),fresnel*.43)*.72;
        `:`
          outgoingLight+=horizonEnergy*glint*(.038+.48*fresnel)*${wood?'.32':tile?'.57':'.91'};
        `}
        #include <opaque_fragment>`);
    };
    return m;
  }
  function material(k){
    if(materials.has(k))return materials.get(k);
    const opt={vertexColors:true,side:T.DoubleSide,metalness:k==='metal'?.69:0,
      roughness:({wood:.53,metal:.31,tile:.48,cloth:.97,stone:.94})[k]??.68};
    if(['wood','stone','tile','cloth','paving','leather','metal'].includes(k)){
      opt.map=grain(k);
      opt.bumpMap=opt.map;
      opt.bumpScale=({wood:.0027,stone:.007,tile:.004,cloth:.001,paving:.018,leather:.002,metal:.00067})[k];
      if(k==='wood'||k==='metal'){
        opt.roughnessMap=opt.map;
        opt.map?.repeat.set(k==='wood'?.86:3.7,k==='wood'?1.45:3.7);
      }
      if(k==='stone'&&maps.rockN) {
        opt.normalMap=maps.rockN;opt.normalScale=new T.Vector2(.56,.56);
      }
    }
    if(k==='maple'){
      opt.map=material('wood').map;
      opt.roughnessMap=opt.bumpMap=opt.map;opt.bumpScale=.00072;opt.roughness=.28;
    }
    if(k==='glow'){opt.emissive=0xffa447;opt.emissiveIntensity=.63}
    if(k==='ceramic'){opt.roughness=.28;opt.metalness=.075;}
    const m=new T.MeshStandardMaterial(opt);m.name='山居 · '+k;
    if(['metal','wood','ceramic','tile','maple'].includes(k))polish(m,k);
    materials.set(k,m);return m;
  }
  function kit(parent,name){
    const bins=new Map();
    function start(col,k){
      if(!bins.has(k))bins.set(k,{p:[],uv:[],c:[],i:[]});
      tint.setHex(col);return bins.get(k);
    }
    function point(b,p,u,v){
      b.p.push(...p);b.uv.push(u,v);b.c.push(tint.r,tint.g,tint.b);
    }
    function quad(b,a,x,y,z){b.i.push(a,x,y,a,y,z)}
    function face(col,a,p,q,r=null,k='paint'){
      const b=start(col,k), t=b.p.length/3, u=len(p,a), v=len(a,r||q);
      const s=.71*a[0]+.43*a[2], h=.37*a[1]+.18*a[0];
      function emit(pos,x,y){point(b,pos,s+(v>u?y:x),h+(v>u?x:y))}
      emit(a,0,0);emit(p,u,0);emit(q,r?u:0,v);
      if(r){emit(r,0,v);quad(b,t,t+1,t+2,t+3)}else b.i.push(t,t+1,t+2);
    }
    function box(col,x,y,z,w,h,d,k='paint',rx=0,ry=0,rz=0){
      transform.rotation.set(rx,ry,rz);transform.updateMatrix();
      const e=transform.matrix.elements, v=[];
      for(let i=0;i<8;i++){
        const a=(i&1?.5:-.5)*w,b=(i&2?.5:-.5)*h,c=(i&4?.5:-.5)*d;
        v.push([x+a*e[0]+b*e[4]+c*e[8],y+a*e[1]+b*e[5]+c*e[9],z+a*e[2]+b*e[6]+c*e[10]]);
      }
      for(const [a,b,c,d] of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]])
        face(col,v[a],v[b],v[c],v[d],k);
    }
    function rod(col,a,z,r,R=r,k='paint',n=8,closed=true){
      const b=start(col,k),t=b.p.length/3,delta=add(z,a,-1),L=hypot(...delta);
      if(L<1e-7)return;
      const w=unit(delta),u=unit(cross(Math.abs(w[1])>.92?[1,0,0]:[0,1,0],w)),v=cross(w,u);
      const circle=Array.from({length:n},(_,i)=>add(u.map(h=>h*cos(i*tau/n)),v,sin(i*tau/n)));
      for(let i=0;i<n;i++){
        const dir=circle[i],j=t+i*2,h=t+((i+1)%n)*2;
        point(b,add(a,dir,r),a[1],tau*i*r/n); point(b,add(z,dir,R),a[1]+L,tau*i*r/n);
        quad(b,j,h,h+1,j+1);
      }
      if(!closed)return;
      for(const sign of [0,1]){
        const rad=sign?R:r;if(!rad)continue;
        const off=b.p.length/3;
        for(const p of circle)point(b,add(sign?z:a,p,rad),p[0]*rad,p[2]*rad);
        for(let j=1;j<n-1;j++) b.i.push(off,off+j+1-sign,off+j+sign);
      }
    }
    // Share each ring with the next turn so even magnified rope has no open
    // joints. Parallel transport prevents sudden flips at steep handrail bays.
    function cord(col,path,r,k='cloth',n=6){
      const b=start(col,k);
      let axis=[0,1,0],d=0;
      for(let i=0;i<path.length;i++){
        const p=path[i],t=b.p.length/3;
        if(i)d+=len(p,path[i-1]);
        const w=unit(add(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)],-1));
        if(Math.abs(axis[0]*w[0]+axis[1]*w[1]+axis[2]*w[2])>.994)
          axis=Math.abs(w[0])<.9?[1,0,0]:[0,0,1];
        const v=unit(cross(w,axis));axis=cross(v,w);
        for(let j=0;j<n;j++){
          const a=tau*j/n;
          point(b,add(add(p,axis,r*cos(a)),v,r*sin(a)),d+path[0][1],r*a);
          if(i){
            const h=t+j,q=t+(j+1)%n;
            quad(b,h-n,q-n,q,h);
          }
        }
      }
    }
    function ball(col,x,y,z,rx,ry,rz,k='paint',n=10){
      const b=start(col,k),t=b.p.length/3,m=Math.max(3,Math.ceil(n/2));
      for(let j=0;j<=m;j++){
        const a=pi*j/m;
        for(let i=0;i<n;i++){
          const p=tau*i/n,l=t+j*n+i,r=t+j*n+(i+1)%n;
          point(b,[x+rx*sin(a)*cos(p),y+ry*cos(a),z+rz*sin(a)*sin(p)],i/n,j/m);
          if(j<m){if(j)b.i.push(l,r,r+n);if(j<m-1)b.i.push(l,r+n,l+n)}
        }
      }
    }
    function ring(col,x,y,z,R,r,k='metal',axis='y',n=18){
      const b=start(col,k),t=b.p.length/3,m=6;
      for(let i=0;i<n;i++)for(let j=0;j<m;j++){
        const a=tau*i/n,h=tau*j/m,rho=R+r*cos(h),u=rho*cos(a),v=rho*sin(a),w=r*sin(h);
        const xyz=axis==='y'?[u,w,v]:axis==='x'?[w,v,u]:[v,u,w];
        point(b,add([x,y,z],xyz),tau*R*i/n,tau*r*j/m);
        const here=t+i*m,next=t+((i+1)%n)*m,o=(j+1)%m;
        quad(b,here+j,here+o,next+o,next+j);
      }
    }
    function finish(){
      const parts=[];
      for(const [k,b] of bins){
        if(!b.i.length)continue;
        const g=new T.BufferGeometry();
        for(const [key,data,size] of [['position',b.p,3],['color',b.c,3],['uv',b.uv,2]])
          g.setAttribute(key,new T.BufferAttribute(new Float32Array(data),size));
        g.setIndex(b.i);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
        const mesh=new T.Mesh(g,material(k));mesh.name=name+' · '+k;
        mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);parts.push(mesh);
      }
      bins.clear();return parts;
    }
    return {box,rod,ball,face,ring,cord,finish};
  }
  kit.surface=material;
  kit.polish=polish;
  kit.contacts=[];
  // Original Blender parts carry vertex pigments but most lack UVs. Project
  // along the grain of each member, preserving brass, paint and painted signs.
  kit.dress=function(mesh,k,orientation='x',scale=1){
    const geo=mesh.geometry,{position:p,normal:n,color}=geo.attributes;
    if(!color||!n)return;
    const uv=new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const up=Math.abs(n.getY(i))>.64,side=Math.abs(n.getX(i))>.65;
      const a=orientation==='y'&&!up?y:orientation==='z'&&(up||side)?z:side?z:x;
      const b=up?(orientation==='z'?x:z):orientation==='y'?(side?z:x):y;
      uv[i*2]=scale*a;uv[i*2+1]=scale*b;
    }
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    mesh.material=material(k);
  };
  return kit;
};
