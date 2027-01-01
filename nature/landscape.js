// Shared geometry and materials for 启程峰. The main page passes its own Three.js classes.
window.loadLixingNature = async function (T) {
  const { Vector3, Group, Color, Matrix4, Mesh, MeshStandardMaterial, MeshLambertMaterial, InstancedMesh,
    BufferGeometry, BufferAttribute, Object3D, Texture, CanvasTexture, PlaneGeometry, DoubleSide, RepeatWrapping } = T;
  const maps = {}, meshes = {};
  const files = {
    jointsN:'maps/joints.webp', rock:'maps/rock.jpg', rockN:'maps/rock-n.jpg', soil:'maps/ground.jpg', soilN:'maps/ground-n.jpg',
    gravel:'maps/gravel.jpg', gravelN:'maps/gravel-n.jpg', bark:'maps/bark.jpg', barkN:'maps/bark-n.jpg',
    needle:'trees/needles.png', fern:'trees/fern.webp', slope:'trees/slope.webp'
  };
  const images = Object.entries(files).map(async ([key, path]) => {
    const image = new Image();
    const texture = maps[key] = new Texture(image);
    if (!key.endsWith('N')) texture.colorSpace = 'srgb';
    if (path.startsWith('maps/')) texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.anisotropy = key === 'needle'||key==='slope' ? 4 : 2;
    image.src = 'nature/' + path;
    await image.decode();
    texture.needsUpdate = true;
  });
  const file = await fetch('nature/trees/forest.bin');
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
  maps.shoots=window.mountainShoots(T);
  maps.hardwood=window.woodlandLeaves(T,false);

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
    material.customProgramCacheKey = () => 'lixing-relief-13-' + mode;
    material.onBeforeCompile = shader => {
      const [albedo, normal] = mode === 'meadow' ? [maps.soil,maps.soilN] :
        mode === 'shore' ? [maps.gravel,maps.gravelN] : [maps.rock,maps.rockN];
      Object.assign(shader.uniforms,{ reliefMap:{value:albedo}, reliefN:{value:normal},
        rootShade:{value:maps.shade}, litter:{value:maps.soil}, ledgeRock:{value:maps.rock}, ledgeFault:{value:maps.jointsN} });
      if (mode==='meadow') {
        shader.uniforms.breezeTime=breeze;
        shader.uniforms.shingle={value:maps.gravel};
      }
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
          ${mode==='meadow'?'uniform sampler2D shingle;'+geology.valley:''}
          vec3 strata(sampler2D tex,vec3 q,vec3 w){
            return texture2D(tex,q.zy).rgb*w.x+texture2D(tex,q.xz).rgb*w.y+texture2D(tex,q.xy).rgb*w.z;
          }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 nField=normalize(cross(dFdx(fieldPos),dFdy(fieldPos)));
          ${mode==='shore'?`
          #ifndef FLAT_SHADED
            vec3 worn=inverseTransformDirection(normalize(vNormal),viewMatrix);
            if(!gl_FrontFacing)worn=-worn;
            nField=normalize(mix(nField,worn,.91));
          #endif`:''}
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
            // Damp rock is darker below the splash line. A broken cap of lichen
            // follows the upper faces, leaving the quartz seams legible.
            vec3 fineStone=strata(ledgeRock,qField*2.65,weights);
            float glint=dot(fineStone,vec3(.33,.51,.16));
            float moss=smoothstep(.21,.56,soil.g*1.21+glint*.56+.22*nField.y-.11*gray);
            float wet=(1.-smoothstep(-2.19,-1.63,fieldPos.y+.019*fieldPos.z+.23*glint))*smoothstep(32.,37.,fieldPos.x);
            float hairline=1.-smoothstep(.006,.035,abs(soil.r+glint*.28-.144));
            vec3 rockDust=mix(vec3(.051,.059,.062),vec3(.38,.37,.342),smoothstep(.024,.265,gray*.62+glint*.41));
            rockDust+=vec3(.074,.068,.049)*hairline;
            vec3 lichen=mix(vec3(.042,.072,.026),vec3(.151,.181,.048),smoothstep(.04,.215,glint));
            rockDust=mix(rockDust,lichen*(.65+glint*2.31),moss*.81);
            if(length(cameraPosition-fieldPos)<5.4){
              vec3 mica=strata(ledgeRock,qField*11.8,weights);
              float fine=dot(mica,vec3(.26,.62,.12));
              float value=clamp(.68+2.63*fine,.58,1.51);
              rockDust*=mix(1.,value,1.-smoothstep(2.2,5.4,length(cameraPosition-fieldPos)));
            }
            diffuseColor.rgb=mix(diffuseColor.rgb,rockDust,localDetail*(1.-upperScree*.55)*.77);
            diffuseColor.rgb*=1.-wet*.38;
            ${mode==='shore'?`
            float tide=fieldPos.y+2.19+.019*fieldPos.z;
            // Broken damp line above the stream. Small changes in the
            // lichen and mineral grain change where each surface dries.
            float rim=tide+.154*(glint-.15)+.092*(soil.r-.15)+.046*(gray-.18);
            float spray=1.-smoothstep(.026,.152,rim);
            float pad=smoothstep(.12,.67,nField.y)*smoothstep(.05,.14,tide)
                      *(1.-smoothstep(.24,.61,tide))*smoothstep(.11,.23,.58*glint+soil.g);
            diffuseColor.rgb=mix(diffuseColor.rgb,lichen*(.67+glint*1.63),.64*pad);
            float scaleStone=smoothstep(.08,.22,gray*.45+glint*.76);
            float quartzBand=1.-smoothstep(.005,.036,abs(glint-.117-.063*gray));
            diffuseColor.rgb*=mix(vec3(.799,.814,.846),vec3(1.017,1.009,.976),scaleStone);
            diffuseColor.rgb+=vec3(.018,.016,.012)*quartzBand*(1.-.74*pad)*localDetail;
            diffuseColor.rgb*=1.-vec3(.49,.41,.34)*spray;`:''}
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
            // Gravel in the gully is on the scale of a fingernail. A second
            // layer of grains breaks up the stretched soil behind the roots.
            if(length(cameraPosition-fieldPos)<6.){
              float gravelMask=1.-smoothstep(.46,.97,length(fieldPos.xz-vec2(10.81,38.57)));
              vec3 small=strata(shingle,fieldPos*5.3,weights);
              vec3 silt=texture2D(litter,fieldPos.xz*4.85+fieldPos.y*.74).rgb;
              vec3 floorColor=mix(small*vec3(.88,.76,.64),silt*vec3(1.33,1.08,.8),.57);
              diffuseColor.rgb=mix(diffuseColor.rgb,floorColor,gravelMask*.84*(1.-smoothstep(3.,6.,length(cameraPosition-fieldPos))));
            }
          `:""}
          diffuseColor.rgb*=mix(.44,1.,max(contact,smoothstep(14.,37.,fieldPos.y)*.67));
          ${mode==='meadow'?'diffuseColor.rgb=valleyGround(diffuseColor.rgb,fieldPos,nField,contact,litter,shingle);':''}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec2 sideX=texture2D(reliefN,qField.zy).rg*2.-1.;
          vec2 sideY=texture2D(reliefN,qField.xz).rg*2.-1.;
          vec2 sideZ=texture2D(reliefN,qField.xy).rg*2.-1.;
          vec3 bump=vec3(0.,sideX.yx)*weights.x+vec3(sideY.x,0.,sideY.y)*weights.y+vec3(sideZ,0.)*weights.z;
          normal=normalize(normal+mat3(viewMatrix)*bump*(.21+.43*localDetail));`);
      if(mode==='shore')shader.fragmentShader=shader.fragmentShader
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor,.355+.191*scaleStone,spray);`)
        .replace('#include <opaque_fragment>',`
          // A thin film reflects the sky most strongly at a grazing angle.
          vec3 eye=normalize(vViewPosition);
          vec3 bounced=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
          float grazing=1.-max(0.,dot(normal,eye));
          float glimmer=smoothstep(.016,.383,bounced.y+.14*(gray-.19));
          float sheen=(.022+.239*grazing*grazing*grazing)*glimmer*spray*(.63+.37*localDetail);
          float lux=clamp(dot(outgoingLight,vec3(4.,7.,2.)),.14,1.);
          outgoingLight+=sheen*lux*vec3(.736,.913,1.);
          #include <opaque_fragment>`);
      if(mode==='meadow')shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        reflectedLight.indirectDiffuse*=1.-.15*cut*(1.-smoothstep(.15,.56,split));
      `);
    };
    surfaces.set(id,material);
    return material;
  }
  // The river mesh stores a separate normal for each facet. Duplicates
  // at a common corner are adjacent in both exported stone batches.
  function softenRiverStone(g,weight){
    const {position:p,normal:n}=g.attributes;
    const mean=new T.Vector3(),dir=new T.Vector3();
    for(let i=0,j;i<p.count;i=j){
      j=i+1;
      while(j<p.count && p.getX(j)===p.getX(i) && p.getY(j)===p.getY(i) && p.getZ(j)===p.getZ(i))j++;
      if(j===i+1)continue;
      mean.set(0,0,0);
      for(let k=i;k<j;k++)mean.add(dir.fromBufferAttribute(n,k));
      mean.normalize();
      for(let k=i;k<j;k++){
        dir.fromBufferAttribute(n,k).lerp(mean,weight).normalize();
        n.setXYZ(k,dir.x,dir.y,dir.z);
      }
    }
  }
  // Round the exposed shoulders of the larger flow-splitting stones.
  // Weld adjacent copies of each corner before splitting the triangles.
  // Edges meeting the stream stay straight for the waterline bake.
  function wearBoulders(g){
    const {position:p,normal:n,color:c}=g.attributes;
    if(!g.index||!n||c?.itemSize!==4||!(c.array instanceof Uint8Array)||!c.normalized)return;
    const src=g.index.array;
    const ids=new Uint32Array(p.count),pos=[],norm=[],rgb=[],index=[];
    const v=new T.Vector3(),na=new T.Vector3(),nb=new T.Vector3();
    const a=new T.Vector3(),b=new T.Vector3(),span=new T.Vector3();
    for(let i=0;i<p.count;i++){
      const k=pos.length-3;
      if(k<0||p.getX(i)!==pos[k]||p.getY(i)!==pos[k+1]||p.getZ(i)!==pos[k+2]){
        pos.push(p.getX(i),p.getY(i),p.getZ(i));
        norm.push(n.getX(i),n.getY(i),n.getZ(i));
        for(let j=0;j<4;j++)rgb.push(c.array[4*i+j]);
      }else{
        norm[k]+=n.getX(i);norm[k+1]+=n.getY(i);norm[k+2]+=n.getZ(i);
      }
      ids[i]=pos.length/3-1;
    }
    for(let i=0;i<norm.length;i+=3)v.fromArray(norm,i).normalize().toArray(norm,i);
    const tide=p=>p.y+2.19+.019*p.z;
    const edges=new Map(),count=pos.length/3;
    function split(u,w){
      const key=Math.min(u,w)*count+Math.max(u,w);
      const cached=edges.get(key);
      if(cached!==undefined)return cached;
      const m=pos.length/3;
      a.fromArray(pos,3*u);b.fromArray(pos,3*w);
      na.fromArray(norm,3*u);nb.fromArray(norm,3*w);
      v.lerpVectors(a,b,.5);
      const exposed=Math.min(tide(a),tide(b));
      if(exposed>.014){
        // Project the chord toward its endpoint tangent planes. A low
        // broad facet wears less than a small, exposed crown.
        span.subVectors(b,a);
        const crown=Math.max(0,.5*(na.y+nb.y));
        const amount=.132*(1-.65*crown**4)*Math.min(1,(exposed-.014)*9,.153/span.lengthSq());
        v.addScaledVector(na,-amount*span.dot(na)).addScaledVector(nb,amount*span.dot(nb));
      }
      v.toArray(pos,m*3);
      na.add(nb).normalize().toArray(norm,m*3);
      for(let j=0;j<4;j++)rgb.push(Math.round((rgb[4*u+j]+rgb[4*w+j])*.5));
      edges.set(key,m);
      return m;
    }
    for(let i=0;i<src.length;i+=3){
      const u=ids[src[i]],w=ids[src[i+1]],t=ids[src[i+2]];
      const x=split(u,w),y=split(w,t),z=split(t,u);
      index.push(u,x,z,x,w,y,z,y,t,x,y,z);
    }
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));
    g.setAttribute('normal',new T.BufferAttribute(new Float32Array(norm),3));
    g.setAttribute('color',new T.BufferAttribute(new Uint8Array(rgb),4,true));
    g.setIndex(index);
    g.computeBoundingBox();g.computeBoundingSphere();
  }
  // The original valley chips and a subset of the path gravel are upright
  // prisms. Keep the placement, colour and small tetrahedra from the survey.
  function weatherChips(g) {
    const {position:p,color:c}=g.attributes,ix=g.index?.array;
    if(!ix||!c||p.itemSize!==3||c.itemSize!==4||!c.normalized||
      !(c.array instanceof Uint8Array)||g.getAttribute('uv'))return;
    const xyz=Array.from(p.array),rgba=Array.from(c.array),faces=[];
    let changed=false;
    for(let j=0;j<ix.length;j+=3){
      const b=ix[j];
      if(ix[j+1]!==b+2||ix[j+2]!==b+1||ix[j+18]!==b+1||ix[j+20]!==b+8||
        ix[j+54]!==b+13||ix[j+71]!==b+7){
        faces.push(b,ix[j+1],ix[j+2]);continue;
      }
      j+=69;
      const x=p.getX(b),y=p.getY(b),z=p.getZ(b),h=p.getY(b+13)-y;
      const rx=p.getX(b+1)-x,rz=(z-p.getZ(b+2))/.8660254;
      if(!(rx>0&&rz>0&&h>0)){faces.push(...ix.slice(j-69,j+3));continue;}
      changed=true;
      let s=(Math.imul(b+17,0x27d4eb2d)^Math.round(x*831+z*367))>>>0;
      function rand(){s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;}
      function point(i,u,v,w,t){
        xyz[3*i]=x+rx*u;xyz[3*i+1]=y+h*v;xyz[3*i+2]=z+rz*w;
        for(let k=0;k<3;k++)rgba[4*i+k]=Math.min(255,Math.round(c.array[4*(b+1)+k]*t));
        rgba[4*i+3]=c.array[4*b+3];
      }
      // A sloping crown fractured along one side, with a narrow worn lip.
      const a0=rand(),dip=rand()*6.28,tilt=.08+.16*rand(),dx=rand()*.37-.185,dz=rand()*.37-.185;
      const crown=.81+.13*rand(),r=xyz.length/3;
      point(b,0,-.04,0,.52);
      point(b+13,dx+.28*Math.cos(dip),crown+.056,dz-.28*Math.sin(dip),1.12);
      for(let i=0;i<6;i++){
        const a=a0+i*Math.PI/3+.38*(rand()-.5),radius=.81+.22*rand();
        const u=radius*Math.cos(a),w=-radius*Math.sin(a);
        const q=Math.max(.425,Math.min(crown+.048,crown-.117+tilt*Math.cos(a-dip)+.105*(rand()-.5))),lip=.66+.23*rand();
        const foot=.12+.17*rand();
        point(b+i+1,u*.97,foot,w*.97,.69);
        point(b+i+7,u+.66*dx,Math.max(foot+.041,q-.125-.092*rand()),w+.66*dz,.93);
        point(r+i,u*lip+dx,q,w*lip+dz,1.02);
        const k=(i+1)%6;
        faces.push(b,b+1+k,b+1+i,b+13,r+i,r+k);
        for(const [lo,hi] of [[b+1,b+7],[b+7,r]])faces.push(lo+i,lo+k,hi+k,lo+i,hi+k,hi+i);
      }
      if(rx+rz>.32)shade(x,z,Math.max(rx,rz)*1.51,.54);
    }
    if(!changed)return;
    g.setAttribute('position',new BufferAttribute(new Float32Array(xyz),3));
    g.setAttribute('color',new BufferAttribute(new Uint8Array(rgba),4,true));
    g.setIndex(faces);
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    g.computeBoundingBox();g.computeBoundingSphere();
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

  const walks=[];
  function inWalk(x,z,margin){
    if(z<47||z>65||x<21||x>62)return false;
    if(window.creekWalk.atLink(x,z,margin))return true;
    for(const [u,v,r] of walks){
      if((x-u)**2+(z-v)**2<(r+margin)**2)return true;
    }
    return false;
  }
  function populate({model, samples, groundAt, nearTrail, random, gardenPath, gradePaths}) {
    const layer = new Group(), trees = [], floor = [], remove = [], broadleaves = [];
    layer.name = '启程峰 · 林地与山溪';
    const pose = new Object3D(), up = new Vector3(0,1,0), point = new Vector3(), normal = new Vector3();
    const tint = new Color(), PI2 = 2*Math.PI;
    // Both ends of Friendship Bridge meet a narrow path through the trees.
    // Read its actual seven-column cross sections once. Foliage, stones and
    // distant silhouettes must stay out of the same strip, even on a bend.
    walks.length=0;
    model.traverse(o=>{
      if(!o.isMesh||!/^相伴小径/.test(o.name))return;
      const pos=o.geometry.attributes.position;
      if(pos.count%7)return;
      const at=i=>point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
      for(let i=0;i<pos.count;i+=7){
        const {x,z}=at(i+3),{x:a,z:b}=at(i),{x:c,z:d}=at(i+6);
        walks.push([x,z,.5*Math.hypot(c-a,d-b)]);
      }
    });
    function moveToVerge(t){
      let d=Infinity,px,pz,width;
      for(const [x,z,r] of walks){
        const dist=(x-t.x)**2+(z-t.z)**2;
        if(dist<d){d=dist;px=x;pz=z;width=r;}
      }
      if(d<.001)return;
      const k=(width+.48+.49*t.h)/Math.sqrt(d);
      const x=px+(t.x-px)*k,z=pz+(t.z-pz)*k;
      if(groundAt(x,z,.58)&&!inWalk(x,z,.29+.38*t.h))replant(t,x,z);
    }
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
      mat.customProgramCacheKey = () => soft ? 'lixing-stems-1' : 'lixing-crowns-6-'+kind;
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
              vec2 seedPixel=floor(gl_FragCoord.xy);
              vec3 p3=fract(vec3(seedPixel.xyx)*.1031);
              p3+=dot(p3,p3.yzx+33.33);
              float grain=fract((p3.x+p3.y)*p3.z);
              if(crownBlend.x<0. ? grain < -crownBlend.x : grain >= crownBlend.x) discard;
            }
            diffuseColor.rgb*=mix(vec3(.54,.61,.62),vec3(1.18,1.13,.98),crownBlend.y);
          `);
          if(kind==='pine'||kind==='card'){
            // Blend twig-level normals with the envelope of each crown. The
            // topmost leaflets pick up sky light while the sheltered undersides
            // stay cool, independent of the camera's view of a double-sided leaf.
            shader.vertexShader='varying vec3 crownDirection;\n'+shader.vertexShader
              .replace('#include <begin_vertex>',`#include <begin_vertex>
                crownDirection=mat3(instanceMatrix)*vec3(position.x,position.y-.49,position.z);
              `);
            shader.fragmentShader='varying vec3 crownDirection;\n'+shader.fragmentShader
              .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
                vec3 arch=normalize(crownDirection+vec3(.0,.0001,.0));
                vec3 canopyUnit=mat3(viewMatrix)*normalize(arch+vec3(.0,.74,.0));
                normal=normalize(normal*${kind==='pine'?'.58':'.29'}+canopyUnit);
              `)
              .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
                float leafLuma=dot(diffuseColor.rgb,vec3(.25,.62,.13));
                diffuseColor.rgb=mix(diffuseColor.rgb,leafLuma*vec3(1.,.997,1.03),.223);
              `);
          }
          if(kind==='pine'){
            shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
              #include <color_fragment>
              totalEmissiveRadiance+=diffuseColor.rgb*vec3(.112,.163,.138)*(.48+.52*crownBlend.y);`);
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
              float crown=smoothstep(.21,.98,position.y);
              float sideLight=sin(phase+5.4*position.x-4.6*position.z);
              float spanR=length(position.xz);
              transformed.y+=crownState.y*.225*position.y*(1.-position.y);
              transformed.xz*=1.+(crownState.y*(.29*crown-.098)+.063*sideLight)
                *smoothstep(.06,.231,spanR);
              transformed.x+=crownState.y*.058*position.y*position.y;
              transformed.z+=.052*sin(phase+3.*position.y)*position.y;
              transformed.y+=.041*sideLight*crown;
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
        const gone=bank?new Uint8Array(p.count):null;
        // First vertex colours distinguish grass, flowers and stones within a batch.
        for(let i=0;i<p.count;) {
          const r=Math.round(c.getX(i)*255),g=Math.round(c.getY(i)*255),b=Math.round(c.getZ(i)*255);
          const flower=bank ? g===62 : r===20;
          const stone=!flower && (bank ? b>=20 : station && b>g);
          const stride=bank ? (flower?100:stone?23:3) : (flower?(station?132:108):stone?156:12);
          if (i+stride>p.count || (!bank && !flower && !stone && r!==2)) return;
          if(bank){
            point.fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld);
            if(window.creekWalk.atLink(point.x,point.z,.52))gone.fill(1,i,i+stride);
          }
          if (!stone) bend(i,stride,flower ? .13 : .19,flower ? 24 : stride);
          i+=stride;
        }
        if(gone?.includes(1)){
          const g=obj.geometry;
          const ix=g.index.array,keep=[];
          for(let i=0;i<ix.length;i+=3){
            if(!gone[ix[i]]&&!gone[ix[i+1]]&&!gone[ix[i+2]])keep.push(ix[i],ix[i+1],ix[i+2]);
          }
          g.setIndex(keep);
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
    const honey=new Color(0xf9f4ca),silver=new Color(0xe7e6cb);
    function plant(x,y,z,height,width,draw=random,broadleaf=1) {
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
      // Stable habitat choice. Shelter, soil moisture and elevation bias whole
      // patches, but neighbouring trees still have independent silhouettes.
      const habit=Math.abs(Math.sin(32.639*x+63.811*z+height)*324.125)%1;
      const motif=Math.abs(Math.cos(3.78*x-13.23*z+height)*248.317)%1;
      const wet=.5+.24*Math.sin(x*.126+.27*z)+.21*Math.cos(.38*x-.124*z);
      const timberline=smooth((y-12)/20);
      const broad=habit<(.226+.594*wet)*(1-timberline)*broadleaf;
      const ochre=.025+.071*(1-wet);
      const slot=broad?(motif<ochre?7:motif<.386?4:motif<.56?5:6):
        (motif<.28+timberline*.11?3:motif<.52?1:motif<.706&&y<26?2:0);
      if(broad){
        tint.lerp(honey,.376);
        tint.r*=.75+.42*wet;
        tint.b*=.66+.31*wet;
      }
      const silvery=.5+.5*Math.cos(.18*x+.129*z+.096*y);
      tint.lerp(silver,.15+.11*silvery);
      tint.b*=1.107+.211*silvery;
      const tree={x,y:y+.5*height,z,h:height,form,slot,matrix:pose.matrix.clone(),color:tint.clone()};
      trees.push(tree);
      if (y<=1.6 && Math.abs(x)<73 && Math.abs(z)<73 && !onSightline(x,z)) {
        shade(x,z,height*.68,.56);
        shade(x,z,height*.21,.85);
      }
      return tree;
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
        const variant=(i/4)%4;
        for(const j of [0,1])for(const side of [-1,1]){
          const v=(j?end:start).clone().addScaledVector(edge,side*(j?.73:1));
          xyz.push(v.x,v.y,v.z);
          uv.push(.5*(variant%2)+.004+j*.492,.5*Math.floor(variant/2)+.004+(side+1)*.246);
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
      const needleMat=new MeshLambertMaterial({map:maps.shoots,side:DoubleSide,vertexColors:true,alphaTest:.145,emissive:0x101807});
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
      // The original meadow flowers had baked-in heights. Reseat those on
      // the shoulder and leave the new stone treads clear.
      if(herbs[plantName]||plantName==='秋栎'||plantName==='山杨'){
        obj.getWorldPosition(point);
        if(herbs[plantName]&&inWalk(point.x,point.z,.146)){remove.push(obj);return;}
        const track=window.creekWalk,q=track.locate(point.x,point.z);
        if(q&&q.z>track.start-2.44&&q.z<track.end+2.55&&q.d>-.7&&q.d<4.9){
          const flower=!!herbs[plantName];
          if(flower&&track.occupied(point.x,point.z,.59)){remove.push(obj);return;}
          if(!flower&&q.d<3.4){
            const [x,,z]=track.point(q.side,q.z,3.49);
            point.x=x;point.z=z;
          }
          const y=groundAt(point.x,point.z,-1);
          if(Number.isFinite(y)){
            point.y=y-(flower?.038:.124);
            obj.position.copy(obj.parent.worldToLocal(point));obj.updateMatrixWorld(true);
          }
        }
      }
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
        if(obj.userData.river_part==='boulders')wearBoulders(obj.geometry);
        else if(obj.userData.river_part==='shore_rocks')softenRiverStone(obj.geometry,.766);
        obj.material = surface(obj.material,'shore');
        obj.material.flatShading=false;
      } else if (/^(山径|石台|山门.*迎宾石阶|步道)/.test(obj.name) && /岩阶|草甸/.test(obj.material.name)) {
        // The path survey writes the distance from each tread rim into this
        // attribute. Zero denotes an uncut railing, post or landing.
        obj.geometry.setAttribute('course',new T.BufferAttribute(
          new Float32Array(obj.geometry.attributes.position.count*3),3));
        obj.material = surface(obj.material,'tread');
      } else if (/^(谷地.*岩屑|步道.*路缘碎石)/.test(obj.name)) {
        weatherChips(obj.geometry);
        obj.material = surface(obj.material,'scree');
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
    function sprig(kind,x,z,g,size,draw=random) {
      const rock = kind==='Rock', fern = kind==='fern';
      const name = fern || kind==='tuft' ? kind : kind+'_0'+(1+Math.floor(draw()*(kind==='Flower'?2:3)));
      const lean = rock ? .87:.24;
      let onFace=false;
      normal.set(g[1]*lean, g[2], g[3]*lean).normalize();
      pose.position.set(x,g[0]-(rock ? (.125+.17*smooth((g[0]-7)/15))*size:fern ? .06*size:kind==='tuft' ? .004:.024),z);
      if(rock && normal.y<.8 && x>30 && x<62 && z>-43 && z<60){
        const bank=window.creekWalk.locate(x,z);
        // Loose river gravel does not collect on near-vertical cuts.
        if(bank && bank.d>0 && bank.d<5){
          onFace=normal.y<.628&&size>.137&&g[0]<window.creekWalk.level(bank.z)+3.58;
          pose.position.addScaledVector(normal,-size*(.82-normal.y)*.86);
        }
      }
      pose.quaternion.setFromUnitVectors(up,normal);
      pose.rotateY(draw()*PI2);
      pose.scale.set(size*(.76+draw()*.44),size*(rock ? .78+draw()*.68:1),size);
      pose.updateMatrix();
      tint.setHex(rock ? [0xd0c5ac,0xe3d6c6,0x9ba19f,0xa99c8e][Math.floor(draw()*4)] :
        kind==='Grass' ? [0x96ac64,0xd7ce87,0x92ad7c,0xb5c388][Math.floor(draw()*4)] :
        fern ? 0xbacb8e : 0xfff8df);
      // Quartz fragments are half buried in the damp litter beneath the old red pine.
      if((rock||fern)&&x< -46&&x> -54&&z>24&&z<32){
        const w=smooth(1-Math.hypot(x+50.47,z-27.8)/3.86);
        if(fern&&Math.hypot(x+50.28,z-27.76)<1.22){
          pose.scale.multiplyScalar(.46);pose.position.y+=size*.032;pose.updateMatrix();
        }
        if(rock&&w>0){
          tint.multiplyScalar(1-.66*w);
          const root=Math.hypot(x+50.05,z-27.83)<.79;
          if(root||Math.hypot(x+51.85,z-28.7)<.2){
            pose.scale.y*=.58;pose.position.y-=size*.14;pose.updateMatrix();
          }
        }
      }
      // Keep the draw sequence stable when omitting a chip on a cliff.
      if(onFace)return;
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
    // Fit the gate boulder into the fractured face. Keep the original
    // apron of scree beneath the overhang, including its random stream.
    for(const [x,z,scale,apron=scale] of [
      [-50.18,26.86,1.02],[-51.17,26.4,.69],[-49.38,26.67,.68],[-49.9,27.38,.37],
      [11.92,38.8,1.307,1.82],[11.51,39.76,.76],[11.26,38.32,.93],[11.02,37.81,.41],[10.75,39.10,.47],
      [-12.21,38.43,1.24],[-11.78,38.57,.65],[-11.7,37.6,.94],[-11.28,38.37,.44],
      [47.48,17.94,.93],[48.14,17.32,.81],[47.1,19.05,.49],[51.65,19,.74]
    ]) {
      const g=groundAt(x,z,.46);
      if (!g) continue;
      sprig('Rock',x,z,g,scale);
      sprinkle(x,z,apron,57,.58);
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
    // Small groves of broad, spreading crowns line the toe of the ridge.
    // Above the meadow, exposed rock supports lower wind-shaped pines.
    // A separate seed keeps the old growth, litter and path markers fixed.
    let patchSeed=79874;
    const bud=()=>((patchSeed=(Math.imul(1664525,patchSeed)+1013904223)>>>0)/4294967296);
    function succession(x,z){
      if(onSightline(x,z)||window.inLodgeFootprint?.(x,z))return false;
      if(x>34 && z>-14 && z<67 && x<59)return false;
      if(z>31 && z<43 && x>-3.5 && x<13.6)return false;
      if(z>37 && z<65 && x>14.6 && x<29)return false;
      if(z>44 && Math.abs(x-2.5-.141*(z-38))<2.12)return false;
      if(z>5 && z<22 && x>4 && x<16)return false;
      return !occupied.has(keyAt(x,z));
    }
    for(let pz=-65;pz<65;pz+=1.93)for(let px=-65;px<65;px+=1.93){
      const x=px+1.91*bud(),z=pz+1.91*bud();
      if(!succession(x,z))continue;
      const g=groundAt(x,z,1.2);
      if(!g||g[0]<-1.55||g[0]>38.8||g[2]<.26)continue;
      const ledge=g[0]>2.95,alpine=smooth((g[0]-19)/19.3);
      const sun=.48*Math.sin(x*.54-.34*z)+.29*Math.cos(z*.931+.66*x)+.23*Math.sin(z*.217-.12*x);
      const likelihood=ledge?.57+.27*sun-.35*alpine:.33+.49*sun;
      if(bud()>likelihood)continue;
      const n=1+Math.floor((ledge?5:4)*bud());
      for(let j=0;j<n;j++){
        const a=bud()*PI2,spread=j?.62+1.9*bud():0;
        const u=x+Math.sin(a)*spread,v=z+Math.cos(a)*spread;
        if(j&&!succession(u,v))continue;
        const face=j?groundAt(u,v,1.26):g;
        if(!face||face[2]<.28||Math.abs(face[0]-g[0])>3||face[0]<-1.62||face[0]>38.8)continue;
        const height=(j?1.1+bud()*1.58:2.12+bud()*1.37)*(1-.41*alpine);
        const width=height*(1.07+.48*bud());
        const edge=.31+.11*height;
        if(!groundAt(u+edge,v,.35)||!groundAt(u-edge,v,.35)||
           !groundAt(u,v-edge,.35)||!groundAt(u,v+edge,.35))continue;
        plant(u,face[0]-.026*height,v,height,width,bud);
        occupied.add(keyAt(u,v));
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
    for(let j=trees.length-1;j>=0;j--) {
      const t=trees[j];
      if(inWalk(t.x,t.z,.29+.38*t.h))moveToVerge(t);
      if(inWalk(t.x,t.z,.29+.38*t.h)||insideArchitecture(t,true)||gardenPath(t.x,t.z,t.y-.5*t.h,t.h*.19))trees.splice(j,1);
    }
    // Leave a patch of light around the low, cone-bearing limb.
    for(let j=trees.length-1;j>=0;j--){
      const t=trees[j];
      const ground=t.y-.5*t.h;
      if(t.z>38&&t.x>-14&&t.x<31&&ground<4.5){
        // The curved approach is partly hidden in projection by trees on
        // the downhill side. Preserve a low meadow either side of the bend.
        const apron=((t.z-50.1)/9.69)**2+((t.x-9.1)/18.8)**2;
        const margin=1.2+.34*t.h;
        if(apron<.94+.14*Math.sin(t.x*.79+t.z*.56)||
            nearTrail(t.x,t.z,ground,margin)||
            nearTrail(t.x-.26*t.h,t.z-.68*t.h,ground,margin)){
          trees.splice(j,1);
          continue;
        }
      }else if(ground<32.9&&ground>1.8&&nearTrail(t.x,t.z,ground,.59+t.h*.223)){
        trees.splice(j,1);
        continue;
      }
      const clearing=((t.x-9.3)/2.516)**2+((t.z-37.7)/3.34)**2;
      const grove=((t.x+48.62)/7.97)**2+((t.z-23.28)/8.64)**2;
      // A strip of daylight behind the daisies opens onto the water. The
      // trunk on the uphill bank still carries the exposed roots and ferns.
      const meadow=((t.x-48.72)/2.156)**2+((t.z-26.97)/1.66)**2;
      const betweenBends=t.z< -16.4&&t.z> -36.4&&Math.abs(t.x-(48.6-.21*(t.z+21)))<3.4+.29*t.h;
      if(grove<1||clearing<1||meadow<1||betweenBends||window.creekWalk.occupied(t.x,t.z,.24+Math.min(1.18,.35*t.h))||window.inCreekReadingBay(t.x,t.z,Math.min(1.04,t.h*.32)))trees.splice(j,1);
    }
    // Compact the ground cover in place. Keep the survey's reverse
    // traversal and the original instance order for the seeded forest.
    let startKept=floor.length;
    for(let j=floor.length-1;j>=0;j--){
      const item=floor[j];
      // Reserve a wedge of soil between the two boulders for small fragments.
      // A coarse rock here was masking every root and much of the seed head.
      const scree=Math.hypot(item.x-10.78,item.z-38.54)<(item.rock?.304+.34*item.h:.87);
      if(scree || inWalk(item.x,item.z,.061+item.h*(item.rock?.43:.31)) || window.creekWalk.occupied(item.x,item.z,.25+item.h*.52) || (!item.rock && item.h>.24 && window.inCreekReadingBay(item.x,item.z,.36,2.45)) || insideArchitecture(item,false) || gardenPath(item.x,item.z,item.y,item.h*.6))continue;
      floor[--startKept]=item;
    }
    if(startKept){
      floor.copyWithin(0,startKept);
      floor.length-=startKept;
    }
    // Outcrops interrupt the forest in broad strips, while the soil in
    // sheltered folds supports stands of different ages. Keep the original
    // seed order: it is shared with the surveyed woodland and path edges.
    function replant(t,u,v){
      const base=groundAt(u,v,-1);
      if(!Number.isFinite(base))return;
      t.matrix.setPosition(u,base-.052*t.h,v);
      t.x=u;t.y=base+.5*t.h;t.z=v;
    }
    for(const t of trees){
      // Keep both the detailed branches and the distant silhouette
      // clear of the upper corner of the west landing.
      if(Math.hypot(t.x-30.39,t.z-61.08)<.09)replant(t,29.19,61.846);
      // Let the young pine frame the sawn trunk from the adjacent shelf.
      if(Math.hypot(t.x-2.125,t.z-12.503)<.09){
        replant(t,.348,12.531);
      }
      // The spreading crown between boards 13 and 14 brushes the
      // west steps. Seat the root farther up the same cross-section.
      if(Math.abs(t.x-43.12)<.25&&Math.abs(t.z+33.26)<.25){
        const walk=window.creekWalk,q=walk.locate(t.x,t.z);
        const [u,,v]=walk.point(q.side,q.z,4.59);
        replant(t,u,v);
      }
      const {x,z,h,slot,color:c}=t,y=t.y-h*.5;
      const hillside=smooth((y-1.6)/4.1),alpine=smooth((y-18)/17);
      const lobe=.51*Math.sin(.173*x+.161*z+.057*y)+.32*Math.cos(.282*z-.167*x-.18*y)
        +.17*Math.sin(1.29*x-.56*z);
      const seam=.56*Math.cos(.437*x-.176*z-.11*y+Math.sin(.318*z))+.31*Math.sin(.384*z+.371*x)
        +.13*Math.cos(.84*x-.52*z);
      const crack=smooth((seam+.027)/.52)*hillside;
      const pocket=smooth((.12-seam)/.68)*hillside;
      const warm=smooth((lobe+.23)/.79)*(1-.68*alpine);
      const spruce=slot<4;
      let growth=1+.25*pocket-.59*crack;
      if(growth>1){
        const span=h*growth*(spruce?1.059:1.21);
        if(nearTrail(x,z,y,.72+.36*span)||insideArchitecture({x,y:t.y,z,h:span},true))growth=1;
      }
      const width=growth*(1+(growth>1?pocket*(spruce?.045:.184):0)-.1*alpine);
      const e=t.matrix.elements;
      for(let i=0;i<3;i++){e[i]*=width;e[4+i]*=growth;e[8+i]*=width;}
      e[13]-=.052*h*(growth-1);
      t.h=h*growth;t.y=y+.5*t.h;
      // The spreading oaks can be twice as wide as a pine of the
      // same height. Use their final, nonuniform scale for the crown.
      t.crownRadius=.866*t.matrix.getMaxScaleOnAxis();
      if(hillside>0){shade(x,z,t.h*.73,.42);shade(x,z,t.h*.225,.77);}
      const light=.26*c.r+.61*c.g+.13*c.b;
      c.r=(.47*c.r+.53*light)*(.845+.51*warm);
      c.g=(.72*c.g+.28*light)*(.949+.31*warm);
      c.b*=.698-.13*warm+.37*alpine;
      c.multiplyScalar((.83+.281*warm+.193*pocket)*(spruce?.91:1.021));
    }
    // Low colonies follow a ledge sideways. Each stem is surveyed separately,
    // so that the mat breaks at a ravine, the trail, or a station platform.
    function heath(){
      let seed=17778;
      const roll=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const capacity=trees.length+66;
      const poses=new Float32Array(capacity*16),tones=new Float32Array(capacity*3);
      let count=0;
      function shrub(x,z,g,s,draw,color){
        const grove=color==null,lean=grove?.49:.77;
        normal.set(g[1]*lean,g[2],g[3]*lean).normalize();
        pose.position.set(x,g[0]-(grove?.09:.061)*s,z);
        pose.quaternion.setFromUnitVectors(up,normal);
        pose.rotateY(draw()*PI2);
        const height=grove?.52+.38*draw():.46+.41*draw();
        pose.scale.set(s,s*height,s*(grove?.71+.45*draw():.68+.34*draw()));
        pose.updateMatrix();
        if(count>=capacity)return;
        pose.matrix.toArray(poses,count*16);
        if(grove)tint.setHex([0x6e8d37,0x9d9b42,0x738735,0x90a84b][Math.floor(draw()*4)]);
        else tint.setHex(color).multiplyScalar(1.03+.59*draw());
        tint.toArray(tones,count++*3);
        shade(x,z,.77*s,.58);
      }
      for(const t of trees){
        const y=t.y-t.h*.5;
        if(y<4.5||y>32.4||roll()>.285)continue;
        const g=groundAt(t.x,t.z,.86);
        if(!g||g[2]<.33)continue;
        const axis=Math.atan2(g[3],g[1])+1.571+.46*(roll()-.5);
        const run=2+Math.floor(roll()*5),bush=.59+.61*roll();
        const color=[0x536326,0x77812e,0x637a34,0x9f953a,0x828344][Math.floor(roll()*5)];
        for(let j=0;j<run;j++){
          const step=(j-.5*(run-1))*.65*bush;
          const x=t.x+step*Math.cos(axis)+.59*(roll()-.5),z=t.z+step*Math.sin(axis)+.59*(roll()-.5);
          const s=bush*(.63+.64*roll()),a=groundAt(x,z,.64+s*.64);
          if(!a||a[2]<.37||Math.abs(a[0]-y)>.84||a[0]<4.32||
            nearTrail(x,z,a[0],.44+s*.6)||insideArchitecture({x,y:a[0],z,h:1.77*s},true))continue;
          shrub(x,z,a,s,roll,color);
          if(count>=capacity)break;
        }
      }
      // Beyond the last bend of the memorial grove the slope faces
      // the walkers. Group low shrubs across it, leaving the hollow open.
      let localSeed=591485;
      const sample=()=>((localSeed=(Math.imul(localSeed,1664525)+1013904223)>>>0)/4294967296);
      for(const [x,z,r,size] of [
        [59.68,57.64,.67,.63],[60.61,58.97,1.03,.76],[61.23,60.49,1.1,.73],
        [62.21,58.05,1.12,1.04],[62.82,59.88,.67,.43],[63.46,58.62,.91,.85],
        [64.21,57.88,1.43,.83],[63.78,60.28,.94,.74],[60.11,61.44,.96,.64],
        [58.18,58.32,.6,.41],[59.06,60.73,.75,.49]
      ]){
        for(let i=0;i<28;i++){
          const a=sample()*PI2,d=r*Math.sqrt(sample());
          const u=x+.78*d*Math.cos(a),v=z+d*Math.sin(a),g=groundAt(u,v,0);
          if(!g||g[2]<.43||inWalk(u,v,.48*size))continue;
          const s=(.32+.77*sample())*size;
          if(i<6&&count<capacity){
            shrub(u,v,g,s,sample);
          }else{
            const kind=i<11?'Rock':i<18?'fern':'tuft';
            sprig(kind,u,v,g,s*(kind==='Rock'?.41:kind==='fern'?.58:.31),sample);
          }
        }
      }
      for(const [x,z,s] of [
        [63.81,58.74,1.34],[63.51,58.15,.79],[63.94,59.42,.63],
        [62.57,58.13,1.22],[62.21,58.5,.89],[62.01,58.83,.58],
        [61.37,59.53,.76],[61.6,59.94,.56],[60.88,59.78,.32],
        [59.42,58.08,.62],[59.62,58.49,.31],[59.27,60.17,.47]
      ]){
        const g=groundAt(x,z,0);
        if(g&&!inWalk(x,z,.52*s))sprig('Rock',x,z,g,s,sample);
      }
      if(!count)return;
      const v=[],uv=[],rgb=[],ix=[];
      for(let i=0;i<10;i++){
        const a=i*2.39996,r=.19+.38*(1-i/10),h=.22+.63*i/10;
        const u=.25*(i%4),t=.25*(i%3),w=.19+.115*roll();
        for(const end of [0,1])for(const side of [-1,1]){
          const d=end?r:.07,f=side*w,tilt=side*(.19*roll()-.095);
          v.push(d*Math.cos(a)-f*Math.sin(a),end*h+tilt,d*Math.sin(a)+f*Math.cos(a));
          uv.push(u+.125+.12*side,t+.004+end*.242);
          const k=end?.93+.32*i/10:.32;
          rgb.push(k,k,k);
        }
        const b=i*4;ix.push(b,b+1,b+2,b+1,b+3,b+2);
      }
      const g=new BufferGeometry();
      g.setAttribute('position',new BufferAttribute(new Float32Array(v),3));
      g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
      g.setAttribute('color',new BufferAttribute(new Float32Array(rgb),3));
      g.setIndex(ix);g.computeVertexNormals();
      const m=new MeshLambertMaterial({map:maps.hardwood,alphaTest:.256,side:DoubleSide,
        vertexColors:true,emissive:0x080b04});
      const patch=new InstancedMesh(g,foliage(g,m,'lowFern'),count);
      patch.instanceMatrix.array.set(poses.subarray(0,count*16));
      patch.setColorAt(0,tint);
      patch.instanceColor.array.set(tones.subarray(0,count*3));
      patch.receiveShadow=true;
      patch.name='岩台 · 矮灌丛';
      layer.add(patch);
    }
    heath();
    window.growRidgeForest(T,model,layer,maps,plant,sprig,geology,groundAt,occupied,inWalk);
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
    // Each distant tree has two vertical silhouettes and a shallow crown
    // surface made from its own top view. UVs also apply to the shadow pass.
    const flat=new MeshLambertMaterial({map:maps.slope,side:DoubleSide,alphaTest:.244,emissive:0x192220});
    flat.color.setRGB(1.219,1.169,1.389);
    function card(slot,axis) {
      const cap=axis===2,tile=slot+8*axis;
      const g=cap?new PlaneGeometry(1.487,1.487,2,2):new PlaneGeometry(1.487,1.221,1,2);
      const {position:p,uv}=g.attributes;
      if(cap) {
        g.rotateX(-Math.PI/2);
        // A four-sided crown keeps the overhead silhouette between the crossed profiles.
        g.setIndex([0,6,4,6,8,4,8,2,4,2,0,4]);
        for(let i=0;i<p.count;i++){
          const h=slot===3?.766:slot===2?.615:slot===1?.84:.73;
          p.setY(i,h-.19*(Math.abs(p.getX(i))+Math.abs(p.getZ(i))));
        }
      }else{
        g.translate(0,.5495,0);
        g.rotateY(axis*Math.PI*.5);
      }
      for(let i=0;i<p.count;i++){
        uv.setXY(i,((tile%4)+.005+.99*uv.getX(i))*.25,
          (5-Math.floor(tile/4)+.005+.99*uv.getY(i))/6);
      }
      return g;
    }
    function silhouette(slot) {
      // The depth and colour passes can draw all three views in one call.
      const vertices=[],normals=[],coords=[],indices=[];
      for(let axis=0;axis<3;axis++){
        const plane=card(slot,axis),v=plane.attributes,base=vertices.length/3;
        vertices.push(...v.position.array);normals.push(...v.normal.array);
        coords.push(...v.uv.array);
        for(const i of plane.index.array)indices.push(base+i);
        plane.dispose();
      }
      const g=new BufferGeometry();
      g.setAttribute('position',new BufferAttribute(new Float32Array(vertices),3));
      g.setAttribute('normal',new BufferAttribute(new Float32Array(normals),3));
      g.setAttribute('uv',new BufferAttribute(new Float32Array(coords),2));
      g.setIndex(indices);
      return {g,kind:'card',mat:flat};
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
    const types=window.makeSlopeTrees(T,maps);
    const midBudget=104,nearBudget=31;
    const slopeBudget=(navigator.deviceMemory||8)<=4?352:786;
    // Only trunks above the walking surface need a second survey. Some
    // stand on projecting crags or beyond the outer edge of that grid.
    function treeBeds(){
      const candidates=[],bins=new Map(),step=3;
      const tile=x=>Math.floor(x/step);
      for(const t of trees){
        const {x,z}=t;
        const floorY=groundAt(x,z,-1,true),base=t.matrix.elements[13];
        if(base<=floorY)continue;
        const bed={t,y:-Infinity,dx:0,dz:0};
        const key=tile(x)*4096+tile(z);
        if(!bins.has(key))bins.set(key,[]);
        bins.get(key).push(bed);candidates.push(bed);
      }
      const a=new Vector3(),b=new Vector3(),c=new Vector3();
      function sample(geo,matrix){
        const p=geo.attributes.position,ix=geo.index?.array;
        const count=ix?ix.length:p.count;
        for(let i=0;i<count;i+=3){
          a.fromBufferAttribute(p,ix?ix[i]:i).applyMatrix4(matrix);
          b.fromBufferAttribute(p,ix?ix[i+1]:i+1).applyMatrix4(matrix);
          c.fromBufferAttribute(p,ix?ix[i+2]:i+2).applyMatrix4(matrix);
          const l=tile(Math.min(a.x,b.x,c.x)),r=tile(Math.max(a.x,b.x,c.x));
          const n=tile(Math.min(a.z,b.z,c.z)),s=tile(Math.max(a.z,b.z,c.z));
          b.sub(a);c.sub(a);
          const det=b.x*c.z-b.z*c.x;
          if(Math.abs(det)<1e-8)continue;
          for(let j=l;j<=r;j++)for(let k=n;k<=s;k++){
            const list=bins.get(j*4096+k);
            if(!list)continue;
            for(const bed of list){
              const {x,z,y,h}=bed.t,u=x-a.x,v=z-a.z;
              const f=(u*c.z-v*c.x)/det,g=(v*b.x-u*b.z)/det;
              if(f<0||g<0||f+g>1)continue;
              const at=a.y+b.y*f+c.y*g;
              if(at<=bed.y||at>y+h)continue;
              bed.y=at;
              bed.dx=(b.y*c.z-b.z*c.y)/det;
              bed.dz=(b.x*c.y-b.y*c.x)/det;
            }
          }
        }
      }
      model.traverse(o=>{
        if(o.isMesh&&/^(山麓|主峰|崖下|支脉|外峰|节理|山壁)/.test(o.name))sample(o.geometry,o.matrixWorld);
      });
      for(const rock of floor){
        if(!rock.rock||rock.h<.21)continue;
        const {x,z,h}=rock;
        let near=false;
        for(let j=tile(x-2*h);j<=tile(x+2*h);j++)
          for(let k=tile(z-2*h);k<=tile(z+2*h);k++)
            if(bins.has(j*4096+k))near=true;
        if(near)sample(scenery.get(rock.name)[0].g,rock.matrix);
      }
      return candidates;
    }
    // A projecting shelf catches soil on the steepest of the cuts.
    // These stones share the same detail levels as the surrounding talus.
    function pineShelf(t,soil,dx,dz){
      const h=t.h,fall=Math.atan2(dx,dz);
      const skew=.13*Math.sin(13.1*t.x-6.25*t.z),shelf=new Object3D();
      function flake(type,x,y,z,w,height,d,yaw,tilt,tint){
        const u=t.x+(x*Math.cos(fall)+z*Math.sin(fall))*h;
        const v=t.z+(z*Math.cos(fall)-x*Math.sin(fall))*h;
        shelf.position.set(u,soil+y*h,v);
        shelf.rotation.set(tilt,fall+yaw+skew,0,'YXZ');
        shelf.scale.set(w*h,height*h,d*h);shelf.updateMatrix();
        floor.push({x:u,y:soil+y*h,z:v,h:w*h,name:'Rock_0'+type,rock:true,
          matrix:shelf.matrix.clone(),color:new Color(tint)});
      }
      flake(2,.01,-.113,.016,.452,.272,.422,-.27,-.144,0xa39682);
      flake(1,-.188,-.182,-.013,.341,.235,.324,.38,-.317,0xa7a096);
      flake(3,.173,-.24,.042,.366,.237,.224,-.12,-.285,0x887a6c);
      const draw=()=>.5+skew;
      for(const sign of [-1,1]){
        const x=t.x+h*(.125*sign*Math.cos(fall)-.019*Math.sin(fall));
        const z=t.z-h*(.125*sign*Math.sin(fall)+.019*Math.cos(fall));
        sprig(sign>0?'fern':'tuft',x,z,[soil-.036*h,0,1,0],h*(sign>0?.114:.165),draw);
      }
    }
    function fitRoots(t,dx,dz){
      const grade=Math.hypot(dx,dz);
      if(!Number.isFinite(grade)||grade<.44)return;
      const bed=Math.min(.18,.057*(grade-.44))*t.h;
      t.y-=bed;t.matrix.elements[13]-=bed;
      const matrix=t.matrix.clone(),m=matrix.elements;
      const scale=1/(1+.46*grade);
      for(const j of [0,8]){
        m[j]*=scale;m[j+2]*=scale;
        m[j+1]=dx*m[j]+dz*m[j+2];
      }
      t.roots={matrix,form:t.form,color:t.color};
    }
    // Some original trees use survey heights taken before the path
    // was cut. Keep a crown high on its bank by shifting it back towards
    // the old contour, then seat the actual trunk on the new triangles.
    const bank=window.creekWalk;
    for(const t of trees){
      const q=bank.locate(t.x,t.z);
      if(!q||q.d<0||q.d>5.6)continue;
      const old=t.y-.5*t.h,soil=groundAt(t.x,t.z,-1);
      if(!Number.isFinite(soil))continue;
      let x=t.x,z=t.z;
      if(old-soil>.095*t.h){
        let distance=old-soil;
        for(let i=1;i<=15;i++){
          const [u,,v]=bank.point(q.side,q.z,q.d+i*.061);
          const h=groundAt(u,v,-1),score=Math.abs(h-old)+.011*i;
          if(score>=distance||!Number.isFinite(h)||inWalk(u,v,.29+.38*t.h))continue;
          if(gardenPath(u,v,h,.23*t.h)||nearTrail(u,v,h,.68+.36*t.h))continue;
          distance=score;x=u;z=v;
        }
      }
      if(old-soil>.013*t.h)replant(t,x,z);
      // On a cut the outer side of the trunk can hang clear of the soil.
      // Fit the six roots to the local tangent, shortening them on steep
      // faces. The trunk and crown still use the original orientation.
      const h=.083*t.h;
      const dx=(groundAt(x+h,z,-1)-groundAt(x-h,z,-1))/(2*h);
      const dz=(groundAt(x,z+h,-1)-groundAt(x,z-h,-1))/(2*h);
      fitRoots(t,dx,dz);
    }
    for(const {t,y,dx,dz} of treeBeds()){
      if(!Number.isFinite(y)||t.matrix.elements[13]<=y)continue;
      const {x,z,h}=t,grade=Math.hypot(dx,dz);
      const ledge=grade>1.64&&h>.84&&Math.hypot(x,z)<85&&!nearTrail(x,z,y,1.1+.42*h)&&!inWalk(x,z,.63*h+.21);
      t.matrix.elements[13]=y-.052*h;t.y=y+.5*h;
      if(ledge)pineShelf(t,y,dx,dz);
      else fitRoots(t,dx,dz);
    }
    const rootGeometry=roots();
    const canopies=types.map((parts,slot)=>{
      let size=0;
      for(const tree of trees)if(tree.slot===slot)size++;
      return {
        distant:pool([silhouette(slot)],size,true,true),
        slope:pool(parts.slope,Math.min(size,slopeBudget),true,true),
        medium:pool(parts.middle,midBudget,true,true),
        close:pool(parts.near,nearBudget,true,true)
      };
    });
    const far=(t,fade)=>canopies[t.slot].distant(t,fade);
    const mid=(t,fade)=>canopies[t.slot].medium(t,fade);
    const slope=(t,fade)=>canopies[t.slot].slope(t,fade);
    const rootPool=pool([rootGeometry],nearBudget,true,true);
    const feet=(t,fade)=>rootPool(t.roots||t,fade);
    const near=(t,fade)=>{
      const batch=canopies[t.slot],parts=types[t.slot];
      if(t.closeup>0&&parts.blades&&fade===1){
        if(!batch.singles)batch.singles=pool([parts.near[0],parts.blades()],3,true,true);
        if(batch.singles(t,t.closeup)){
          if(t.closeup<1)batch.close(t,-t.closeup);
          return feet(t,1);
        }
      }
      return batch.close(t,fade)&&feet(t,fade);
    };
    const undergrowth = new Map();
    for (const [name,parts] of scenery) {
      const rock = name.startsWith('Rock') || name.startsWith('talus');
      if (!rock) {
        const type=name.startsWith('Flower') ? 'flower' : name==='fern' ? 'fern' : 'grass';
        for (const part of parts) part.mat=foliage(part.g,part.mat||mats[part.kind],type);
      }
      undergrowth.set(name,pool(parts,name.startsWith('talus')?52:rock?362:name==='fern'?85:name==='tuft'?1570:name.startsWith('Flower')?68:116,rock||name==='fern'));
    }
    // All seeded placements are complete. Refit the understory against
    // the finished banks before assigning it to the visibility cells.
    gradePaths();
    const cells = new Map();
    for (const item of floor) {
      if(item.z>48&&item.z<63&&item.x>22&&item.x<60&&inWalk(item.x,item.z,.76)){
        const bed=groundAt(item.x,item.z,-1);
        if(Number.isFinite(bed)){
          item.matrix.elements[13]+=bed-item.y;
          item.y=bed;
        }
      }
      if (window.inLodgeFootprint?.(item.x,item.z)) continue;
      // Recess loose blocks in the exposed granite at the second bend.
      // Matrix column 1 is local up, including the tilt and scale of each stone.
      if(item.rock&&item.h>.3&&Math.hypot(item.x-42.83,item.z-17.98)<1.15){
        const e=item.matrix.elements;
        for(let i=0;i<3;i++)e[12+i]-=.27*e[4+i];
      }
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
    let lastClearing=0;
    function update(camera,viewHeight,focus,dt=0,daylight=1,clearing=0) {
      breeze.value += dt;
      const changed=!projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).equals(last);
      if (!reducedMotion) {
        litter(camera,changed);
        insects(camera,daylight);
      }
      if (!changed&&lastClearing===clearing) return;
      lastClearing=clearing;
      last.copy(projection);
      for (const batch of batches) batch.count=0;
      const distance = camera.position.distanceTo(focus);
      const backdrop = distance + Math.min(21, 6 + distance * .39);
      const m=projection.elements, focal=.5*camera.projectionMatrix.elements[5]*Math.min(1050,viewHeight);
      const ext=camera.projectionMatrix.elements;
      const padX=Math.hypot(1.07,ext[0]),padY=Math.hypot(1.07,ext[5]);
      function pixels(item) {
        const {x,y,z,h}=item;
        const depth=m[3]*x+m[7]*y+m[11]*z+m[15];
        const radius=item.crownRadius;
        if(depth<=0&&(!radius||depth<=-radius))return 0;
        const px=Math.abs(m[0]*x+m[4]*y+m[8]*z+m[12]);
        const py=Math.abs(m[1]*x+m[5]*y+m[9]*z+m[13]);
        const edge=depth*1.07,margin=edge+h*ext[5]*1.2;
        if(depth>0&&px<=margin&&py<=margin)return focal*h/depth;
        // Near a branch its centre can fall behind the eye while the
        // tips are still visible. Test against both oblique side planes.
        if(!radius||px>edge+padX*radius||py>edge+padY*radius)return 0;
        return focal*h/Math.max(depth,.18*h);
      }
      // The mirror camera sees pines outside the principal frustum. Keep the
      // full silhouette along the river, and for the first static shadow map.
      const mirror=Math.hypot(focus.x-45,focus.y+2,Math.max(0,Math.abs(focus.z)-87))<29;
      // Keep the gap just wide enough for the animal and the keepsake.
      // Only the foreground crowns intersecting this short view fade away.
      const nearby=[];
      const dx=camera.position.x-focus.x,dz=camera.position.z-focus.z;
      const L2=Math.max(.001,dx*dx+dz*dz);
      const close=clearing*(1-smooth((distance-5.02)/1.81));
      function reveal(t){
        const x=t.x-focus.x,z=t.z-focus.z;
        if(Math.abs(x)>7+t.h||Math.abs(z)>7+t.h)return 1;
        const a=Math.max(0,Math.min(1,(x*dx+z*dz)/L2));
        const r=(1-a)*1.16+.372*t.h+.168;
        const edge=Math.hypot(x-a*dx,z-a*dz)-r;
        const vertical=Math.abs(t.y-focus.y-a*(camera.position.y-focus.y))-.61*t.h-.814;
        return 1-close*(1-smooth(Math.max(edge,vertical)/.27));
      }
      for (const t of trees) {
        if(close){
          t.sight=reveal(t);
          if(t.sight<=0)continue;
        }
        const size=pixels(t);
        if (!size && !mirror && layer.userData.initialCanopy) continue;
        if (size>21) {
          t.cover=size;
          nearby.push(t);
        } else far(t);
      }
      layer.userData.initialCanopy=true;
      // Give priority to the crowns taking up the most space in the frame.
      // Only the top three cutoffs matter. Partition the measured canopy in
      // place instead of allocating and sorting every rank on every frame.
      function cutoff(k,end) {
        if(end<=k)return 0;
        let lo=0,hi=end-1;
        while(lo<hi){
          const pivot=nearby[(lo+hi)>>1].cover;
          let a=lo,b=hi;
          while(a<=b){
            while(nearby[a].cover>pivot)a++;
            while(nearby[b].cover<pivot)b--;
            if(a<=b){
              const tree=nearby[a];nearby[a++]=nearby[b];nearby[b--]=tree;
            }
          }
          if(k<=b)hi=b;
          else if(k>=a)lo=a;
          else break;
        }
        return nearby[k].cover;
      }
      // When a packed grove fills the frame, fade at the capacity boundary too.
      // A change in rank alone must not switch a complete tree in a single frame.
      const slopeStart=Math.max(21,cutoff(slopeBudget,nearby.length));
      const midStart=Math.max(51,slopeStart+17,cutoff(midBudget,Math.min(slopeBudget,nearby.length)));
      const nearStart=Math.max(148,midStart+29,cutoff(nearBudget,Math.min(midBudget,nearby.length)));
      for(const tree of nearby) {
        // Use the existing complementary coverage masks so only the
        // closest broadleaf crowns resolve to individual blades.
        const eye=camera.position;
        tree.closeup=0;
        if(types[tree.slot].blades&&tree.cover>nearStart+56){
          const dist2=(tree.x-eye.x)**2+(tree.y-eye.y)**2+(tree.z-eye.z)**2;
          tree.closeup=smooth((tree.cover-nearStart-56)/58)*smooth((2.77-dist2/(tree.h*tree.h))/1.19);
        }
        if(close&&tree.sight<1&&near(tree,tree.sight))continue;
        const large=smooth((tree.cover-nearStart)/56);
        if (large>0 && near(tree,large)) {
          if(large<1)mid(tree,-large);
          continue;
        }
        const medium=smooth((tree.cover-midStart)/29);
        if(medium>0&&mid(tree,medium)){
          if(medium<1)slope(tree,-medium);
          continue;
        }
        const hillside=smooth((tree.cover-slopeStart)/17);
        if(hillside<=0||!slope(tree,hillside))far(tree);
        else if(hillside<1)far(tree,-hillside);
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
    layer.userData.plants=trees.length;
    layer.userData.clumps=floor.length;
    return layer;
  }
  return {populate,maps,meshes,surface,geology,shade,inWalk};
};

// Give each large, static sheet of rock its own bounds per hillside. The
// cameras for the screen, river reflection and sun can then discard different
// tiles. Shared vertex buffers keep the seam normals and grain identical.
window.partitionPeak = function (T,model,layer) {
  const coord=new T.Vector3(),transform=new T.Matrix4(),color=new T.Color();
  function cell(v,s) {
    return Math.floor(v.x/s)*65536+Math.floor(v.y/s)*256+Math.floor(v.z/s);
  }
  function add(buckets,id,key) {
    let batch=buckets.get(key);
    if(!batch)buckets.set(key,batch=[]);
    batch.push(id);
  }
  const candidates=[],levels=[];
  model.traverse(o=>{
    if(!o.isMesh || !o.visible || o.isInstancedMesh || o.children.length ||
       o.material.transparent ||
       o.userData.station!=null || o.userData.honorHall || o.userData.river_part ||
       o.morphTargetInfluences || o.geometry.groups.length ||
       !o.geometry.index || o.geometry.index.count<80500 || /^山麓/.test(o.name))return;
    candidates.push(o);
  });
  for(const o of candidates) {
    const source=o.geometry, index=source.index.array, p=source.attributes.position;
    if(!source.boundingSphere)source.computeBoundingSphere();
    const radius=source.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis();
    if(radius<14)continue;
    const flake=o.name==='山壁 · 错层岩片';
    const bins=new Map(),step=index.length>320000?24:36;
    for(let j=0;j<index.length;j+=3){
      // All 44 faces of a flake must stay together for its low-detail hull.
      const head=flake?(j-j%132):j;
      coord.fromBufferAttribute(p,index[head]).applyMatrix4(o.matrixWorld);
      add(bins,j,cell(coord,step));
    }
    if(bins.size<2)continue;
    const small=[];
    for(const [key,faces] of bins)if(faces.length<430){
      for(const j of faces)small.push(j);
      bins.delete(key);
    }
    if(small.length)bins.set(null,small);
    for(const faces of bins.values()){
      const g=new T.BufferGeometry(), box=new T.Box3();
      for(const name of Object.keys(source.attributes))g.setAttribute(name,source.attributes[name]);
      const indices=new index.constructor(faces.length*3);
      // Splitting a shared draw call changes faceIndex. Preserve each triangle's
      // story target and compress consecutive hits back into local face ranges.
      const original=o.userData.trailRanges;
      const local=[],meta=original?{...o.userData,trailRanges:local}:o.userData;
      let k=0,r=0;
      if(original&&faces===small)faces.sort((a,b)=>a-b);
      for(const j of faces){
        if(original){
          const id=j/3;
          while(r<original.length&&id>=original[r][1])r++;
          if(r<original.length&&id>=original[r][0]){
            const key=original[r][2],last=local[local.length-1];
            if(last&&last[2]===key&&last[1]===k/3)last[1]++;
            else local.push([k/3,k/3+1,key]);
          }
        }
        for(let i=j;i<j+3;i++){
          const id=index[i];
          indices[k++]=id;
          box.expandByPoint(coord.fromBufferAttribute(p,id));
        }
      }
      g.setIndex(new T.BufferAttribute(indices,1));
      g.boundingBox=box;
      g.boundingSphere=box.getBoundingSphere(source.boundingSphere.clone());
      const piece=new T.Mesh(g,o.material);
      piece.name=o.name;piece.userData=meta;
      piece.castShadow=o.castShadow;piece.receiveShadow=o.receiveShadow;
      piece.position.copy(o.position);piece.quaternion.copy(o.quaternion);piece.scale.copy(o.scale);
      if(flake){
        const far=new T.BufferGeometry(),hull=[];
        for(const name of Object.keys(g.attributes))far.setAttribute(name,g.attributes[name]);
        // Retain the outside rim and the face. The buried rear face and
        // intermediate bevel of each narrow chip disappear first at range.
        for(let i=0;i<indices.length;i+=132){
          const first=indices[i];
          for(let j=0;j<8;j+=2){
            const a=first+j*3,b=first+(j+2)%8*3;
            hull.push(a,b,a+2,b,b+2,a+2);
            if(j>0&&j<6)hull.push(first+2,a+2,b+2,first,b,a);
          }
        }
        far.setIndex(hull);
        far.boundingBox=box;far.boundingSphere=g.boundingSphere;
        levels.push({piece,g,far,bounds:box.clone().applyMatrix4(o.matrixWorld)});
      }
      o.parent.add(piece);
    }
    o.removeFromParent();
  }
  // The recovered cliff pines now have static, individually shaped trunks
  // and separate animated sprays. Pack the wood in the same hillside cells.
  // Only take unmarked wood. Portraits and trail hit targets stay separate.
  const timber=new Map();
  for(const o of model.children){
    if(!o.isMesh||!o.visible||!o.name.startsWith('崖松_')||o.children.length||
       o.userData.plant!=='迎客松'||Object.keys(o.userData).some(k=>k!=='name'&&k!=='plant')||
       o.scale.x!==1||o.scale.y!==1||o.scale.z!==1)continue;
    const {index,attributes:{position,normal,color,leafFlex}}=o.geometry;
    if(!index||!position||!normal||!color||!leafFlex||index.array.some(i=>leafFlex.getX(i)!==0))continue;
    if(!timber.has(o.material))timber.set(o.material,new Map());
    add(timber.get(o.material),o,cell(o.position,26));
  }
  for(const [material,bins] of timber)for(const group of bins.values()){
    if(group.length<2)continue;
    const xyz=[],normals=[],rgb=[],ix=[];
    for(const part of group){
      const {index,attributes:{position,normal,color}}=part.geometry;
      const remap=new Int32Array(position.count).fill(-1);
      part.updateMatrix();
      for(const id of index.array){
        if(remap[id]<0){
          remap[id]=xyz.length/3;
          coord.fromBufferAttribute(position,id).applyMatrix4(part.matrix);
          xyz.push(coord.x,coord.y,coord.z);
          coord.fromBufferAttribute(normal,id).transformDirection(part.matrix);
          normals.push(coord.x,coord.y,coord.z);
          rgb.push(color.getX(id),color.getY(id),color.getZ(id));
        }
        ix.push(remap[id]);
      }
      part.removeFromParent();
    }
    const wood=new T.BufferGeometry();
    for(const [key,data] of [['position',xyz],['normal',normals],['color',rgb]])
      wood.setAttribute(key,new T.BufferAttribute(new Float32Array(data),3));
    wood.setAttribute('leafFlex',new T.BufferAttribute(new Float32Array(xyz.length/3),1));
    wood.setIndex(ix);wood.computeBoundingSphere();
    const piece=new T.Mesh(wood,material);
    piece.name='崖松 · 岩壁老干';piece.userData.plant='迎客松';
    piece.castShadow=group[0].castShadow;piece.receiveShadow=group[0].receiveShadow;
    model.add(piece);
  }
  // Sprays are instanced with positions in model space. The animation uses
  // world coordinates, so tile membership cannot change their sway.
  for(const o of [...layer.children]){
    if(!o.isInstancedMesh || !o.name.startsWith('崖松 · '))continue;
    const bins=new Map();
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,transform);
      add(bins,i,cell(coord.setFromMatrixPosition(transform),26));
    }
    for(const ids of bins.values()){
      const piece=new T.InstancedMesh(o.geometry,o.material,ids.length);
      ids.forEach((id,i)=>{
        o.getMatrixAt(id,transform);piece.setMatrixAt(i,transform);
        if(o.instanceColor){o.getColorAt(id,color);piece.setColorAt(i,color);}
      });
      piece.name=o.name;piece.castShadow=o.castShadow;piece.receiveShadow=o.receiveShadow;
      piece.computeBoundingSphere();layer.add(piece);
    }
    o.removeFromParent();
  }
  model.updateMatrixWorld(true);
  return camera=>{
    // At narrow fields of view keep the full edge even from across the creek.
    const limit=Math.min(94,15.4*camera.projectionMatrix.elements[5]);
    for(const {piece,g,far,bounds} of levels){
      const full=bounds.distanceToPoint(camera.position)<limit+(piece.geometry===g?4:0);
      piece.geometry=full?g:far;
    }
  };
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
