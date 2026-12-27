// Shared geometry and materials for 启程峰. The main page passes its own Three.js classes.
window.loadLixingNature = async function (T) {
  const { Vector3, Group, Color, Matrix4, Mesh, MeshStandardMaterial, MeshLambertMaterial, InstancedMesh,
    BufferGeometry, BufferAttribute, Object3D, Texture, CanvasTexture, PlaneGeometry, DoubleSide, RepeatWrapping } = T;
  const maps = {}, meshes = {}, inline = window.peakLocalAssets || {};
  const files = {
    jointsN:'maps/joints.png', rock:'maps/rock.jpg', rockN:'maps/rock-n.jpg', soil:'maps/ground.jpg', soilN:'maps/ground-n.jpg',
    gravel:'maps/gravel.jpg', gravelN:'maps/gravel-n.jpg', bark:'maps/bark.jpg', barkN:'maps/bark-n.jpg',
    needle:'trees/needles.png', fern:'trees/fern.webp', card:'trees/pine-card.png', other:'trees/pine-card-b.png'
  };
  const images = Object.entries(files).map(async ([key, path]) => {
    const image = new Image();
    const texture = maps[key] = new Texture(image);
    if (!key.endsWith('N')) texture.colorSpace = 'srgb';
    if (path.startsWith('maps/')) texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.anisotropy = key === 'needle' ? 4 : 2;
    image.src = inline[path] || 'nature/' + path;
    await image.decode();
    texture.needsUpdate = true;
  });
  const file = await fetch(inline['trees/forest.bin'] || 'nature/trees/forest.bin');
  if (!file.ok) throw Error('林地模型未能载入');
  const buffer = await file.arrayBuffer();
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, new DataView(buffer).getUint32(0, true))));
  for (const [species, parts] of Object.entries(header)) {
    meshes[species] = parts.map(({kind,start,count,index,indices}) => {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(buffer,start,count*3),3));
      g.setAttribute('normal', new BufferAttribute(new Float32Array(buffer,start+count*12,count*3),3));
      g.setAttribute('uv', new BufferAttribute(new Float32Array(buffer,start+count*24,count*2),2));
      g.setIndex(new BufferAttribute(new Uint16Array(buffer,index,indices),1));
      return {kind,g};
    });
  }
  await Promise.all(images);

  // A repeatable noise tile for the high, wind-stretched cloud layer.
  const air=document.createElement('canvas');
  air.width=air.height=128;
  const skyCtx=air.getContext('2d'), pixels=skyCtx.createImageData(128,128);
  let weatherSeed=2781;
  for (let i=0;i<pixels.data.length;i+=4) {
    weatherSeed=(Math.imul(weatherSeed,1664525)+1013904223)>>>0;
    pixels.data[i]=weatherSeed>>>24;
    pixels.data[i+3]=255;
  }
  skyCtx.putImageData(pixels,0,0);
  maps.sky=new CanvasTexture(air);
  maps.sky.wrapS=maps.sky.wrapT=RepeatWrapping;

  // A plan-view occlusion mask anchors roots and stones even in diffuse light.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0,0,2048,2048);
  const stamp = document.createElement('canvas');
  stamp.width = stamp.height = 64;
  const brush = stamp.getContext('2d'), falloff = brush.createRadialGradient(32,32,0,32,32,32);
  for (const [r,a] of [[0,.95],[.15,.78],[.52,.28],[1,0]]) falloff.addColorStop(r,'rgba(21,21,21,'+a+')');
  brush.fillStyle = falloff;
  brush.fillRect(0,0,64,64);
  maps.shade = new CanvasTexture(canvas);
  maps.shade.flipY = false;
  function shade(x,z,r,opacity) {
    ctx.globalAlpha = opacity;
    ctx.drawImage(stamp,1024+14*(x-r),1024+14*(z-r),28*r,28*r);
  }

  // One moving front crosses the meadow, the understory and the crowns.
  const breeze={value:0};
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motion=reducedMotion ? .24 : 1;
  const windField=`
    uniform float breezeTime;
    float arrival(vec2 at){return breezeTime-dot(at,vec2(.158,.069));}
    float gustAt(float t){
      return smoothstep(-.27,.83,sin(.87*t+.71*sin(.36*t))+.24*sin(1.46*t));
    }`;

  // World-space sampling keeps strata continuous over adjacent meshes and rotated instances.
  const geology=window.lixingGranite(T,maps);
  const surfaces = new Map();
  function surface(base, mode) {
    const id = mode + ':' + base.uuid;
    if (surfaces.has(id)) return surfaces.get(id);
    const material = base.clone();
    if (mode==='cliff'||mode==='tread'||mode==='distant') {
      surfaces.set(id,geology.finish(material,mode));
      return material;
    }
    material.customProgramCacheKey = () => 'lixing-relief-10-' + mode;
    material.onBeforeCompile = shader => {
      const [albedo, normal] = mode === 'meadow' ? [maps.soil,maps.soilN] :
        mode === 'shore' ? [maps.gravel,maps.gravelN] : [maps.rock,maps.rockN];
      Object.assign(shader.uniforms,{ reliefMap:{value:albedo}, reliefN:{value:normal},
        rootShade:{value:maps.shade}, litter:{value:maps.soil}, ledgeRock:{value:maps.rock}, ledgeFault:{value:maps.jointsN} });
      if (mode==='meadow') shader.uniforms.breezeTime=breeze;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
          varying vec3 fieldPos;
          ${mode==='meadow' ? windField+'\nvarying float grassLight;' : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 localField = vec4(transformed,1.);
          #ifdef USE_INSTANCING
            localField = instanceMatrix * localField;
          #endif
          fieldPos = (modelMatrix*localField).xyz;
          ${mode==='meadow' ? `
            float timeAtPatch=arrival(fieldPos.xz);
            grassLight=gustAt(timeAtPatch)*(.48+.52*sin(3.65*timeAtPatch));
          ` : ''}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 fieldPos;
          ${mode==='meadow' ? 'varying float grassLight;' : ''}
          uniform sampler2D reliefMap,reliefN,rootShade,litter,ledgeRock,ledgeFault;
          vec3 strata(sampler2D tex,vec3 q,vec3 w){
            return texture2D(tex,q.zy).rgb*w.x+texture2D(tex,q.xz).rgb*w.y+texture2D(tex,q.xy).rgb*w.z;
          }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 nField=normalize(cross(dFdx(fieldPos),dFdy(fieldPos)));
          vec3 weights=pow(abs(nField),vec3(3.));
          weights/=max(.001,weights.x+weights.y+weights.z);
          vec3 qField=fieldPos*${mode==='meadow'?'.26':mode==='shore'?'.79':mode==='scree'?'.84':'.29'};
          qField.y+=qField.x*.18+qField.z*.08;
          vec3 mineral=strata(reliefMap,qField,weights);
          float gray=dot(mineral,vec3(.28,.58,.14));
          float contact=texture2D(rootShade,fieldPos.xz*(14./2048.)+.5).r;
          float localDetail=1.-smoothstep(.055,.31,length(fwidth(fieldPos)));
          vec3 soil=texture2D(litter,fieldPos.xz*.165+fieldPos.y*.041).rgb;
          float ledge=smoothstep(.56,.92,nField.y)*(1.-smoothstep(27.,41.,fieldPos.y));
          ${mode==='meadow'? `
            vec3 grain=mix(vec3(gray),mineral,.17);
            vec3 baseGrass=diffuseColor.rgb*vec3(.83,1.02,.82);
            diffuseColor.rgb=baseGrass*clamp(.46+5.7*grain,.48,1.56);
            vec3 duff=strata(litter,fieldPos*.68,weights);
            vec3 needles=duff*vec3(.92,1.17,1.08);
            float clearing=clamp(.41+(1.-contact)*.44+(.14-soil.r)*1.91,.05,.86);
            diffuseColor.rgb=mix(diffuseColor.rgb,needles,localDetail*clearing);
            // Distant grass catches the light in bands as the wind crosses it.
            float sward=smoothstep(.49,.9,nField.y)*smoothstep(.25,.88,contact)*(1.-.85*clearing);
            diffuseColor.rgb*=1.+vec3(.14,.115,.065)*grassLight*sward*${motion.toFixed(3)};
          `: `
            vec3 quartz=mix(vec3(gray),mineral,.28)*vec3(.94,1.,1.11);
            diffuseColor.rgb=mix(diffuseColor.rgb*clamp(.37+4.2*gray,.44,1.55),quartz,.48);
            // The scree below the snowline weathers to the same pale grey as its host wall.
            float upperScree=smoothstep(9.,37.,fieldPos.y);
            vec3 shale=mix(vec3(.095,.098,.109),vec3(.408,.416,.431),smoothstep(.026,.24,gray));
            diffuseColor.rgb=mix(diffuseColor.rgb,shale,upperScree*.85);
          `}
          ${mode==='meadow'?`
            float loam=localDetail*(1.-smoothstep(2.,5.,fieldPos.y));
            vec3 debris=duff;
            float grassLine=smoothstep(.063,.144,soil.g);
            vec3 substrate=mix(debris*vec3(.91,1.13,1.39),soil*vec3(.67,1.59,1.16),grassLine);
            diffuseColor.rgb=mix(diffuseColor.rgb,substrate,loam*.66);
            // The thin humus breaks into granite on steep banks. A projection along
            // each slope avoids long bands of top-down grass over a vertical gully.
            float cut=(1.-smoothstep(.35,.83,nField.y+.31*(gray-.11)))*(.6+.37*localDetail);
            vec3 outcrop=strata(ledgeRock,qField*1.42,weights);
            float split=strata(ledgeFault,qField*.23,weights).b;
            float pale=dot(outcrop,vec3(.3,.55,.15));
            vec3 gneiss=mix(vec3(.096,.11,.126),vec3(.33,.31,.26),smoothstep(.02,.27,pale));
            vec3 saxifrage=mix(gneiss,gneiss*vec3(.59,.84,.33),smoothstep(.064,.181,gray));
            diffuseColor.rgb=mix(diffuseColor.rgb,saxifrage*clamp(.43+.95*split,.53,1.23),cut);
          `:""}
          diffuseColor.rgb*=mix(.44,1.,max(contact,smoothstep(14.,37.,fieldPos.y)*.67));`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec2 sideX=texture2D(reliefN,qField.zy).rg*2.-1.;
          vec2 sideY=texture2D(reliefN,qField.xz).rg*2.-1.;
          vec2 sideZ=texture2D(reliefN,qField.xy).rg*2.-1.;
          vec3 bump=vec3(0.,sideX.yx)*weights.x+vec3(sideY.x,0.,sideY.y)*weights.y+vec3(sideZ,0.)*weights.z;
          normal=normalize(normal+mat3(viewMatrix)*bump*(.24+.49*localDetail));`);
    };
    surfaces.set(id,material);
    return material;
  }
  function makeTalus(BufferGeometry, BufferAttribute, seed) {
    // Intersect a jointed block, then bevel its worn ridges with a second ring.
    let state = (Math.imul(Math.floor(seed * 65537), 2654435761) ^ 0x71672bef) >>> 0;
    const rand = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
    const centered = () => rand() * 2 - 1;
    const dot = (a,b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
    const cross = ([x,y,z],[u,v,w]) => [y*w-z*v,z*u-x*w,x*v-y*u];
    const mul = (a,t) => a.map(x => x*t);
    const sub = (a,b) => a.map((x,i) => x-b[i]);
    const mix = (a,b,t) => a.map((x,i) => x*(1-t)+b[i]*t);
    const norm = a => mul(a,1/(Math.hypot(...a)||1));
    const cuts = [];
    function plane(v,d) { cuts.push({n:norm(v), d, loop:[]}); }
    const tilt = centered()*.31, dip = centered()*.25;
    plane([tilt,1,dip],.72+rand()*.26);
    plane([-tilt*.5,-1,-dip*.3],.81);
    for (let i=0;i<8;i++) {
      const t=i*Math.PI/4 + .15*centered();
      plane([Math.cos(t),.29*centered(),Math.sin(t)],.84+.14*centered()+(i%2)*.17);
    }
    for (let i=0;i<7;i++) {
      const t=2*Math.PI*i/7+.26*centered();
      plane([Math.cos(t), (i%2 ? -1:1)*(.56+rand()*.66), Math.sin(t)],.87+.18*centered());
    }
    const raw=[], pos=[], indices=[], shared=new Map();
    for(let i=0;i<cuts.length-2;i++) for(let j=i+1;j<cuts.length-1;j++) {
      for (let k=j+1;k<cuts.length;k++) {
        const a=cuts[i],b=cuts[j],c=cuts[k];
        const u=cross(b.n,c.n),v=cross(c.n,a.n),w=cross(a.n,b.n);
        const den=dot(a.n,u);
        if (Math.abs(den)<1e-7) continue;
        const p=u.map((x,l)=>(x*a.d+v[l]*b.d+w[l]*c.d)/den);
        if(cuts.some(q=>dot(q.n,p)>q.d+1e-7))continue;
        for(const face of [a,b,c]) face.loop.push(raw.length);
        raw.push(p);
      }
    }
    const phase=rand()*6.28, lean=.23*centered(), shear=.16*centered();
    const edgeLoss=.036+rand()*.042;
    function vertex(p) {
      const [x,y,z]=p;
      const layer=y+tilt*x+dip*z;
      const fault=.014*Math.sin(x*6+z*5+y*.63+phase)+.012*Math.sin(z*13-x*9+phase);
      const worn=1+fault+.024*Math.tanh(3*Math.sin(layer*10+phase));
      pos.push([(x+lean*y)*worn,y+fault*.77+.016*Math.sin(x*5-z*3+phase),(z+shear*y)*worn]);
      return pos.length-1;
    }
    function boundary(i,j) {
      const key=Math.min(i,j)*256+Math.max(i,j);
      if (!shared.has(key)) {
        const erosion=edgeLoss * (i===j ? 1 : 1-.42*Math.min(1, Math.hypot(...sub(raw[i],raw[j]))*2));
        shared.set(key,vertex(mul(mix(raw[i],raw[j],.5),1-erosion)));
      }
      return shared.get(key);
    }
    for(const face of cuts) {
      const {n,loop}=face;
      if(loop.length<3)continue;
      const center=raw[loop[0]].map((_,k)=>loop.reduce((s,i)=>s+raw[i][k],0)/loop.length);
      const U=norm(sub(raw[loop[0]],center)),V=cross(n,U);
      const angle=i=>Math.atan2(dot(sub(raw[i],center),V),dot(sub(raw[i],center),U));
      loop.sort((a,b)=>angle(a)-angle(b));
      const outer=[],inner=[],c=vertex(mul(center,1+.012*centered()));
      const bevel=.15+.13*rand();
      function pair(i,j) {
        outer.push(boundary(i,j));
        inner.push(vertex(mul(mix(mix(raw[i],raw[j],.5),center,bevel),.993)));
      }
      loop.forEach((i,k)=>{ pair(i,i);pair(i,loop[(k+1)%loop.length]); });
      for(let k=0;k<outer.length;k++) {
        const m=(k+1)%outer.length;
        indices.push(outer[k],outer[m],inner[m], outer[k],inner[m],inner[k], c,inner[k],inner[m]);
      }
    }
    const size=[1,.58+.11*centered(),.8+.1*centered()];
    for(let k=0;k<3;k++) {
      const values=pos.map(p=>p[k]),min=Math.min(...values),max=Math.max(...values);
      for(const p of pos)p[k]=((p[k]-min)/(max-min)-.5)*size[k]+(k===1 ? .13 : 0);
    }
    const geom=new BufferGeometry();
    geom.setAttribute('position',new BufferAttribute(new Float32Array(pos.flat()),3));
    geom.setIndex(new BufferAttribute(new Uint16Array(indices),1));
    geom.computeVertexNormals();
    geom.computeBoundingSphere();
    return geom;
  }

  // Small, two-sided surfaces for curling leaves, winged pine seeds and insect wings.
  function foldedMesh(build) {
    const xyz=[],rgb=[],indices=[],color=new Color();
    function vertex(x,y,z,tint) {
      xyz.push(x,y,z);
      color.setHex(tint);
      rgb.push(color.r,color.g,color.b);
      return xyz.length/3-1;
    }
    build(vertex,indices);
    const g=new BufferGeometry();
    g.setAttribute('position',new BufferAttribute(new Float32Array(xyz),3));
    g.setAttribute('color',new BufferAttribute(new Float32Array(rgb),3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  function smooth(u) {
    u=Math.max(0,Math.min(1,u));
    return u*u*(3-2*u);
  }
  function createLitter(layer,pines,hardwoods) {
    const pose=new Object3D(), nearby=[];
    const material=new MeshLambertMaterial({side:DoubleSide,vertexColors:true});
    const flakes=[false,true].map(leaf=>{
      const g=foldedMesh((point,faces)=>{
        const widths=leaf ? [.01,.36,.49,.39,.22,.01] : [.036,.14,.15,.18,.13,.01];
        for (let j=0;j<widths.length;j++) {
          const x=j*.2-.5,y=.34*x*x;
          const k=point(x,y+x*.06,-widths[j],leaf ? 0xd09038 : 0xefca80);
          point(x,y-.065,0,leaf ? 0xf2c267 : j<2 ? 0x653b17 : 0xd59f50);
          point(x,y-x*.1,widths[j],leaf ? 0xab5621 : 0xf5d994);
          if (j) faces.push(k-3,k,k+1,k-3,k+1,k-2,k-2,k+1,k+2,k-2,k+2,k-1);
        }
      });
      const mesh=new InstancedMesh(g,material,18);
      mesh.frustumCulled=false;
      mesh.visible=false;
      mesh.name=leaf ? '风中落叶' : '带翅松籽';
      layer.add(mesh);
      return mesh;
    });
    return function drift(camera,changed) {
      if (changed) {
        nearby.length=0;
        for(const group of [pines,hardwoods]) for(const p of group) {
          const {x,y,z,h}=p;
          const dist2=(camera.position.x-x)**2+(camera.position.y-y)**2+(camera.position.z-z)**2;
          if (dist2>100 || h<1) continue;
          const dist=Math.sqrt(dist2);
          const seed=Math.abs(Math.sin(x*8.16+z*3.71)*438.16);
          nearby.push({x,y,z,h,seed,leaf:group===hardwoods,fade:1-smooth((dist-6)/4)});
        }
      }
      for(const mesh of flakes) mesh.count=0;
      for (const {x,y,z,h,seed,leaf,fade} of nearby) {
        const mesh=flakes[+leaf];
        if(mesh.count>=18) continue;
        // Release one seed or leaf on selected gusts, only at its parent crown.
        const t=breeze.value-x*.158-z*.069;
        const front=.87*t+.71*Math.sin(.36*t);
        const cycle=Math.floor(front/(Math.PI*2));
        if ((cycle+Math.floor(seed))%(leaf ? 2 : 3)!==0) continue;
        const u=(front-cycle*Math.PI*2-.28-(seed%1)*1.1)/3.7;
        if(u<=0 || u>=1) continue;
        const flutter=seed+u*13, drift=h*(.58*u+.067*Math.sin(flutter));
        pose.position.set(x+.12*Math.cos(seed)+drift, y+h*(.294-.77*u+.019*Math.sin(2*flutter)),
          z+.12*Math.sin(seed)+.41*drift+.10*Math.cos(flutter));
        pose.rotation.set(flutter*1.4,.9*flutter,.73*Math.cos(flutter));
        pose.scale.setScalar((leaf ? .073 : .048)*fade*smooth(9*u)*smooth(9*(1-u)));
        pose.updateMatrix();
        mesh.setMatrixAt(mesh.count++,pose.matrix);
      }
      for(const mesh of flakes) {
        mesh.visible=mesh.count>0;
        if(mesh.visible) mesh.instanceMatrix.needsUpdate=true;
      }
    };
  }

  function createInsects(layer) {
    const {sin,cos,PI}=Math, solid=new MeshLambertMaterial({vertexColors:true,side:DoubleSide});
    const membrane=new MeshLambertMaterial({vertexColors:true,side:DoubleSide,transparent:true,opacity:.52,depthWrite:false});
    membrane.forceSinglePass=true;
    const tap=layer.userData.waterTap=new Vector3(0,0,-1);
    function bug(dragon) {
      const root=new Group();
      root.name=dragon?'溪上青蜓':'花间小蝶';
      root.visible=false;
      layer.add(root);
      const body=foldedMesh((point,faces)=>{
        // Rings along the thorax and tapered abdomen, plus two rounded eyes.
        function tube(rings,z) {
          rings.forEach(([x,r,c],i)=>{
            for(let j=0;j<8;j++) {
              const a=j*PI/4,k=point(x,r*cos(a),z+r*sin(a),c);
              const n=j===7 ? k-7 : k+1;
              if(i) faces.push(k-8,n-8,k,k,n-8,n);
            }
          });
        }
        if(dragon) {
          const segments=[[-.107,0,0x10272c]];
          for(let j=0;j<8;j++){
            const x=-.1+j*.011,r=.003+.00024*j;
            segments.push([x,r,0x103533],[x+.003,r,0x49cbb4],[x+.009,r,0x098388]);
          }
          tube([...segments,[-.008,.01,0x143332],[.004,.012,0x27aba6],[.014,.009,0x145e62],
            [.018,.006,0x10212c],[.027,.009,0x0d4344],[.033,0,0x101f27]],0);
          for (const s of [-1,1]) tube([[.016,0,0x0b2224],[.024,.008,0x154849],[.03,.006,0x28a598],[.033,0,0x123635]],s*.007);
        } else {
          tube([[-.032,0,0x39221a],[-.017,.004,0x301c14],[0,.005,0x6f4120],[.011,.004,0x34241e],[.016,0,0x151713]],0);
        }
      });
      root.add(new Mesh(body,solid));
      const wings=[];
      for(let pair=0;pair<2;pair++) {
        const g=foldedMesh((point,faces)=>{
          const outline=dragon ? [[0,0],[.009,.033],[.015,.078],[.011,.093],[.005,.099],
            [-.002,.097],[-.008,.08],[-.012,.047],[-.01,.012]] :
            [[0,0],[.015,.012],[.031,.039],[.032,.051],[.025,.06],[.011,.057],[-.008,.047],[-.02,.026],[-.015,.01]];
          const center=point(0,.003,dragon ? .049 : .027,dragon ? 0xb5e6e9 : 0xffc44a);
          for(let j=0;j<outline.length;j++) {
            const [x,z]=outline[j];
            const edge=dragon ? (j===2 || j===3 ? 0x204448 : 0xddf8ee) : 0x41231c;
            point(x,0,z,edge);
            point(x*.78,.001,z*.80,dragon ? 0x8ab2bd : j===3 ? 0xfff1b0 : 0xed7715);
          }
          for(let j=0;j<outline.length;j++) {
            const k=1+j*2,n=1+(j+1)%outline.length*2;
            faces.push(k,n,k+1,n,n+1,k+1,center,k+1,n+1);
          }
        });
        for(const side of [-1,1]) {
          const wing=new Mesh(g,dragon?membrane:solid);
          wing.position.set(pair ? -.009 : .007,.005,.002*side);
          wing.scale.set(1,1,side*(pair ? .84 : 1));
          wing.renderOrder=3;
          root.add(wing);
          wings.push({wing,pair,side});
        }
      }
      return {root,flap(t) {
        for(const {wing,pair,side} of wings) {
          const angle=dragon ? .09+.44*sin(105*t-1.35*pair) : .61+.77*sin(47*t-.15*pair);
          wing.rotation.set(-side*angle,side*(pair ? -.51 : .12),0,'YXZ');
        }
      }};
    }
    const dragon=bug(true), butterfly=bug(false);
    // Pauses between short flights. Headings refer to world space, not the camera.
    function flight(insect,keys,t) {
      const k=keys.findIndex(p=>p[0]>t),a=keys[k-1],b=keys[k];
      const f=smooth((t-a[0])/(b[0]-a[0]));
      const mix=i=>a[i]+f*(b[i]-a[i]);
      const heading=a[4]+Math.atan2(sin(b[4]-a[4]),cos(b[4]-a[4]))*f;
      insect.root.position.set(mix(1),mix(2),mix(3));
      insect.root.rotation.set(.12*sin(3.2*t),heading,.045*sin(5*t),'YXZ');
    }
    const creek=[
      [0,51.45,.39,15.88,-2.35],[2.1,50.42,.25,17.52,-2.34],[3.4,50.36,.27,17.56,-2.68],
      [4.8,49.88,.20,17.99,-2.78],[5.65,49.88,.21,17.99,-2.78],[6.55,50.12,.38,18.43,-.67],
      [8.9,50.19,.34,18.38,.87],[10.8,51.41,.43,15.94,1.04],[13,51.45,.39,15.88,-2.35]
    ];
    const daisies=[
      [0,10.46,1.29,39.16,.4],[2.3,10.72,1.075,39.04,.44],[4.1,10.72,1.067,39.04,.3],
      [5.3,10.50,1.16,38.82,2.05],[7.1,10.43,.914,38.38,1.72],[8.9,10.46,.90,38.36,1.56],
      [10.35,10.61,1.25,38.54,-2.19],[13.8,10.46,1.29,39.16,.4]
    ];
    const bank=new Vector3(50,-2.3,17.8), meadow=new Vector3(10.8,1.1,38.8);
    return (camera,daylight)=>{
      const t=breeze.value, sun=smooth((daylight-.12)/.55);
      const d=dragon.root, b=butterfly.root;
      const showDragon=sun*(1-smooth((camera.position.distanceTo(bank)-8)/5));
      const showButterfly=sun*(1-smooth((camera.position.distanceTo(meadow)-7)/4));
      tap.z=-1;
      d.visible=showDragon>0;
      b.visible=showButterfly>0;
      if(d.visible) {
        const local=t%13, age=local-5.24, dip=1-smooth(Math.abs(age)/.46);
        flight(dragon,creek,local);
        d.scale.setScalar(showDragon);
        d.position.x+=.042*cos(3.29*t)*(1-dip);
        d.position.z+=.033*sin(2.31*t)*(1-dip);
        d.position.y=-2.19-.019*d.position.z+(d.position.y+.018*sin(6*t))*(1-dip)+.038*dip;
        d.rotation.z+=dip*.41;
        dragon.flap(t);
        if(age>=0 && age<1.32 && showDragon>.7) tap.set(49.973,18.026+.084*age,age);
      }
      if(b.visible) {
        flight(butterfly,daisies,t%13.8);
        b.scale.setScalar(showButterfly);
        b.position.y+=.018*sin(t*6.7)+.012*sin(t*11.6);
        b.position.x+=.017*cos(t*6.1);
        butterfly.flap(t);
      }
    };
  }

  function populate({model, samples, groundAt, random}) {
    const layer = new Group(), trees = [], floor = [], remove = [], broadleaves = [];
    layer.name = '启程峰 · 林地与山溪';
    const pose = new Object3D(), up = new Vector3(0,1,0), point = new Vector3(), normal = new Vector3();
    const tint = new Color(), PI2 = 2*Math.PI;
    const leafyMaterials = new Map(), stemMaterials = new Map();
    function foliage(geometry, base, kind='pine') {
      const painted=kind==='painted', tree=kind==='pine'||kind==='card'||kind==='bark', soft=!painted && !tree;
      if (!geometry.hasAttribute('leafFlex')) {
        const {position:p,color:c} = geometry.attributes;
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        const height = geometry.boundingBox.max.y;
        const flex = new Float32Array(p.count);
        for (let i=0;i<p.count;i++) {
          // The original pines, aspens and oaks share brown wood with green or ochre leaves.
          if (painted && !(c.getY(i)>c.getX(i) || c.getY(i)>2.2*c.getZ(i))) continue;
          const h = Math.max(0,p.getY(i)/height);
          const tip = Math.min(1,Math.hypot(p.getX(i),p.getZ(i))*3.9/height);
          if (soft) {
            // Anchor the stem. Bending increases towards the tip and levels out at a flower head.
            const u=Math.min(1,h/.88);
            if (kind==='flower') flex[i]=height*.125*u*u*(3-2*u);
            else if (kind==='fern') flex[i]=height*.088*h*(.38+.62*tip);
            else if (kind==='lowFern') flex[i]=.034*Math.hypot(p.getX(i),p.getZ(i))*Math.min(1,h*4);
            else flex[i]=height*.21*h*(.26+.74*h);
          } else {
            flex[i] = .021*height*(painted ? .26+.45*h+.25*tip : h*(.7*h+.67*tip));
          }
        }
        geometry.setAttribute('leafFlex',new BufferAttribute(flex,1));
      }
      const materials=soft ? stemMaterials : leafyMaterials;
      if (materials.has(base)) return materials.get(base);
      const mat = base.clone();
      mat.customProgramCacheKey = () => soft ? 'lixing-stems-1' : 'lixing-crowns-5-'+kind;
      mat.onBeforeCompile = shader => {
        shader.uniforms.breezeTime = breeze;
        // The same root, silhouette and gust drive all levels, including the trunk.
        // A complementary dither lets the closer mesh replace its distant stand-in gradually.
        if (tree) {
          shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
            attribute vec2 crownState;
            varying vec2 crownBlend;
          `);
          shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
            varying vec2 crownBlend;
          `).replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
            if (crownBlend.x < .9999) {
              float grain=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
              if(crownBlend.x<0. ? grain < -crownBlend.x : grain >= crownBlend.x) discard;
            }
            diffuseColor.rgb*=mix(vec3(.54,.61,.62),vec3(1.18,1.13,.98),crownBlend.y);
          `);
          if(kind==='card'){
            shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
              normal=normalize(normal + mat3(viewMatrix)*vec3(0.,.94,0.));
            `);
          }
        }
        // The hand-shaped cliff pines and deciduous trees combine branches and
        // painted leaf clusters in the same mesh. Keep their original silhouettes.
        if(painted){
          shader.uniforms.oldBark={value:maps.bark};
          shader.uniforms.leafNoise={value:maps.sky};
          shader.vertexShader=shader.vertexShader
            .replace('#include <common>','#include <common>\nvarying vec4 limb;')
            .replace('#include <begin_vertex>',`#include <begin_vertex>
              limb=vec4(mat3(modelMatrix)*position,step(.0001,leafFlex));
            `);
          shader.fragmentShader=shader.fragmentShader
            .replace('#include <common>',`#include <common>
              varying vec4 limb;
              uniform sampler2D oldBark,leafNoise;
            `)
            .replace('#include <color_fragment>',`#include <color_fragment>
              vec2 barkUV=vec2(1.84*limb.x+1.26*limb.z,limb.y-.27*limb.z);
              float barkGrain=dot(texture2D(oldBark,barkUV).rgb,vec3(.35,.5,.15));
              float branchLight=clamp(.53+3.63*barkGrain,.58,1.54);
              float leafPatch=texture2D(leafNoise,limb.xy*.43+limb.z*vec2(.36,.21)).r;
              float leafLight=.71+.59*leafPatch;
              float detail=1.-smoothstep(.02,.115,length(fwidth(limb.xyz)));
              diffuseColor.rgb*=mix(1.,mix(branchLight,leafLight,limb.w),detail);
            `);
        }
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\n'+windField+'\nattribute float leafFlex;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            mat4 plantWorld = modelMatrix;
            #ifdef USE_INSTANCING
              plantWorld = modelMatrix * instanceMatrix;
            #endif
            mat3 axes = mat3(plantWorld);
            vec3 branch = axes*position;
            vec2 root = plantWorld[3].xz;
            ${soft ? 'root+=branch.xz;' : '#ifndef USE_INSTANCING\n root+=branch.xz;\n #endif'}
            float t = arrival(root);
            float gust = gustAt(t);
            float phase = dot(root,vec2(2.73,3.54));
            float bend = .54 + .42*sin(3.65*t+.66*sin(phase)) + .16*sin(5.73*t+phase);
            float rustle = sin(7.38*t+phase+dot(branch,vec3(3.5,5.6,-3.1)));
            vec3 wind = ${soft
              ? 'vec3(bend+.14*rustle, -.10*bend*bend, .41*bend+.16*rustle)'
              : 'vec3(bend, .23*rustle, .36*bend+.19*rustle)'};
            vec3 scale = vec3(length(axes[0]),length(axes[1]),length(axes[2]));
            vec3 local = (wind*axes)/scale;
            transformed += local * leafFlex * ${motion.toFixed(3)} * (.04+.96*gust);
            ${tree ? `
              float crown=smoothstep(.39,.99,position.y);
              transformed.y+=crownState.y*.26*position.y*(1.-position.y);
              transformed.xz*=1.+crownState.y*(.41*crown-.16)*smoothstep(.085,.25,length(position.xz));
              transformed.x+=crownState.y*.061*position.y*position.y;
              crownBlend=vec2(crownState.x,clamp(.14+.79*crown+.18*position.x-.12*position.z,.0,1.));
            ` : ''}
          `);
      };
      materials.set(base,mat);
      return mat;
    }

    // The baked banks and trails contain many plants in one mesh. Stalks and
    // petals are separate islands, so use the export's per-plant vertex runs.
    function groupedStems(obj) {
      const {position:p,color:c}=obj.geometry.attributes;
      const flex=new Float32Array(p.count);
      function bend(start,count,amount,stem=count) {
        let base=Infinity,top=-Infinity;
        for(let i=start;i<start+stem;i++) {
          base=Math.min(base,p.getY(i));
          top=Math.max(top,p.getY(i));
        }
        const height=top-base;
        if (height<.001) return;
        for(let i=start;i<start+count;i++) {
          const h=i>=start+stem ? 1 : (p.getY(i)-base)/height;
          flex[i]=amount*height*h*(.26+.74*h);
        }
      }
      const river=obj.userData.river_part;
      const runs={reed_plumes:[72,.145,24],iris:[52,.14,18],sedge:[7,.22]};
      const repeated=runs[river] || (/^春径/.test(obj.name) && [24,.145,24]);
      if (repeated) {
        const [stride,amount,stem]=repeated;
        if (p.count%stride) return;
        for(let i=0;i<p.count;i+=stride) bend(i,stride,amount,stem);
      } else if (/时蔬/.test(obj.name)) {
        // Each bed has a fixed mound of soil underneath its leaves.
        for(let i=0;i+259<=p.count;i+=259) bend(i+23,236,.06);
      } else if (/廊边花盆/.test(obj.name)) {
        for(let i=0;i+508<=p.count;i+=508)
          for(let j=i+108;j<i+508;j+=50) bend(j,50,.12,30);
      } else {
        const bank=/溪岸花草/.test(obj.name), station=/石缝雏菊/.test(obj.name);
        // First vertex colours distinguish grass, flowers and stones within a batch.
        for(let i=0;i<p.count;) {
          const r=Math.round(c.getX(i)*255),g=Math.round(c.getY(i)*255),b=Math.round(c.getZ(i)*255);
          const flower=bank ? g===62 : r===20;
          const stone=!flower && (bank ? b>=20 : station && b>g);
          const stride=bank ? (flower?100:stone?23:3) : (flower?(station?132:108):stone?156:12);
          if (i+stride>p.count || (!bank && !flower && !stone && r!==2)) return;
          if (!stone) bend(i,stride,flower ? .13 : .19,flower ? 24 : stride);
          i+=stride;
        }
      }
      obj.geometry.setAttribute('leafFlex',new BufferAttribute(flex,1));
      obj.material=foliage(obj.geometry,obj.material,'stem');
    }
    const mats = {
      bark: new MeshStandardMaterial({map:maps.bark, normalMap:maps.barkN, roughness:.93}),
      needle: new MeshLambertMaterial({map:maps.needle, alphaTest:.29, color:0xf6f4c9, emissive:0x111b09,side:DoubleSide}),
      fern: new MeshLambertMaterial({map:maps.fern, alphaTest:.36, emissive:0x161b08,side:DoubleSide})
    };
    // Leave sightlines to the gateway, two trail signs and the memorial trees.
    function onSightline(x,z) {
      return (x>-.4 && x<5.7 && z>37.8 && z<44) ||
        (Math.abs(x-34.7)<1.8 && Math.abs(z+27.9)<1.8) ||
        (Math.abs(x+20.8)<1.65 && Math.abs(z+23.25)<1.45) ||
        (x>47.7 && x<60.5 && z>48.7 && z<65.2);
    }
    function plant(x,y,z,height,width,draw=random) {
      const yaw = draw()*PI2, scale = height*(.82+draw()*.27);
      const aspect=Math.sin(.26*x+.13*z)+.68*Math.cos(.31*z-.17*x);
      const form=Math.max(-1,Math.min(1,.48*aspect+.69*Math.sin(2.08*x+1.71*z)-.46*smooth((y-22)/16)));
      pose.position.set(x,y-.052*height,z);
      pose.rotation.set((draw()-.5)*.14,yaw,(draw()-.5)*.12-.09*smooth((y-22)/16));
      pose.scale.set(width*(1+.22*form), height, scale*(1+.16*form));
      pose.updateMatrix();
      tint.setHex([0xfff7ba,0xbad7d6,0xebefad,0x9cbcb7,0xd1e5d6][Math.floor(draw()*5)]).multiplyScalar(.81+draw()*.41);
      tint.r*=1+.23*aspect;
      tint.b*=1-.19*aspect+.26*smooth((y-18)/15);
      trees.push({x,y:y+.5*height,z,h:height,form,matrix:pose.matrix.clone(),color:tint.clone()});
      if (Math.abs(x)<73 && Math.abs(z)<73 && !onSightline(x,z)) {
        shade(x,z,height*.68,.56);
        shade(x,z,height*.21,.85);
      }
    }

    // Each bent pine has a unique trunk. The export stores every pad of foliage
    // as a closed green island plus loose triangular spikes. Keep the complete
    // wood index and recover the position and spread of each island in 3D.
    const sprays=[], links=[];
    function recoverPine(obj){
      const g=obj.geometry,{position:p,color:c}=g.attributes;
      if(!g.index||!c)return;
      const ix=g.index.array,wood=[],groups=new Map(),parent=new Uint32Array(p.count);
      const green=i=>c.getY(i)>c.getX(i);
      for(let i=0;i<p.count;i++)parent[i]=i;
      function root(i){
        let r=i;
        while(r!==parent[r])r=parent[r];
        parent[i]=r;return r;
      }
      for(let i=0;i<ix.length;i+=3){
        const a=ix[i],b=ix[i+1],d=ix[i+2];
        if(!green(a)&&!green(b)&&!green(d)){wood.push(a,b,d);continue;}
        const r=root(a);
        parent[root(b)]=r;
        parent[root(d)]=r;
      }
      for(let i=0;i<p.count;i++)if(green(i)){
        const r=root(i);
        if(!groups.has(r))groups.set(r,{bounds:new T.Box3(),triangles:0});
        groups.get(r).bounds.expandByPoint(point.fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld));
      }
      for(let i=0;i<ix.length;i+=3){
        const group=groups.get(root(ix[i]));
        if(group)group.triangles++;
      }
      const crowns=[];
      for(const {bounds,triangles} of groups.values()){
        if(triangles<2)continue;
        const at=bounds.getCenter(new Vector3()),span=bounds.getSize(new Vector3());
        at.y-=span.y*.26;
        crowns.push({at,span,width:Math.max(span.x,span.z)});
      }
      if(!crowns.length||!wood.length)return;
      g.setIndex(wood);
      const anchors=[];
      for(const i of new Set(wood))anchors.push(new Vector3().fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld));
      // Tie each fan to the nearest surviving branch or larger fan.
      crowns.sort((a,b)=>b.width-a.width);
      for(const crown of crowns){
        const {at,width}=crown;
        let anchor,dist=Infinity;
        for(const v of anchors){
          const d=at.distanceToSquared(v);
          if(d<dist){dist=d;anchor=v;}
        }
        if(dist>.00001)links.push([anchor,at,.022*width]);
        anchors.push(at);sprays.push(crown);
      }
    }
    function growPineFans(){
      if(!sprays.length)return;
      let seed=20866;
      const draw=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const xyz=[],uv=[],flex=[],color=[],faces=[],twigs=[];
      const V=(x,y,z)=>new Vector3(x,y,z);
      function twig(dst,start,end,r){
        const axis=end.clone().sub(start).normalize();
        const side=axis.clone().cross(Math.abs(axis.y)>.93?V(1,0,0):up).normalize().multiplyScalar(r);
        const b=axis.clone().cross(side);
        function rim(a){
          return start.clone().addScaledVector(side,Math.cos(a)).addScaledVector(b,Math.sin(a));
        }
        for(let i=0;i<3;i++)dst.push(...rim(i*PI2/3).toArray(),...rim((i+1)*PI2/3).toArray(),...end.toArray());
      }
      // Actual crossed branchlets follow a tapered wooden fork. Differing tilt
      // exposes the needles both from below the rock and looking down from above.
      function frond(start,end,w,tilt,tone){
        const axis=end.clone().sub(start).normalize();
        const edge=axis.clone().cross(up).normalize().applyAxisAngle(axis,tilt).multiplyScalar(w);
        const i=xyz.length/3;
        for(const j of [0,1])for(const side of [-1,1]){
          const v=(j?end:start).clone().addScaledVector(edge,side*(j?.73:1));
          xyz.push(v.x,v.y,v.z);uv.push(j,(side+1)*.5);
          flex.push(j?.029:.004);
          if(j)color.push(tone*1.13,tone*1.1,tone*.82);
          else color.push(tone*.48,tone*.60,tone*.51);
        }
        faces.push(i,i+2,i+1,i+1,i+2,i+3);
      }
      const base=V(0,0,0);
      for(let j=0;j<8;j++){
        const a=j*2.4+.28*draw(),dir=V(Math.cos(a),0,Math.sin(a));
        const len=.29+.24*draw(),rise=.06+.18*draw();
        const tip=dir.clone().multiplyScalar(len);tip.y=rise;
        const tint=.8+.47*draw();
        twig(twigs,base,tip,.018);
        frond(base,tip,.116,.23,tint);
        frond(base,tip,.098,1.45,tint);
        for(let k=0;k<3;k++){
          const start=tip.clone().multiplyScalar(.18+.19*k);
          const turn=(k===1?-1:1)*(.51+.78*draw());
          const end=dir.clone().applyAxisAngle(up,turn).multiplyScalar(.21+.11*draw()).add(start);
          end.y+=.055+.17*draw();
          frond(start,end,.086+.037*draw(),draw()*2.5-.85,tint);
        }
      }
      function geometry(points){
        const g=new BufferGeometry();
        g.setAttribute('position',new BufferAttribute(new Float32Array(points),3));
        return g;
      }
      const needles=geometry(xyz),branches=geometry(twigs);
      needles.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
      needles.setAttribute('color',new BufferAttribute(new Float32Array(color),3));
      needles.setAttribute('leafFlex',new BufferAttribute(new Float32Array(flex),1));
      needles.setIndex(faces);needles.computeVertexNormals();branches.computeVertexNormals();
      const needleMat=new MeshLambertMaterial({map:maps.needle,side:DoubleSide,vertexColors:true,alphaTest:.21,emissive:0x101807});
      const woodMat=new MeshLambertMaterial({color:0x573729,side:DoubleSide});
      const leaves=new InstancedMesh(needles,foliage(needles,needleMat,'spray'),sprays.length);
      const forks=new InstancedMesh(branches,woodMat,sprays.length);
      sprays.forEach(({at,span,width},i)=>{
        pose.position.copy(at);
        pose.scale.set(span.x*1.14,Math.max(width*.68,span.y*2.5),span.z*1.13);
        pose.rotation.set(.22*(draw()-.5),.65*(draw()-.5)+(i%2)*Math.PI,.23*(draw()-.5));
        pose.updateMatrix();
        leaves.setMatrixAt(i,pose.matrix);forks.setMatrixAt(i,pose.matrix);
        tint.setHex([0xe3efb4,0xc2ddd1,0xd1e4b0,0xf8efb1][i%4]);
        leaves.setColorAt(i,tint);
      });
      const anchors=[];
      for(const [a,b,r] of links)twig(anchors,a,b,r);
      const stems=geometry(anchors);stems.computeVertexNormals();
      for(const mesh of [leaves,forks,new Mesh(stems,woodMat)]){
        mesh.name=mesh===leaves?'崖松 · 针叶新梢':'崖松 · 分枝';
        mesh.receiveShadow=true;mesh.castShadow=mesh===leaves;layer.add(mesh);
      }
    }
    const herbs={山茅:'grass',雏菊:'flower',金穗:'flower',蕨叶:'lowFern'};
    model.traverse(obj => {
      if (!obj.isMesh) return;
      const plantName = obj.userData.plant;
      if (/^(青杉|远松|银杉)$/.test(plantName)) {
        obj.getWorldPosition(point);
        const {x,y,z} = point;
        const h = obj.getWorldScale(normal).y * (/银杉/.test(plantName) ? 1.20 : 1.30);
        plant(x,y,z,h,h*(.65+random()*.36));
        remove.push(obj);
      } else if (herbs[plantName]) {
        obj.material=foliage(obj.geometry,obj.material,herbs[plantName]);
      } else if (/^(迎客松|山杨|秋栎)$/.test(plantName)) {
        obj.getWorldPosition(point);
        shade(point.x,point.z,1.18,.68);
        if(plantName==='迎客松'&&/^崖松/.test(obj.name))recoverPine(obj);
        obj.material=foliage(obj.geometry,obj.material,'painted');
        if (plantName!=='迎客松') {
          const h=obj.geometry.boundingBox.max.y*obj.getWorldScale(normal).y;
          broadleaves.push({x:point.x,y:point.y+h*.5,z:point.z,h});
        }
      } else if (/^枝叶/.test(obj.name)) {
        obj.material=foliage(obj.geometry,obj.material,'painted');
      } else if (/^(reed_plumes|iris|sedge)$/.test(obj.userData.river_part) ||
                 /石缝雏菊|苔间野花|溪岸花草|廊边花盆|^时蔬|^春径/.test(obj.name)) {
        groupedStems(obj);
      } else if (/^(boulders|gravel|shore_rocks)$/.test(obj.userData.river_part)) {
        obj.material = surface(obj.material,'shore');
      } else if (/^(山径|石台|山门.*迎宾石阶|步道)/.test(obj.name) && /岩阶|草甸/.test(obj.material.name)) {
        obj.material = surface(obj.material,'tread');
      } else if (/^山麓.*连续地表/.test(obj.name) && /青金/.test(obj.material.name)) {
        obj.material = surface(obj.material,'distant');
      } else if (/花岗岩/.test(obj.material.name)) {
        obj.material = surface(obj.material,'cliff');
      } else if (/草甸/.test(obj.material.name)) {
        obj.material = surface(obj.material,'meadow');
      }
    });
    for (const tree of remove) tree.removeFromParent();
    growPineFans();

    const scenery = new Map();
    for (const name of ['Rock_01','Rock_02','Rock_03','Grass_01','Grass_02','Grass_03','Flower_01','Flower_02']) {
      const proto = samples.getObjectByName(name);
      if (proto?.isMesh) scenery.set(name,[{g:proto.geometry,mat:name.startsWith('Rock') ? surface(proto.material,'scree') : proto.material}]);
    }
    scenery.set('fern',meshes.fern);
    // Small bent blades share geometry. Dark roots and sunlit tips give the sward volume at eye level.
    function blades() {
      const verts=[],colors=[],faces=[];
      for (let n=0;n<23;n++) {
        const a=random()*PI2, r=.04+random()*.69, x=Math.cos(a)*r, z=Math.sin(a)*r;
        const h=.34+random()*.78, w=.014+random()*.020, side=a+random()*2;
        const dx=w*Math.sin(side), dz=w*Math.cos(side), lean=.13+.94*random(), i=verts.length/3;
        verts.push(x-dx,-.12,z-dz,x+dx,-.12,z+dz,x*(1+lean*.5)-dx*.65,h*.61,z*(1+lean*.5)-dz*.65,
          x*(1+lean*.5)+dx*.65,h*.61,z*(1+lean*.5)+dz*.65,x*(1+lean)+.11,h,z*(1+lean));
        const c=.72+random()*.48;
        colors.push(.05,.063,.016,.05,.063,.016,.205*c,.27*c,.075*c,.205*c,.27*c,.075*c,.52*c,.55*c,.17*c);
        faces.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4);
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(verts),3));
      g.setAttribute('color', new BufferAttribute(new Float32Array(colors),3));
      g.setIndex(faces);
      g.computeVertexNormals();
      return g;
    }
    const grass = new MeshLambertMaterial({side:DoubleSide,vertexColors:true,emissive:0x121603});
    scenery.set('tuft',[{g:blades(),mat:grass}]);
    const granite = surface(new MeshStandardMaterial({color:0x898277,roughness:.84}),'scree');
    for(let i=1;i<=3;i++) scenery.set('talus'+i,[{g:makeTalus(BufferGeometry,BufferAttribute,i*119),mat:granite}]);
    function sprig(kind,x,z,g,size) {
      const rock = kind==='Rock', fern = kind==='fern';
      const name = fern || kind==='tuft' ? kind : kind+'_0'+(1+Math.floor(random()*(kind==='Flower'?2:3)));
      const lean = rock ? .87:.24;
      normal.set(g[1]*lean, g[2], g[3]*lean).normalize();
      pose.position.set(x,g[0]-(rock ? (.125+.17*smooth((g[0]-7)/15))*size:fern ? .06*size:kind==='tuft' ? .004:.024),z);
      pose.quaternion.setFromUnitVectors(up,normal);
      pose.rotateY(random()*PI2);
      pose.scale.set(size*(.76+random()*.44),size*(rock ? .78+random()*.68:1),size);
      pose.updateMatrix();
      tint.setHex(rock ? [0xd0c5ac,0xe3d6c6,0x9ba19f,0xa99c8e][Math.floor(random()*4)] :
        kind==='Grass' ? [0x96ac64,0xd7ce87,0x92ad7c,0xb5c388][Math.floor(random()*4)] :
        fern ? 0xbacb8e : 0xfff8df);
      floor.push({x,y:g[0],z,h:size,name,rock,fern,matrix:pose.matrix.clone(),color:tint.clone()});
      if (rock || fern) shade(x,z,size*(fern?1.56:.80),.70);
    }

    function patch(x,z,radius,count,vegetation) {
      for (let i=0;i<count;i++) {
        const a = random()*PI2, distance = radius*random()**.65;
        const px = x+Math.sin(a)*distance, pz = z+Math.cos(a)*distance;
        const g = groundAt(px,pz,.33);
        if (!g || g[2]<.39 || (px>36 && g[0]<-2.08-.019*pz)) continue;
        if (vegetation && g[2]>.56 && g[0]<39) {
          const k = random();
          if (k<.18) sprig('fern',px,pz,g,.14+random()*.32);
          else sprig(k<.34?'Flower':'Grass',px,pz,g,.43+random()*.78);
        } else {
          const size = i===0 ? .48+random()*.87:.058+random()**2*.56;
          if (size<.39 || groundAt(px,pz,.42+size*.6)) sprig('Rock',px,pz,g,size);
        }
      }
    }
    // Gaps in the canopy follow ridge lines. All new placements go through the path and station exclusions.
    for (let z=-61;z<61;z+=3.2) for (let x=-61;x<61;x+=3.2) {
      const px=x+random()*3, pz=z+random()*3;
      const g=groundAt(px,pz,.75);
      if (!g || g[2]<.4 || (px>36 && g[0]<-1.83)) continue;
      const grove=Math.sin(px*.32+pz*.16)+Math.cos(pz*.31-.26*px)+.44*Math.sin(pz*.71);
      if (g[2]>.62 && g[0]<34 && grove>-.3 && random()<.87) {
        for (let i=0,n=2+Math.floor(random()*5);i<n;i++) {
          const a=px+random()*4-2,b=pz+random()*4-2;
          const t=groundAt(a,b,1.12);
          if (!t || (a>36 && t[0]<-1.75) || t[2]<.60 || t[0]>36 || Math.abs(t[0]-g[0])>3.6) continue;
          const h=(1.16+random()*2.08)*(t[0]>25 ? .69:1);
          plant(a,t[0],b,h,h*(.72+random()*.27));
        }
      }
      const exposed=g[4]||g[2]<.84;
      if (exposed || random()<.31) patch(px,pz,2.17,exposed?10:5,false);
      if (g[2]>.63 && grove>-.65 && g[0]<42) patch(px,pz,1.86,9,true);
    }
    for (const t of trees) {
      if (Math.abs(t.x)>60 || Math.abs(t.z)>60 || random()>.58) continue;
      patch(t.x,t.z,.91,6,true);
      if (random()>.69) patch(t.x,t.z,1.45,5,false);
    }
    // Extra seedlings and small-scale talus in the three walk-up areas.
    for (const [x,z] of [[33,22.5],[14,14],[44,20],[-2,23],[-20,15],[49,-1],[0,32]]) {
      for (let i=0;i<48;i++) {
        const a=x+random()*10-5,b=z+random()*9-4.5;
        patch(a,b,1.06,10,random()<.62);
      }
    }
    // Dense ground cover is confined to the banks, talus fans and groves.
    // On the rest of the mountain, seed small islands around larger stones.
    const outcrops = floor.filter(p=>p.rock && p.h>.48);
    function sprinkle(x,z,radius,count,stones) {
      for (let i=0;i<count;i++) {
        const a=random()*PI2, r=radius*Math.sqrt(random());
        const px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;
        const g=groundAt(px,pz,.18);
        if (!g || g[2]<.46) continue;
        const shore=px>35 && g[0]<-1.6;
        const wet=shore && g[0]<-2.12-.019*pz;
        if (wet || random()<stones) {
          const scale=.045+random()**3*(shore ? .53:.29);
          sprig('Rock',px,pz,g,scale);
        } else if(g[2]>.55 && g[0]<39) {
          const h=(.058+.125*random())*(.9+.29*Math.cos(px*2+pz*1.14));
          sprig('tuft',px,pz,g,h);
        }
      }
    }
    for (const b of outcrops) sprinkle(b.x,b.z,b.h*1.33,14,.42);
    for (const [x,z,r] of [[-50,26,6],[-11.5,38,5],[11.8,38.5,6],[33,22,4],[14,14,4],[0,32,5],[-20,15,4],[44,18,5],[50,17.6,7],[52,3,5]]) {
      for (let i=0;i<97;i++) {
        const px=x+2*r*(random()-.5),pz=z+2*r*(random()-.5);
        sprinkle(px,pz,.35+random()*.9,24,random()<.23 ? .73:.09);
        const g=groundAt(px,pz,.32);
        if (!g || g[2]<.47) continue;
        if (random()<.54 || g[0]<-1.85) sprig('Rock',px,pz,g,.26+random()**2*.65);
        else if (random()<.72) sprig(random()<.6?'fern':'Flower',px,pz,g,.18+random()*.28);
      }
    }
    // Frame low views with a few larger anchor stones and loose scree around their bases.
    for(const [x,z,scale] of [
      [-50.18,26.86,1.02],[-51.17,26.4,.69],[-49.38,26.67,.68],[-49.9,27.38,.37],
      [11.92,38.8,1.82],[11.51,39.76,.76],[11.26,38.32,.93],[11.02,37.81,.41],[10.75,39.10,.47],
      [-12.21,38.43,1.24],[-11.78,38.57,.65],[-11.7,37.6,.94],[-11.28,38.37,.44],
      [47.48,17.94,.93],[48.14,17.32,.81],[47.1,19.05,.49],[51.65,19,.74]
    ]) {
      const g=groundAt(x,z,.46);
      if (!g) continue;
      sprig('Rock',x,z,g,scale);
      sprinkle(x,z,scale,57,.58);
    }
    for (const [x,z] of [[11.1,38.9],[10.71,39.17],[11.06,38.1],[-50.2,27.8],[-49.38,27.1],[-50.6,27.2]]) {
      sprinkle(x,z,.60,138,.33);
      patch(x,z,.34,5,true);
    }
    for (const [x,z,h] of [[-46.8,21,2.5],[-47.4,22.1,3.3],[-48.3,20,2.6],[-46,19,2.7],[-49.5,20.8,1.6],[-45.95,22.1,2.15]]) {
      const ground=groundAt(x,z,.96);
      if (ground && ground[2]>.57) plant(x,ground[0],z,h,h*.84);
    }
    // Keep all random draws for ground cover stable outside the clearings.
    for (let i=trees.length-1;i>=0;i--) {
      if (onSightline(trees[i].x,trees[i].z) || window.inLodgeFootprint?.(trees[i].x,trees[i].z)) trees.splice(i,1);
    }
    // Fill pockets on inclined ledges across the entire massif. A separate stream
    // keeps previously planted trees, flower patches and the trail decor fixed.
    const originalCount=trees.length;
    const occupied=new Set();
    const keyAt=(x,z)=>Math.round(x*1.2)*1000+Math.round(z*1.2);
    for(const t of trees)occupied.add(keyAt(t.x,t.z));
    let groveSeed=184102;
    const groveRandom=()=>((groveSeed=(Math.imul(groveSeed,1664525)+1013904223)>>>0)/4294967296);
    for(let z=-55;z<55;z+=1.68)for(let x=-55;x<55;x+=1.68){
      const cx=x+1.64*groveRandom(),cz=z+1.64*groveRandom();
      const wetness=Math.sin(.38*cx-.13*cz)+Math.cos(.46*cz+.29*cx)+.67*Math.sin(cx*.88+.47*cz);
      if(wetness<-.57 || (cx>35 && cz>-8 && cz<37))continue;
      const centre=groundAt(cx,cz,1.35);
      if(!centre || centre[0]<1.3 || centre[0]>41 || centre[2]<.35)continue;
      const alpine=smooth((centre[0]-19)/19);
      if(groveRandom()>.34+.38*alpine+.084*wetness)continue;
      for(let j=0,n=2+Math.floor(3*groveRandom());j<n;j++){
        const px=cx+(j?2.7*(groveRandom()-.5):0),pz=cz+(j?2.7*(groveRandom()-.5):0);
        const key=keyAt(px,pz);
        if(occupied.has(key)||onSightline(px,pz)||window.inLodgeFootprint?.(px,pz))continue;
        const g=j?groundAt(px,pz,1.35):centre;
        if(!g||g[2]<.46||g[0]>41||g[0]<1.1||Math.abs(g[0]-centre[0])>1.86)continue;
        const h=(j?.78+1.46*groveRandom():1.89+1.33*groveRandom())*(1-.52*alpine);
        plant(px,g[0],pz,h,h*(.74+.4*groveRandom()),groveRandom);
        occupied.add(key);
      }
    }
    // Miniature groups of bent grasses, bracken and flowering stems follow the
    // same soil and rock exposure as their parent trees, beyond the preset views.
    for(let k=0;k<trees.length;k++){
      const t=trees[k];
      if(Math.abs(t.x)>60||Math.abs(t.z)>60||groveRandom()>(k<originalCount?.38:.83))continue;
      const a=groveRandom()*PI2,offset=.16+.21*t.h;
      const x=t.x+offset*Math.sin(a),z=t.z+offset*Math.cos(a);
      if(onSightline(x,z)||window.inLodgeFootprint?.(x,z))continue;
      for(let j=0;j<6;j++){
        const px=x+.93*(groveRandom()-.5),pz=z+.93*(groveRandom()-.5);
        const g=groundAt(px,pz,.48);
        if(!g||g[2]<.49||g[0]>40||Math.abs(g[0]-t.y+.5*t.h)>.78||(px>35&&g[0]<-1.7-.019*pz))continue;
        if(!j && g[0]<29 && g[2]>.65) sprig(groveRandom()<.76?'fern':'Flower',px,pz,g,.17+.22*groveRandom());
        else sprig('tuft',px,pz,g,(.094+.132*groveRandom())*(1-.46*smooth((g[0]-18)/20)));
      }
    }
    // Do this after the last seeded draw so the rest of the forest remains stable.
    // Occupied areas are measured in each building's own coordinates, including the porch.
    const footprints=[];
    model.traverse(o=>{
      const house=/^(01·松风木屋|02·茶舍)$/.test(o.name.replace(/[\s_]/g,''));
      const station=o.name.startsWith('Station_');
      if(!house&&!station)return;
      const inv=o.matrixWorld.clone().invert().elements;
      const step=o.name.startsWith('Station_03');
      footprints.push({inv,house,w:house?2.56:4.52,back:house?1.84:step?1.36:2.66,front:house?3.18:step?1.47:2.78});
    });
    function insideArchitecture(item,tree){
      if(tree&&item.z>36.8&&item.z<49.2&&Math.abs(item.x-2.22-.142*(item.z-37.7))<3.18)return true;
      if(tree&&item.z>51&&item.z<55.5&&Math.abs(item.x-20.67)<2.55)return true;
      for(const {inv:e,house,w,back,front} of footprints){
        const a=item.x*e[0]+item.z*e[8]+e[12],b=item.x*e[2]+item.z*e[10]+e[14];
        const r=tree?.37*item.h:.32*item.h;
        if(b< -back-r||Math.abs(a)>w+r)continue;
        if(b>front+r&&(!tree||b>(house?6.8:7.65)||Math.abs(a)>(house?1.99:3.48)+r))continue;
        const base=item.y*e[5]+e[13];
        if(base<(house?4.1:5.1)&&base+item.h*Math.abs(e[5])>-.65)return true;
      }
      return false;
    }
    for(let j=trees.length-1;j>=0;j--)if(insideArchitecture(trees[j],true))trees.splice(j,1);
    for(let j=floor.length-1;j>=0;j--)if(insideArchitecture(floor[j],false))floor.splice(j,1);
    maps.shade.needsUpdate = true;
    const batches = [];
    function pool(parts,size,cast,treesOnly=false) {
      const list = parts.map(({kind,g,mat}) => {
        // Do not put per-instance attributes on the shared source in the lodge or the hall.
        if(treesOnly){
          g=g.clone();
          mat=foliage(g,mat||mats[kind],kind==='needle'?'pine':kind);
        }
        const mesh = new InstancedMesh(g,mat||mats[kind],size);
        if(treesOnly)g.setAttribute('crownState',new mesh.instanceMatrix.constructor(new Float32Array(size*2),2));
        mesh.name = kind || '林下';
        mesh.receiveShadow = true;
        mesh.castShadow = cast;
        mesh.frustumCulled = false;
        mesh.count = 0;
        layer.add(mesh);
        batches.push(mesh);
        return mesh;
      });
      return (item,coverage=1) => {
        if (list[0].count>=size) return false;
        for (const batch of list) {
          if(treesOnly)batch.geometry.attributes.crownState.setXY(batch.count,coverage,item.form);
          batch.setMatrixAt(batch.count,item.matrix);
          batch.setColorAt(batch.count++,item.color);
        }
        return true;
      };
    }
    function card(map,angle) {
      const g = new PlaneGeometry(.697,1.046,2,4);
      const p=g.attributes.position;
      for (let i=0;i<p.count;i++) {
        const h=p.getY(i)+.5;
        p.setX(i,p.getX(i)*(1.15-.12*h));
        p.setY(i,Math.max(0,h)**1.12-.5);
      }
      g.translate(0,.5,0); g.rotateY(angle);
      const mat = new MeshLambertMaterial({map,side:DoubleSide,alphaTest:.23,emissive:0x111b09});
      mat.color.setRGB(1.37,1.32,1.22);
      return {g,kind:'card',mat};
    }
    // Buttress roots taper away from the trunk into the soil, in local tree units.
    function roots(){
      const xyz=[],uv=[],faces=[];
      for(let i=0;i<6;i++){
        const a=i*2.4,reach=.102+.047*Math.sin(i*4.1);
        for(let k=0;k<5;k++){
          const u=k/4,b=a+.41*u*Math.sin(1.7*i),r=.019+reach*u;
          for(let j=0;j<=5;j++){
            const theta=j*PI2/5,w=.016*(1-u*.92),s=w*Math.cos(theta);
            const v=xyz.length/3;
            xyz.push(r*Math.cos(b)-s*Math.sin(b),.11-.134*u-.071*u*u+1.56*w*Math.sin(theta),r*Math.sin(b)+s*Math.cos(theta));
            uv.push(j*.04,u*.41);
            if(k&&j)faces.push(v-7,v-1,v,v-7,v,v-6);
          }
        }
      }
      const g=new BufferGeometry();
      g.setAttribute('position',new BufferAttribute(new Float32Array(xyz),3));
      g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
      g.setIndex(faces);g.computeVertexNormals();
      return {kind:'bark',g};
    }
    const far = pool([card(maps.card,0),card(maps.other,Math.PI/2)],trees.length,true,true);
    const midBudget=112, nearBudget=34;
    const mid = pool(meshes.pineMid,midBudget,true,true), near = pool([...meshes.pine,roots()],nearBudget,true,true);
    const undergrowth = new Map();
    for (const [name,parts] of scenery) {
      const rock = name.startsWith('Rock') || name.startsWith('talus');
      if (!rock) {
        const type=name.startsWith('Flower') ? 'flower' : name==='fern' ? 'fern' : 'grass';
        for (const part of parts) part.mat=foliage(part.g,part.mat||mats[part.kind],type);
      }
      undergrowth.set(name,pool(parts,name.startsWith('talus')?52:rock?362:name==='fern'?85:name==='tuft'?1570:name.startsWith('Flower')?68:116,rock||name==='fern'));
    }
    const cells = new Map();
    for (const item of floor) {
      if (window.inLodgeFootprint?.(item.x,item.z)) continue;
      // The boulders on the upper bank otherwise cover the hanging portrait.
      if (item.rock && item.h>.23 && Math.hypot(item.x-52.03,item.z-50.3)<1.65) continue;
      const x=Math.floor(item.x*.25)*4+2,y=Math.floor(item.y*.25)*4+2,z=Math.floor(item.z*.25)*4+2;
      const key=(x+80)*10000+(z+80)*40+y;
      if(!cells.has(key)) cells.set(key,{x,y,z,h:4,items:[]});
      cells.get(key).items.push(item);
    }
    const clusters = Array.from(cells.values());
    // Cull on the scale of a four-unit cell before looking at individual blades.
    for (const cell of clusters) {
      cell.coarse=cell.items.filter(i=>i.rock && i.h>.40);
      cell.medium=cell.items.filter(i=>i.rock?i.h>.19:!i.fern && i.name!=='tuft');
    }
    const litter=createLitter(layer,trees,broadleaves);
    const insects=createInsects(layer);
    const projection = new Matrix4(), last = new Matrix4();
    function update(camera,viewHeight,focus,dt=0,daylight=1) {
      breeze.value += dt;
      const changed=!projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).equals(last);
      if (!reducedMotion) {
        litter(camera,changed);
        insects(camera,daylight);
      }
      if (!changed) return;
      last.copy(projection);
      for (const batch of batches) batch.count=0;
      const distance = camera.position.distanceTo(focus);
      const backdrop = distance + Math.min(21, 6 + distance * .39);
      const m=projection.elements, focal=.5*camera.projectionMatrix.elements[5]*Math.min(1050,viewHeight);
      function pixels(item) {
        const {x,y,z,h}=item;
        const depth=m[3]*x+m[7]*y+m[11]*z+m[15];
        if (depth<=0) return 0;
        const margin=depth*1.07+h*camera.projectionMatrix.elements[5]*1.2;
        if (Math.abs(m[0]*x+m[4]*y+m[8]*z+m[12])>margin ||
            Math.abs(m[1]*x+m[5]*y+m[9]*z+m[13])>margin) return 0;
        return focal*h/depth;
      }
      const nearby=[];
      for (const t of trees) {
        const size=pixels(t);
        if (size>44 && (t.x-camera.position.x)**2+(t.y-camera.position.y)**2+(t.z-camera.position.z)**2<(backdrop+15)**2) {
          t.cover=size;
          nearby.push(t);
        } else far(t);
      }
      // Give priority to the crowns taking up the most space in the frame.
      nearby.sort((a,b)=>b.cover-a.cover);
      // When a packed grove fills the frame, fade at the capacity boundary too.
      // A change in rank alone must not switch a complete tree in a single frame.
      const midStart=Math.max(44,nearby[midBudget]?.cover||0);
      const nearStart=Math.max(148,midStart+29,nearby[nearBudget]?.cover||0);
      for(const tree of nearby) {
        const large=smooth((tree.cover-nearStart)/56);
        if (large>0 && near(tree,large)) {
          if(large<1)mid(tree,-large);
          continue;
        }
        const medium=smooth((tree.cover-midStart)/29);
        if (medium<=0||!mid(tree,medium)) far(tree);
        else if(medium<1) far(tree,-medium);
      }
      const visible=[];
      for (const cell of clusters) {
        const dist2=(camera.position.x-cell.x)**2+(camera.position.y-cell.y)**2+(camera.position.z-cell.z)**2;
        if (dist2>(backdrop+5)**2 || (dist2>30 && pixels(cell)<9)) continue;
        cell.cover=focal/Math.sqrt(Math.max(.12,dist2));
        if (cell.cover>3.5) visible.push(cell);
      }
      visible.sort((a,b)=>b.cover-a.cover);
      for (const cell of visible) for (const item of cell.cover<17 ? cell.coarse : cell.cover<43 ? cell.medium : cell.items) {
        const size=pixels(item);
        if (size<(item.rock?6.5:item.fern?17:item.name==='tuft'?5.2:24)) continue;
        if (item.rock && size>47 && undergrowth.get('talus'+item.name.slice(-1))(item)) continue;
        undergrowth.get(item.name)?.(item);
      }
      for (const batch of batches) {
        batch.visible = batch.count>0;
        if (!batch.visible) continue;
        const crown=batch.geometry.attributes.crownState;
        if(crown){
          crown.clearUpdateRanges();
          crown.addUpdateRange(0,batch.count*2);
          crown.needsUpdate=true;
        }
        for (const [attr,stride] of [[batch.instanceMatrix,16],[batch.instanceColor,3]]) {
          attr.clearUpdateRanges();
          attr.addUpdateRange(0,batch.count*stride);
          attr.needsUpdate=true;
        }
      }
    }
    layer.userData.updateForest=update;
    layer.userData.warm = (renderer,scene,camera,focus,reflect) => {
      // Compile the close-up materials during loading so the first wheel zoom stays responsive.
      const test = camera.clone();
      test.position.set(-50,1.97,30.1);
      focus.set(-50,1.05,26.4);
      test.lookAt(focus); test.fov=42;
      test.updateProjectionMatrix(); test.updateMatrixWorld();
      update(test,740,focus);
      renderer.setScissor(0,0,4,4);
      renderer.setScissorTest(true);
      renderer.render(scene,test);
      renderer.setScissorTest(false);
      // The water mirror uses a separate render target with its own shader variants.
      test.position.set(46.68,-1.12,21.6);
      focus.set(49.35,-2.3,17.6);
      test.lookAt(focus);
      test.updateMatrixWorld();
      update(test,740,focus);
      reflect(0,test,focus);
      renderer.shadowMap.needsUpdate = true;
    };
    layer.userData.plants=trees.length;
    layer.userData.clumps=floor.length;
    return layer;
  }
  return {populate,maps,meshes,surface,geology};
};

// Render the shoals separately so the stream can refract them below its reflections and foam.
window.createLixingShoals = function(T,renderer,water) {
  const {sin,cos,PI}=Math;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vertices=[], shades=[], faces=[];
  function vertex(x,y,z,color) {
    vertices.push(x,y,z);
    shades.push(...color);
    return vertices.length/3-1;
  }
  // Cross sections run from the narrow tail stock to the snout. The lateral stripe
  // and pale flanks wrap around the body, so they can flash as a fish banks.
  const rings=[
    [-.37,.029,.015],[-.29,.042,.025],[-.16,.078,.051],[0,.109,.075],
    [.13,.115,.079],[.23,.098,.07],[.32,.073,.058],[.395,.036,.029],[.42,.009,.007]
  ];
  const sides=20;
  for(const [i,[x,h,w]] of rings.entries()) {
    for(let j=0;j<sides;j++) {
      const a=j*2*PI/sides, y=cos(a);
      const shade=y>.98 ? [.083,.06,.025] : y>.90 ? [.28,.195,.062] :
        y>.70 ? [.71,.51,.23] : y>.25 ? [.96,.76,.46] : y>-.1 ? [.125,.084,.039] : [.69,.63,.43];
      const k=vertex(x,h*y,w*sin(a),shade), n=i*sides+(j+1)%sides;
      if(i) faces.push(k-sides,n-sides,k,k,n-sides,n);
    }
  }
  const amber=[.74,.26,.049], edge=[.33,.092,.021], black=[.005,.006,.003];
  function fin(points) {
    const first=vertices.length/3;
    points.forEach(([x,y,z,c],i)=>{
      vertex(x,y,z,c);
      if(i>1) faces.push(first,first+i-1,first+i);
    });
  }
  for(const s of [-1,1]) {
    fin([[-.32,0,0,edge],[-.36,s*.029,0,amber],[-.49,s*.104,0,amber],
      [-.58,s*.135,0,edge],[-.55,s*.075,0,amber],[-.476,0,0,edge]]);
    fin([[.2,.006,s*.062,edge],[.145,-.03,s*.095,amber],[.043,-.046,s*.15,edge],[.104,-.02,s*.065,amber]]);
    fin([[-.10,-.048,s*.028,edge],[-.19,-.085,s*.081,amber],[-.15,-.04,s*.026,edge]]);
    const eye=vertex(.32,.051,s*.055,black);
    for(let j=0;j<=8;j++) {
      const a=j*PI/4;
      const k=vertex(.32+.023*cos(a),.051+.018*sin(a),s*(.047-.012*sin(a)-.007*cos(a)),black);
      if(j) faces.push(eye,k-1,k);
    }
  }
  fin([[.05,.10,0,edge],[.017,.17,0,amber],[-.148,.111,0,edge],[-.108,.074,0,amber]]);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(vertices),3));
  geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(shades),3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  // Each pool is centred on a clear stretch of the measured riverbed (x,z,heading,count).
  const pools=[
    [45.19,-46,-.43,3],[49.04,-36,.22,2],[50.43,-28,.07,4],
    [46.63,-17,-.21,2],[48.92,-10,-.49,3],[52.88,-1,.31,4],
    [53.33,7.8,-.28,3],[52.82,12.6,.64,2],[51.51,15.8,.18,3],
    [49.5,18.4,-.12,5],[44.37,24.8,.85,3],[42.67,33,-.37,2],[41.49,42,.61,4]
  ];
  // Staggered tracks keep the smaller fish beside and behind their neighbours.
  // Cross-stream offset, downstream offset, delay, length, and silver pigment.
  const tracks=[
    [-.135,-.185,0,.325,.04],[.215,-.22,-.075,.26,.83],[.369,.122,-.27,.303,.30],
    [-.447,.025,.18,.227,.92],[-.008,.244,.111,.284,.11]
  ];
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,
    vertexShader:`
      varying vec3 scales;
      void main(){
        vec3 p=position;
        float flex=max(.0,.32-p.x);
        p.z+=flex*flex*instanceColor.y*sin(instanceColor.x+6.5*p.x);
        vec3 fish=(instanceMatrix*vec4(p,1.)).xyz;
        vec3 V=normalize(cameraPosition-fish);
        float depth=-2.19-.019*fish.z-fish.y;
        // Project through the mean water plane using the water/air refractive index.
        float k=.75*inversesqrt(.4375+.5625*V.y*V.y);
        vec3 surface=fish+depth*vec3(k*V.x,1.,k*V.z);
        vec3 projected=surface+depth*normalize(surface-cameraPosition);
        gl_Position=projectionMatrix*viewMatrix*vec4(projected,1.);
        vec3 n=normalize(mat3(instanceMatrix)*normal);
        float flash=pow(abs(dot(n,normalize(V+vec3(.42,.74,.33)))),12.);
        vec3 pigment=mix(color*vec3(1.12,.73,.50),color.bgr*vec3(.82,.87,.74),instanceColor.z);
        scales=pigment*(.71+.23*abs(n.y))+vec3(.31,.29,.22)*flash*step(.03,color.r);
      }`,
    fragmentShader:`
      varying vec3 scales;
      void main(){gl_FragColor=vec4(scales,1.);}`
  });
  const scene=new T.Scene(), pose=new T.Object3D(), params=new T.Color(), clear=new T.Color();
  const school=new T.InstancedMesh(geometry,material,pools.reduce((n,p)=>n+p[3],0));
  school.frustumCulled=false;
  scene.add(school);
  const target=new T.WebGLRenderTarget(1,1), center=new T.Vector3();
  water.shoals={value:null};
  water.showShoals={value:0};
  return function swim(camera) {
    const t=water.clockTime.value*(reduced ? .42 : 1);
    school.count=0;
    const projection=camera.projectionMatrix.elements;
    for(const [x,z,heading,count] of pools) {
      // Skip the extra pass entirely for the panorama and views facing away from the stream.
      center.set(x,-2.19-.019*z,z).applyMatrix4(camera.matrixWorldInverse);
      if(center.lengthSq()>26**2 || center.z>1.5 ||
          Math.abs(center.x)>1.5+(1.5-center.z)/projection[0] ||
          Math.abs(center.y)>1.5+(1.5-center.z)/projection[5]) continue;
      const u=cos(heading),v=sin(heading), pace=t*(.54+.058*sin(z));
      const course=pace+z+.34*sin(1.69*pace+z)+.15*sin(.83*pace);
      for(let i=0;i<count;i++) {
        const [across,along,lag,size,silver]=tracks[i], seed=z+i*2.47;
        const a=course+lag+.135*sin(.79*t+seed);
        const long=.39+.045*cos(seed),short=.225+.013*sin(seed);
        const dx=across+long*sin(a)+.043*sin(2*a+.6);
        const dz=along+short*cos(a)+.029*sin(a*2);
        const vx=long*cos(a)+.086*cos(2*a+.6),vz=-short*sin(a)+.058*cos(2*a);
        const px=x+u*dx-v*dz, pz=z+v*dx+u*dz;
        const depth=.162+.019*sin(seed+t*1.13)+(i%2)*.078;
        pose.position.set(px,-2.19-.019*pz-depth,pz);
        pose.rotation.set(.19*sin(a+seed),-Math.atan2(vz,vx)-heading,.032*sin(t*1.13+seed),'YXZ');
        pose.scale.set(size,size*1.12,size*1.16);
        pose.updateMatrix();
        const stroke=.5+.33*cos(1.69*pace+z)+.17*cos(t*1.37+seed);
        params.setRGB(t*(12.7+.79*i)+seed+1.6*sin(t*1.37+seed),.044+.104*stroke,silver);
        school.setMatrixAt(school.count,pose.matrix);
        school.setColorAt(school.count++,params);
      }
    }
    water.showShoals.value=school.count?1:0;
    if(!school.count) return;
    water.shoals.value=target.texture;
    school.instanceMatrix.needsUpdate=school.instanceColor.needsUpdate=true;
    target.setSize(renderer.domElement.width,renderer.domElement.height);
    const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
    renderer.getClearColor(clear);
    renderer.setRenderTarget(target);
    renderer.setClearColor(0,0);
    try {renderer.render(scene,camera);}
    finally {
      renderer.setRenderTarget(previous);
      renderer.setClearColor(clear,alpha);
    }
  };
};
