// Shared geometry and materials for 启程峰. The main page passes its own Three.js classes.
window.loadLixingNature = async function (T) {
  const { Vector3, Group, Color, Matrix4, MeshStandardMaterial, MeshLambertMaterial, InstancedMesh,
    BufferGeometry, BufferAttribute, Object3D, Texture, CanvasTexture, PlaneGeometry, DoubleSide, RepeatWrapping } = T;
  const maps = {}, meshes = {}, inline = window.peakLocalAssets || {};
  const files = {
    rock:'maps/rock.jpg', rockN:'maps/rock-n.jpg', soil:'maps/ground.jpg', soilN:'maps/ground-n.jpg',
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

  // World-space sampling keeps strata continuous over adjacent meshes and rotated instances.
  const surfaces = new Map();
  function surface(base, mode) {
    const id = mode + ':' + base.uuid;
    if (surfaces.has(id)) return surfaces.get(id);
    const material = base.clone();
    material.customProgramCacheKey = () => 'lixing-relief-3-' + mode;
    material.onBeforeCompile = shader => {
      const [albedo, normal] = mode === 'meadow' ? [maps.soil,maps.soilN] :
        mode === 'shore' ? [maps.gravel,maps.gravelN] : [maps.rock,maps.rockN];
      Object.assign(shader.uniforms,{ reliefMap:{value:albedo}, reliefN:{value:normal},
        rootShade:{value:maps.shade}, litter:{value:maps.soil} });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 fieldPos;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 localField = vec4(transformed,1.);
          #ifdef USE_INSTANCING
            localField = instanceMatrix * localField;
          #endif
          fieldPos = (modelMatrix*localField).xyz;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 fieldPos;
          uniform sampler2D reliefMap,reliefN,rootShade,litter;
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
            vec3 duff=texture2D(litter,fieldPos.xz*.73+fieldPos.y*.088).rgb;
            vec3 needles=duff*vec3(.92,1.17,1.08);
            float clearing=clamp(.41+(1.-contact)*.44+(.14-soil.r)*1.91,.05,.86);
            diffuseColor.rgb=mix(diffuseColor.rgb,needles,localDetail*clearing);
          `:mode==='cliff'? `
            vec3 quartz=mix(vec3(gray),mineral,.29)*vec3(.92,1.01,1.12);
            float fissure=clamp(.52+gray*3.08,.52,1.53);
            float alpine=smoothstep(39.,48.,fieldPos.y);
            vec3 original=diffuseColor.rgb;
            vec3 rock=mix(original*fissure,quartz*1.25, .24+.20*localDetail);
            float moss=ledge*clamp((.162-soil.g)*6.+.18,.0,.73);
            vec3 turf=mix(soil*vec3(.57,1.40,1.03),vec3(.12,.16,.053),.35);
            diffuseColor.rgb=mix(mix(rock,turf,moss),original,alpine*.78);
          `: `
            vec3 quartz=mix(vec3(gray),mineral,.28)*vec3(.94,1.,1.11);
            diffuseColor.rgb=mix(diffuseColor.rgb*clamp(.37+4.2*gray,.44,1.55),quartz,.48);
          `}
          ${mode==='cliff'||mode==='meadow'?`
            float loam=localDetail*(1.-smoothstep(2.,5.,fieldPos.y));
            vec3 debris=texture2D(litter,fieldPos.xz*.78+vec2(.16,.44)*fieldPos.y).rgb;
            float grassLine=smoothstep(.063,.144,soil.g);
            vec3 substrate=mix(debris*vec3(.91,1.13,1.39),soil*vec3(.67,1.59,1.16),grassLine);
            diffuseColor.rgb=mix(diffuseColor.rgb,substrate,loam*.66);
          `:""}
          diffuseColor.rgb*=mix(.44,1.,contact);`)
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

  function populate({model, samples, groundAt, random}) {
    const layer = new Group(), trees = [], floor = [], remove = [];
    layer.name = '启程峰 · 林地与山溪';
    const pose = new Object3D(), up = new Vector3(0,1,0), point = new Vector3(), normal = new Vector3();
    const tint = new Color(), PI2 = 2*Math.PI;
    const mats = {
      bark: new MeshStandardMaterial({map:maps.bark, normalMap:maps.barkN, roughness:.93}),
      needle: new MeshLambertMaterial({map:maps.needle, alphaTest:.38, color:0xf4f0bf, emissive:0x111b09,side:DoubleSide}),
      fern: new MeshLambertMaterial({map:maps.fern, alphaTest:.36, emissive:0x161b08,side:DoubleSide})
    };
    function plant(x,y,z,height,width) {
      const yaw = random()*PI2, scale = height*(.82+random()*.27);
      pose.position.set(x,y-.052*height,z);
      pose.rotation.set((random()-.5)*.10,yaw,(random()-.5)*.10);
      pose.scale.set(width, height, scale);
      pose.updateMatrix();
      tint.setHex([0xf6ffe2,0xe0eddd,0xe6f1be,0xbad4bc,0xe1f3ec][Math.floor(random()*5)]).multiplyScalar(.82+random()*.34);
      trees.push({x,y:y+.5*height,z,h:height,matrix:pose.matrix.clone(),color:tint.clone()});
      if (Math.abs(x)<73 && Math.abs(z)<73) {
        shade(x,z,height*.68,.56);
        shade(x,z,height*.21,.85);
      }
    }

    model.traverse(obj => {
      if (!obj.isMesh) return;
      const plantName = obj.userData.plant;
      if (/^(青杉|远松|银杉)$/.test(plantName)) {
        obj.getWorldPosition(point);
        const {x,y,z} = point;
        const h = obj.getWorldScale(normal).y * (/银杉/.test(plantName) ? 1.20 : 1.30);
        plant(x,y,z,h,h*(.65+random()*.36));
        remove.push(obj);
      } else if (/^(迎客松|山杨|秋栎)$/.test(plantName)) {
        obj.getWorldPosition(point);
        shade(point.x,point.z,1.18,.68);
      } else if (/^(boulders|gravel|shore_rocks)$/.test(obj.userData.river_part)) {
        obj.material = surface(obj.material,'shore');
      } else if (/花岗岩/.test(obj.material.name)) {
        obj.material = surface(obj.material,'cliff');
      } else if (/草甸/.test(obj.material.name)) {
        obj.material = surface(obj.material,'meadow');
      }
    });
    for (const tree of remove) tree.removeFromParent();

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
      pose.position.set(x,g[0]-(rock ? .125*size:fern ? .06*size:kind==='tuft' ? .004:.024),z);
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
    maps.shade.needsUpdate = true;
    const batches = [];
    function pool(parts,size,cast) {
      const list = parts.map(({kind,g,mat}) => {
        const mesh = new InstancedMesh(g,mat||mats[kind],size);
        mesh.name = kind || '林下';
        mesh.receiveShadow = true;
        mesh.castShadow = cast;
        mesh.frustumCulled = false;
        mesh.count = 0;
        layer.add(mesh);
        batches.push(mesh);
        return mesh;
      });
      return item => {
        if (list[0].count>=size) return false;
        for (const batch of list) {
          batch.setMatrixAt(batch.count,item.matrix);
          batch.setColorAt(batch.count++,item.color);
        }
        return true;
      };
    }
    function card(map,angle) {
      const g = new PlaneGeometry(.697,1.046,1,10);
      const p=g.attributes.position;
      for (let i=0;i<p.count;i++) {
        const h=p.getY(i)+.5;
        p.setX(i,p.getX(i)*(1.20-.41*h));
        p.setY(i,Math.max(0,h)**1.48-.5);
      }
      g.translate(0,.5,0); g.rotateY(angle);
      const mat = new MeshLambertMaterial({map,side:DoubleSide,alphaTest:.24,emissive:0x14200d});
      mat.color.setRGB(1.78,1.55,1.45);
      return {g,mat};
    }
    const far = pool([card(maps.card,0),card(maps.other,Math.PI/2)],trees.length,true);
    const mid = pool(meshes.pineMid,98,true), near = pool(meshes.pine,34,true);
    const undergrowth = new Map();
    for (const [name,parts] of scenery) {
      const rock = name.startsWith('Rock') || name.startsWith('talus');
      undergrowth.set(name,pool(parts,name.startsWith('talus')?52:rock?362:name==='fern'?85:name==='tuft'?1570:name.startsWith('Flower')?68:116,rock||name==='fern'));
    }
    const cells = new Map();
    for (const item of floor) {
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
    const projection = new Matrix4(), last = new Matrix4();
    function update(camera,viewHeight,focus) {
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      if (projection.equals(last)) return;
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
        if (size>66 && (t.x-camera.position.x)**2+(t.y-camera.position.y)**2+(t.z-camera.position.z)**2<(backdrop+15)**2) {
          t.cover=size;
          nearby.push(t);
        } else far(t);
      }
      // Give priority to the crowns taking up the most space in the frame.
      nearby.sort((a,b)=>b.cover-a.cover);
      for(const tree of nearby) {
        if (tree.cover>186 && near(tree)) continue;
        if (!mid(tree)) far(tree);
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
  return {populate,maps};
};
