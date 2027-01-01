// The second terrain mesh continues under the valley mist. Grow trees on
// those triangles, keeping the local trail, stream and pick targets untouched.
window.growRidgeForest=function(T,model,layer,maps,plant,sprig,geology,groundAt,nearTrees,inWalk){
  const {sin,cos,hypot,max,min,floor}=Math;
  const coast=new T.Vector3(),east=new T.Vector3(),west=new T.Vector3();
  const triangles=[];
  model.traverse(o=>{
    if(o.isMesh&&o.name.startsWith('山麓')&&o.geometry.index&&
        /青金/.test(o.material.name))triangles.push(o);
  });
  // At this scale the 150 m sun shadow misses every outer tree. A sparse
  // footprint atlas anchors each crown to the triangle it was planted on.
  // The red channel holds diffuse occlusion, green a wider patch of duff.
  const side=(navigator.deviceMemory||8)<=4?512:1024;
  const atlas=document.createElement('canvas');
  atlas.width=atlas.height=side;
  const ctx=atlas.getContext('2d',{alpha:false});
  ctx.fillStyle='#fff';ctx.fillRect(0,0,side,side);
  maps.outerShade=new T.CanvasTexture(atlas);
  maps.outerShade.flipY=false;
  if(!triangles.length)return;
  const brush=document.createElement('canvas');
  brush.width=brush.height=32;
  const pen=brush.getContext('2d'),ink=pen.createRadialGradient(16,16,0,16,16,16);
  ink.addColorStop(0,'rgba(12,51,0,.98)');
  ink.addColorStop(.23,'rgba(20,51,0,.77)');
  ink.addColorStop(.54,'rgba(174,57,0,.54)');
  ink.addColorStop(1,'rgba(255,103,0,0)');
  pen.fillStyle=ink;
  pen.fillRect(0,0,32,32);
  ctx.scale(side/512,side/512);
  ctx.translate(256,256);
  ctx.globalCompositeOperation='multiply';
  let seed=178261;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const ramp=(a,b,u)=>{const t=max(0,min(1,(u-a)/(b-a)));return t*t*(3-2*t)};
  // Store ground height in the spare blue channel of the footprint atlas.
  // The drifting cloud layer can then soften where it cuts through a tree,
  // without a second scene render or a second texture.
  const elevation=new Uint8Array(side*side);
  function terrainHeight(o,a,b){
    const scale=side/512;
    const x0=max(0,Math.ceil((o.x+min(0,a.x,b.x))*scale+side*.5-.5));
    const x1=min(side-1,floor((o.x+max(0,a.x,b.x))*scale+side*.5-.5));
    const z0=max(0,Math.ceil((o.z+min(0,a.z,b.z))*scale+side*.5-.5));
    const z1=min(side-1,floor((o.z+max(0,a.z,b.z))*scale+side*.5-.5));
    const inv=1/(a.x*b.z-a.z*b.x);
    for(let i=z0;i<=z1;i++){
      const z=(i+.5)/scale-256-o.z;
      for(let j=x0;j<=x1;j++){
        const x=(j+.5)/scale-256-o.x;
        const u=(b.z*x-b.x*z)*inv,v=(a.x*z-a.z*x)*inv;
        if(u<0||v<0||u+v>1)continue;
        const at=i*side+j,h=o.y+a.y*u+b.y*v;
        elevation[at]=max(elevation[at],min(255,Math.round((h+8)*5)));
      }
    }
  }
  // Below the bridge, flat crowns can be seen edge-on. Anchor nearby
  // stands, ferns and rock fans to surveyed ledges on this side of the pass.
  // A separate seed keeps the rest of the ridge forest in place.
  let bankSeed=183912,detailSeed=78961;
  const detail=()=>((detailSeed=(Math.imul(detailSeed,1664525)+1013904223)>>>0)/4294967296);
  const roll=()=>((bankSeed=(Math.imul(bankSeed,1664525)+1013904223)>>>0)/4294967296);
  const copses=new Set(),face=new T.Vector3();
  function channel(area,slope){
    if(coast.z<61||coast.z>101||coast.x<21||coast.x>73||coast.y>9)return;
    face.crossVectors(east,west).normalize();
    if(face.y<.30)return;
    const n=floor(area*(small ? .89 : 1.4)+roll());
    for(let j=0;j<n;j++){
      let u=roll(),v=roll();
      if(u+v>1){u=1-u;v=1-v}
      const x=coast.x+east.x*u+west.x*v,y=coast.y+east.y*u+west.y*v,z=coast.z+east.z*u+west.z*v;
      const tail=ramp(67.5,72,z)*(1.-ramp(86,98,z))*(1.-ramp(11,17,Math.abs(x-44)));
      if(tail<.02||y>5.3)continue;
      const bank=y+2.19+.019*z;
      if(bank<-.29)continue;
      const shelves=.43*sin(.71*x+.33*z)+.36*cos(1.18*z-.35*x)+.21*sin(2.2*x+2.14*z);
      const patch=ramp(-.63,.78,shelves),moist=1.-ramp(.38,3.18,bank);
      const onBank=ramp(.36,.77,slope);
      const cell=floor(x*.69)*1000+floor(z*.69);
      if(bank>.41&&y<4.75&&!copses.has(cell)&&
         roll()<.148*tail*(.24+1.45*patch)*onBank*(1.-ramp(.2,4.75,y))){
        copses.add(cell);
        const h=(.75+2.83*roll())*(.57+.48*patch+.22*moist);
        const w=h*(.59+.41*roll());
        roots.push([y,plant(x,y-.06*h,z,h,w,roll)]);
        const r=.92*w+.34;
        ctx.drawImage(brush,x-r,z-r,r*2,r*2);
      }else if(bank<.88||roll()<.29*patch){
        const g=[y,face.x,face.y,face.z];
        const rock=roll()<tail*(bank<.48?.69:.164)*(1.09-.39*patch);
        if(rock){
          const size=(.16+roll()**2*1.28)*(.67+.59*moist);
          sprig('Rock',x,z,g,size,roll);
          ctx.drawImage(brush,x-size,z-size,size*2,size*2);
        }else if(bank>.076&&roll()<tail*(.14+.84*patch)){
          const s=(.31+.61*roll())*(.64+.58*onBank);
          sprig(roll()<.39?'fern':'tuft',x,z,g,s,roll);
        }
      }
    }
  }
  // Under the trees beyond Friendship Bridge, follow the actual slope.
  // Keep only this bend's triangles, in local coordinates for the bases.
  const ravine=[],roots=[];
  function bed(x,z){
    let y=-Infinity;
    for(const q of ravine){
      const dx=x-q[0],dz=z-q[2];
      const u=(dx*q[8]-dz*q[6])*q[9],v=(dz*q[3]-dx*q[5])*q[9];
      if(u>=0&&v>=0&&u+v<=1)y=max(y,q[1]+q[4]*u+q[7]*v);
    }
    return y;
  }
  function escarpment(){
    const stones=geology.outcrop(layer,'山坳 · 桥外松台',6514,'brook');
    let seed=8393;
    const draw=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const shelves=[
      [29.43,72.31,1.24,1.05,.65],[30.9,71.85,1.44,1.95,.73],[32.4,71.45,1.05,.75,.67],
      [33.55,72.73,1.24,.52,.81],[34.82,73.9,.81,1.27,.83],
      [35.33,72.96,1.66,.83,.84],[35.55,75.21,1.14,1.98,.81],
      [36.22,76.11,1.38,.59,.69],[37.53,77.46,.88,1.34,.73],
      [37.27,75.16,1.23,1.21,.8],[39.26,78.12,1.01,.74,.93],
      [39.92,79.19,1.1,1.52,.56],[40.73,79.44,.85,1.44,.69],
      [41.81,80.3,.94,.61,.53],[42.37,81.66,1.21,.75,.82],
      [38.37,78.69,.77,1.06,.55],[38.66,77.1,.6,.81,.54],
      [37.73,75.28,.57,1.56,.65],[38.44,75.21,.9,1.15,.67],
      [35.24,71.25,.93,.74,.71],[36.37,72.71,.71,1.55,.91]
    ];
    for(const [x,z,w,h,d] of shelves){
      const y=bed(x,z);
      if(!Number.isFinite(y))continue;
      const yaw=Math.atan2(bed(x+.29,z)-bed(x-.29,z),bed(x,z+.29)-bed(x,z-.29))+.35*(draw()-.5);
      if(!Number.isFinite(yaw))continue;
      const tint=[0x978f7d,0x918575,0xaaa391,0x78766b][floor(draw()*4)];
      stones.block(x,y-h*(.652+.27*sin(z*13)),z,w,h,d,yaw,draw()-.42,.44+draw()*.51,.38*draw()-.19,tint,.22);
      for(let k=0;k<2;k++){
        const a=w*(draw()*2-1),b=-d*(.56+.62*draw());
        const u=x+a*cos(yaw)+b*sin(yaw),v=z+b*cos(yaw)-a*sin(yaw),ground=bed(u,v);
        if(!Number.isFinite(ground))continue;
        const scale=.121+.36*draw();
        stones.block(u,ground-.22*scale,v,scale*w,scale*h,scale*d,yaw+.4*draw()-.2,
          draw()-.6,.36,draw()*.27-.17,tint,.27);
      }
      ctx.drawImage(brush,x-w,z-w,2*w,2*w);
    }
    const crag=stones.build();
    if(!crag)return;
    const {min:lo,max:hi}=crag.geometry.boundingBox;
    // Keep each original species, heading and planting depth. Only move
    // the tree up by the rock above the old soil, before batching it.
    for(const [soil,tree] of roots){
      const {x,z}=tree;
      if(x<lo.x||x>hi.x||z<lo.z||z>hi.z)continue;
      const lift=stones.onRock(x,z)-soil;
      if(lift>0){
        tree.y+=lift;
        tree.matrix.elements[13]+=lift;
      }
    }
    for(const [x,z,w,,d] of shelves){
      for(let k=0;k<7;k++){
        const u=x+w*(draw()-.5)*1.8,v=z+d*(draw()-.5)*1.9;
        const y=stones.onRock(u,v);
        if(!Number.isFinite(y)||y<bed(u,v)+.05)continue;
        const r=.089;
        if(min(stones.onRock(u+r,v),stones.onRock(u-r,v),
               stones.onRock(u,v+r),stones.onRock(u,v-r))<y-.12)continue;
        sprig(draw()<.71?'fern':'tuft',u,v,[y,0,1,0],.16+draw()*.36,draw);
      }
    }
  }
  const bins=new Map();
  const occupied=new Set();
  const small=(navigator.deviceMemory||8)<=4;
  const step=small?2.74:1.85;
  for(const mesh of triangles){
    const p=mesh.geometry.attributes.position,idx=mesh.geometry.index.array;
    const at=(a,i)=>a.fromBufferAttribute(p,idx[i]).applyMatrix4(mesh.matrixWorld);
    for(let i=0;i<idx.length;i+=3){
      at(coast,i);at(east,i+1).sub(coast);at(west,i+2).sub(coast);
      const area=Math.abs(east.x*west.z-east.z*west.x);
      if(area<.013)continue;
      terrainHeight(coast,east,west);
      if(coast.x>23&&coast.x<51&&coast.z>62&&coast.z<92){
        ravine.push([coast.x,coast.y,coast.z,east.x,east.y,east.z,
          west.x,west.y,west.z,1/(east.x*west.z-east.z*west.x)]);
      }
      if(coast.y< -4.5)continue;
      const slope=area/hypot(area,east.y*west.z-east.z*west.y,east.x*west.y-east.y*west.x);
      if(slope<.31)continue;
      channel(area,slope);
      const count=floor(.5*area/(step*step)*1.26+random());
      for(let j=0;j<count;j++){
        let a=random(),b=random();
        if(a+b>1){a=1-a;b=1-b}
        const x=coast.x+a*east.x+b*west.x,z=coast.z+a*east.z+b*west.z;
        const y=coast.y+a*east.y+b*west.y,r=hypot(x,z);
        if(y<-.89||r<77||r>241)continue;
        const k=floor(x/step)*1000+floor(z/step);
        if(occupied.has(k))continue;
        const rain=sin(x*.132-z*.117)+.76*cos(x*.213+z*.164)+
          .54*sin(.718*x+.28*z+sin(z*.37))+.33*cos(.321*x-.49*z);
        const light=slope*.48+.39*ramp(.65,7,y)+.27*rain;
        const density=(.3+.63*ramp(.05,.99,light))*ramp(-1.15,1.97,y)*ramp(.31,.74,slope);
        if(random()>density)continue;
        occupied.add(k);
        const shelter=ramp(.36,.96,slope)*(.43+.57*ramp(-1.61,1.83,rain));
        const h=(1.15+random()*1.36)*(.73+.59*shelter)*(1.-.35*ramp(16,27,y));
        const slot=random()<.57*shelter&&y<17?(random()<.6?6:4):
          random()<.36?2:random()<.45?0:3;
        const w=h*(.83+.69*random())*(slot===2?.81:1.05);
        const footprint=1.04*w+.57;
        // The near pine and stone outcrop above the grove have full geometry.
        const overPath=inWalk(x,z,.22+.41*w)||hypot(x-61.84,z-58.75)<2.69;
        if(!overPath)ctx.drawImage(brush,x-footprint,z-footprint,footprint*2,footprint*2);
        const id=floor(x/92)*64+floor(z/92);
        let bin=bins.get(id);
        if(!bin)bins.set(id,bin=[]);
        const angle=random()*6.283,tone=random();
        const high=ramp(10,25,y);
        const scale=1.-.21*high;
        // Use real trunks on slopes seen from below the bridge.
        if(z>65&&hypot(x-41,z-77)<21){
          roots.push([y,plant(x,y-.073*h,z,h*scale,w*scale*.89,detail)]);
        }else if(!overPath)bin.push(x,y-.181*h*scale,z,h*scale,w*scale,slot,angle,light,tone);
      }
    }
  }
  escarpment();
  // Connect the foot of the old pine wood with the first exposed ridge.
  // Use the same ground triangles as the trail, including meadow and rock.
  function treeline(x0,x1,z0,z1,seed,broadleaf,exposure){
    const draw=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pitch=small?1.92:1.57;
    for(let i=x0;i<x1;i+=pitch)for(let j=z0;j<z1;j+=pitch){
      const x=i+draw()*pitch,z=j+draw()*pitch;
      const edge=exposure(x,z);
      if(edge<.01)continue;
      const g=groundAt(x,z,1.24,true);
      if(!g||g[0]<-1.43||g[0]>13.5||g[2]<.344)continue;
      const y=g[0],k=Math.round(x*1.2)*1000+Math.round(z*1.2);
      // Dense groups follow the moist hollows. Leave narrow runs of
      // bracken, gravel and light between groups instead of a solid hedge.
      const fold=.53*sin(.49*x+.31*z+.77*y)+.31*cos(.64*z-.28*x)+.16*sin(.49*z+1.4*x);
      const shade=ramp(-.73,.7,fold),cliff=1-ramp(.41,.86,g[2]);
      if(draw()<edge*(.29+.71*shade)*(1-.48*cliff)&&!nearTrees.has(k)){
        const h=(1.16+2.76*draw())*(.8+.58*shade)*(.72+.28*ramp(57,72,max(-x,z)))*(1-.48*cliff);
        const w=h*(.66+.49*draw());
        const t=plant(x,y-.029*h,z,h,w,draw,broadleaf);
        t.color.multiplyScalar(.75+.21*draw());
        nearTrees.add(k);
        const r=.68*w+.26;
        ctx.drawImage(brush,x-r,z-r,2*r,2*r);
      }else if(draw()<.86*edge){
        const rock=draw()<.29+.52*cliff;
        const s=rock?.32+.96*draw():.21+.49*draw();
        sprig(rock?'Rock':draw()<.32?'fern':'tuft',x,z,g,s,draw);
      }
    }
  }
  treeline(-86,-55,-12,39,18931,.45,(x,z)=>
    ramp(55,67,-x)*(1-ramp(75,86,-x))*ramp(-12,-1,z)*(1-ramp(24,39,z)));
  // The last S-bend of 步道 · 进山 turns back into the woods at z=73.
  treeline(-30,26,57,85,1673,.83,(x,z)=>
    ramp(57,68,z)*(1-ramp(75,85,z))*ramp(-30,-22,x)*(1-ramp(19,26,x))*
    (z>76?1:ramp(2.94,4.16,Math.abs(x+2.55-3.25*cos((z-58.57)*.308)))));

  const pixels=ctx.getImageData(0,0,side,side);
  for(let k=0;k<elevation.length;k++)pixels.data[4*k+2]=elevation[k];
  ctx.putImageData(pixels,0,0);

  // Crossed profiles with a shallow crown cap use three independent
  // projections of the same local tree. The UV offset selects its species.
  const wood=new T.MeshLambertMaterial({map:maps.slope,alphaTest:.258,side:T.DoubleSide});
  wood.customProgramCacheKey=()=> 'ridge-timber-3';
  wood.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        attribute vec2 offsetUV;
        varying vec3 tip;
        varying vec3 tint,anchor;
        varying float coverage;`)
      .replace('#include <uv_vertex>',`#include <uv_vertex>
        vMapUv+=offsetUV;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        anchor=instanceMatrix[3].xyz;
        // Suppress the stripe from edge-on crown projections.
        vec3 axis=normalize(mat3(instanceMatrix)*normal);
        coverage=smoothstep(.052,.331,abs(dot(normalize(cameraPosition-anchor),axis)));
        tip=mat3(instanceMatrix)*vec3(position.x,position.y-.47,position.z);
        tint=vec3(.34+.89*smoothstep(.13,.86,position.y));`);
    shader.fragmentShader='varying vec3 tip;\n'+shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 tint,anchor;
        varying float coverage;`)
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
        vec3 radial=normalize(tip+vec3(.0,.0001,.0));
        normal=normalize(normal*.29+mat3(viewMatrix)*normalize(radial+vec3(.0,.82,.0)));`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        diffuseColor.rgb*=tint;
        // Beyond the valley, mip filters blend transparent texels from
        // neighbouring trees. Keep the crown silhouette on each projection.
        vec2 leaf=fract(vMapUv*vec2(4.,6.))-.5;
        float top=1.-step(.3333,vMapUv.y);
        float fir=step(.3333,vMapUv.y)*step(.5,fract(vMapUv.y*3.));
        float narrow=step(.50,vMapUv.x)*(1.-step(.75,vMapUv.x))*fir;
        vec2 q=leaf-vec2(.0,mix(.116,.0,top));
        q.x*=1.01+.41*narrow+.72*fir*max(.0,q.y);
        q.y*=1.03;
        vec2 footprint=fwidth(leaf);
        float fine=smoothstep(.046,.16,length(footprint));
        float cap=1.-smoothstep(.264,.437,length(q));
        float stem=(1.-smoothstep(.023,.04+min(.068,.47*footprint.x),abs(leaf.x)))
          *(1.-smoothstep(-.132,.04,leaf.y))*(1.-top);
        float crown=(diffuseColor.a*.81+.149)*cap;
        diffuseColor.a=coverage*mix(diffuseColor.a,max(crown,stem*.73),fine);
        diffuseColor.rgb*=mix(1.,.89+q.y*.53+.13*tint.y,fine);`)
      .replace('#include <fog_fragment>',`#include <fog_fragment>
        #ifdef USE_FOG
          float ridgeDist=length(anchor.xz);
          float humid=smoothstep(71.,191.,ridgeDist);
          float wash=smoothstep(81.,126.,ridgeDist);
          vec3 lift=fogColor*mix(vec3(.109,.193,.291),vec3(.39,.556,.739),humid);
          float mist=smoothstep(98.,218.,ridgeDist);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,lift*(.53+.33*tint.y),wash*(.46+.238*humid));
          gl_FragColor.rgb+=vec3(.011,.019,.029)*mist;
        #endif`);
  };
  const sheet=new T.BufferGeometry();
  const v=[],n=[],uv=[],ix=[];
  for(let a=0;a<3;a++){
    const base=v.length/3;
    for(let j=0;j<=1;j++)for(let i=0;i<=1;i++){
      const u=1.487*(i-.5),y=-.061+1.221*j;
      if(a===0) { v.push(u,y,0);n.push(0,0,1) }
      if(a===1) { v.push(0,y,-u);n.push(1,0,0) }
      if(a===2) { v.push(u,.647,1.487*(.5-j));n.push(0,1,0) }
      uv.push((.005+.99*i)*.25,(5-2*a+.005+.99*j)/6);
    }
    ix.push(base,base+1,base+3,base,base+3,base+2);
  }
  for(const [name,arr,size] of [['position',v,3],['normal',n,3],['uv',uv,2]])
    sheet.setAttribute(name,new T.BufferAttribute(Float32Array.from(arr),size));
  sheet.setIndex(ix);
  const pose=new T.Object3D(),color=new T.Color();
  for(const list of bins.values()){
    const count=list.length/9;
    const geometry=sheet.clone();
    const batch=new T.InstancedMesh(geometry,wood,count);
    const atlas=new batch.instanceMatrix.constructor(new Float32Array(count*2),2);
    geometry.setAttribute('offsetUV',atlas);
    batch.name='峡谷林带 · 溪岸以外';
    for(let i=0,j=0;i<count;i++,j+=9){
      const h=list[j+3],w=list[j+4],s=list[j+5],light=list[j+7],tone=list[j+8];
      pose.position.set(list[j],list[j+1],list[j+2]);
      pose.rotation.set(.11*(tone-.5),list[j+6],.086*(tone-.5));
      pose.scale.set(w,h,w*(.91+.24*tone));
      pose.updateMatrix();batch.setMatrixAt(i,pose.matrix);
      color.setRGB(.53+.34*tone,.71+.18*light,.76+.24*tone);
      color.multiplyScalar(.7+.33*tone);
      batch.setColorAt(i,color);
      atlas.setXY(i,(s%4)*.25,-floor(s/4)/6);
    }
    batch.computeBoundingSphere();
    layer.add(batch);
  }
};

