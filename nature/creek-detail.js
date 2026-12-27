// The bridge and lodge are meshes exported from the class Blender study.
// They use the original mountain's world coordinates, sunlight, reflections and picking.
window.inLodgeFootprint=(x,z)=>(x>55.81&&x<62.57&&z>-4.81&&z<7.18)||(x>48.7&&x<57.72&&z>3.81&&z<6.10);
window.loadCreekLodge=async()=>{
  const p='nature/creek-lodge.glb';
  const result=await fetch(window.peakLocalAssets?.[p]||p);
  if(!result.ok)throw Error('东溪木屋未能读取，请检查本地模型文件');
  return result.arrayBuffer();
};
window.createCreekDetail=function({THREE:T,model,lodge,groundAt,maps,forest}){
  const {Group,Mesh,Color,Vector3,MeshStandardMaterial,MeshLambertMaterial,BufferGeometry,BufferAttribute,InstancedMesh,Object3D,DoubleSide}=T;
  const root=new Group(),near=new Group();
  root.name='东溪 · 临水书屋与廊桥';root.add(lodge,near);model.add(root);
  const hits=[],close=[],lamps=[];
  const tag=document.createElement('canvas');tag.width=tag.height=512;
  const ctx=tag.getContext('2d');
  ctx.fillStyle='#ece6d8';ctx.fillRect(0,0,512,512);
  let seed=124;
  const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  for(let j=0;j<1850;j++){
    const y=rand()*512,x=rand()*512,r=rand()*82+4;
    ctx.lineWidth=.3+rand()*1.8;ctx.strokeStyle=rand()<.56?'rgba(64,29,9,.15)':'rgba(255,255,249,.34)';
    ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+r,y+.4,x+r*1.8,y+rand()*5-2,x+r*2.9,y+.35);ctx.stroke();
  }
  const grain=new T.CanvasTexture(tag);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.colorSpace='srgb';grain.anisotropy=4;
  let ribbon,base,anchor;
  lodge.traverse(m=>{
    if(!m.isMesh)return;
    const k=m.name.split('_')[1],wood=k==='wood',rock=k==='stone',roof=k==='roof',lamp=k==='lamp';
    const mat=new MeshStandardMaterial({vertexColors:true,roughness:roof?.43:wood?.62:.82,side:DoubleSide});
    if(wood){mat.map=grain;mat.bumpMap=grain;mat.bumpScale=.014;}
    if(rock||roof){mat.map=maps.rock;mat.normalMap=maps.rockN;mat.normalScale.setScalar(rock?.64:.23);mat.color.setRGB(...(rock?[3.12,4.4,5.52]:[3.72,5.84,8.77]));}
    if(lamp){mat.emissive.setHex(0xffb34a);lamps.push(mat);}
    if(k==='chime'){
      ribbon=m.geometry.attributes.position;base=ribbon.array.slice();anchor=[];
      for(let i=0;i<ribbon.count;i++)if(ribbon.getX(i)<56.85&&ribbon.getZ(i)>5.4&&ribbon.getY(i)>1.48)anchor.push(i);
    }
    m.material=mat;m.castShadow=!lamp;m.receiveShadow=true;
    if(m.name.startsWith('lodge_'))hits.push(m);
    if(k==='trim'||k==='lamp'||k==='chime')close.push(m);
  });
  const place=new Object3D(),white=new Color();
  function scatter(g,mat,items,name,group=near){
    if(!items.length)return;
    const batch=new InstancedMesh(g,mat,items.length);batch.name=name;
    items.forEach(([x,y,z,a,b,c,ry=0,rx=0,rz=0,tone],i)=>{
      place.position.set(x,y,z);place.rotation.set(rx,ry,rz);place.scale.set(a,b,c);place.updateMatrix();batch.setMatrixAt(i,place.matrix);
      if(tone)batch.setColorAt(i,white.setHex(tone));
    });
    batch.receiveShadow=batch.castShadow=true;group.add(batch);return batch;
  }
  const rock=new MeshStandardMaterial({map:maps.rock,normalMap:maps.rockN,roughness:.79});
  rock.color.setRGB(.97,1.32,1.69);
  const wall=[];
  for(let s=0;s<16;s++){
    const z=-4.05+(s+.5)*.663,x=56.67+(z+4.05)*.05;
    for(let i=0;i<4;i++)wall.push([x,-.92-i*.405,z,.61,.41,.664,-.05,0,0,[0xedebdf,0xb9bbb7,0xdededd][(i+s)%3]]);
  }
  for(const x of [49.02,57.18])wall.push([x,-1.98,4.92,1.32,1.4,1.76]);
  for(let i=0;i<8;i++) wall.push([48.29-.30*i,-1.25+.297*i,4.97, .51,.36,1.52,.04]);
  scatter(new T.BoxGeometry(),rock,wall,'倚坡石基',root);
  // Each pot is modelled outside the sill. Seat it on a deep stone slab.
  const shelf=[];
  for(const [x,z] of [[56.7,1.92],[56.81,6.3],[56.55,-1.65]]){
    shelf.push([x,-.914,z,1.21,.18,1.18,-.05],[x+.063,-1.682,z,.91,1.32,.91,-.05]);
  }
  scatter(new T.BoxGeometry(),rock,shelf,'沿廊 · 花台',root);
  const forms=new T.SphereGeometry(1,12,9),vp=forms.attributes.position;
  for(let j=0;j<vp.count;j++){
    const x=vp.getX(j),y=vp.getY(j),z=vp.getZ(j),v=1+.08*Math.sin(7*x+5*y+2*z)+.047*Math.sin(4*y+9*z);
    vp.setXYZ(j,Math.sign(x)*Math.abs(x)**.79*v,Math.sign(y)*Math.abs(y)**.78*v,Math.sign(z)*Math.abs(z)**.78*v);
  }
  forms.computeVertexNormals();
  const stones=[];
  const stoneColors=[0xb2aea2,0xf6edd6,0xc2bda7,0xc9cd9f,0x828670];
  function pebble(x,y,z,s){
    stones.push([x,y,z,s,s*(.44+rand()*.37),s*(.63+.38*rand()),rand()*6.28,rand()*.32,rand()*.42,stoneColors[Math.floor(rand()*5)]]);
  }
  for(let j=0;j<94;j++){
    const x=rand()<.5?49.14+rand()*1.3:55.85+rand()*.99,z=rand()*14-2.9;
    const h=groundAt(x,z,-1);
    if(!Number.isFinite(h)||Math.abs(z-4.9)<1.1)continue;
    pebble(x,h-.09,z,.12+.49*rand());
  }
  for(const [x,z,s] of [[50.4,5.12,.86],[55.61,5.29,.84],[51.85,5.6,.43],[54.36,5.56,.5],[54.25,8.82,.84],[51.38,8.51,.46],[55.53,9.77,.54],[50.49,10.23,.81]])
    pebble(x,-2.47,z,s);
  for(const [x,z,s] of [[50.65,5.63,.665],[52.38,5.32,.51],[53.83,5.27,.54],[55.32,5.83,.755],[55.01,5.85,.361],[51.96,5.66,.348]])pebble(x,-2.352,z,s);
  for(let i=0;i<27;i++)pebble(50.61+rand()*4.8,-2.352,4.94+rand()*.23,.125+.16*rand());
  scatter(forms,rock,stones,'东溪 · 苔岸水石');
  const fern=forest.meshes.fern[0];
  const ferns=[[56.71,-.237,1.91,.68,.74,.73],[56.82,-.237,6.28,.71,.69,.81],[56.55,-.237,-1.65,.73,.79,.68]];
  for(let i=0;i<48;i++){
    const x=i%2?48.2+1.87*rand():56.39+.32*rand(),z=rand()*12.7-1.9,y=groundAt(x,z,-1),s=.21+rand()*.62;
    if(y>-2.25&&Math.abs(z-4.9)>1.33)ferns.push([x,y-.056,z,s,s,s,rand()*6]);
  }
  scatter(fern.g,new MeshLambertMaterial({map:maps.fern,side:DoubleSide,alphaTest:.36,emissive:0x111604}),ferns,'溪畔 · 铁线蕨');
  const falls=new T.PlaneGeometry(4.93,.54,106,16);
  const fp=falls.attributes.position;
  for(let i=0;i<fp.count;i++){
    const x=fp.getX(i),t=(.27-fp.getY(i))/.54;
    fp.setXYZ(i,x+53.01,-2.271+.243*Math.sin(t*3.14159)+.018*Math.cos(x*5.17)-.044*t,4.69+1.135*t+.076*Math.sin(13*x)+.052*Math.cos(x*7.1));
  }
  falls.computeVertexNormals();
  const fallMat=new T.ShaderMaterial({uniforms:{clock:{value:0},light:{value:1},current:{value:maps.sky}},transparent:true,side:DoubleSide,depthWrite:false,
    vertexShader:'varying vec2 pt; void main(){pt=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 pt; uniform sampler2D current; uniform float clock,light;
      void main(){
        vec2 f=vec2(pt.x*3.7+.012*sin(pt.y*4.+clock*1.8),pt.y*.085+clock*.22);
        float a=texture2D(current,f).r,b=texture2D(current,f*vec2(2.7,1.85)).g;
        a=.32*a+.68*(.48+.23*sin(pt.x*203.+clock*2.+3.4*b)+.19*sin(pt.x*76.-1.8*clock+b));
        a+=.32*pow(1.-pt.y,2.5);
        float foam=smoothstep(.28,.73,a*.64+b*.33+.13*(1.-pt.y));
        float fade=smoothstep(0.,.075,pt.x)*smoothstep(0.,.075,1.-pt.x);
        fade*=1.-smoothstep(.54,1.,pt.y);
        foam*=1.-smoothstep(.57,.98,pt.y);
        gl_FragColor=vec4(mix(vec3(.051,.173,.164),vec3(.67,.851,.84),foam)*(.19+.9*light),fade*(.85+foam*.15));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const ledge=new Mesh(falls,fallMat);ledge.name='桥下 · 分流';near.add(ledge);
  const lip=[];
  for(let i=0;i<20;i++)lip.push([50.6+i*.246,-2.182,5.11,.188,.18,.39,.02,0,0,0x686e6b]);
  scatter(new T.BoxGeometry(2,1.12,1.08),rock,lip,'浅堰石');
  const foam=[];
  for(let i=0;i<166;i++)foam.push([50.7+rand()*4.72,-2.304+rand()*.062,5.634+.413*rand(),rand()*.041+.011,.012+.026*rand(),.013+.041*rand(),rand()]);
  const bubbles=scatter(new T.SphereGeometry(1,6,4),new MeshLambertMaterial({color:0xeafaff,emissive:0x153044,opacity:.65,transparent:true,depthWrite:false}),foam,'溅玉');
  bubbles.castShadow=false;
  const bark=new MeshLambertMaterial({map:maps.bark,side:DoubleSide});
  const pine=new MeshLambertMaterial({map:maps.needle,alphaTest:.34,side:DoubleSide,color:0xd4e7b5,emissive:0x091006});
  const trees=[];
  for(const [x,z,h] of [[47.21,7.68,5.8],[46.62,6.14,5.17],[47.44,1.78,4.82],[48.57,.52,3.24],
     [50.27,-2.28,4.51],[50.04,-5.14,5.6],[55.49,-4.85,5.43],[57.32,-5.39,6.75],[56.1,-7.42,4.88],[58.99,9.22,5.65],[48.82,10.43,4.29]]){
    const y=groundAt(x,z,-1);
    if(Number.isFinite(y))trees.push([x,y-.067*h,z,h*.85,h,h*1.04,rand()*6.28,0,rand()*.36-.18]);
  }

  for(const {kind,g} of forest.meshes.pine){
    scatter(g,kind==='bark'?bark:pine,trees,'屋旁 · 溪松');

  }
  const wind={value:0};
  pine.onBeforeCompile=s=>{
    s.uniforms.groveWind=wind;
    s.vertexShader='uniform float groveWind;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfloat phase=instanceMatrix[3].x*.69+instanceMatrix[3].z*.19; transformed.x+=position.y*position.y*(sin(phase+groveWind*1.4+position.z*7.)*.007+sin(phase+groveWind*2.6+position.x*5.)*.003);');
  };
  const p=new Vector3(53,-.9,4.9);
  root.updateMatrixWorld(true);
  return {hits,view:[53.89,-.41,4.44,-.194,.032,8.65,12.37],update(camera,t,daylight){
    const d=camera.position.distanceTo(p);
    near.visible=d<54;
    for(const m of close)m.visible=d<80;
    if(!near.visible)return;
    wind.value=t;
    lamps[0].emissiveIntensity=.84+(1-daylight)*1.65+.042*Math.cos(t*2.4);
    fallMat.uniforms.clock.value=t;fallMat.uniforms.light.value=daylight;
    bubbles.position.set(.014*Math.sin(7.2*t),.012*Math.sin(6.7*t),.018*Math.cos(5.8*t));
    const gust=.47+.32*Math.sin(t*.94)+.17*Math.cos(t*2.23);
    for(const i of anchor){
      const amount=Math.max(0,2.12-base[i*3+1]);
      ribbon.setZ(i,base[i*3+2]+amount*gust*.55);
      ribbon.setX(i,base[i*3]-.081*Math.sin(t*4.7+amount*5)*amount);
    }
    ribbon.needsUpdate=true;
  }};
};
