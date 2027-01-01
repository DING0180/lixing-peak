// Existing Blender models are the reference frame. Keep the clay roofs, door leaves,
// masonry, joinery and signs. Only the original infill behind the openings is removed.
window.refineMountainHouses = function(context){
  const {model, THREE:T, kit, groundAt, forest}=context;
  const views={
    gateway:[2.045,2.365,37.7,.178,.074,7.22,10.52],
    courtyard:[23.51,2.61,46.8,.231,.288,10.46,16.73],
    windstairs:[9.303,33.196,11.931,-1.078054,-0.124299,4.814,3.129569],
    terrace:[9.122,32.929,17.61,1.015,.328389,4.759,6.669391],
    stonebridge:[40.68,-1.68,60.69,.135,-.015,11.23,13.8]
  }, tau=Math.PI*2, {sin,cos}=Math;
  const wood=0x8f4929, oak=0xb9723c, walnut=0x552e20, dark=0x342021, brass=0xd79b4a,
    gold=0xffcd74, linen=0xf8e3bd, teal=0x286662, paper=0xffefce, red=0x9f3123;
  const covers=[teal,red,0x365470,0xbf7534,0x634939,0x637650];
  model.updateMatrixWorld(true);
  const houses=[];
  const summitTrim=[];
  let landscape,groveSign;
  model.traverse(o=>{
    const key=o.name.replace(/[\s_]/g,'');
    if(o.isMesh && !o.material.transparent){
      // A narrow cap below the flag, aligned to the flattened anchor plate.
      if(key==='外峰·002西坡·雪脊'){
        const geometry=o.geometry=o.geometry.clone(),p=geometry.attributes.position;
        const v=new T.Vector3(),inverse=o.matrixWorld.clone().invert();
        for(let i=0;i<p.count;i++){
          v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
          const d=Math.hypot(v.x+3.35,v.z-1.85);
          if(v.y>53.48&&d<1.81){
            v.y=53.48+(v.y-53.48)*Math.min(1,Math.max(0,(d-.65)/1.16));
            v.applyMatrix4(inverse);
            p.setXYZ(i,v.x,v.y,v.z);
          }
        }
        p.needsUpdate=true;geometry.computeVertexNormals();
        geometry.computeBoundingBox();geometry.computeBoundingSphere();
      }
      if(/峰顶·铭志石|班旗·旗座与铜索|铜钉·双语路标/.test(key))summitTrim.push(o);
      if(o.material.name.includes('织锦')){
        const cloth=o.material=o.material.clone();
        cloth.customProgramCacheKey=()=> 'flag-twill-3';
        cloth.onBeforeCompile=shader=>{
          // Use the physical distance from the pole. Texture U reverses on the back.
          // The animated mesh drives both the diagonal pull and its sheen.
          const drape='varying vec4 drape;\n';
          shader.vertexShader=drape+shader.vertexShader.replace('#include <morphtarget_vertex>',`
            #include <morphtarget_vertex>
            float u=clamp((position.x-.083)/5.49,0.,1.),v=uv.y;
            float tension=smoothstep(.0,.115,u)*(1.-smoothstep(.58,1.,u));
            float wave=17.42*u+1.43*v+.72*sin(6.16*v-4.52*u)+1.97*transformed.z;
            float a=12.29*u+9.19*v+1.54*sin(5.29*v-2.13*u)+.75*transformed.z;
            float b=16.7*u-12.4*v-2.15*sin(4.2*u+3.7*v);
            float pull=.64*sin(a)+.36*cos(b);
            float trail=smoothstep(.035,.96,u);
            transformed.z+=tension*.087*pull+trail*(.102*sin(wave)+.057*sin(1.73*wave-v*4.1));
            transformed.y+=trail*(.049*sin(23.*u+2.*v)+.029*sin(wave-4.26*v));
            drape=vec4(wave,tension*pull,tension*(.64*cos(a)-.36*sin(b)),trail);
          `);
          shader.fragmentShader=drape+shader.fragmentShader.replace('#include <map_fragment>',`
            #include <map_fragment>
            vec2 uvFlag=vMapUv;
            float fold=cos(drape.x),ridge=sin(drape.x*1.73-uvFlag.y*4.1);
            float gleam=drape.z*.76+drape.y*.32;
            float white=smoothstep(.24,.74,diffuseColor.r);
            float lightFold=.963+.244*gleam+.166*fold+.078*ridge*drape.w;
            vec2 weave=uvFlag*vec2(335.,172.);
            float thread=sin(weave.x*3.14)*sin(weave.y*3.14);
            float resolution=1.-smoothstep(.31,1.45,length(fwidth(weave)));
            diffuseColor.rgb*=mix(lightFold,.977,.43*white)+.068*resolution*thread;
            vec3 silk=vec3(.011,.023,.057)*(.886+.355*fold+.215*ridge+.73*gleam);
            float glint=pow(max(0.,.68*gleam+.58*fold+.19),5.);
            diffuseColor.rgb+=silk+.016*glint*(1.-.65*white)*vec3(.49,.63,.95);
            // One turned seam parallel to the original gold ribbon.
            vec2 d=min(uvFlag,1.-uvFlag)*vec2(1.,.556);
            float border=min(d.x,d.y);
            float along=d.x<d.y?weave.y:weave.x;
            float hem=1.-smoothstep(.0006,.0033,abs(border-.0124));
            float stitch=hem*(.66+.34*cos(along*3.04))*(1.-smoothstep(.27,1.44,fwidth(along)));
            diffuseColor.rgb+=vec3(.291,.182,.048)*stitch;
          `);
        };
      }
      if(/榫卯山门|篱段|双语木牌|双拱与望柱|棕木栈道|铭志石底座|望远镜支架/.test(key))
        kit.dress(o,'wood',key.includes('山门')?'y':'x',.81);
      if(/^桥面.*栗木板/.test(key))kit.dress(o,'wood','z',.89);
      if(/^茶径|^步道.*进山/.test(key))kit.dress(o,'paving','x',.56);
      if(/^相伴小径/.test(key))kit.dress(o,'stone','x',.76);
    }
    if(key==='成长林·林间标识')groveSign=o;
    if(key==='01·松风木屋'||key==='02·茶舍')houses.push(o);
    const m=/^Station_(0[1-8])/.exec(o.name);
    if(m){
      const i=Number(m[1]);
      const [y,yaw,pitch,span,reach]=[
        null,[2.027,-.173,.167,7.64,12.4],[1.51,.445,.239,6.79,9.6],[1.22,-.351,.283,6.987,11.91],
        [1.73,.198,.206,6.72,10.6],[1.64,.117,.161,6.62,10.24],[1.616,.167,.252,6.49,10.15],
        [1.32,.175,.316,5.89,10.05],[1.78,.312,.168,6.76,10.49]
      ][i];
      views['s'+i]=pose(o,0,y,0,yaw,pitch,span,reach);
    }
  });
  // Visitors from the bridge see the back of the original panel.
  // Reuse its cast letters in the gap between the two upright posts.
  if(groveSign){
    const text=groveSign.children.filter(o=>o.isMesh&&o.name.startsWith('铭牌'));
    const back=new T.Group();back.name='成长纪念林 · 石阶来向';
    back.rotation.y=Math.PI;back.scale.setScalar(.83);back.position.set(0,.165,.155);
    for(const inscription of text)back.add(inscription.clone());
    groveSign.add(back);
    const {box,ring,ball,face,finish}=kit(groveSign,'成长纪念林 · 嵌铜背板');
    box(0x1b4053,0,.97,.019,1.576,.646,.006,'wood');
    for(const d of [-1,1]){
      // Follow the leaf motif of the tree markers. Two half-blades
      // share a raised midrib, with a different glint on either face.
      const x=d*1.073;
      box(0x74422b,x,.97,.015,.338,.68,.016,'wood');
      box(0x432d21,x,.97,.005,.297,.616,.009,'wood');
      for(const y of [.698,1.242])ball(0xc69352,x,y,-.002,.014,.014,.011,'metal',8);
      for(const y of [.818,1.113]){
        ring(0xc69352,d*.842,y,-.062,.022,.004,'metal','z',12);
        ball(0xb9894b,d*.842,y,-.064,.016,.016,.009,'metal',8);
      }
      box(0xcda059,x,.935,-.004,.012,.298,.012,'metal');
      for(let j=0;j<5;j++){
        const a=j===4?0:j%2?.106:-.106,h=.819+j*.064;
        const root=[x,h,0],tip=[x+a,h+.118,0],rib=[x+.56*a,h+.061,-.016];
        for(const s of [-1,1]){
          const edge=[x+a*.5+s*.032,h+.056-.256*a*s,-.004];
          face(s<0?0xeec680:0xc18841,root,s<0?edge:rib,s<0?rib:edge,null,'metal');
          face(s<0?0xeec680:0xc18841,tip,s<0?rib:edge,s<0?edge:rib,null,'metal');
        }
      }
      box(0x96613d,0,.97+.342*d,.01,1.576,.041,.026,'wood');
      box(0xd5a456,0,.97+.272*d,.009,1.48,.01,.012,'metal');
      box(0xd5a456,d*.739,.97,.009,.01,.546,.012,'metal');
      for(const y of [.74,1.2]){
        ring(0xbd7d42,d*.694,y,.006,.019,.004,'metal','z',12);
        ball(0xe6bb72,d*.694,y,.003,.013,.013,.009,'metal',8);
      }
    }
    finish();
  }
  for(const part of summitTrim){
    const {box,ring,rod,ball,cord,finish}=kit(part,'山道 · 铜件与嵌边');
    if(part.name.includes('铭志石')){
      kit.dress(part,'stone','x',.47);
      for(const d of [-1,1]){
        box(0xae8b4f,0,1.677+d*.908,.516,2.81,.012,.012,'metal');
        box(0xae8b4f,d*1.404,1.677,.516,.012,1.807,.012,'metal');
        for(const h of [.825,2.532]){
          const x=d*1.337;
          ring(0xab7f45,x,h,.523,.046,.009,'metal','z',14);
          ball(0xe7bd6d,x,h,.533,.04,.039,.021,'metal',10);
        }
      }
      box(0x9f9686,0,.616,0,3.518,.067,1.26,'stone');
      box(0x716a5f,0,.367,0,3.658,.054,1.32,'stone');
    }else if(part.name.includes('旗座')){
      // Turned brass ferrules, unpainted bolts, the sheave and the return
      // braid sit over the retained Blender pole and its animated cloth.
      const navy=0x24314a,bronze=0xb07b3e;
      rod(0x5a4a3c,[0,-.158,0],[0,.155,0],.574,.523,'metal',34);
      rod(bronze,[0,.151,0],[0,.276,0],.416,.371,'metal',34);
      rod(brass,[0,.493,0],[0,.822,0],.254,.132,'metal',34);
      for(const [y,r,h] of [[.154,.512,.012],[.184,.411,.015],[.263,.378,.019],[.446,.327,.019],[.49,.311,.015],
        [.786,.138,.011],[.823,.121,.012],[1.151,.106,.009],[1.373,.106,.014],[3.33,.106,.012],[3.43,.106,.012],
        [4.889,.096,.009],[4.982,.096,.011],[6.422,.102,.009],[6.52,.097,.013],[6.68,.09,.011]]){
        ring(brass,0,y,0,r,h,'metal','y',24);
      }
      for(let i=0;i<10;i++){
        const a=i*tau/10,x=.46*cos(a),z=.46*sin(a);
        rod(0x87643e,[x,.151,z],[x,.171,z],.049,.049,'metal',14);
        rod(gold,[x,.168,z],[x,.218,z],.034,.033,'metal',6);
        ball(bronze,cos(a)*.327,.368,sin(a)*.327,.021,.022,.021,'metal',8);
      }
      ball(0xffc056,0,6.76,0,.141,.168,.141,'metal',22);
      rod(bronze,[-.137,6.557,0],[.128,6.557,0],.041,.041,'metal',12);
      ring(brass,-.128,6.552,.01,.054,.013,'metal','z',16);
      for(const y of [1.12,1.39]){
        rod(navy,[-.07,y,.016],[-.208,y,.016],.029,.021,'metal',10);
        ball(brass,-.207,y,.016,.031,.032,.032,'metal',10);
      }
      for(const sign of [-1,1]){
        const path=[];
        for(let j=0;j<=120;j++){
          const t=j/120;
          path.push([-.166-.009*sin(t*3.14)+sign*.005*sin(t*33),1.133+t*5.441,
            .052+sign*.005*cos(t*33)]);
        }
        cord(sign>0?linen:0xc68b4b,path,.006,'cloth',5);
      }
      for(let j=0;j<4;j++){
        const path=[];
        for(let i=0;i<=32;i++){
          const a=tau*i/32;
          path.push([-.151+.052*cos(a),1.254+.147*sin(a),.018+.019*sin(a*2)+.011*j]);
        }
        cord(j%2?0xe2b264:linen,path,.009,'cloth',5);
      }
    }else{
      kit.dress(part,'wood','y',.77);
      for(const y of [.145,.234,.837,1.712]){
        box(brass,0,y,0,.184,.028,.182,'metal');
      }
      for(let j=0;j<4;j++){
        const w=.347-.011*j;
        box(j%2?0x98918a:0x7c7a73,0,-.172+.074*j,0,w,.071,w,'stone');
      }
    }
    finish();
  }
  function pose(parent,x,y,z,yaw,pitch,span,distance){
    const e=parent.matrixWorld.elements,s=Math.hypot(e[0],e[1],e[2]);
    const p=new T.Vector3(x,y,z).applyMatrix4(parent.matrixWorld);
    return [p.x,p.y,p.z,yaw+Math.atan2(e[8],e[10]),pitch,span*s,distance*s];
  }
  for(const h of houses){
    const tea=h.name.startsWith('02');
    views[tea?'tea':'cabin']=tea?pose(h,.206,1.24,.59,.434,.11,5.53,8.39):pose(h,-.17,1.149,.966,-.452,-.012,5.417,5.46);
    // The threshold frames the tea service. Keep both eye positions inside the door swing.
    if(tea)views.parlor=pose(h,0,.949,-.264,.006,.167,2.109,1.502);
    if(!tea)views.cabinet=pose(h,0,.958,-.317,.003,.06,1.209,1.461);
    if(tea)views.eaves=pose(h,1.57,2.221,1.747,.786,-.235,1.409,1.99);
    if(T.PointLight){
      const light=new T.PointLight(0xffe3b6,tea?2.64:2.51,2.46,1.65);
      light.position.set(tea?.736:-.458,1.788,.116); h.add(light);
    }
    const {box,rod,ball,face,ring,cord,finish}=kit(h,tea?'回忆屋 · 藏书与茶席':'荣誉馆 · 陈列与奖座');
    const part=word=>h.children.find(o=>o.name.includes(word));
    kit.dress(part('石础与木廊'),'stone','x',.82);
    kit.dress(part(tea?'廊边花盆':'檐下备柴'),tea?'ceramic':'wood','z',1.19);
    // Reuse the grain/ceramic finishes on the original components. Object-space UVs
    // avoid stretching the wood when a door turns on its existing hinge.
    for(const o of h.children){
      const tile=/筒瓦|正脊/.test(o.name);
      if(!tile&&!/门扇|柱头与穿枋|窗棂|白灰山墙/.test(o.name))continue;
      if(!o.geometry.attributes.color)continue;
      const g=o.geometry=o.geometry.clone(),p=g.attributes.position,n=g.attributes.normal;
      const uv=new Float32Array(p.count*2);
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const side=n&&Math.abs(n.getX(i))>.7;
        uv[2*i]=tile?x*1.8:y;
        uv[2*i+1]=tile?z*1.38+y*.2:(side?z:x)*1.28;
      }
      g.setAttribute('uv',new T.BufferAttribute(uv,2));
      o.material=kit.surface(tile?'tile':'wood');
    }
    for(const lamp of h.children.filter(o=>o.name.includes('廊灯纱罩'))){
      lamp.material=lamp.material.clone();
      lamp.material.emissive.setHex(0xffaf55);
      lamp.material.emissiveIntensity=.52;
    }
    const wall=part('白灰山墙'),old=wall.geometry,attr=old.attributes.position,idx=old.index.array;
    const keep=[];
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2];
      const range=fn=>Math.max(fn(a),fn(b),fn(c))-Math.min(fn(a),fn(b),fn(c));
      const x=k=>attr.getX(k),y=k=>attr.getY(k),z=k=>attr.getZ(k);
      if(range(y)>1.8 || (range(x)>3.4&&range(z)>2))continue;
      if(z(a)>1.04&&y(a)<.67&&Math.max(...[a,b,c].map(k=>Math.abs(x(k))))<.69)continue;
      keep.push(a,b,c);
    }
    old.setIndex(keep);
    part('透光窗纸').removeFromParent();
    // The original sill ran across the middle of the shut door. Break it at both jambs.
    const beam=part('柱头与穿枋'),bg=beam.geometry,pa=bg.attributes.position,indices=bg.index.array,trim=[];
    for(let j=0;j<indices.length;j+=3){
      const tri=[indices[j],indices[j+1],indices[j+2]];
      if(tri.every(i=>pa.getZ(i)>1.075&&pa.getZ(i)<1.18&&pa.getY(i)>.55&&pa.getY(i)<.66))continue;
      trim.push(...tri);
    }
    bg.setIndex(trim);
    for(const d of [-1,1])box(walnut,1.279*d,.61,1.127,1.418,.078,.081,'wood');
    // Plastered walls are made from piers, lintels and sills, leaving four through windows.
    const plaster=tea?0xffe6b6:0xf4e5c7;
    const board=(x,y,z,w,h,d,c=oak)=>box(c,x,y,z,w,h,d,'wood');
    const band=(x,y,z,w,h,d)=>box(plaster,x,y,z,w,h,d,'stone');
    band(0,1.12,-1.205,3.8,2.06,.083);
    band(0,1.992,1.05,3.81,.273,.081);
    band(0,2.137,0,3.77,.052,2.43);
    for(let n=0;n<18;n++)board(0,.1,-1.108+n*.125,3.72,.045,.122,n%3===1?0xb26b3c:0x9b5d35);
    board(0,.126,1.08,1.16,.027,.15,walnut);
    for(let i=-4;i<=4;i++)board(i*.44,1.104,-1.143,.048,2.034,.039,wood);
    for(const d of [-1,1]){
      const door=part(d===1?'右门扇':'左门扇');
      door.rotation.y=-d*1.41;
      // Keep the turned fittings in the door leaf's hinge space.
      const pull=kit(door,'门环 · 铜托与拉手'), center=-d*.439;
      pull.rod(0x835329,[center,.745,.037],[center,.745,.055],.069,.062,'metal',20);
      pull.ring(brass,center,.745,.056,.058,.004,'metal','z',18);
      pull.ball(0xbc8041,center,.745,.093,.053,.054,.041,'metal',18);
      pull.ring(0xeecc85,center,.745,.126,.032,.003,'metal','z',18);
      pull.ball(brass,center,.745,.133,.014,.014,.004,'metal',8);
      pull.finish();
      band(d*1.23,.43,1.05,1.35,.685,.075);
      band(d*1.23,1.79,1.05,1.35,.151,.075);
      for(const x of [.645,1.816])band(d*x,1.24,1.05,.173,.97,.075);
      band(d*1.868,.443,-.07,.079,.73,2.34);
      band(d*1.868,1.89,-.07,.079,.43,2.34);
      for(const z of [-.902,.737])band(d*1.868,1.246,z,.079,.89,.684);
      board(d*.569,1,1.094,.111,1.85,.139,walnut);
      board(d*1.24,.728,1.17,1.212,.067,.199,oak);
      board(d*1.917,.746,-.091,.194,.084,1.151,oak);
      for(const y of [.36,1.57])rod(brass,[d*.523,y,1.118],[d*.523,y+.15,1.118],.021,.021,'metal');
      // A framed transom, window sill and continuous skirting tie the walls to the floor.
      for(const y of [.175,.788,1.708]){
        board(d*1.809,y,-.081,.073,.056,2.25,wood);
      }
      for(const z of [-.591,.404])board(d*1.812,1.249,z,.079,.939,.047,walnut);
      board(d*1.81,.756,-.11,.151,.043,1.109,oak);
      // Corner patterns in the upper window lights, rain boards and dougong blocks.
      for(const side of [-1,1]){
        const center=d*1.242;
        for(const y of [.874,1.617]){
          board(center+side*.391,y,1.216,.136,.022,.031,oak);
          board(center+side*.327,y+(y>1.3?.038:-.038),1.216,.025,.086,.031,oak);
        }
        for(const z of [-1.52,1.49]){
          const x=d*1.91;
          for(let n=0;n<3;n++)board(x,1.87+n*.075,z,.205+n*.097,.072,.19+n*.092,n===1?oak:walnut);
          rod(wood,[x,1.71,z],[x+side*.304,2.017,z],.049,.048,'wood',6);
          // Each bracket carries a short tenon with a visible pegged end.
          const tip=x+side*.278;
          board(tip,2.004,z,.169,.089,.338,wood);
          board(tip,2.049,z,.239,.039,.419,oak);
          rod(0x744025,[tip,2.009,z+.161],[tip,2.009,z+.181],.022,.021,'wood',9);
        }
      }
      for(const y of [.327,1.774]){
        box(0x9f713e,d*1.876,y,1.53,.181,.047,.181,'metal');
        for(const k of [-1,1])ball(brass,d*1.876+k*.054,y,1.622,.011,.01,.007,'metal',6);
      }
      board(d*1.23,1.786,1.114,1.215,.053,.12,wood);
      // Lamp collars, tassels and curved ribs follow the original globes.
      const u=d*.864;
      for(const y of [1.57,1.858])ring(brass,u,y,1.627,.061,.009,'metal','y',12);
      for(let j=0;j<8;j++){
        const a=tau*j/8;
        const rib=(r,y)=>[u+cos(a)*r,y,1.627+sin(a)*r];
        const path=[];
        for(let i=-4;i<=4;i++)path.push(rib(.112*Math.sqrt(1-.764*(i/4)**2),1.716+i*.0355));
        cord(0x985928,path,.0039,'wood',4);
        rod(red,rib(.008,1.488),rib(.021,1.381+.007*(j%2)),.006,.008,'cloth',4);
      }
      ball(gold,u,1.505,1.627,.026,.027,.026,'metal',7);
      for(const x of [-.4,.4])board(x,2.034,d*1.572,.24,.034,.038,brass);
    }
    board(0,1.879,1.124,1.22,.082,.127,wood);
    // Tile laps follow the measured curved eaves from the Blender roof rather than a planar overlay.
    const profile=[3.128,2.979,2.834,2.700,2.581,2.479,2.395,2.328,2.275,2.234,2.198];
    const slate=[0x44585d,0x526567,0x3d5359,0x4a6163,0x364b53,0x55666a];
    for(const side of [-1,1]){
      const pos=(i,j,h)=>[i*.2,profile[j]+(.103+.044*(j/10))*Math.pow(Math.abs(i)/12,3.55)+h,side*j*.189];
      for(let i=-12;i<12;i++)for(let j=1;j<=10;j++){
        const shade=slate[(i*i+17*j+4*i+120)%6];
        const p=(x,k,y)=>pos(i+x,k,y);
        face(shade,p(.07,j-1,.006),p(.93,j-1,.006),p(.93,j,.031),p(.07,j,.031),'tile');
        face(0x283639,p(.07,j,0),p(.93,j,0),p(.93,j,.032),p(.07,j,.032),'tile');
      }
      for(let i=-12;i<=12;i++){
        const [x,y,z]=pos(i,10,0);
        rod(0x354852,[x,y,z],[x,y,side*1.966],.051,.05,'tile',9);
        ring(0x8c9793,x,y,side*1.968,.038,.006,'tile','z',9);
        // A raised plum blossom is stamped into each visible tile end.
        if(side>0){
          for(let j=0;j<5;j++){
            const a=j*tau/5, u=sin(a), v=cos(a);
            face(0x9ca899,[x,y,1.973],[x+.014*u+.006*v,y+.014*v-.006*u,1.976],
              [x+.029*u,y+.029*v,1.974],[x+.014*u-.006*v,y+.014*v+.006*u,1.976],'tile');
          }
          if(i%3===0)ball(brass,x,y,side*1.977,.008,.008,.006,'metal',6);
          const rafterY=2.098+.108*Math.pow(Math.abs(i)/12,3.25);
          board(x,rafterY,1.582,.098,.091,.596,i%3?0x995530:0x773d21);
          board(x,rafterY-.002,1.884,.087,.074,.012,oak);
          board(x,rafterY,1.893,.05,.046,.008,wood);
          // The exposed bedding between consecutive rafters follows the upturn.
          if(i<12){
            const lift=.108*Math.pow(Math.abs(i+.5)/12,3.25);
            board(x+.1,2.128+lift,1.629,.128,.042,.464,walnut);
          }
        }
      }
      for(let i=0;i<7;i++){
        const x=(i+.5)*.275*side;
        board(x,2.08,-.23,.062,.08,2.092,wood);
      }
    }
    for(let i=-9;i<=9;i++){
      const x=.24*i,y=3.182+.087*(x/2.16)**4;
      rod(slate[(i+12)%6],[x-.12,y,0],[x+.116,y,0],.101,.107,'tile',10);
      ring(0x657274,x+.104,y,0,.105,.008,'tile','x',10);
    }
    // Built-in side cabinets, individual linen spines, clasps, handles and framed mounts.
    function volume(x,y,z,n){
      const h=.182+.051*(1+sin(n*7.33)),c=covers[n%6];
      box(c,x,y+h/2,z,.067,h,.151,'cloth');
      box(linen,x,y+h,z,.055,.007,.13);
      for(const a of [.044,h-.023])box(gold,x,y+a,z+.076,.061,.009,.006,'metal');
    }
    function trophy(x,y,z,h){
      const s=h/.4;
      box(walnut,x,y+h*.096,z,.18*s,.075*s,.155*s,'wood');
      box(gold,x,y+h*.094,z+.078*s,.112*s,.034*s,.007,'metal');
      rod(brass,[x,y+.074*s,z],[x,y+.193*s,z],.062*s,.026*s,'metal',10);
      rod(gold,[x,y+.152*s,z],[x,y+.371*s,z],.031*s,.127*s,'metal',12);
      ring(brass,x,y+.37*s,z,.126*s,.012*s,'metal');
      for(const d of [-1,1])ring(gold,x+d*.116*s,y+.288*s,z,.064*s,.012*s,'metal','z',10);
    }
    for(const side of [-1,1]){
      const x=side*1.237;
      board(x,.963,-.936,.948,1.67,.033,walnut);
      for(const d of [-1,1]){
        board(x+d*.464,.964,-.853,.06,1.68,.348,wood);
        board(x+d*.465,.968,-.677,.024,1.576,.026,oak);
      }
      for(let j=0;j<=4;j++){
        const y=.155+.402*j;
        board(x,y,-.85,j===4?1.053:.96,.046,.39,oak);
        board(x,y-.022,-.663,.963,.013,.035,walnut);
        box(brass,x,y+.01,-.654,.942,.004,.003,'metal');
      }
      for(let n=0;n<2;n++){
        const u=x+(n-.5)*.447;
        board(u,.366,-.68,.422,.324,.043,wood);
        board(u,.366,-.652,.34,.242,.019,oak);
        ball(brass,u+(n?-.133:.133),.378,-.628,.023,.023,.023,'metal',6);
      }
      for(let j=0;j<3;j++){
        const y=.584+.402*j;
        if(tea||j===0)for(let i=0;i<7;i++)volume(x-.374+i*.076,y,-.778+.009*sin(12*j+3*i),8*j+i+(side+1)*3);
        if(!tea&&j)for(let i=-1;i<=1;i++)trophy(x+i*.276,y,-.785,.328-.046*Math.abs(i));
        else for(let i=0;i<3;i++)box(covers[(j*2+i)%6],x+.301,y+.027+i*.057,-.782,.23,.048,.158,'cloth');
      }
      if(!tea)trophy(x,1.786,-.85,.319);
    }
    function photograph(x,y,z,w,h,src){
      board(x,y,z,w+.093,h+.094,.037,walnut);
      box(gold,x,y,z+.02,w+.06,h+.06,.011,'metal');
      box(paper,x,y,z+.029,w+.043,h+.043,.012);
      if(typeof Image==='undefined')return;
      return print(x,y,z+.038,w,h,src);
    }
    function leafStudy(side,page){
      const paper=document.createElement('canvas');paper.width=440;paper.height=page?400:256;
      const c=paper.getContext('2d');
      c.fillStyle=page?'#f0deb9':side<0?'#173643':'#243f37';
      c.fillRect(0,0,paper.width,paper.height);
      c.strokeStyle=page?'#c2a169':'#e1bd7b';c.lineWidth=4;c.strokeRect(9,9,422,paper.height-18);
      c.save();c.translate(228,page?210:135);
      c.scale(side*(page?1:.84),page?1.39:.84);
      c.lineWidth=4;c.lineCap='round';
      c.strokeStyle=page?'#68523a':'#caa561';
      c.beginPath();c.moveTo(-156,93);c.quadraticCurveTo(16,27,122,-101);c.stroke();
      for(let i=0;i<11;i++){
        const t=i/12,d=i%2?1:-1;
        c.save();c.translate(-133+298*t-35*t*t,84-146*t-44*t*t);
        c.rotate(d===1?.48:-1.34);
        c.beginPath();c.moveTo(0,0);
        c.quadraticCurveTo(32,-36,74,-9);c.quadraticCurveTo(45,21,0,0);
        c.fillStyle=page?['#375746','#a07936','#586234'][i%3]:['#daab60','#efcf8a','#a5b783'][i%3];
        c.fill();c.lineWidth=1.4;c.strokeStyle=page?'#e2cda1':'#5b573a';
        c.beginPath();c.moveTo(0,0);c.lineTo(59,-7);c.stroke();c.restore();
      }
      c.restore();
      if(page&&side>0){
        c.fillStyle='#f0deb9';c.fillRect(16,16,408,368);
        c.fillStyle='#6d4430';c.textAlign='center';c.font='bold 51px SimSun,serif';
        c.fillText('砺以明志',220,132);c.fillText('行向无界',220,213);
        c.fillStyle='#963d28';c.fillRect(304,267,54,54);c.fillStyle='#f0deb9';
        c.font='34px SimSun,serif';c.fillText('山',331,306);
      }
      return paper;
    }
    function print(x,y,z,w,h,src){
      if(typeof Image==='undefined')return;
      const img=new Image();
      landscape ||= window.paintHallScroll();
      const art=w>.9?landscape:leafStudy(w>.26?Math.sign(x):x<-.316?-1:1,w<.26);
      const map=new T.Texture(art);map.colorSpace='srgb';map.anisotropy=4;
      const ratio=art.width/art.height*h/w;
      map.repeat.set(Math.min(1,1/ratio),Math.min(1,ratio));
      map.offset.set((1-map.repeat.x)*.5,(1-map.repeat.y)*.5);
      map.needsUpdate=true;
      const mat=new T.MeshBasicMaterial({map,toneMapped:false});
      const item=new T.Mesh(new T.PlaneGeometry(w,h),mat);
      item.position.set(x,y,z);item.name='留影 · 木框';
      hRoot.add(item);
      img.onload=()=>{
        const ratio=img.naturalWidth/img.naturalHeight*h/w;
        map.image=img;
        map.repeat.set(Math.min(1,1/ratio),Math.min(1,ratio));
        map.offset.set((1-map.repeat.x)*.5,(1-map.repeat.y)*.5);
        map.needsUpdate=true;item.visible=true;
      };
      window.peakPack.whenReady(()=>{img.src=src;});
      return item;
    }
    const hRoot=h;
    if(tea){
      photograph(0,1.392,-1.09,1.203,.699,'album/01/1.jpg');
      photograph(-1.24,1.938,-.846,.389,.215,'album/03/1.jpg');
      photograph(1.24,1.938,-.846,.389,.216,'album/08/1.jpg');
    }else{
      // The same silk panorama hangs behind both sets of awards.
      board(0,1.462,-1.058,1.84,.867,.068,walnut);
      box(brass,0,1.462,-1.02,1.792,.815,.017,'metal');
      box(paper,0,1.462,-1.006,1.77,.793,.016,'cloth');
      landscape ||= window.paintHallScroll();
      const scroll=new T.CanvasTexture(landscape);
      scroll.colorSpace='srgb';scroll.anisotropy=4;
      const mount=new T.Mesh(new T.PlaneGeometry(1.71,.736),new T.MeshBasicMaterial({map:scroll,toneMapped:false}));
      mount.position.set(0,1.462,-.984);mount.name='荣誉馆 · 山水画心';h.add(mount);
    }
    // Tea table and an open album, or the gallery centrepiece, on the same polished runner.
    box(tea?0x99603d:0x274e5a,0,.127,.097,2.54,.012,1.51,'cloth');
    for(const d of [-1,1]){
      for(const z of [-.584,.78]){
        box(brass,d*.605,.136,z,1.214,.005,.022,'cloth');
        box(walnut,d*.605,.136,z-.032,1.214,.004,.029,'cloth');
        for(let i=0;i<19;i++)
          box(i%2?0xcc9d61:0x486457,d*(.032+i*.062),.138,z-.032,.021,.003,.021,'cloth',0,.785,0);
      }
      box(brass,d*1.193,.136,.095,.019,.005,1.392,'cloth');
      for(const z of [-.549,-.033]){
        board(d*.613,.374,z,.081,.481,.081,wood);
        board(d*.613,.171,z,.094,.058,.094,walnut);
        box(brass,d*.613,.209,z,.085,.009,.085,'metal');
        board(d*.613,.541,z,.097,.073,.097,oak);
      }
      board(d*.613,.293,-.291,.055,.052,.496,oak);
    }
    board(0,.293,-.291,1.226,.05,.056,wood);
    board(0,.695,-.292,1.407,.076,.666,oak);board(0,.613,-.292,1.338,.082,.589,walnut);
    board(0,.66,-.292,1.38,.023,.639,wood);
    board(0,.584,-.292,1.344,.023,.602,wood);
    if(tea){
      box(teal,.196,.739,-.292,.493,.011,.663,'cloth');
      box(teal,.196,.643,.045,.493,.194,.01,'cloth');
      box(brass,.196,.577,.052,.478,.012,.01,'cloth');
      for(const d of [-1,1]){
        const x=d*.966;
        for(const a of [-1,1])for(const b of [-1,1])board(x+a*.143,.312,-.252+b*.156,.04,.366,.048,wood);
        board(x,.505,-.252,.396,.058,.409,oak);
        box(0x397568,x,.56,-.252,.366,.06,.367,'cloth');
        for(const a of [-1,1])board(x+d*.174,.752,-.252+a*.154,.038,.51,.045,wood);
        board(x+d*.174,.973,-.252,.071,.102,.422,wood);
        for(let i=-1;i<=1;i++)board(x+d*.174,.764,-.252+i*.077,.032,.332,.025,oak);
        box(walnut,-.316+d*.115,.742,-.252,.234,.019,.318,'wood');
        box(paper,-.316+d*.114,.77,-.252,.223,.031,.309,'paint',0,0,d*.087);
        for(let i=0;i<4;i++){
          box(i%2?linen:0xceb187,-.316+d*.222,.758+i*.006,-.252,.014,.005,.302,'paint');
        }
        const photo=print(-.316+d*.114,.79,-.289,.188,.17,d<0?'album/05/1.jpg':'album/07/1.jpg');
        if(photo)photo.rotation.set(-Math.PI/2,0,d*.087,'ZXY');
        for(let j=0;j<3;j++)box(wood,-.316+d*.114,.789,-.175+j*.022,.124+(j%3)*.015,.003,.004,'paint',0,0,d*.087);
      }
      const cx=.242,cz=-.361;
      ball(0x9ac1aa,cx,.845,cz,.133,.1,.121,'ceramic',32);
      for(const y of [.793,.804,.881])ring(0x557f71,cx,y,cz,(y>.85?.115:y>.799?.111:.102),.0025,'ceramic','y',32);
      ring(teal,cx,.761,cz,.069,.007,'paint','y',24);
      ring(brass,cx,.912,cz,.099,.005,'metal','y',24);
      for(const sx of [-1,1]){

        box(brass,.196+sx*.204,.746,-.291,.004,.003,.644,'cloth');
        box(brass,.196+sx*.21,.65,.052,.004,.171,.005,'cloth');
      }
      rod(teal,[cx,.927,cz],[cx,.951,cz],.087,.057);
      ball(brass,cx,.962,cz,.021,.022,.021,'metal');
      rod(0x91b6a4,[.316,.834,cz],[.425,.884,cz],.053,.028,'ceramic',18);
      rod(0x91b6a4,[.42,.88,cz],[.45,.926,cz],.028,.021,'ceramic',18);
      ring(teal,.45,.926,cz,.021,.003,'ceramic','y',18);
      rod(0x253d37,[.45,.925,cz],[.45,.928,cz],.017,.017,'ceramic',18);
      ring(teal,.118,.864,cz,.069,.013,'ceramic','z',21);
      for(const x of [.11,.372]){
        rod(teal,[x,.745,-.109],[x,.75,-.109],.073,.074,'paint',20);
        rod(linen,[x,.751,-.109],[x,.824,-.109],.036,.054,'ceramic',24);
        ring(0x31666b,x,.795,-.109,.047,.0019,'ceramic','y',20);
        ring(0x31666b,x,.801,-.109,.049,.0014,'ceramic','y',20);
        rod(0x844123,[x,.824,-.109],[x,.828,-.109],.049,.049,'paint',20);
        ring(gold,x,.825,-.109,.054,.004,'metal','y',20);
      }
    }else {
      // The two display pieces match the star and ball in the full honour room.
      box(0x275653,0,.739,-.292,1.325,.011,.579,'cloth');
      for(const d of [-1,1]){
        board(0,.74,-.292+d*.306,1.403,.016,.033,wood);
        box(brass,0,.745,-.292+d*.28,1.3,.004,.006,'metal');
        board(d*.681,.74,-.292,.039,.016,.589,wood);
        box(brass,d*.649,.745,-.292,.006,.004,.562,'metal');
      }
      for(const d of [-1,1]){
        const x=d*.329,z=-.317;
        box(walnut,x,.779,z,.32,.064,.269,'wood');
        for(const [y,r,R,h,c] of [[.809,.153,.148,.028,brass],[.837,.139,.115,.04,dark],
             [.877,.116,.118,.019,gold],[.896,.089,.04,.095,brass],[.991,.04,.074,.047,gold]]){
          rod(c,[x,y,z],[x,y+h,z],r,R,'metal',22);
        }
        box(brass,x,.778,z+.138,.205,.038,.008,'metal');
        for(const k of [-1,1]){
          box(walnut,x+.064*k,.778,z+.143,.053,.003,.004,'metal');
          const a=x+k*.011;
          face(0x76532f,[a-.016,.768,z+.144],[a,.788-k*.004,z+.144],[a+.016,.768,z+.144],null,'metal');
        }
        for(const y of [.812,.847,.881,.898,1.029])
          ring(0xfbd78b,x,y,z,y<.84?.151:y<.87?.134:y<.89?.116:y<.91?.089:.07,.004,'metal','y',32);
        const plaque=document.createElement('canvas');plaque.width=640;plaque.height=112;
        const ctx=plaque.getContext('2d');
        ctx.fillStyle='#362219';ctx.fillRect(0,0,640,112);
        ctx.strokeStyle='#cca468';ctx.lineWidth=4;ctx.strokeRect(5,5,630,102);
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffe4ac';
        ctx.font='bold 67px "Microsoft YaHei",sans-serif';
        ctx.fillText(d===1?'篮球赛第一名':'班级文化建设星耀奖',320,58);
        const nameMap=new T.CanvasTexture(plaque);nameMap.colorSpace='srgb';nameMap.anisotropy=4;
        board(x,.641,.046,.578,.111,.025,walnut);
        box(brass,x,.641,.06,.559,.097,.009,'metal');
        const nameplate=new T.Mesh(new T.PlaneGeometry(.55,.094),new T.MeshBasicMaterial({map:nameMap,toneMapped:false}));
        nameplate.name='馆内奖座 · 铭牌';nameplate.position.set(x,.641,.066);h.add(nameplate);
        if(d===1){
          ball(0xd65b28,x,1.169,z,.151,.151,.151,'leather',36);
          for(const axis of ['x','y','z'])ring(0x482a21,x,1.169,z,.152,.004,'paint',axis,28);
          for(const s of [-1,1]){
            const seam=[];
            for(let i=0;i<=48;i++){
              const t=tau*i/48, u=s*(.745-.193*cos(2*t)), r=.151*Math.sqrt(1-u*u);
              seam.push([x+.151*u,1.169+r*sin(t),z+r*cos(t)]);
            }
            cord(0x41251d,seam,.0038,'paint',5);
          }
        }else{
          rod(brass,[x,1.032,z-.004],[x,1.127,z-.004],.044,.019,'metal',16);
          const p=(j,offset,r=.169)=>[x+(j%2?.46:1)*r*sin(tau*j/10),1.164+(j%2?.46:1)*r*cos(tau*j/10),z+offset];
          for(let j=0;j<10;j++){
            face(j%2?brass:gold,p(j,.019),p(j+1,.019),[x,1.164,z+.059],null,'metal');
            face(brass,p(j+1,-.011),p(j,-.011),[x,1.164,z-.028],null,'metal');
            face(brass,p(j,.019),p(j,-.011),p(j+1,-.011),p(j+1,.019),'metal');
          }
          // The folded brass rim catches a narrow highlight along the five points.
          const outline=Array.from({length:11},(_,i)=>p(i,.019));
          cord(0xffd379,outline,.005,'metal',5);
          for(const sign of [-1,1]){
            const grip=[];
            for(let i=0;i<=16;i++){
              const t=i/16;
              grip.push([x+sign*(.051+.104*sin(t*3.14)**.72+.025*t),.919+t*.141,z]);
            }
            cord(brass,grip,.011,'metal',8);
          }
        }
      }
    }
    const shadows=[[0,.137,-.291,1.014,.594,.95]];
    if(tea)shadows.push([-.31,.742,-.26,.385,.266,.79],[.242,.746,-.361,.216,.168,.82],
      [.11,.746,-.109,.124,.112,.887],[.372,.746,-.109,.124,.112,.887]);
    else for(const side of [-1,1])shadows.push([side*.329,.747,-.317,.307,.249,.92]);
    kit.contacts.push({group:h,shadows,sockets:[]});
    for(const side of [-1,1]){
      box(0xc29752,side*.468,.695,.042,.456,.006,.003,'metal');
      for(const y of [.67,.719])ball(brass,side*.661,y,.045,.009,.009,.007,'metal',7);
    }
    // Woven borders follow the folded linen runner.
    if(tea)for(const side of [-1,1]){
      const x=.196+.185*side;
      for(let j=0;j<9;j++){
        const z=-.58+j*.067;
        box(brass,x,.747,z,.017,.003,.017,'cloth',0,.785,0);
      }
      for(let j=0;j<4;j++)box(brass,x,.609+j*.039,.052,.013,.013,.003,'cloth',0,0,.785);
    }
    function planter(x,y,z,s,existingPot=false){
      const glaze=tea?0x407775:0xa2442b;
      if(!existingPot){
        rod(glaze,[x,y,z],[x,y+.14*s,z],.063*s,.092*s,'ceramic',16);
        ring(brass,x,y+.14*s,z,.093*s,.007*s,'metal','y',16);
        rod(dark,[x,y+.14*s,z],[x,y+.144*s,z],.086*s,.086*s,'stone');
      }
      for(let j=0;j<13;j++){
        const a=j*2.399, dx=sin(a),dz=cos(a);
        const spread=(.089+.011*(j%6))*s,ht=(.152+.033*(j%5))*s;
        const p=(u,v,w)=>[x+dx*spread*u-dz*w*s,y+.141*s+ht*v,z+dz*spread*u+dx*w*s];
        rod(0x4d6c36,p(.04,0,0),p(.61,.68,0),.005*s,.003*s,'paint',4);
        const leaf=[0x386232,0x5c8334,0x648c48,0x295244][j%4];
        for(const k of [-1,1])face(leaf,p(.25,.28,0),p(.63,.71,k*.027),p(1,1,0),p(.66,.77,0),'paint');
        if(j%4===0)ball(j%3?0xe09f3b:0xffd391,...p(1,.986,0),.021*s,.014*s,.02*s,'paint',6);
      }
    }
    planter(tea?.57:-.591,tea?.737:.745,-.479,tea?.895:.79);
    for(const d of [-1,1]){
      planter(d*1.516,.519,.682,1.36);
      board(d*1.516,.494,.682,.398,.051,.392,oak);
      for(const u of [-1,1])for(const v of [-1,1])
        board(d*1.516+u*.154,.301,.682+v*.154,.038,.351,.038,walnut);
      if(tea)planter(d*1.25,.122,1.38,1.68,true);
    }
    for(const x of [-.558,.558]){
      rod(walnut,[x,2.13,-.495],[x,1.878,-.495],.01,.01,'wood');
      rod(0xffd594,[x,1.771,-.495],[x,1.881,-.495],.117,.076,'glow',12);
      ring(brass,x,1.77,-.495,.118,.009,'metal','y',12);
      for(let k=0;k<8;k++){
        const a=tau*k/8;
        rod(walnut,[x+.118*cos(a),1.772,-.495+.118*sin(a)],
          [x+.077*cos(a),1.882,-.495+.077*sin(a)],.0036,.003,'wood',5);
      }
    }
    // Each flight follows the original descending stone slabs.
    // Short return rails follow both house stair flights, with a clear passage between.
    const count=tea?5:6;
    for(const d of [-1,1]){
      const tip=(j,r)=>[d*(.556+.014*j),-.032-.149*j+r,1.804+.239*j];
      for(let j=0;j<count;j++){
        rod(j===0||j===count-1?walnut:wood,tip(j,-.053),tip(j,.542),j===0||j===count-1?.044:.02,.023,'wood');
        if(j&&j<count-1)continue;
        rod(0x86877f,tip(j,-.03),tip(j,.062),.077,.069,'stone');
        rod(brass,tip(j,.553),tip(j,.589),.049,.058,'metal');
        ball(gold,...tip(j,.608),.037,.034,.037,'metal',8);
      }
      for(const r of [.211,.531])rod(r>.5?oak:wood,tip(-.12,r),tip(count-.86,r),r>.5?.037:.02,r>.5?.037:.02,'wood');
    }
    for(let j=0;j<count;j++){
      const z=1.915+.239*j,y=-.033-.149*j;
      box(0xccbb9c,0,y,z,1.178+.033*j,.027,.036,'stone');
      for(const d of [-1,1])for(let i=0;i<4;i++)
        box(0x777061,d*(.37+i*.044),y+.005,z-.093,.009,.009,.112,'stone');
    }
    finish();
  }
  function observatory(group){
    const {box,rod,ball,ring,finish}=kit(group,'远眺台 · 经线与镜筒');
    const metal=0xb5894e,bright=0xe3bf7f,aged=0x735633,ink=0x18273a;
    // The signs and the bench share a mesh, while the three inscriptions are
    // separate. Move the post and its lettering to the left of the entry.
    const offset=-1.871,back=-.337;
    for(const obj of group.children){
      if(!obj.isMesh)continue;
      if(/^铭牌_·_(LONDON|SYDNEY|SINGAPORE)/.test(obj.name)){
        obj.position.x+=offset;obj.position.z+=back;
      }
      if(obj.name.startsWith('行向无界')){
        const g=obj.geometry,p=g.attributes.position;
        for(let i=0;i<p.count;i++)if(p.getX(i)>0){
          p.setX(i,p.getX(i)+offset);p.setZ(i,p.getZ(i)+back);
        }
        p.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
        kit.dress(obj,'wood','y',.94);
      }
      if(obj.name.startsWith('棕木栈道')){
        // A silvery weathered top to the older cedar, darker under the ledge.
        const {position:p,color:c}=obj.geometry.attributes;
        if(c)for(let i=0;i<c.count;i++){
          const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
          if(y<.005&&c.getX(i)>.11){
            const t=.84+.074*sin(z*8)+.056*cos(3*x+3*z);
            c.setXYZ(i,c.getX(i)*.66*t,c.getY(i)*.81*t,c.getZ(i)*t+.027);
          }
        }
      }
      if(!/^(经纬仪|黄铜望远镜)/.test(obj.name))continue;
      const world=obj.name.startsWith('经纬仪');
      const m=kit.polish(new T.MeshStandardMaterial({
        vertexColors:true,metalness:.38,roughness:.34,side:T.DoubleSide
      }),'metal');
      m.name=world?'绘金地球仪':'靛蓝珐琅镜筒';
      const sheen=m.onBeforeCompile;
      m.customProgramCacheKey=()=>'outlook-enamel-'+world;
      m.onBeforeCompile=shader=>{
        sheen(shader);
        shader.uniforms.patina={value:forest.maps.rock};
        shader.vertexShader='varying vec3 deviceP;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n deviceP=position;');
        shader.fragmentShader='varying vec3 deviceP; uniform sampler2D patina;\n'+shader.fragmentShader
          .replace('#include <color_fragment>',`
            #include <color_fragment>
            vec2 q=(deviceP.xy+deviceP.z*vec2(.48,-.68));
            float tarnish=texture2D(patina,q*1.62).r;
            float pits=texture2D(patina,q*9.8).g;
            float gold=smoothstep(.45,.83,diffuseColor.r);
            float brass=gold*(1.-smoothstep(.22,.45,diffuseColor.b));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.282,.084),brass*.83);
            diffuseColor.rgb*=clamp(.63+1.31*tarnish+1.26*pits,.55,1.22);
            ${world?`
              vec3 eq=deviceP-vec3(-1.19,1.17,.13);
              vec3 pole=normalize(eq);
              float land=gold*smoothstep(.31,.48,vColor.b);
              vec2 coord=vec2(atan(pole.x,pole.z),asin(clamp(pole.y,-1.,1.)));
              vec2 line=abs(fract(coord*vec2(24.,24.)/6.2831853+.5)-.5);
              vec2 graticule=1.-smoothstep(vec2(.007),max(fwidth(coord)*4.6,vec2(.012)),line);
              vec3 vellum=mix(vec3(.22,.126,.056),vec3(.91,.715,.41),smoothstep(.015,.23,tarnish+.24*pits));
              vellum*=.95+.048*sin(coord.y*342.);
              vellum*=1.-max(graticule.x,graticule.y)*.43;
              diffuseColor.rgb=mix(diffuseColor.rgb,vellum,land);
              if(length(eq)<.533&&length(eq)>.512&&land<.01&&vColor.b>vColor.r){
                diffuseColor.rgb*=vec3(.52,.58,.61);
              }
            `:''}
          `).replace('#include <roughnessmap_fragment>',`
            #include <roughnessmap_fragment>
            roughnessFactor=clamp(roughnessFactor+.34*(tarnish+pits-.18),.26,.62);
          `);
      };
      obj.material=m;
    }
    const post=1.22+offset;
    for(const dy of [.017,.192,1.037,1.928])
      rod(metal,[post,dy,back-1.115],[post,dy+.036,back-1.115],.085,.083,'metal',16);
    ball(bright,post,1.96,back-1.115,.097,.097,.097,'metal',18);
    for(const y of [1.19,1.47,1.75]){
      for(const k of [-1,1]){
        box(metal,post,y+k*.101,back-1.002,.979,.009,.012,'metal');
        ball(bright,post+k*.445,y,back-1.001,.015,.015,.008,'metal',8);
      }
    }
    // A graduated meridian ring, pivot caps and the stepped brass foot.
    const x=-1.19,y=1.17,z=.13;
    for(const [h,r] of [[.033,.38],[.107,.30],[.171,.28],[.208,.142],[.47,.147],[.55,.23]])
      ring(metal,x,h,z,r,.012,'metal','y',38);
    for(const r of [.595,.643])ring(metal,x,y,z,r,.009,'metal','z',86);
    for(let i=0;i<120;i++){
      const a=tau*i/120,b=i%5?.621:.602;
      const p=r=>[x+r*sin(a),y+r*cos(a),z+.024];
      rod(i%5?aged:ink,p(b),p(.641),i%5?.0028:.005,.003,'metal',5,false);
    }
    for(const d of [-1,1]){
      const axis=t=>[x+.342*d*t,y+.94*d*t,z];
      rod(metal,axis(.522),axis(.667),.04,.033,'metal',14);
      rod(bright,axis(.64),axis(.655),.057,.055,'metal',16);
      ball(aged,...axis(.675),.031,.031,.031,'metal');
    }
    // The eyepiece and lens share the surveyed axis of the original telescope.
    const unit=new T.Vector3(.601,.4,.721).normalize(),right=new T.Vector3(unit.z,0,-unit.x).normalize();
    const up=unit.clone().cross(right).normalize();
    const axis=(t,r=0,a=0)=>new T.Vector3(1.22,1.384,.28).addScaledVector(unit,t)
       .addScaledVector(right,r*cos(a)).addScaledVector(up,r*sin(a)).toArray();
    const sleeve=(t,h,r,c)=>rod(c,axis(t),axis(t+h),r,r,'metal',36);
    for(const [t,r] of [[-.58,.078],[-.522,.085],[-.371,.115],[-.239,.17],[.135,.194],[.377,.202],[.513,.215],[.604,.225]])
      sleeve(t,.017,r,metal);
    for(let j=0;j<28;j++){
      const a=tau*j/28;
      rod(j%3?aged:bright,axis(.544,.215,a),axis(.584,.215,a),.006,.006,'metal',6,false);
    }
    sleeve(.618,.013,.211,aged);
    sleeve(.63,.006,.196,bright);
    sleeve(.637,.009,.176,0x224658);
    sleeve(.645,.008,.15,0x10263c);
    for(let j=0;j<3;j++){
      const r=.096-.012*j;
      for(let k=0;k<6;k++){
        const a=2.07+.093*k;
        rod(0x89c7cc,axis(.655,r,a),axis(.655,r,a+.1),.005,.004,'ceramic',5,false);
      }
    }
    for(const d of [-1,1]){
      const spindle=t=>[1.22+t*d,1.23,.28];
      rod(aged,spindle(.10),spindle(.229),.038,.04,'metal',12);
      rod(metal,spindle(.203),spindle(.241),.067,.067,'metal',18);
      rod(bright,spindle(.24),spindle(.25),.03,.03,'metal',8);
    }
    const legs=[];
    for(let i=0;i<3;i++){
      const a=tau*i/3,x=1.22+.49*sin(a),z=.28+.49*cos(a);
      const foot=t=>[x+(1.22-x)*t,.043+1.177*t,z+(.28-z)*t];
      rod(0x835131,foot(.031),foot(.93),.061,.064,'wood',10);
      for(const t of [.044,.212,.72,.896]){
        rod(metal,foot(t),foot(t+.041),.074,.073,'metal',16);
        rod(aged,foot(t+.008),foot(t+.016),.076,.076,'metal',16);
      }
      legs.push(foot(.25));
    }
    for(let i=0;i<3;i++)rod(aged,legs[i],legs[(i+1)%3],.012,.012,'metal');
    // Compass rim rivets, inset brass fillets and bolt heads on the sign.
    for(const r of [.083,.683,.723,.804])ring(metal,0,.042,.25,r,r>.75?.009:.005,'metal','y',80);
    for(let i=0;i<16;i++){
      const a=tau*i/16;
      ball(bright,.759*cos(a),.044,.25+.759*sin(a),.013,.009,.013,'metal',7);
    }
    for(const side of [-1,1]){
      for(const y of [.06,.44]){
        ball(bright,side*1.342,y,1.806,.025,.025,.016,'metal');
        box(ink,side*1.342,y,1.822,.026,.003,.002);
      }
      for(const [r,z] of [[.56,-2.8],[.56,-1.66],[1.33,-1.66],[2.09,-.88],[2.09,0],[2.09,.88],[1.3,1.67]]){
        const x=r*side;
        ball(metal,x,.61,z,.075,.079,.075,'metal',14);
        for(const y of [.101,.541])rod(metal,[x,y,z],[x,y+.03,z],.072,.07,'metal',12);
      }
    }
    finish();
  }
  // Original jointed entrance, garden and observatory are separate Blender groups.
  const courtyard=[];
  model.traverse(o=>{
    if(/^(进山口|03_·_小院与木篱|远眺台)/.test(o.name)&&o.children.length)courtyard.push(o);
  });
  for(const group of courtyard){
    const {box,rod,ball,ring,finish}=kit(group,group.name+' · 五金与木作');
    const trim=(x,y,z,w,h,d,col=brass)=>box(col,x,y,z,w,h,d,'metal');
    if(group.name.startsWith('进山口')){
      // The end caps sit on the 39 existing tiled courses, including the swept corners.
      for(let i=-19;i<=19;i++){
        const x=.144*i, y=4.04+.247*(i/19)**4;
        ring(i%3===0?0xb2783e:0x617a91,x,y,.744,.05,.006,'metal','z',12);
        if(i%3===0)ball(gold,x,y,.749,.025,.025,.008,'metal',7);
        if(Math.abs(x)>1.42){
          box(walnut,x,y-.125,.313,.101,.112,.615,'wood');
          box(oak,x,y-.127,.627,.076,.083,.012,'wood');
        }
      }
      for(const d of [-1,1]){
        const x=d*1.69;
        for(const [y,w,l] of [[.313,.583,.694],[.402,.554,.641],[.484,.524,.558]]){
          box(y>.4?0xbda991:0x827768,x,y,0,w,.033,l,'stone');
        }
        for(const k of [-1,1]){
          box(walnut,x+k*.143,1.692,.181,.023,2.201,.028,'wood');
          for(const y of [.603,2.759]){
            trim(x+k*.12,y,.196,.063,.063,.012,0xaa7139);
            ball(brass,x+k*.12,y,.209,.016,.016,.013,'metal',6);
          }
        }
        for(const height of [.477,2.872]){
          for(const offset of [-.132,.132]){
            ball(brass,x+offset,height,.207,.019,.018,.013,'metal',8);
          }
        }
        for(let j=0;j<3;j++){
          const row=2.964+j*.088;
          for(const side of [-1,1]){
            box(walnut,x+side*(.259+j*.071),row,.212,.107,.081,.22,'wood');
            box(oak,x+side*(.259+j*.071),row,.327,.078,.05,.013,'wood');
          }
        }
        for(const y of [.437,.532,2.816,2.917]){
          trim(x,y,0,.409,.043,.413);
          trim(x,y+.032,0,.393,.021,.405,walnut);
        }
        for(let i=0;i<3;i++)box(i===1?oak:walnut,x,2.96+.083*i,0,.473+.185*i,.082,.51+.132*i,'wood');
        rod(wood,[x,2.58,0],[d*1.09,3.12,0],.078,.078,'wood');
        rod(oak,[x,2.79,0],[d*1.22,3.12,0],.046,.046,'wood');
        const u=d*1.27;
        rod(walnut,[u,3.17,.301],[u,2.82,.301],.016,.017,'wood');
        rod(0xffb85a,[u,2.53,.301],[u,2.834,.301],.142,.142,'glow',12);
        for(const y of [2.539,2.834]){
          rod(walnut,[u,y-.022,.301],[u,y+.024,.301],.152,.152,'wood',12);
          ring(brass,u,y,.301,.152,.009,'metal','y',12);
        }
        for(let i=0;i<6;i++){
          const a=i*tau/6;
          rod(wood,[u+.142*sin(a),2.54,.301+.142*cos(a)],[u+.142*sin(a),2.81,.301+.142*cos(a)],.009,.009,'wood',5);
        }
        ball(gold,u,2.481,.301,.034,.042,.034,'metal',8);
        rod(red,[u,2.301,.301],[u,2.466,.301],.031,.015,'cloth');
      }
    }else if(group.name.startsWith('03_')){
      const posts=group.children.filter(o=>o.name.includes('篱段'));
      for(let i=0;i<posts.length;i++){
        const {x,y,z}=posts[i].position;
        trim(x,y+.699,z,.153,.036,.155,walnut);
        trim(x,y+.677,z,.152,.012,.154);
        for(const s of [-1,1]){
          ball(brass,x+.075*s,y+.558,z,.015,.018,.018,'metal',5);
          ball(brass,x,y+.558,z+.075*s,.018,.018,.015,'metal',5);
        }
        if(i%4)continue;
        trim(x,y+.779,z,.145,.038,.145,walnut);
        box(0xffcb83,x,y+.863,z,.101,.135,.101,'glow');
        for(const s of [-1,1])for(const t of [-1,1])
          box(walnut,x+.053*s,y+.862,z+.053*t,.012,.135,.012,'wood');
        trim(x,y+.935,z,.185,.019,.185,0x283f45);
        rod(0x304448,[x,y+.943,z],[x,y+1.013,z],.125,.037,'metal',4);
        ball(gold,x,y+1.025,z,.018,.021,.018,'metal',6);
      }
      const table=group.children.find(o=>o.name.includes('院中石桌'));
      if(table){
        kit.dress(table,'stone','x',.53);
        const {x,y,z}=table.position;
        ring(0x956336,x,y+.569,z,.46,.007,'metal','y',48);
        ring(0x986539,x,y+.522,z,.543,.01,'metal','y',48);
        for(const d of [-1,1]){
          ring(0xba8b57,x+d*.317,y+.572,z+.115,.089,.009,'metal');
          ring(0x355b51,x+d*.309,y+.644,z+.112,.074,.004,'ceramic');
          rod(teal,[x+d*.851,y+.463,z],[x+d*.851,y+.487,z],.176,.17,'cloth',18);
          ring(0xc18e55,x+d*.851,y+.48,z,.171,.004,'cloth','y',18);
        }
      }
    }else{
      // The lower plank used to extend 1.19 m across the stone flight.
      // Keep the flight fixed and bring the last plank level with its outer edge.
      const reach=1.181;
      group.translateZ(reach);
      group.updateMatrixWorld(true);
      const book=model.children.find(o=>o.name.replace(/[ _]/g,'')==='彩蛋05·打开的书');
      if(book){
        book.translateZ(reach);
        book.updateMatrixWorld(true);
      }
      observatory(group);
      // A pair of stringers carries all five treads. The upper posts are
      // cantilevered beyond the original plank edges, so seat them on the ties.
      const ends=[];
      for(const side of [-1,1]){
        const x=side*.56, joist=side*.367, foot=-3.885;
        box(walnut,joist,-.258,-2.166,.133,.282,.994,'wood');
        box(wood,joist,-.955,-3.246,.143,.219,1.658,'wood',-.655);
        box(oak,x,-.188,-2.8,.169,.377,.176,'wood');
        rod(0x33251b,[x,-.041,-2.8],[x,.031,-2.8],.074,.068,'metal',10);
        rod(0x182739,[x,-1.245,foot],[x,-.341,foot],.053,.05,'metal',12);
        for(const h of [-1.05,-.502,-.382])
          rod(brass,[x,h-.025,foot],[x,h+.025,foot],.065,.068,'metal',14);
        ball(0xdfad55,x,-.334,foot,.062,.067,.062,'metal',14);
        for(const [h,r] of [[.552,.042],[.266,.022]]){
          const end=[x,h-.988,foot];
          rod(oak,[x,h,-2.8],end,r,r,'wood',14);
          if(r>.03)ends.push(new T.Vector3(...end).applyMatrix4(group.matrixWorld).toArray());
        }
      }
      context.terraceEnds=ends;
      context.outlook={
        view:views.terrace,
        pin:new T.Vector3(0,2.716,0).applyMatrix4(group.matrixWorld).toArray()
      };
      for(const [z,y] of [[-2.8,-.206],[-3.885,-1.026]]){
        box(wood,0,y-.206,z,1.274,.152,.157,'wood');
        for(const side of [-1,1])rod(brass,[side*.512,y-.205,z-.083],
          [side*.512,y-.205,z-.064],.023,.024,'metal',8);
      }
      for(let i=0;i<5;i++){
        const z=-2.741-.267*i,h=-.206-.205*i;
        box(0x754027,0,h+.041,z+.135,.914,.122,.042,'wood');
        box(0xdeba85,0,h-.024,z-.134,.902,.026,.009,'wood');
      }
      box(wood,0,-1.16,-3.896,.928,.201,.103,'wood');
      // Seat the two rear posts in rock at the measured cliff depth.
      if(groundAt)for(const side of [-1,1]){
        const x=side*1.22,y=side===1?-4.62:-4.46,z=-1.66;
        const at=(depth)=>new T.Vector3(x,0,z-depth).applyMatrix4(group.matrixWorld);
        let depth=.13;
        while(depth<3.1){
          const probe=at(depth);
          if(groundAt(probe.x,probe.z,-1)>probe.y+y+.16)break;
          depth+=.09;
        }
        box(0x787b74,x,y+.045,z,.459,.38,.476,'stone');
        box(0x9d9786,x,y+.254,z,.488,.078,.501,'stone');
        box(wood,x,y+.028,z-depth*.5,.292,.281,depth+.21,'wood');
        rod(0x463027,[x,y+.329,z],[x,y+.489,z],.175,.175,'metal',12);
        ring(brass,x,y+.476,z,.176,.013,'metal','y',12);
        rod(0x463027,[x,y+.018,z+.213],[x,y+.018,z+.264],.069,.069,'metal',6);
      }
      // Telescope accessory case and reference books sit clear of the compass rose.
      const x=-.763,z=-.704;
      box(wood,x,.181,z,.677,.34,.391,'wood');
      box(oak,x,.371,z,.711,.068,.414,'wood');
      for(const s of [-1,1]){
        trim(x+s*.246,.208,z+.201,.057,.391,.018,walnut);
        trim(x+s*.246,.411,z,.058,.018,.416,walnut);
        trim(x+s*.246,.27,z+.218,.071,.071,.018);
      }
      ring(brass,x,.211,z+.206,.061,.012,'metal','z',12);
      for(let j=0;j<2;j++){
        box(j?teal:walnut,x-.089,.444+j*.064,z,.364,.058,.266,'cloth');
        box(paper,x-.089,.444+j*.064,z+.126,.351,.042,.019,'paint');
      }
      rod(0x334455,[x+.192,.447,z-.129],[x+.192,.447,z+.125],.046,.046,'metal',12);
      ring(brass,x+.192,.447,z+.098,.044,.009,'metal','z',12);
    }
    finish();
  }
  return views;
};