// Eight growth habits. Near and middle trees share the same trunk and branch
// joints. Both side views and the top projection come from those same meshes.
window.makeSlopeTrees=function(T,maps){
  const {sin,cos,PI,sqrt,max,min}=Math,tau=2*PI;
  const vec=(x,y,z)=>new T.Vector3(x,y,z);
  const point=(p,x,y,z)=>p.clone().add(vec(x,y,z));
  const mix=(a,b,t)=>a.clone().lerp(b,t);
  const color=new T.Color();
  const bin=()=>({xyz:[],uv:[],rgb:[],indices:[]});
  function vertex(b,p,u,v,col,light){
    b.xyz.push(p.x,p.y,p.z);b.uv.push(u,v);
    color.setHex(col);
    b.rgb.push(color.r*light,color.g*light,color.b*light);
  }
  function geometry(b){
    const g=new T.BufferGeometry();
    for(const [name,a,size] of [['position',b.xyz,3],['color',b.rgb,3],['uv',b.uv,2]])
      g.setAttribute(name,new T.BufferAttribute(Float32Array.from(a),size));
    g.setIndex(b.indices);
    g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    return g;
  }
  const timber=new T.MeshStandardMaterial({map:maps.bark,normalMap:maps.barkN,vertexColors:true,roughness:.94});
  timber.normalScale.set(1.22,1.22);
  function foliage(map,threshold){
    const m=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:threshold,
      side:T.DoubleSide,emissive:0x070902});
    m.alphaToCoverage=true;
    return m;
  }
  let singles;
  const conifer=foliage(maps.shoots,.30),summer=foliage(maps.hardwood,.31);

  // First branch, crown radius, lean, twist, girth, whorls, leaf form and palette.
  const habits=[
    [.266,.316,-.066,.031,.029,17,-1,[0xf2edac,0xcbe294,0x9fce89,0xcbd499]], // pine
    [.468,.294,.048,.029,.024,16,-1,[0xd1dcae,0xf9e2a8,0xdeda95,0xcfd58f]], // open crown
    [.188,.209,.014,.008,.026,22,-1,[0x99c9c4,0xb6d7bc,0xd6e4c3,0xaae3cf]], // fir
    [.381,.371,.115,.064,.034,14,-1,[0xcade99,0xcee6a2,0xd9cb72,0xf4e692]], // wind-pruned
    [.174,.343,.064,.034,.027,20,1,[0x776e2e,0x667b29,0x9e9e2c,0x94a33e]], // sunny oak
    [.221,.239,-.049,.027,.02,18,0,[0x556725,0x687e39,0x869536,0x727d35]], // birch
    [.241,.365,-.041,.043,.033,22,3,[0x407039,0x607e27,0x5f8631,0x869943]], // poplar
    [.255,.286,.058,.029,.026,19,2,[0xba701e,0xd28719,0x9f4b14,0xb99d23]] // turning maple
  ];
  return habits.map(([low,spread,lean,curve,girth,arms,leaf,palette],type)=>{
    let seed=741+25315*type;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const wide=leaf>=0,pale=type===5,slim=type===2,bent=type===3;
    const wood=pale?0xe7e5df:wide?0xc7bfae:0xe4c3ae;
    const axis=rand()*tau;
    const top=wide?(type===5?.81:.73):bent?.818:slim?.911:.899;
    const at=t=>vec(t*lean+curve*sin(t*7)*min(t*7,1),t,t*curve*cos(6*t+axis));
    const girthAt=t=>girth*(max(.062,1.08-.9*t/top)+.41*max(0,1-t*21));
    const nearWood=bin(),midWood=bin(),nearLeaves=bin(),midLeaves=bin();
    const slopeWood=bin(),slopeLeaves=bin();
    function stem(b,path,radii,n,spark=1){
      let axis=vec(1,0,0),d=0;
      for(let i=0;i<path.length;i++){
        const p=path[i],id=b.xyz.length/3;
        const dir=path[min(i+1,path.length-1)].clone().sub(path[max(0,i-1)]).normalize();
        if(Math.abs(dir.dot(axis))>.987)axis=vec(0,0,1);
        const cross=dir.clone().cross(axis).normalize();
        axis=cross.clone().cross(dir).normalize();
        if(i)d+=path[i-1].distanceTo(p);
        for(let j=0;j<=n;j++){
          const a=j*tau/n,r=radii[i]*(1+.077*sin(3*a+type+.53*i)+.027*sin(7*a-i));
          const v=p.clone().addScaledVector(axis,r*cos(a)).addScaledVector(cross,r*sin(a));
          vertex(b,v,j/n*max(.109,radii[0]*4.7),d*1.69+type*.13,wood,
            spark*(.91+min(.46,max(0,p.y)*.73))*(1+.078*sin(a+.51*i))*(pale?1.95:1.11));
          if(i&&j){
            const k=id+j,old=k-n-1;
            b.indices.push(old-1,old,k,k,k-1,old-1);
          }
        }
      }
    }
    // At arm's length the paired leaves arch away from the twig. Keep
    // the same branch anchors, palette and seed as the intermediate tree.
    const tips=[];
    function blades(){
      const b=bin();
      for(const [p,q,half,spin,tile,tone,light] of tips){
        const axis=q.clone().sub(p).normalize();
        const across=vec(0,1,0).cross(axis).normalize().applyAxisAngle(axis,spin);
        const root=b.xyz.length/3;
        for(const point of [p,q])for(const sign of [-1,1]){
          vertex(b,point.clone().addScaledVector(across,.00137*sign),.125,.125,0x785029,light*.67);
        }
        b.indices.push(root,root+1,root+2,root+2,root+1,root+3);
        for(let j=0;j<6;j++){
          const a=spin+.73+2.404*j;
          const u=((tile+j)%4)*.25,v=.75-.25*leaf,first=b.xyz.length/3;
          const pos=mix(p,q,.096+.137*j);
          const size=half*(.651+.133*cos(a)+.081*sin(3.12*a));
          const dir=across.clone().applyAxisAngle(axis,j*2.704).multiplyScalar(1-.114*j);
          dir.y+=.143;
          dir.addScaledVector(axis,.52+.149*j).normalize();
          const side=vec(0,1,0).cross(dir).normalize().applyAxisAngle(dir,.74*sin(a*1.38));
          const normal=dir.clone().cross(side);
          const strength=light*(.83+.079*j+.142*sin(2.13*a));
          for(let k=0;k<=2;k++){
            const t=.5*k,stem=pos.clone().addScaledVector(dir,size*t);
            stem.y+=size*(.139*k*(2-k)-t*t*(.148+.09*cos(a)));
            for(let i=-1;i<=1;i++){
              const point=stem.clone().addScaledVector(side,.523*i*size);
              point.addScaledVector(normal,-.173*Math.abs(i)*size);
              vertex(b,point,u+.125+i*.12,v+.002+.246*t,tone,strength*(.629+.52*t+.181*i));
            }
            if(k)for(let i=0;i<2;i++){
              const n=first+3*k+i;
              b.indices.push(n-3,n-2,n,n,n-2,n+1);
            }
          }
        }
      }
      tips.length=0;
      singles??=foliage(window.woodlandLeaves(T,false,true),.31);
      return {kind:'needle',g:geometry(b),mat:singles};
    }
    function spray(b,p,q,r,spin,tile,tone,exposure,near){
      if(wide&&near)tips.push([p,q,r,spin,tile,tone,exposure]);
      const dir=q.clone().sub(p).normalize();
      const side=vec(0,1,0).cross(dir).normalize().applyAxisAngle(dir,spin);
      const first=b.xyz.length/3,n=near?2:1;
      const u=wide?(tile%4)*.25:(tile%2)*.5,v=wide?.75-.25*leaf:Math.floor(tile/2)*.5;
      for(let j=0;j<=n;j++){
        const t=j/n,m=mix(p,q,t);
        if(near&&j===1)m.y+=r*(wide?.085:-.176);
        const half=r*(wide?.86:.81)+(j===1&&near?.19*r:0);
        for(const sign of [-1,1]){
          const pos=m.clone().addScaledVector(side,half*sign);
          const X=wide?u+.125+sign*.122:u+.004+t*.491;
          const Y=wide?v+.002+.245*t:v+.25+.244*sign;
          vertex(b,pos,X,Y,tone,exposure*(.78+.44*t));
        }
        if(j){
          const k=first+j*2;
          b.indices.push(k-2,k-1,k,k,k-1,k+1);
        }
      }
    }
    const levels=[-.048,.012,.051,.13,.246,.376,.524,.679,.809,.94,1].map(v=>v*top);
    stem(nearWood,levels.map(at),levels.map(girthAt),10);
    stem(midWood,levels.map(at),levels.map(girthAt),5);
    const trunk=[levels[0],levels[4],levels[6],levels[9]];
    stem(slopeWood,trunk.map(at),trunk.map(girthAt),4);
    for(let i=0;i<arms;i++){
      const u=(i+.37*rand())/arms;
      const tier=type===0?.77*Math.floor(u*6)/5+.23*u:bent?.63*Math.floor(u*4)/3+.37*u:u;
      const t=low+(top-low)*tier;
      const az=axis+2.39996*i+rand()*.28;
      const base=at(t);
      const profile=wide?.57+.46*sin(.53+u*3.18):slim?1.07-u*.83:bent?.98-.27*u:.64+.38*sin(.76+u*3.06);
      // Birch leaders fork at different heights, with the older boughs
      // drooping on one side. Keep their roots fixed through the detail levels.
      const length=spread*(.63+.46*rand())*profile*(pale?1+.26*sin(i*4.13):1);
      const lift=wide?(.139+.101*rand())*(1.19-.71*u):slim?length*(-.13+rand()*.32):(.024+.054*rand());
      const x=cos(az)*length,z=sin(az)*length;
      const knee=point(base,x*.49,lift*.25-length*(slim?.17:.072),z*.51);
      const end=point(base,x,lift-(pale?.42*length*(1-u):0),z);
      const start=mix(base,knee,.39);
      start.y-=length*.039;
      const r=girth*(.47-.28*u);
      stem(nearWood,[base,start,knee,end],[r,r*.76,r*.53,.002],6,1.02);
      stem(midWood,[base,knee,end],[r,r*.49,.002],4,.97);
      const brightness=(.57+.91*u)*(.86+.37*rand());
      // Far enough that twigs are smaller than a pixel, but the crown is
      // still wide enough to reveal a crossed plane. Keep the true branch
      // directions, including each tree's windward and leeward limbs.
      const extent=(pale?.116:wide?.137:.123)*(slim?1.39-.83*u:.94+.21*sin(2.4*i));
      const spoke=point(end,.04*cos(az),wide?.053:.015,.04*sin(az));
      const offset=point(base,-r*sin(az),r,r*cos(az));
      const startIndex=slopeWood.xyz.length/3;
      for(const p of [offset,point(base,r*sin(az),-r,-r*cos(az)),spoke])
        vertex(slopeWood,p,.48,p.y*1.6,wood,.77+u*.34);
      slopeWood.indices.push(startIndex,startIndex+1,startIndex+2);
      for(let j=0;j<4;j++){
        const a=az+(j-1.5)*1.236+.28*sin(i*7.23);
        const lift=pale?.94*u-.28+.45*sin(i*2.1+j):wide?.64+.25*sin(3*i+j):.12+.25*sin(1.36*i+j);
        const tip=point(spoke,extent*cos(a),extent*lift,extent*sin(a));
        const reach=mix(knee,end,j*.139);
        const yaw=(j*1.156+az*.87)%3.1416;
        const hue=palette[(i*3+j)%palette.length];
        spray(slopeLeaves,reach,tip,extent*(wide?1.22:.98),yaw,(i*7+j)%4,hue,
          brightness*(wide?1.124:1.235)*(1.+.16*cos(i+j*2)),false);
      }
      const count=wide?4:3;
      for(let j=0;j<count;j++){
        const a=az+(j?((j%2?1:-1)*(.71+rand()*.89)):0);
        const p=mix(knee,end,j===0?.793:.076+.58*rand());
        const distance=length*(.22+.34*rand());
        const reach=wide?.058+.049*rand():.013+.041*rand();
        const tip=point(p,distance*cos(a),reach,distance*sin(a));
        stem(nearWood,[p,mix(p,tip,.57),tip],[r*.41,r*.246,.00137],4);
        const count=wide?10:8;
        for(let k=0;k<count;k++){
          const angle=a+2.39996*k+.32*rand();
          const scale=(wide?.113:.085)*(1.01+.64*rand())*(slim?1-.27*u:1);
          const rise=pale?rand()*1.25-.65+.31*u:wide?rand()*1.14-.31:rand()*.79-.16+(bent?-.135:.041);
          const yaw=(k<4?1.57*(k%2):.29*rand())-.24+.58*rand();
          const outset=point(tip,cos(angle)*scale,rise*scale,sin(angle)*scale);
          const hue=palette[Math.floor(rand()*palette.length)];
          const extra=pale?.89:wide?1.044:1.18;
          const light=brightness*extra*(.83+.28*rand())*(1+.29*rise);
          const width=scale*(wide?.454:.405),tile=(i*3+j*5+k)%4;
          spray(nearLeaves,mix(p,tip,.21+.72*rand()),outset,width,yaw,tile,hue,light,true);
          if(k<5)spray(midLeaves,p,point(outset,.012*cos(angle),.011,.014*sin(angle)),width*1.54,yaw,tile,hue,light,false);
        }
      }
    }
    const parts=(trunk,leaves)=>[
      {kind:'bark',g:geometry(trunk),mat:timber},
      {kind:'needle',g:geometry(leaves),mat:wide?summer:conifer}
    ];
    return {blades:wide?blades:null,near:parts(nearWood,nearLeaves),middle:parts(midWood,midLeaves),slope:parts(slopeWood,slopeLeaves)};
  });
};
