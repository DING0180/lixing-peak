// 荣誉馆 · Native scene, using the same Three.js build as the mountain.
window.createLixingHall = function createLixingHall(renderer, T) {
  'use strict';
  const { Scene, Geometry, Attribute, V3, V2, Color, Mesh, Box, Cylinder, Sphere, Ring, Plane, Shape, Lathe,
    Extrude, Tube, Bezier, Standard, Basic, CanvasTexture, Repeat, DoubleSide, Hemisphere, Sun,
    Point, Spot, Studio, PMREM, merge, starPath } = T;
  const room = new Scene();
  room.background = new Color(0xbfe4f8);
  const time = {value:0}, still = matchMedia('(prefers-reduced-motion: reduce)');
  const animated = [];
  const preserve = object => {object.userData.independent=true;return object;};
  room.userData.animateHall = () => {
    if(still.matches)return false;
    time.value=performance.now()*.001;
    const t=time.value, breeze=.55+.35*Math.sin(.81*t+.48*Math.sin(.36*t))+.1*Math.sin(2.1*t);
    for(const update of animated)update(t,breeze);
    return true;
  };
  const studio = new Studio(), pmrem = new PMREM(renderer);
  const reflection = pmrem.fromScene(studio,.025);
  room.environment = reflection.texture;
  room.environmentIntensity = .355;
  studio.dispose();
  pmrem.dispose();
  let seed=137751;
  const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const tau=2*Math.PI, pi=Math.PI;
  function paint(w,h,draw) {
    const c=document.createElement('canvas');
    c.width=w; c.height=h;
    draw(c.getContext('2d'),w,h);
    return c;
  }
  function texture(c) {
    const tex=new CanvasTexture(c);
    tex.colorSpace='srgb';
    tex.wrapS=tex.wrapT=Repeat;
    tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    return tex;
  }
  function patina(ctx,w,h,amount,threads=0) {
    const data=ctx.getImageData(0,0,w,h),p=data.data;
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){
      const i=4*(y*w+x), d=(rand()-.5)*amount+threads*((x%2)-(y%2));
      p[i]+=d; p[i+1]+=d; p[i+2]+=d;
    }
    ctx.putImageData(data,0,0);
  }
  function timber(ctx,w,h) {
    ctx.fillStyle='#e4ceba';ctx.fillRect(0,0,w,h);
    for(let i=0;i<h*3;i++){
      const y=rand()*h,d=Math.sin(y*.053)*2+Math.cos(y*.015)*3;
      ctx.lineWidth=.4+rand()**5*4;
      ctx.strokeStyle=(i%4 ? 'rgba(77,41,15,' : 'rgba(255,245,215,')+(.03+rand()**3*.27)+')';
      ctx.beginPath();
      for(let x=0;x<=w;x+=8) {
        const a=x*tau/w;
        ctx.lineTo(x,y+d*Math.sin(a+y*.023)+1.5*Math.cos(3*a+y*.043)+Math.sin(7*a+y*.009)*.35);
      }
      ctx.stroke();
    }
    patina(ctx,w,h,13);
  }
  const oak=texture(paint(768,320,timber));
  const paper=texture(paint(384,384,(c,w,h)=>{
    c.fillStyle='#f6f0e6';c.fillRect(0,0,w,h);patina(c,w,h,18,3);
  }));
  const rugMap=texture(paint(1260,900,(c,w,h)=>{
    c.fillStyle='#284745';c.fillRect(0,0,w,h);
    function lineRect(offset,weight,color) {
      c.strokeStyle=color; c.lineWidth=weight;
      c.strokeRect(offset,offset,w-2*offset,h-2*offset);
    }
    for (const [r,width,color] of [[7,12,'#1d3332'],[13,3,'#c8a776'],[19,2,'#e4be84'],[42,34,'#69372b'],
      [26,3,'#c99e64'],[61,4,'#d4a972'],[70,2,'#c59f66'],[80,4,'#aa8553'],[86,2,'#ac9462']]) lineRect(r,width,color);
    function lozenge(x,y,size,color){
      c.beginPath();c.moveTo(x-size,y);c.lineTo(x,y-size);c.lineTo(x+size,y);c.lineTo(x,y+size);c.closePath();
      c.strokeStyle=color;c.lineWidth=2;c.stroke();
    }
    for(let i=42;i<1220;i+=24)for(const j of [42,858])lozenge(i,j,10,'#e0b56f');
    for(let j=66;j<850;j+=24)for(const i of [42,1218])lozenge(i,j,10,'#e0b56f');
    for(let y=125;y<h-103;y+=51)for(let x=116;x<w-102;x+=51){
      lozenge(x,y,22,'#3e5b53');lozenge(x,y,6,'#988763');
    }
    for(const i of [132,1128])for(const j of [132,768]){
      for(let k=0;k<8;k++)lozenge(i+20*Math.sin(k*pi/4),j+20*Math.cos(k*pi/4),13,'#bd985e');
    }
    patina(c,w,h,36,7);
  }));
  // Light through the windows is cast by the actual mullions. Local occlusion gives the
  // mouldings, baseboards, books and shelf interiors the softer edge of indirect light.
  function material(color,roughness=.73,map=null,metalness=0) {
    const m=new Standard({color,roughness,map,metalness});
    if(map===oak){m.bumpMap=oak;m.bumpScale=.0017;}
    m.onBeforeCompile=shader=>{
      shader.uniforms.hallTime=time;
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 hallPos;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nhallPos=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 hallPos; uniform float hallTime;')
        .replace('#include <opaque_fragment>',`vec3 hp=hallPos;
          float sideGap=4.42-abs(hp.x), endGap=3.53+hp.z;
          float ao=1.-.43*exp(-3.2*max(.0,min(endGap+sideGap,min(sideGap,hp.z+3.45)+hp.y)));
          ao*=1.-.29*exp(-6.*max(.0,3.93-hp.y+min(sideGap,endGap)));
          ao*=1.-.28*exp(-1.65*max(0.,sideGap+.72*endGap));
          float windowFill=exp(-.30*abs(hp.x+4.28))*smoothstep(.18,1.4,hp.y);
          // Project the softly moving canopy along the direction of the window light.
          vec2 glass=hp.yz+(hp.x+4.35)*vec2(.452,.338);
          float through=smoothstep(.87,1.1,glass.x)*(1.-smoothstep(3.03,3.23,glass.x))*
                        (1.-smoothstep(2.75,3.02,abs(glass.y-.22)));
          vec2 leaf=glass*9.+.32*vec2(sin(hallTime*1.9+glass.y),sin(hallTime*1.34));
          float branch=sin(leaf.x+sin(leaf.y*.74))+cos(leaf.y*1.72+.28*sin(leaf.x*2.3))+
                       .62*cos(leaf.x*2.15-leaf.y*2.41)+.31*sin(leaf.x*5.1+leaf.y*3.55);
          float speckle=smoothstep(-.56,1.12,branch);
          outgoingLight*=ao*(.91+.22*windowFill)*mix(vec3(1.),vec3(.72,.757,.80)+vec3(.71,.59,.4)*speckle,through);
          #include <opaque_fragment>`);
    };
    return m;
  }
  const glow=(color,intensity=1)=>new Basic({color:new Color(color).multiplyScalar(intensity)});
  const wood=(color)=>material(color,.51,oak);
  const timberDark=wood(0x603925),walnut=wood(0x926043),oakBrown=wood(0xac774c),lightWood=wood(0xcf9a68);
  const umber=wood(0x482a20), ivory=material(0xe5d3b5,.87,paper),blue=material(0x173f40,.82,paper);
  const jade=material(0x38615b,.96,paper);
  const shadow=material(0x281c17),bronze=material(0x886540,.46,null,.42);
  const brass=material(0xd4a562,.31,null,.64),gold=material(0xffba40,.225,null,.82),rim=material(0xffdf93,.225,null,.75);
  const noir=material(0x211b19,.28,null,.22),porcelain=material(0xd6dcc7,.21),celadon=material(0x488883,.23);
  const bulb=glow(0xffdb93,2.48),silk=glow(0xffcc77,1.59);
  function part(geometry,mat,x,y,z,cast=true) {
    const obj=new Mesh(geometry,mat);
    obj.position.set(x,y,z);
    obj.castShadow=cast;
    obj.receiveShadow=true;
    room.add(obj);
    return obj;
  }
  function box(x,y,z,w,h,d,mat,cast=true) {
    const g=new Box(w,h,d);
    // Grain runs lengthwise on stiles, rails and floor planks.
    if(mat.map===oak && h>Math.max(w,d)) {
      const uv=g.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),1-uv.getX(i));
    }
    return part(g,mat,x,y,z,cast);
  }
  function face(x,y,z,w,h,mat,yaw=0) {
    const object=part(new Plane(w,h),mat,x,y,z,false);
    object.rotation.y=yaw;
    return object;
  }
  function cyl(x,y,z,top,bottom,height,mat,cast=true,n=36) {
    return part(new Cylinder(top,bottom,height,n),mat,x,y,z,cast);
  }
  function lathe(x,y,z,profile,mat,n=48){
    const pts=profile.map(([r,h])=>new V2(r,h));
    return part(new Lathe(pts,n),mat,x,y,z);
  }
  function sphere(x,y,z,r,mat) {return part(new Sphere(r,32,20),mat,x,y,z)}
  function loop(x,y,z,r,t,mat) {
    const ring=part(new Ring(r,t,8,48),mat,x,y,z);
    ring.rotation.x=pi/2;
    return ring;
  }
  function curve(points,r,mat,n=18) {
    const path=new Bezier(...points.map(p=>new V3(...p)));
    return part(new Tube(path,n,r,7,false),mat,0,0,0);
  }
  function point(x,y,z,color,power,distance) {
    const light=new Point(color,power,distance,2);
    light.position.set(x,y,z);
    room.add(light);
  }
  const fade=texture(paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,63.5);
    for(const [t,a] of [[0,.91],[.32,.75],[.59,.36],[.85,.07],[1,0]])g.addColorStop(t,'rgba(18,9,5,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  }));
  const shadows=new Map();
  function contact(x,y,z,w,d,opacity) {
    if(!shadows.has(opacity))shadows.set(opacity,new Basic({map:fade,transparent:true,opacity,depthWrite:false}));
    const mark=face(x,y+.002,z,w,d,shadows.get(opacity));
    mark.rotation.x=-pi/2;
  }

  // Parametric surfaces retain real depth even when looking diagonally out of the window.
  function sheet(nx,ny,sample,mat,name) {
    const g=new Geometry(), points=[],uv=[],indices=[];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny;
      points.push(...sample(u,v));uv.push(u,v);
      if(i<nx && j<ny){
        const k=j*(nx+1)+i;
        indices.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2);
      }
    }
    g.setAttribute('position',new Attribute(new Float32Array(points),3));
    g.setAttribute('uv',new Attribute(new Float32Array(uv),2));
    g.setIndex(indices);g.computeVertexNormals();
    const o=part(g,mat,0,0,0,false);o.name=name;
    return o;
  }
  function beam(a,b,w,h,m) {
    const d=new V3(...b).sub(new V3(...a)), mid=new V3(...a).lerp(new V3(...b),.5);
    const o=box(mid.x,mid.y,mid.z,d.length(),h,w,m,false);
    o.rotation.order='YXZ';
    o.rotation.y=-Math.atan2(d.z,d.x);
    o.rotation.z=Math.atan2(d.y,Math.hypot(d.x,d.z));
    return o;
  }
  // A second, smaller stretch of the eastern brook shares the mountain's geometry library.
  function garden(){
    const {sin,cos,abs,max,min}=Math, {maps={},meshes={}}=T.nature||{};
    const grass=new Standard({map:maps.soil||null,color:0xa7d766,roughness:.94,side:DoubleSide});
    const moss=new Standard({map:maps.rock||null,normalMap:maps.rockN||null,color:0xcbcfaa,roughness:.89});
    const deck=[0x965e30,0xb1824b,0xa17042,0xb58a55].map(color=>new Standard({color,roughness:.61,map:oak}));
    const stone=new Standard({color:0xa49879,roughness:.83,map:maps.rock||null});
    const angle=.414,cs=cos(angle),ss=sin(angle);
    const local=(u,v,y)=>[-9.5+cs*u+ss*v,y,-6.4-ss*u+cs*v];
    const bank=(u,v)=>.61+.072*sin(1.14*u+v)+.065*cos(u*1.6-v)-.024*v+
      .048*max(0,-u-3)+.051*max(0,-v-3)+.097*cos(u*.93+3.2*v);
    const bed=(u,v)=>bank(u,v)-.99*min(1,max(0,2.72-abs(u-.32*sin(1.35*v))));
    const terrain=sheet(169,128,(a,b)=>{
      const v=32*b-23, u=-28+a*(28+(4.88-ss*v)/cs);
      return local(u,v,bed(u,v));
    },grass,'窗外 · 东溪两岸');
    const uv=terrain.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*7.2,uv.getY(i)*6.3);
    const river=new Standard({color:0x417e7b,roughness:.24,metalness:.18,side:DoubleSide});
    river.customProgramCacheKey=()=> 'hall-water-1';
    river.onBeforeCompile=shader=>{
      shader.uniforms.eastTime=time;
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 brook;uniform float eastTime;')
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          brook = uv * vec2(5.64,21.);
          transformed.y+=.009*sin(dot(brook,vec2(3.,10.))-eastTime*3.1)+.005*cos(24.*brook.y-eastTime*5.);
        `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 brook;uniform float eastTime;')
        .replace('#include <opaque_fragment>',`
          vec2 q=brook;
          float stream=q.y*17.-eastTime*4.15+2.1*sin(4.*q.x+eastTime+2.*q.y);
          float sparkle=sin(stream)*cos(4.31*q.x+q.y)+.54*sin(stream*2.09-12.*q.x);
          float rapids=1.-smoothstep(.02,.47,abs(q.y-14.61+.079*sin(10.*q.x+eastTime)));
          outgoingLight=mix(outgoingLight,vec3(.23,.55,.61),.22+.15*cos(q.x*4.4))+
            vec3(.72,.85,.88)*(smoothstep(1.05,1.38,sparkle)+rapids*(.71+.54*sparkle));
          #include <opaque_fragment>`);
    };
    sheet(37,163,(a,b)=>{
      const v=b*21-13;
      return local(5.64*a-2.82,v,.374-.025*v-.226*(.5+.5*Math.tanh(11*(v-1.5))));
    },river,'东溪 · 石滩跌水');
    const arch=(u,d=0)=>.75+.279*(1-u*u/7.84)+d;
    for(let i=0;i<29;i++){
      const a=-2.8+i*5.6/29,b=a+5.6/29-.008;
      beam(local(a,0,arch(a)),local(b,0,arch(b)),1.25,.104,deck[i%4]);
    }
    for(const side of [-1,1]){
      const v=.536*side;
      for(let i=0;i<=7;i++){
        const u=-2.8+i*.8;
        const stem=local(u,v,arch(u,.242));
        box(...stem,.089,.706,.089,deck[0],false).rotation.y=angle;
        box(...local(u,v,arch(u,.605)),.115,.041,.115,deck[2],false).rotation.y=angle;
        if(i<7){
          for(const dy of [-.124,.472])
            beam(local(u,v,arch(u,dy)),local(u+.8,v,arch(u+.8,dy)),.095,dy<0?.147:.073,deck[0]);
        }
      }
      const u=2.57*side;
      for(let i=0;i<4;i++)box(...local(u,0,-.176+i*.254),1.015,.256,1.49,stone,false).rotation.y=angle;
      // A continuous stone landing below the last plank and two half-buried approach steps.
      for(let i=0;i<3;i++){
        const at=side*(2.952+.327*i);
        const h=.779+.032*i;
        box(...local(at,0,h-.222),.347,.444,1.314,stone,false).rotation.y=angle;
      }
    }
    for(let i=0;i<93;i++){
      const v=-9+14*rand(),u=(i%2?1:-1)*(1.58+rand()*1.67)+.32*sin(v*1.35);
      const r=.187+rand()*.46, [x,y,z]=local(u,v,bed(u,v)-.035);
      if(x>-4.98||abs(v)<.83)continue;
      const boulder=part(new Sphere(r,8,5),moss,x,y,z,false);
      boulder.scale.set(.75+rand()*.73,.53+.42*rand(),.83+rand()*.36);
      boulder.rotation.set(rand()*.58,rand()*tau,rand()*.63);
    }
    for(let k=0;k<3;k++){
      const mat=new Standard({color:[0x537d75,0x849fa7,0x9bb6bc][k],roughness:1,side:DoubleSide,
        emissive:[0x254549,0x476471,0x738d99][k]});
      const ridge=sheet(356,11,(a,b)=>{
        const az=pi*(a*1.16-.08),q=a*47.7+k*1.78,r=29+16*k+7*b+1.9*sin(q+1.6*b)+.45*sin(5*q-b);
        const h=4.05+k*2.64+1.13*sin(q)+.53*sin(q*3.8)+.26*sin(14*q)+.19*sin(51*q);
        return [-4-r*sin(az),-3+(3+h)*b,r*cos(az)];
      },mat,'东溪 · 远岫');
      ridge.receiveShadow=false;
    }
    if(!T.InstancedMesh||!meshes.pine)return;
    const pose=new T.Object3D(),sets={pine:[],pineMid:[],fern:[]};
    function sprout(kind,u,v,h){
      const [x,y,z]=local(u,v,bed(u,v));
      if(x>-5.08)return;
      pose.position.set(x,y-.022*h,z);
      pose.rotation.set((rand()-.5)*.08,rand()*tau,(rand()-.5)*.11);
      pose.scale.setScalar(h);
      pose.updateMatrix();
      sets[kind].push(pose.matrix.clone());
    }
    for(const p of [[-3.72,1.54,3.89],[-3.71,-2,2.45],[-6,-3.46,3.63],[3.94,-2.02,3.58],[3.99,1.34,3.73],[4.42,-4,4.22]])sprout('pine',...p);
    for(let i=0;i<114;i++){
      const u=-17+rand()*24,v=-19+rand()*21;
      if(abs(u)>2.85 && (u<-6||v<-4.35))sprout('pineMid',u,v,1.59+1.98*rand());
    }
    for(let i=0;i<27;i++){
      const v=-17-i%3*1.84;
      sprout('pineMid',-12.2+i*.67,v,1.76+rand()*1.61);
    }
    for(let i=0;i<76;i++){
      const v=rand()*11-6;
      if(abs(v)>.86)sprout('fern',(i%2?1:-1)*(2.4+rand()*2.21),v,.28+rand()*.64);
    }
    for(const [species,matrices] of Object.entries(sets)){
      for(const {kind,g} of meshes[species]){
        const m=new Standard({map:maps[kind],roughness:.91,alphaTest:kind==='bark'?0:.365,
          emissive:kind==='bark'?0x160f06:0x17210a,side:DoubleSide});
        if(kind!=='bark'){
          m.customProgramCacheKey=()=> 'hall-pine-2';
          m.onBeforeCompile=shader=>{
            shader.uniforms.eastTime=time;
            shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float eastTime;')
              .replace('#include <begin_vertex>',`#include <begin_vertex>
                vec2 root=instanceMatrix[3].xz;
                float t=eastTime-dot(root,vec2(.158,.069));
                float gust=.52+.35*sin(.81*t+.48*sin(.36*t))+.1*sin(t*2.1);
                transformed.x+=.026*position.y*position.y*gust*(.7+sin(2.64*t));
                transformed.z+=.008*position.y*gust*cos(4.52*t+14.*position.y);
              `);
          };
        }
        const cluster=new T.InstancedMesh(g,m,matrices.length);
        cluster.name='窗外 · '+species;
        matrices.forEach((matrix,i)=>cluster.setMatrixAt(i,matrix));
        cluster.receiveShadow=true;
        room.add(cluster);
      }
    }
  }
  garden();
  box(0,-.07,1.6,9,.13,11.2,umber,false);
  const planks=[0xab794e,0xac774b,0xb07c51,0x94653e,0xa96c40,0xa07555].map(wood);
  for(let row=0;row<36;row++){
    const z=-3.42+row*.285;
    let x=-4.5;
    for(let i=0;x<4.49;i++){
      const w=Math.min(4.5-x,i===0 ? .63+rand()*1.95:1.95+rand()*1.22);
      box(x+w/2,0,z,w-.005,.018,.28,planks[Math.floor(rand()*planks.length)],false);
      x+=w;
    }
  }
  box(0,3.99,1.42,9,.16,10.2,ivory);
  box(0,1.96,-3.60,9,3.92,.16,ivory);
  box(4.5,1.96,1.5,.16,3.92,10.2,ivory);
  box(-4.5,.41,1.5,.16,.82,10.2,ivory);
  box(-4.5,3.635,1.5,.16,.58,10.2,ivory);
  for(const [z,l] of [[-3.20,.74],[5.05,3.5]])box(-4.5,2.09,z,.16,2.6,l,ivory);
  for(let k=0;k<5;k++){
    const z=-2.79+k*1.532;
    box(-4.355,2.07,z,.22,2.61,.125,walnut);
    box(-4.259,2.11,z,.032,2.37,.048,oakBrown);
    if(k<4){
      for(const dz of [.165,1.367])box(-4.36,3.12,z+dz,.056,.39,.034,walnut);
      for(const y of [2.945,3.17])box(-4.372,y,z+.766,.081,.047,1.49,walnut);
      // Two casements meet at the jamb, leaving the central view of the bridge open.
      const pivot=k===0||k===2 ? 1:0, hinge=z+pivot*1.532, dir=pivot?-1:1;
      const swing=[.81,1.32,1.22,.65][k];
      const edge=(w,h)=>[-4.41-w*Math.sin(swing),h,hinge+dir*(.06+w*Math.cos(swing))];
      for(const w of [0,.333,.68]){
        const [x,y,q]=edge(w,1.929);
        box(x,y,q,.047,2.031,w===.333?.024:.051,walnut).rotation.y=-dir*swing;
      }
      for(const y of [.935,1.427,1.92,2.412,2.912])
        beam(edge(0,y),edge(.68,y),.049,y===.935||y===2.912?.061:.024,walnut).castShadow=true;
      const [hx,hy,hz]=edge(.622,1.756);
      sphere(hx+.017,hy,hz,.025,brass);
    }
  }
  for(const [y,w,h] of [[.802,.40,.125],[.903,.20,.036],[3.36,.26,.137],[3.24,.13,.036]])
    box(-4.30,y,.275,w,h,6.44,walnut);
  for (const s of [-1,1]){
    box(s*4.34,.40,1.5,.14,.81,10.2,walnut);
    box(s*4.286,.12,1.5,.14,.22,10.2,timberDark);
    box(s*4.26,.82,1.5,.20,.078,10.2,oakBrown);
    box(s*4.22,3.75,1.5,.40,.28,10.2,timberDark);
    box(s*4.13,3.57,1.5,.31,.095,10.2,walnut);
    box(s*4.117,3.492,1.5,.24,.052,10.2,lightWood);
    for(let j=0;j<4;j++){
      const z=-3.22+j*2.31;
      box(s*4.233,1.8,z,.237,3.58,.19,walnut);
      box(s*4.215,.166,z,.28,.33,.248,timberDark);
      box(s*4.20,3.38,z,.344,.245,.302,timberDark);
      box(s*4.112,3.27,z,.36,.072,.347,bronze);
    }
  }
  for (const z of [-3.12,-.82,1.49,3.8,6.11]){
    box(0,3.765,z,8.79,.278,.232,timberDark);
    box(0,3.616,z,8.46,.062,.175,walnut);
    for(const s of [-1,1]){
      box(s*3.962,3.47,z,.65,.156,.20,walnut);
      box(s*4.025,3.325,z,.38,.12,.195,oakBrown);
      box(s*3.854,3.475,z,.57,.128,.147,walnut).rotation.z=-s*.62;
    }
  }
  for(let i=-7;i<=7;i++)box(i*.53,3.887,1.4,.048,.075,10.2,oakBrown);
  for(let i=0;i<12;i++) {
    box(-4.238,.414,-2.67+i*.525,.027,.51,.434,timberDark);
    box(-4.214,.414,-2.67+i*.525,.032,.434,.365,oakBrown);
  }

  // Built-in wainscot and a recessed, gallery-lit silk landscape on the far wall.
  box(0,.48,-3.424,8.68,.94,.172,timberDark);
  for(let j=-5;j<=5;j++) {
    box(j*.754,.471,-3.33,.689,.644,.053,walnut);
    box(j*.754,.471,-3.297,.594,.517,.030,timberDark);
  }
  box(0,.096,-3.274,8.57,.184,.22,umber);
  box(0,.922,-3.247,8.57,.1,.278,oakBrown);
  box(0,.853,-3.205,8.56,.026,.20,bronze);
  box(0,2.302,-3.404,5.6,2.72,.214,blue);
  for(const x of [-3.86,-2.76,2.76,3.86]){
    box(x,2.198,-3.337,.128,2.79,.253,timberDark);
    box(x,2.198,-3.195,.035,2.65,.04,bronze);
  }
  for(const s of [-1,1]){
    box(s*3.314,2.22,-3.36,.985,2.66,.174,umber);
    for(let i=0;i<12;i++)box(s*(2.873+i*.08),2.22,-3.217,.041,2.65,.095,walnut);
  }
  const scroll=material(0xffffff,.91,texture(paintHallScroll()));
  box(0,2.31,-3.253,4.95,2.14,.144,umber);
  box(0,2.31,-3.16,4.81,2.035,.054,brass);
  box(0,2.31,-3.126,4.766,1.993,.025,ivory);
  face(0,2.31,-3.109,4.655,1.912,scroll);
  for(const y of [1.235,3.386])box(0,y,-3.20,5.01,.053,.15,timberDark);
  for(const x of [-3.313,3.313]){
    box(x,2.28,-3.145,.24,.80,.105,bronze);
    box(x,2.28,-3.051,.184,.583,.133,silk);
    for(const y of [1.974,2.586])box(x,y,-3.048,.24,.041,.192,brass);
    point(x,2.33,-2.94,0xffbf63,.44,1.56);
  }
  const rug=face(0,.021,.86,5.96,4.26,material(0xffffff,.96,rugMap));
  rug.rotation.x=-pi/2;
  for(let i=0;i<147;i++){
    const x=-2.95+i*.0404;
    box(x,.018,3.035,.020,.008,.09+rand()*.062,i%4===0?bronze:lightWood,false);
  }

  // Window seat, open bookcases and ceramics.
  function vase(x,y,z,h,mat) {
    lathe(x,y,z,[[.01,0],[.195,.005],[.2,.045],[.26,.15],[.317,.39],[.31,.57],[.27,.70],
      [.173,.795],[.123,.87],[.121,.962],[.151,1],[.115,1],[.09,.92],[.085,.832]].map(([r,b])=>[r*h,b*h]),mat);
    loop(x,y+.047*h,z,.198*h,.012*h,bronze);
    loop(x,y+.968*h,z,.134*h,.013*h,bronze);
    cyl(x,y+.844*h,z,.10*h,.10*h,.012,shadow);
  }
  for(const z of [-.85,1.02]){
    box(-3.807,.335,z,.846,.502,1.856,walnut);
    box(-3.807,.577,z,.921,.104,1.876,timberDark);
    box(-3.812,.68,z,.796,.12,1.809,jade);
    for(const side of [-1,1]) {
      box(-3.382,.318,z+.449*side,.045,.366,.827,timberDark);
      box(-3.354,.318,z+.449*side,.02,.32,.75,oakBrown);
      sphere(-3.332,.387,z+.449*side,.035,brass);
      box(-3.80,.062,z+.677*side,.73,.10,.123,umber);
    }
    for(const dy of [.633,.719])box(-3.413,dy,z,.011,.011,1.78,bronze);
    contact(-3.804,.01,z,1.74,2.89,.54);
  }
  const fabrics=[jade,blue,material(0x994b32,.87,paper)];
  for(const [z,color] of [[-1.04,0],[-.48,2],[1.105,1],[1.58,0]]){
    const pillow=sphere(-4.032,.995,z,.249,fabrics[color]);
    const position=pillow.geometry.attributes.position;
    for (let i=0;i<position.count;i++){
      const p=new V3().fromBufferAttribute(position,i).normalize();
      const rounded=a=>Math.sign(a)*Math.abs(a)**.51;
      position.setXYZ(i,.104*p.x,.253*rounded(p.y),.25*rounded(p.z));
    }
    pillow.geometry.computeVertexNormals();
    pillow.rotation.set(rand()*.32-.16,.08,.19);
  }
  const bookColors=[0x67362b,0x77664c,0x224e52,0xb59a6c,0x9b6335,0x466351,0xc9b88a,0x363641].map(color=>material(color,.76,paper));
  function stack(x,y,z,n,length,angle=0) {
    let h=y;
    for(let i=0;i<n;i++){
      const w=length*(.81+.22*rand()),g=rand()*.048+.047,a=angle+rand()*.21-.1;
      const mat=bookColors[Math.floor(rand()*8)];
      box(x,h+g/2,z,w,g,w*.7,mat).rotation.y=a;
      box(x+Math.sin(a)*w*.071,h+g/2,z+Math.cos(a)*w*.071,w*.965,g*.71,w*.576,ivory).rotation.y=a;
      h+=g;
    }
  }
  for(const z of [-1.858,-.28,1.298,2.876]) {
    box(4.182,1.752,z,.309,3.46,1.56,umber);
    box(3.936,.44,z,.63,.832,1.558,timberDark);
    box(3.88,.107,z,.65,.156,1.557,umber);
    box(3.956,3.388,z,.789,.179,1.62,walnut);
    box(3.926,3.295,z,.734,.060,1.59,oakBrown);
    for(const side of [-1,1]){
      box(3.937,2.06,z+side*.753,.60,2.555,.082,walnut);
      box(3.591,.49,z+side*.381,.077,.648,.73,oakBrown);
      box(3.555,.49,z+side*.381,.055,.532,.622,timberDark);
      sphere(3.511,.552,z+side*.098,.039,brass);
    }
    for(let row=0;row<4;row++){
      const y=.881+row*.6;
      box(3.90,y,z,.707,.066,1.584,walnut);
      box(3.54,y,z,.023,.055,1.583,oakBrown);
      box(3.679,y+.557,z,.038,.01,1.325,silk,false);
      const decor=rand();
      if(decor<.29) {
        vase(3.865,y+.04,z-.294,.432,porcelain);
        vase(3.80,y+.04,z+.19,.281,celadon);
        continue;
      }
      let i=-.69+rand()*.17;
      while(i<(decor<.59 ? .035:.599)){
        const w=.048+rand()*.092,h=.269+rand()*.219;
        const mat=bookColors[Math.floor(rand()*8)],x=3.838+rand()*.068;
        box(x,y+.033+h/2,z+i+w/2,.386,h,w,mat);
        for(const dh of [.093,h-.019,h-.042])box(x-.195,y+dh,z+i+w/2,.007,.009,w*.94,brass);
        i+=w+.008;
      }
      if(decor<.59)stack(3.837,y+.041,z+.449,3,.396,pi/2);
    }
    contact(3.83,.012,z,1.52,2.68,.54);
  }
  // A pair of concealed lights in the joinery casts warm pools on the timber.
  for (const z of [-1.34,1.646])point(3.23,2.28,z,0xffc577,1.24,3.48);
  box(0,.667,-2.852,4.027,.096,.686,oakBrown);
  box(0,.525,-2.852,3.88,.212,.562,timberDark);
  for(const x of [-1.791,1.791]){
    box(x,.268,-2.86,.107,.52,.534,walnut);
    box(x,.071,-2.86,.17,.065,.562,umber);
  }
  stack(-.977,.718,-2.811,3,.503);
  vase(-1.589,.719,-2.76,.446,celadon);
  stack(1.481,.718,-2.863,2,.443);
  vase(.928,.718,-2.91,.287,porcelain);

  // A few flowering stems emerging from the celadon vase, viewed in profile.
  const blossoms=material(0xb54529,.75);
  for (const [s,h] of [[-1,.51],[.25,.66],[1,.355]]){
    const x=-1.589,z=-2.76,y=1.14;
    curve([[x,y-.02,z],[x-.05,y+h*.32,z],[x+s*.19,y+h*.7,z-.017],[x+s*.29,y+h,z]],.008,timberDark,9);
    for(let k=0;k<5;k++){
      const t=.44+k*.135;
      const dx=.57*t*t*(1-t)*s+.29*s*t*t*t-.15*t*(1-t)*(1-t);
      const b=x+dx,end=b+(k%2?1:-1)*(.094-.011*k),fy=y+h*t;
      curve([[b,fy,z],[b,fy+.035,z],[end,fy+.02,z],[end,fy+.091,z]],.0041,timberDark,6);
      for(let i=0;i<3;i++){
        const flower=part(new Sphere(.022,9,6),i%2?blossoms:ivory,end+Math.sin(i*2.09)*.015,fy+.09+Math.cos(i*2.09)*.017,z+.009*i);
        flower.scale.set(1,.89,1);
      }
    }
  }
  // Glazed planters and individually arched, creased leaves.
  const greens=[0x1e4930,0x477441,0x325e38,0x74934b].map(c=>{
    const mat=material(c);mat.side=DoubleSide;return mat;
  });
  function shrub(x,z,h,mat) {
    const size=h*.29;
    lathe(x,.02,z,[[0,0],[.37,0],[.40,.14],[.476,.77],[.48,.84],[.53,.88],[.53,.99],[.45,1],[.44,.86]]
      .map(([r,k])=>[r*size,k*size]),mat);
    cyl(x,.02+size*.92,z,size*.45,size*.45,.035,shadow);
    for(const b of [.18,.73,.81])loop(x,.02+size*b,z,(.392+b*.106)*size,.006,brass);
    contact(x,.012,z,size*2.34,size*1.65,.68);
    const blade=new Shape();
    blade.moveTo(0,0);blade.bezierCurveTo(-.13,.18,-.18,.64,0,1);
    blade.bezierCurveTo(.135,.65,.116,.232,0,0);
    const leaf=new Extrude(blade,{curveSegments:5,steps:1,depth:.006,bevelEnabled:false});
    const pos=leaf.attributes.position;
    for(let j=0;j<pos.count;j++)pos.setZ(j,pos.getZ(j)+Math.abs(pos.getX(j))*.43+pos.getY(j)**2*.49);
    leaf.computeVertexNormals();
    for(let i=0;i<13;i++) {
      const a=2.4*i,dx=Math.sin(a),dz=Math.cos(a),r=h*(.12+rand()*.136),len=h*(.32+rand()*.46);
      const y=.02+size*.92;
      curve([[x,y,z],[x+dx*r*.24,y+len*.41,z+dz*r*.24],[x+dx*r*.6,y+len*.91,z+dz*r*.60],
        [x+dx*r,y+len,z+dz*r]],.008,greens[0],8);
      for(let j=0;j<7;j++){
        const q=.54+.073*j,side=j%2?1:-1,l=h*(.112+rand()*.092);
        const frond=part(leaf,greens[(i+j)%4],x+dx*r*q*q,y+len*q,z+dz*r*q*q);
        frond.rotation.order='YXZ';
        frond.rotation.set(.6+rand()*.68,a+side*(.6+rand()*.69),rand()*.45-.2);
        frond.scale.set(l*1.72,l,l);
      }
    }
  }
  shrub(-3.442,-2.442,1.81,celadon);
  shrub(2.961,-2.15,1.342,porcelain);
  shrub(-3.57,2.54,1.328,porcelain);

  // Fixed anchors and moving cloth share the same low-frequency gust.
  function flexible(nx,ny,sample,mat,name) {
    const strip=preserve(sheet(nx,ny,(u,v)=>sample(u,v,0,.46),mat,name));
    const g=strip.geometry,p=g.attributes.position;
    strip.frustumCulled=false;
    animated.push((t,air)=>{
      for(let j=0,k=0;j<=ny;j++)for(let i=0;i<=nx;i++,k++)
        p.setXYZ(k,...sample(i/nx,j/ny,t,air));
      p.needsUpdate=true;
      g.computeVertexNormals();
    });
    return strip;
  }
  const sheer=new Standard({color:0xfff9eb,map:paper,emissive:0x827768,roughness:.92,
    transparent:true,opacity:.42,side:DoubleSide,depthWrite:false});
  const hem=material(0xffefcf,.85,paper);hem.side=DoubleSide;
  const drape=(u,v,t,air)=>{
    const wave=v*v*(.08+.68*air);
    const fold=Math.sin(9*pi*u+1.37*v+.58*v*Math.sin(2.44*t+u*5));
    const billow=wave*(.61+.31*Math.sin(1.95*t-3.76*v+u));
    return [-4.038+.087*fold+billow+.092*v*Math.sin(v*5+t*1.51),
      3.189-2.25*v+.058*fold*v+billow*.39,2.935-u*(.813+.197*v)+.163*v*Math.sin(1.74*t+v*3.8)];
  };
  flexible(45,18,drape,sheer,'临溪 · 轻纱').renderOrder=4;
  flexible(45,1,(u,v,t,a)=>drape(u,.986+.014*v,t,a),hem,'临溪 · 下摆');
  flexible(1,24,(u,v,t,a)=>drape(.993+.007*u,v,t,a),hem,'临溪 · 帘边');
  for(let j=0;j<7;j++){
    const [x,y,z]=drape(j/6,0,0,0);
    cyl(x,y+.101,z,.007,.007,.22,brass,false,8);
  }
  const glass=new Standard({color:0x83d6de,emissive:0x19444b,roughness:.074,metalness:.24,
    transparent:true,opacity:.69,side:DoubleSide,depthWrite:false});
  const bx=-3.95,bz=.849;
  cyl(bx,2.998,bz,.0038,.0038,.771,bronze,false,8);
  const bell=lathe(bx,2.54,bz,[[.092,.001],[.099,.004],[.104,.014],[.11,.052],
    [.106,.088],[.09,.122],[.076,.137],[.051,.15],[.014,.156],[.001,.156]],glass,36);
  bell.name='临溪 · 琉璃风铃';bell.castShadow=false;
  loop(bx,2.548,bz,.099,.0037,rim);
  sphere(bx,2.706,bz,.016,brass);
  sphere(bx,2.516,bz,.018,brass);
  const slip=material(0xf2ddb2,.73,paper);slip.side=DoubleSide;
  const tag=(u,v,t,a)=>{
    const deflect=.075+.55*a+.18*Math.sin(3.8*t-3.9*v);
    const twist=.5+.74*Math.sin(2.41*t-v*3.1);
    return [bx+.429*v*deflect+.058*(u-.5)*Math.cos(twist),2.511-.398*v*(1-.54*deflect**2),
      bz+.049*v*Math.sin(4.17*t-v*3.2)+.058*(u-.5)*Math.sin(twist)];
  };
  flexible(3,17,tag,slip,'临溪 · 风笺');
  flexible(3,1,(u,v,t,a)=>tag(u,.91+.019*v,t,a),brass,'临溪 · 风笺描金');

  // A low writing desk and open field album, with two painted keepsakes following the paper fold.
  const tx=-2.42,tz=2.38;
  room.userData.albumPoint=new V3(tx,.823,tz);
  for(const x of [tx-.551,tx+.551])for(const z of [tz-.378,tz+.378]){
    box(x,.362,z,.079,.71,.079,walnut);
    box(x,.11,z,.085,.026,.085,bronze);
    contact(x,.024,z,.254,.285,.69);
  }
  box(tx,.677,tz,1.206,.096,.832,timberDark);
  box(tx,.742,tz,1.361,.076,.966,oakBrown);
  contact(tx,.783,tz,1.4,1.03,.55);
  box(tx,.794,tz,1.035,.023,.681,blue);
  const lettering=material(0xf8eacf,.86,paper);
  const card=material(0xffffff,.8,scroll.map);card.side=DoubleSide;
  // A separate little gouache sketch is printed on the right-hand page.
  const study=texture(paint(384,270,(c,w,h)=>{
    const wash=c.createLinearGradient(0,0,0,h);
    wash.addColorStop(0,'#98bfc4');wash.addColorStop(.44,'#fff0ce');wash.addColorStop(1,'#70977e');
    c.fillStyle=wash;c.fillRect(0,0,w,h);
    c.fillStyle='#edc774';c.beginPath();c.arc(106,50,28,0,tau);c.fill();
    for(let j=0;j<4;j++){
      c.fillStyle=['#92ada9','#668f83','#3a6656','#323f31'][j];
      c.beginPath();c.moveTo(0,h);
      for(let x=0;x<=w;x+=3)c.lineTo(x,82+j*39+26*Math.sin(.024*x+j*2)+18*Math.sin(.061*x+j)+rand()*6);
      c.lineTo(w,h);c.closePath();c.fill();
    }
    c.fillStyle='#94bcbc';c.beginPath();c.moveTo(212,167);c.bezierCurveTo(130,184,188,230,28,h);
    c.lineTo(306,h);c.bezierCurveTo(267,221,149,189,212,167);c.fill();
    for(const [x,y,r] of [[46,214,152],[303,201,119],[333,242,111],[115,183,77],[69,225,121]]){
      c.fillStyle='#183c33';c.fillRect(x-1,y-r,3,r);
      for(let i=0;i<9;i++){
        const size=r*(.022+.012*i),level=y-r*(.94-i*.077);
        c.beginPath();c.moveTo(x,level-size);c.lineTo(x-size*1.58,level+size*.85);
        c.lineTo(x+size,level+size);c.closePath();c.fill();
      }
    }
    patina(c,w,h,26,3);
  }));
  const illustration=material(0xfff9dc,.81,study);illustration.side=DoubleSide;
  for(const s of [-1,1]){
    box(tx+s*.244,.825,tz,.482,.043,.652,ivory);
    const page=(u,v,offset=0)=>{
      const d=s>0?u:1-u;
      return [tx+(d*.483+.002)*s,.845+.027*Math.sin(pi*d)**.72+offset,tz+(.5-v)*.651];
    };
    const cover=sheet(24,2,(u,v)=>page(u,v),lettering,'成长画册 · 纸页');
    // These pages are parameterized from the reader's lower left, so both faces are lit.
    cover.material.side=DoubleSide;
    sheet(24,2,(u,v)=>page(.082+.836*u,.32+.602*v,.0019),s<0?card:illustration,'成长画册 · 林间手绘');
    for(let j=0;j<4;j++){
      const end=j===3?.621:.913;
      sheet(10,1,(u,v)=>page(.098+u*(end-.098),.228-.042*j+.006*v,.002),bronze,'画册 · 笔迹');
    }
  }
  const vellum=new Standard({color:0xfff6d7,roughness:.79,transparent:true,opacity:.52,
    side:DoubleSide,depthWrite:false,map:paper,emissive:0x312919});
  flexible(17,8,(u,v,t,air)=>{
    const lift=.25+.54*air+.046*Math.cos(t*3.19+v*2);
    return [tx+.468*u*Math.cos(lift*u),.853+.058*u+.384*u*u*Math.sin(lift)+.038*u*v,
      tz+(.5-v)*.641+.028*u*u];
  },vellum,'成长画册 · 隔页').renderOrder=2;
  beam([tx+.538,.793,tz-.248],[tx+.605,.793,tz+.228],.021,.022,brass);
  beam([tx+.605,.793,tz+.228],[tx+.612,.793,tz+.254],.011,.012,umber);

  // Pendant lamps use a luminous inner shade, ribs, bronze caps and a red tassel.
  for(const x of [-2.49,2.49]) {
    const z=-.75;
    cyl(x,3.471,z,.012,.012,.45,shadow);
    cyl(x,3.239,z,.159,.187,.091,bronze);
    const profile=[[.155,.02],[.229,.063],[.253,.15],[.257,.4],[.224,.497],[.158,.54]];
    lathe(x,2.664,z,profile,silk);
    for (const dy of [.052,.512])loop(x,2.664+dy,z,.216,.013,bronze);
    for (let j=0;j<10;j++){
      const a=tau*j/10,dx=Math.sin(a),dz=Math.cos(a);
      const arc=profile.map(([radius,height])=>new V3(x+dx*(radius+.003),2.664+height,z+dz*(radius+.003)));
      for(let k=1;k<arc.length;k++){
        const a=arc[k-1],b=arc[k],p=a.clone().lerp(b,.3),q=a.clone().lerp(b,.7);
        part(new Tube(new Bezier(a,p,q,b),3,.0046,6,false),bronze,0,0,0);
      }
    }
    for(const [r,h] of profile.slice(1,-1))loop(x,2.664+h,z,r,.0032,bronze);
    cyl(x,2.685,z,.185,.132,.057,bronze);
    cyl(x,2.58,z,.01,.01,.172,brass);
    cyl(x,2.461,z,.012,.035,.13,fabrics[2]);
    point(x,2.777,z,0xffb45d,1.294,2.89);
  }

  // Shared exhibition table, with a recessed front rail and two independent brass nameplates.
  const tableZ=1.10, top=.995;
  contact(0,.023,tableZ,5.40,2.72,.74);
  contact(.24,.023,tableZ-.30,4.48,1.86,.33);
  box(0,.931,tableZ,3.66,.112,1.219,walnut);
  box(0,.985,tableZ,3.62,.02,1.183,oakBrown);
  box(0,.903,tableZ,3.685,.021,1.235,bronze);
  box(0,.857,tableZ,3.581,.062,1.157,timberDark);
  box(0,.703,tableZ+.475,3.412,.284,.103,timberDark);
  box(0,.557,tableZ+.48,3.431,.046,.12,walnut);
  box(0,.707,tableZ-.46,3.42,.271,.111,walnut);
  box(0,1.001,tableZ,3.366,.010,.924,blue);
  for(const s of [-1,1])box(0,1.008,tableZ+s*.427,3.3,.006,.009,brass);
  for(const x of [-1.598,1.598]) {
    box(x,.713,tableZ,.131,.26,1.01,timberDark);
    for(const z of [tableZ-.468,tableZ+.468]){
      box(x,.47,z,.15,.82,.149,walnut);
      box(x,.164,z,.195,.043,.19,bronze);
      box(x,.102,z,.182,.123,.182,timberDark);
      box(x,.061,z,.209,.058,.207,walnut);
      box(x,.682,z,.216,.308,.194,walnut);
      box(x,.536,z,.229,.04,.204,bronze);
      contact(x,.024,z,.795,.542,.94);
      contact(x,.025,z,.42,.353,.91);
    }
    box(x,.256,tableZ,.082,.089,.933,timberDark);
  }
  // Paint the eight curved panels in spherical coordinates so their seams follow the leather.
  const ballSkin=texture(paint(1024,512,(c,w,h)=>{
    const data=c.createImageData(w,h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=tau*(i+.5)/w,v=pi*(j+.5)/h;
      const x=-Math.cos(u)*Math.sin(v),y=Math.cos(v);
      const d=Math.min(Math.abs(y),Math.abs(x),Math.abs(Math.abs(x)-.397-.668*y*y)/Math.sqrt(1+1.78*y*y));
      const f=Math.max(0,Math.min(1,(d-.014)*205));
      const pore=rand()*16-8,a=(i+j*w)*4;
      data.data[a]=25+f*(169+pore);
      data.data[a+1]=17+f*(66+pore);
      data.data[a+2]=10+f*(17+pore);
      data.data[a+3]=255;
    }
    c.putImageData(data,0,0);
  }));
  const leather=material(0xffffff,.57,ballSkin);
  const dots=texture(paint(128,128,(c,w,h)=>{
    c.fillStyle='#6b6b6b';c.fillRect(0,0,w,h);
    for(let i=0;i<42;i++)for(let j=0;j<42;j++){
      c.fillStyle='#eff0ef';c.beginPath();c.arc(3*i+(j%2)*1.42,3*j,1.07,0,tau);c.fill();
    }
  }));
  dots.repeat.set(5,3);leather.bumpMap=dots;leather.bumpScale=.0027;
  // Keep the two hit targets separate from the meshes batched by material below.
  room.userData.awards=[];
  for(const [x,kind] of [[-.814,'star'],[.814,'basketball']]){
    const y=top+.012,z=tableZ;
    const f=tableZ+.567;
    box(x,.705,f,1.412,.258,.051,brass);
    box(x,.705,f+.028,1.381,.227,.014,noir);
    for(const side of [-1,1])for(const up of [-1,1])sphere(x+.651*side,.705+.076*up,f+.039,.0105,brass);
    room.userData.awards.push({
      plate:new V3(x,.705,f+.038),
      crown:new V3(x,y+(kind==='star'?1.21:1.11),z),
      base:new V3(x,y-.04,z)
    });
    contact(x,y,z,1.32,.88,.74);
    contact(x,y+.001,z,.98,.78,.94);
    lathe(x,y,z,[[0,0],[.313,0],[.318,.021],[.317,.043],[.303,.056],[.304,.065],[.275,.079],
      [.253,.164],[.253,.176],[.226,.189],[.122,.199],[0,.20]],noir);
    for(const [height,r] of [[.034,.318],[.078,.282],[.174,.254]])loop(x,y+height,z,r,.008,brass);
    cyl(x,y+.2,z,.182,.229,.027,rim);
    if(kind==='star'){
      lathe(x,y,z,[[.078,.21],[.142,.22],[.137,.233],[.088,.27],[.063,.41],[.072,.48],
        [.115,.58],[.162,.641],[.178,.688],[.174,.711],[.105,.721],[0,.721]],gold);
      loop(x,y+.688,z,.179,.012,rim);
      loop(x,y+.239,z,.126,.012,rim);
      for(const s of [-1,1]){
        curve([[x+s*.100,y+.283,z],[x+s*.473,y+.394,z],[x+s*.321,y+.702,z],[x+s*.15,y+.663,z]],.018,brass,28);
        curve([[x+s*.094,y+.30,z],[x+s*.416,y+.425,z],[x+s*.303,y+.685,z],[x+s*.15,y+.664,z]],.011,rim,28);
      }
      const big=part(new Extrude(starPath(),{depth:.078,bevelEnabled:true,bevelThickness:.034,bevelSize:.038,bevelSegments:3,steps:1}),gold,x,y+.895,z-.032);
      big.scale.setScalar(.598);
      const inset=part(new Extrude(starPath(),{depth:.024,bevelEnabled:true,bevelThickness:.015,bevelSize:.012,bevelSegments:2}),rim,x,y+.895,z+.039);
      inset.scale.setScalar(.48);
      // Ten separate polished faces preserve a crisp seam between opposing reflections.
      const vertices=[];
      for(let j=0;j<10;j++){
        vertices.push(0,0,.145);
        for(const k of [j,j+1]){
          const a=pi*.5+k*pi*.2,r=k%2 ? .105 : .232;
          vertices.push(r*Math.cos(a),r*Math.sin(a),.060);
        }
      }
      const facets=new Geometry();
      facets.setAttribute('position',new Attribute(new Float32Array(vertices),3));
      facets.computeVertexNormals();
      part(facets,rim,x,y+.895,z);
    }else{
      lathe(x,y,z,[[0,.205],[.15,.21],[.158,.238],[.122,.27],[.099,.37],[.103,.428],[.158,.518],
        [.225,.562],[.23,.597],[.171,.569],[.123,.482],[0,.483]],gold);
      for(let i=0;i<3;i++)loop(x,y+.25+i*.014,z,.14-.006*i,.006,rim);
      loop(x,y+.583,z,.226,.014,rim);
      const r=.301,cy=y+.79;
      sphere(x,cy,z,r,leather).rotation.set(-.13,.24,.27,'ZXY');
    }
  }
  // Warm key light entering the side windows and cooler reflected light from the doorway.
  const sun=new Sun(0xffe0b1,4.22);
  sun.position.set(-9,4.79,3.61);
  sun.target.position.set(0,.45,.062);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-6,right:6,bottom:-4,top:4,near:.3,far:23});
  sun.shadow.normalBias=.004;
  sun.shadow.bias=-.000066;
  sun.shadow.radius=2.1;
  sun.shadow.camera.updateProjectionMatrix();
  const fill=new Sun(0xffeee1,.43);
  fill.position.set(1.2,2,4.7);
  room.add(sun,sun.target,fill,new Hemisphere(0xffefd9,0x947755,.73));
  point(-3.64,2.22,.43,0xe3f5ff,6.1,6.85);
  for(const x of [-1.36,1.36]){
    const light=new Spot(0xffe6be,5.7,5,.868,.804,2);
    light.position.set(x,3.56,-1.93);
    light.target.position.set(x*.756,2.24,-3.14);
    room.add(light,light.target);
    cyl(x,3.789,-1.93,.118,.118,.226,bronze);
    cyl(x,3.67,-1.93,.103,.103,.013,bulb);
  }
  const display=new Spot(0xffedce,10.6,5.8,.77,.79,2);
  display.position.set(.68,3.64,2.18);
  display.target.position.set(0,1.29,1.08);
  room.add(display,display.target);
  // Bake static transforms by material. Lights stay live and the camera remains free.
  room.updateMatrixWorld(true);
  const batches=new Map();
  for(const o of room.children) {
    if(!o.isMesh || o.isInstancedMesh || o.userData.independent)continue;
    const key=[o.material.uuid,o.castShadow,!!o.geometry.index,Object.keys(o.geometry.attributes).sort().join(',')].join('/');
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push(o);
  }
  for(const list of batches.values()){
    if(list.length<2)continue;
    const g=merge(list.map(o=>o.geometry.clone().applyMatrix4(o.matrixWorld)));
    if(!g)continue;
    part(g,list[0].material,0,0,0,list[0].castShadow);
    for(const o of list)o.removeFromParent();
  }
  return room;
};
function paintHallScroll() {
  // Original silk landscape. Draw once, then let the room reuse the texture.
  const canvas = document.createElement('canvas');
  const W = canvas.width = 1536, H = canvas.height = 640;
  const c = canvas.getContext('2d');
  let seed = 87639;
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const {PI, sin, cos, abs} = Math;
  function ink(y1, y2, ...tones) {
    const g = c.createLinearGradient(0, y1, 0, y2);
    tones.forEach((color,i) => g.addColorStop(i / (tones.length-1),color));
    return g;
  }
  function oval(x,y,rx,ry,color) {
    c.fillStyle=color;
    c.beginPath();
    c.ellipse(x,y,rx,ry,0,0,PI*2);
    c.fill();
  }
  function wash(x,y,r,h,color) {
    c.save();
    c.translate(x,y);
    c.scale(r,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g;
    c.fillRect(-1,-1,2,2);
    c.restore();
  }
  function path(points, stroke, width, fill) {
    c.beginPath();
    for (const [x,y] of points) c.lineTo(x,y);
    if (fill) {c.fillStyle=fill;c.fill();}
    if (stroke) {c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
  }
  c.lineJoin='round';
  c.lineCap='round';
  c.fillStyle=ink(0,H,'#c69351','#ebc988','#fff1c6','#e9c582','#cca057');
  c.fillRect(0,0,W,H);
  wash(424,163,615,348,'#fff3baf0');
  oval(422,167,60,60,ink(108,226,'#c54226','#e16a35','#eda150'));
  for(let i=0;i<94;i++){
    const x=rnd()*W,y=40+rnd()*275;
    wash(x,y,68+rnd()*172,2+rnd()*11,'#ffefc44b');
  }
  // Chinese-style cliff profiles. Long creases flow away from each broken edge.
  function ridge(nodes, colors, relief, folds, gold) {
    const profile=[], shift=500*rnd();
    const lo=Math.min(...nodes.map(p=>p[1])), hi=Math.max(...nodes.map(p=>p[1]));
    let j=1, noise=0;
    for(let x=0;x<=W;x+=2) {
      if(x>nodes[j][0]) j++;
      const [x0,y0]=nodes[j-1], [x1,y1]=nodes[j];
      const t=(x-x0)/(x1-x0), a=x+shift;
      noise=noise*.72+rnd()-.5;
      const d=sin(.077*a+sin(.023*a))*5+sin(.21*a)*2.8+cos(a*.397)+noise*4;
      profile.push([x,y0+t*(y1-y0)+d*relief]);
    }
    c.save();
    path([...profile,[W,H],[0,H]],null,0,ink(lo,hi+34,...colors));
    c.clip();
    if (folds) {
      for (let k=0;k<profile.length;k+=3+Math.floor(rnd()*8)) {
        const [x,y]=profile[k];
        const sign=profile[Math.min(profile.length-1,k+4)][1]<y?-1:1;
        const dy=40+rnd()*180, dx=sign*(9+rnd()*91);
        const width=6+rnd()*39;
        const light=sign<0;
        const col=light?'#e0c375':'#052f34';
        const vertices=[[x,y-10],[x+dx*.40,y+dy*.54],[x+dx,y+dy],[x+dx*.46+width*.56,y+dy*.48],[x+width,y-8]];
        path(vertices,null,0,ink(y,y+dy,col+(light?'53':'77'),col+'00'));
        for(let i=0;i<6;i++){
          const offset=rnd()*width, drop=rnd()*.42*dy;
          const xx=x+offset+drop*dx/dy;
          path([[xx,y+drop],[xx+dx*.19+4*rnd(),y+drop+dy*.23],[xx+dx*.55,y+drop+dy*.55]],col+'47',.5+rnd()*1.35);
        }
      }
      for(let k=0;k<4500;k++) {
        const [x,y]=profile[Math.floor(rnd()*profile.length)];
        c.fillStyle=k%3?'#06393825':'#ffe49b45';
        c.fillRect(x,y+rnd()**2*140,rnd()*3.5,.9+rnd()*1.9);
      }
    }
    c.restore();
    if(gold) {
      path(profile,'#f5cd79b5',1.45);
      for(let k=0;k<profile.length-24;k+=23) path(profile.slice(k,k+4+Math.floor(rnd()*18)),'#ffdf91',1.9);
    }
    return profile;
  }
  ridge([[0,181],[69,198],[129,158],[199,227],[263,205],[318,255],[413,273],[499,246],[551,215],[607,231],[669,177],[704,202],[800,137],[861,186],[970,107],[1033,192],[1194,136],[1324,170],[1468,95],[1536,154]],['#8d9781','#d1be90','#fbe7b8'],.88);
  ridge([[0,161],[100,178],[156,236],[229,205],[305,291],[377,268],[465,325],[590,282],[651,245],[737,278],[791,203],[818,250],[885,195],[991,239],[1275,181],[1450,156],[1536,110]],['#739083','#b4b995','#f4dca7'],1.12);
  wash(457,303,722,67,'#fff1c5ed');
  ridge([[0,210],[74,240],[161,197],[228,263],[270,247],[300,282],[349,303],[390,349],[505,371],[633,329],[734,328],[790,290],[819,234],[849,218],[867,234],[900,193],[941,239],[985,217],[1025,150],[1063,146],[1108,86],[1136,72],[1162,109],[1184,171],[1209,191],[1234,140],[1258,144],[1293,219],[1351,295],[1407,272],[1467,230],[1536,289]],['#245a56','#377b71','#7fa38e','#d0cf9e','#f8dea5'],1.2,true,true);
  wash(1035,321,574,66,'#f7eccaee');
  ridge([[0,194],[59,166],[92,220],[126,239],[183,274],[240,351],[307,330],[352,373],[406,388],[456,418],[518,424],[572,399],[635,381],[711,367],[727,349],[777,335],[836,308],[852,314],[893,277],[921,296],[958,258],[997,201],[1027,193],[1054,267],[1087,298],[1120,280],[1177,220],[1235,285],[1288,291],[1351,209],[1383,175],[1454,128],[1500,224],[1536,207]],['#084945','#12695f','#3f8b77','#a9bd96','#f4daa2'],1.25,true,true);
  for(let i=0;i<13;i++) wash(rnd()*W,369+rnd()*61,114+rnd()*464,8+rnd()*43,'#ffe7ae9c');
  ridge([[0,328],[163,347],[251,426],[357,439],[462,450],[621,449],[711,441],[763,418],[829,409],[939,343],[999,341],[1041,382],[1104,360],[1190,320],[1271,337],[1367,280],[1466,255],[1536,289]],['#105856','#2d7166','#7b9d7e','#e7cc93'],1.06,true,true);
  c.fillStyle=ink(438,640,'#fbe7aa00','#fbe3a7','#e9c886','#bbb37e');
  c.fillRect(0,438,W,202);
  for(let i=0;i<216;i++) {
    const y=452+rnd()*178,x=143+rnd()*1165;
    oval(x,y,4+rnd()*70,.33+rnd()*.96,x<645&&x>337?'#fff3caa5':'#6d94754a');
  }
  for(let i=0;i<10;i++) {
    const x=517+i*18+rnd()*20,y=154+sin(i*.64)*17-i*3+rnd()*10,r=5+rnd()*7;
    path([[x-r,y-3],[x-r*.43,y-3.7],[x,y],[x+r*.55,y-5.5],[x+r,y-6]],'#514934',1.25);
  }
  // Dense pine banks and a distant skiff mark the scale of the valley.
  function pine(x,y,h,lean) {
    const b=x+lean*h;
    const deep='#0a3431';
    path([[x-.036*h,y+2],[x+h*lean*.26,y-h*.38],[b,y-h],[x+.064*h+h*lean*.26,y-h*.38],[x+.033*h,y+3]],null,0,deep);
    for(let i=0;i<10;i++) {
      const level=.4+i*.065;
      const side=i%2===0?-1:1;
      const tx=x+h*lean*level, ty=y-level*h;
      const v=side*h*(.13+rnd()*.20)*(1.27-level);
      path([[tx,ty],[tx+v,ty-.016*h],[tx+v*1.3,ty-h*.106]],deep,Math.max(.5,h*.018));
      const px=tx+v*1.24, py=ty-h*.10;
      const r=(.024+rnd()*.065)*h*(1.6-level);
      for(let k=-2;k<=2;k++){
        const dx=px+k*r*.65,dy=py+r*rnd()*.72;
        oval(dx,dy,r*(.77+.4*rnd()),r*.52,deep);
        oval(dx-r*.12,dy-r*.32,r*.73,r*.27,'#36715b');
        if(h>38) oval(dx-r*.35,dy-r*.55,r*.4,.73,'#cdaf60');
      }
    }
  }
  const bank=ridge([[0,230],[67,273],[132,311],[183,370],[228,406],[304,430],[350,485],[430,511],[545,520],[606,532],[739,522],[846,505],[968,476],[1088,473],[1191,414],[1257,403],[1340,349],[1396,322],[1497,302],[1536,211]],['#0a393a','#1b625a','#489078','#c8b978'],.68,true,true);
  for(let i=0;i<146;i++) {
    const [x,y]=bank[Math.floor(rnd()*bank.length)];
    if(x>357&&x<855) continue;
    pine(x,y+6,7+rnd()*29,rnd()*.35-.14);
  }
  path([[577,488],[637,487],[629,494],[590,494]],null,0,'#4e4331');
  path([[611,485],[612,454],[627,483]],'#8a5e30',.8,'#fff5d1');
  path([[611,490],[611,448]],'#574733',1.7);
  const near=ridge([[0,391],[41,433],[97,472],[152,504],[193,540],[250,530],[333,562],[445,583],[540,612],[710,653],[852,609],[1004,563],[1099,539],[1160,510],[1289,480],[1339,417],[1407,407],[1454,385],[1536,339]],['#112f32','#165449','#306d59','#133b32'],1,true,true);
  for(let i=0;i<26;i++) {
    const [x,y]=near[Math.floor(rnd()*near.length)];
    if(x<290||x>1160) pine(x,y+9,30+rnd()*76,rnd()*.41-.15);
  }
  pine(122,509,183,.30);
  pine(76,464,127,.42);
  pine(1385,440,139,-.29);
  pine(1299,496,102,-.19);
  for(let i=0;i<4096;i++){
    const x=rnd()*W,y=rnd()*H;
    c.fillStyle=i%4?'#fff3b459':'#5d4f3040';
    c.fillRect(x,y,rnd()**4*5+1,rnd()*1.43+.25);
  }
  for(let y=0;y<H;y+=3) {
    c.fillStyle='#6e48120c';
    c.fillRect(0,y,W,1);
  }
  return canvas;
}
