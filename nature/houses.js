// Existing Blender models are the reference frame. Keep the clay roofs, door leaves,
// masonry, joinery and signs. Only the original infill behind the openings is removed.
window.refineMountainHouses = function({model, THREE:T, kit, groundAt}){
  const views={
    gateway:[2.226,2.35,37.7,.144,.174,7.32,9.45],
    courtyard:[23.4,2.87,46.88,.194,.32,10.4,16.2],
    windstairs:[3.23,30.27,14.74,-.557,.41,5.52,8.25],
    terrace:[8.66,32.93,16.4,.108,.26,4.63,7.6],
    stonebridge:[40.75,.7,60.69,-.63,.33,10.8,17]
  }, tau=Math.PI*2, {sin,cos}=Math;
  const wood=0x8f4929, oak=0xb9723c, walnut=0x552e20, dark=0x342021, brass=0xd79b4a,
    gold=0xffcd74, linen=0xf8e3bd, teal=0x286662, paper=0xffefce, red=0x9f3123;
  const covers=[teal,red,0x365470,0xbf7534,0x634939,0x637650];
  model.updateMatrixWorld(true);
  const houses=[];
  model.traverse(o=>{
    const key=o.name.replace(/[\s_]/g,'');
    if(key==='01·松风木屋'||key==='02·茶舍')houses.push(o);
    const m=/^Station_(0[1-8])/.exec(o.name);
    if(m){
      const i=Number(m[1]);
      const [y,yaw,pitch,span,reach]=[
        null,[2.12,-.22,.22,7.35,11.6],[1.6,.29,.22,6.33,9.3],[1.17,-.38,.34,7.25,11.7],
        [1.77,.17,.22,6.72,10.6],[1.52,-.18,.21,6.54,10.55],[1.84,.19,.27,6.89,10.8],
        [1.06,.24,.39,6.37,11.3],[1.89,-.22,.23,6.98,11.6]
      ][i];
      views['s'+i]=pose(o,0,y,0,yaw,pitch,span,reach);
    }
  });
  function pose(parent,x,y,z,yaw,pitch,span,distance){
    const e=parent.matrixWorld.elements,s=Math.hypot(e[0],e[1],e[2]);
    const p=new T.Vector3(x,y,z).applyMatrix4(parent.matrixWorld);
    return [p.x,p.y,p.z,yaw+Math.atan2(e[8],e[10]),pitch,span*s,distance*s];
  }
  for(const h of houses){
    const tea=h.name.startsWith('02');
    views[tea?'tea':'cabin']=pose(h,0,1.48,.22,tea?.185:-.181,.132,5.76,9.18);
    if(tea)views.parlor=pose(h,0,1.063,-.54,.026,.235,2.13,1.64);
    if(!tea)views.cabinet=pose(h,0,1.124,-.49,.018,.156,2.195,1.59);
    if(T.PointLight){
      const light=new T.PointLight(0xffd6a0,tea?2.07:2.28,2.17,1.65);
      light.position.set(.083,1.819,.01); h.add(light);
    }
    const {box,rod,ball,face,ring,finish}=kit(h,tea?'回忆屋 · 藏书与茶席':'荣誉馆 · 陈列与奖座');
    const part=word=>h.children.find(o=>o.name.includes(word));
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
    board(0,2.137,0,3.77,.052,2.43,walnut);
    for(let n=0;n<18;n++)board(0,.1,-1.108+n*.125,3.72,.045,.122,n%3===1?0xb26b3c:0x9b5d35);
    board(0,.126,1.08,1.16,.027,.15,walnut);
    for(let i=-4;i<=4;i++)board(i*.44,1.104,-1.143,.048,2.034,.039,wood);
    for(const d of [-1,1]){
      const door=part(d===1?'右门扇':'左门扇');
      door.rotation.y=-d*1.41;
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
        }
      }
      board(d*1.23,1.786,1.114,1.215,.053,.12,wood);
      // Lamp collars, tassels and curved ribs follow the original globes.
      const u=d*.864;
      for(const y of [1.57,1.858])ring(brass,u,y,1.627,.061,.009,'metal','y',12);
      for(let j=0;j<6;j++){
        const a=tau*j/6;
        const rib=(r,y)=>[u+cos(a)*r,y,1.627+sin(a)*r];
        for(const v of [-1,1])rod(0x8e4c27,rib(.11,1.716),rib(.06,1.716+v*.142),.005,.005,'wood',4);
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
        if(i%3===0)ball(brass,x,y,side*1.97,.014,.014,.009,'metal',6);
      }
      for(let i=0;i<8;i++){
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
      for(const d of [-1,1])board(x+d*.464,.964,-.853,.06,1.68,.348,wood);
      for(let j=0;j<=4;j++)board(x,.155+.402*j,-.85,j===4?1.053:.96,.046,.39,oak);
      for(let n=0;n<2;n++){
        const u=x+(n-.5)*.447;
        board(u,.366,-.68,.422,.324,.043,wood);
        board(u,.366,-.652,.34,.242,.019,oak);
        ball(brass,u+(n?-.133:.133),.378,-.628,.023,.023,.023,'metal',6);
      }
      for(let j=0;j<3;j++){
        const y=.584+.402*j;
        if(tea||j===0)for(let i=0;i<7+j;i++)volume(x-.374+i*.076,y,-.778,8*j+i+(side+1)*3);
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
    function print(x,y,z,w,h,src){
      if(typeof Image==='undefined')return;
      const img=new Image();
      const map=new T.Texture(img);map.colorSpace='srgb';map.anisotropy=4;
      const mat=new T.MeshBasicMaterial({map,toneMapped:false});
      const item=new T.Mesh(new T.PlaneGeometry(w,h),mat);
      item.position.set(x,y,z);item.name='留影 · 木框';item.visible=false;
      hRoot.add(item);
      img.onload=()=>{
        const ratio=img.naturalWidth/img.naturalHeight*h/w;
        map.repeat.set(Math.min(1,1/ratio),Math.min(1,ratio));
        map.offset.set((1-map.repeat.x)*.5,(1-map.repeat.y)*.5);
        map.needsUpdate=true;item.visible=true;
      };
      img.src=src;
      return item;
    }
    const hRoot=h;
    if(tea){
      photograph(0,1.392,-1.09,1.203,.699,'album/01/1.jpg');
      photograph(-1.24,1.938,-.846,.389,.215,'album/03/1.jpg');
      photograph(1.24,1.938,-.846,.389,.216,'album/08/1.jpg');
    }else{
      // Laurel wreath and a medal on the wall, with a long stepped plinth.
      board(0,1.395,-1.065,1.24,1.067,.068,wood);
      box(0x154459,0,1.395,-1.02,1.162,.989,.036,'cloth');
      for(const d of [-1,1])for(let i=0;i<9;i++){
        const a=.199+i*.228;
        box(gold,d*.409*sin(a),1.397-.395*cos(a),-.98,.064,.118,.028,'metal',0,0,d*(.47-a));
      }
      ring(gold,0,1.44,-.973,.189,.024,'metal','z');
      for(let i=0;i<5;i++){
        const tip=a=>[.167*sin(a),1.44+.167*cos(a),-.96];
        face(gold,[0,1.44,-.928],tip(i*tau/5),tip((i+2)*tau/5),null,'metal');
      }
    }
    // Tea table and an open album, or the gallery centrepiece, on the same polished runner.
    box(tea?0x975339:0x274e5a,0,.127,.097,2.54,.012,1.51,'cloth');
    for(const d of [-1,1]){
      for(const z of [-.584,.78])box(brass,d*.605,.136,z,1.214,.005,.022,'cloth');
      box(brass,d*1.193,.136,.095,.019,.005,1.392,'cloth');
      for(const z of [-.549,-.033])board(d*.613,.421,z,.077,.543,.074,walnut);
    }
    board(0,.695,-.292,1.407,.076,.666,oak);board(0,.613,-.292,1.338,.082,.589,walnut);
    box(tea?teal:0x173e42,.196,.739,-.292,.493,.011,.663,'cloth');
    box(tea?teal:0x173e42,.196,.643,.045,.493,.194,.01,'cloth');
    box(brass,.196,.577,.052,.478,.012,.01,'cloth');
    if(tea){
      for(const d of [-1,1]){
        const x=d*.966;
        for(const a of [-1,1])for(const b of [-1,1])board(x+a*.143,.312,-.252+b*.156,.04,.366,.048,wood);
        board(x,.505,-.252,.396,.058,.409,oak);
        box(0x397568,x,.56,-.252,.366,.06,.367,'cloth');
        for(const a of [-1,1])board(x+d*.174,.752,-.252+a*.154,.038,.51,.045,wood);
        board(x+d*.174,.973,-.252,.071,.102,.422,wood);
        for(let i=-1;i<=1;i++)board(x+d*.174,.764,-.252+i*.077,.032,.332,.025,oak);
        box(walnut,-.316+d*.115,.748,-.252,.234,.022,.318,'wood',0,0,d*.087);
        box(paper,-.316+d*.114,.77,-.252,.223,.031,.309,'paint',0,0,d*.087);
        const photo=print(-.316+d*.114,.79,-.289,.188,.17,d<0?'album/05/1.jpg':'album/07/1.jpg');
        if(photo)photo.rotation.set(-Math.PI/2,0,d*.087,'ZXY');
        for(let j=0;j<3;j++)box(wood,-.316+d*.114,.789,-.175+j*.022,.124+(j%3)*.015,.003,.004,'paint',0,0,d*.087);
      }
      const cx=.242,cz=-.361;
      ball(0x9ac1aa,cx,.845,cz,.133,.1,.121,'paint',22);
      ring(teal,cx,.761,cz,.069,.007,'paint','y',24);
      ring(brass,cx,.912,cz,.099,.005,'metal','y',24);
      for(const sx of [-1,1]){

        box(brass,.196+sx*.204,.746,-.291,.004,.003,.644,'cloth');
        box(brass,.196+sx*.21,.65,.052,.004,.171,.005,'cloth');
      }
      rod(teal,[cx,.927,cz],[cx,.951,cz],.087,.057);
      ball(brass,cx,.962,cz,.021,.022,.021,'metal');
      rod(0x91b6a4,[.316,.834,cz],[.454,.922,cz],.053,.024);
      ring(teal,.118,.864,cz,.069,.013,'paint','z',21);
      for(const x of [.11,.372]){
        rod(teal,[x,.745,-.109],[x,.75,-.109],.073,.074,'paint',20);
        rod(linen,[x,.751,-.109],[x,.824,-.109],.036,.054,'paint',20);
        rod(0x844123,[x,.824,-.109],[x,.828,-.109],.049,.049,'paint',20);
        ring(gold,x,.825,-.109,.054,.004,'metal','y',20);
      }
    }else {
      // The two display pieces match the star and ball in the full honour room.
      for(const d of [-1,1]){
        const x=d*.329,z=-.317;
        box(walnut,x,.779,z,.32,.064,.269,'wood');
        for(const [y,r,R,h,c] of [[.809,.153,.148,.028,brass],[.837,.139,.115,.04,dark],
             [.877,.116,.118,.019,gold],[.896,.089,.04,.095,brass],[.991,.04,.074,.047,gold]]){
          rod(c,[x,y,z],[x,y+h,z],r,R,'metal',22);
        }
        box(brass,x,.778,z+.138,.223,.039,.008,'metal');
        if(d===1){
          ball(0xc85323,x,1.169,z,.151,.151,.151,'paint',24);
          for(const axis of ['x','y','z'])ring(0x482a21,x,1.169,z,.152,.004,'paint',axis,28);
          for(const s of [-1,1])ring(0x492622,x+s*.106,1.169,z,.108,.004,'paint','x',24);
        }else{
          const p=(j,offset,r=.169)=>[x+(j%2?.46:1)*r*sin(tau*j/10),1.164+(j%2?.46:1)*r*cos(tau*j/10),z+offset];
          for(let j=0;j<10;j++){
            face(j%2?brass:gold,p(j,.019),p(j+1,.019),[x,1.164,z+.059],null,'metal');
            face(brass,p(j,.019),p(j,-.011),p(j+1,-.011),p(j+1,.019),'metal');
          }
          ring(gold,x,1.164,z,.183,.011,'metal','z',30);
        }
      }
    }
    // Trim at the edge of the linen runner. Keep the book and both awards readable.
    for(const side of [-1,1]){
      const x=.196+.185*side;
      for(let j=0;j<9;j++){
        const z=-.58+j*.067;
        box(brass,x,.747,z,.017,.003,.017,'cloth',0,.785,0);
      }
      for(let j=0;j<4;j++)box(brass,x,.609+j*.039,.052,.013,.013,.003,'cloth',0,0,.785);
    }
    function planter(x,y,z,s){
      const glaze=tea?0x407775:0xa2442b;
      rod(glaze,[x,y,z],[x,y+.14*s,z],.063*s,.092*s,'paint',16);
      ring(brass,x,y+.14*s,z,.093*s,.007*s,'metal','y',16);
      rod(dark,[x,y+.14*s,z],[x,y+.144*s,z],.086*s,.086*s,'stone');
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
    planter(tea?.57:-.591,.737,-.479,tea?.895:.85);
    for(const d of [-1,1]){
      planter(d*1.516,.519,.682,1.36);
      board(d*1.516,.494,.682,.398,.051,.392,oak);
      for(const u of [-1,1])for(const v of [-1,1])
        board(d*1.516+u*.154,.301,.682+v*.154,.038,.351,.038,walnut);
    }
    for(const x of [-.558,.558]){
      rod(walnut,[x,2.13,-.495],[x,1.878,-.495],.01,.01,'wood');
      rod(0xffd594,[x,1.771,-.495],[x,1.881,-.495],.117,.076,'glow',12);
      ring(brass,x,1.77,-.495,.118,.009,'metal','y',12);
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
  // Original jointed entrance, garden and observatory are separate Blender groups.
  const courtyard=[];
  model.traverse(o=>{
    if(/^(进山口|03_·_小院与木篱|远眺台)/.test(o.name)&&o.children.length)courtyard.push(o);
  });
  for(const group of courtyard){
    const {box,rod,ball,ring,finish}=kit(group,group.name+' · 五金与木作');
    const trim=(x,y,z,w,h,d,col=brass)=>box(col,x,y,z,w,h,d,'metal');
    if(group.name.startsWith('进山口')){
      for(const d of [-1,1]){
        const x=d*1.69;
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
        const {x,y,z}=table.position;
        ring(0x956336,x,y+.56,z,.46,.007,'metal','y',48);
        for(const d of [-1,1]){
          ring(0xba8b57,x+d*.317,y+.564,z+.115,.089,.009,'metal');
          rod(teal,[x+d*.851,y+.463,z],[x+d*.851,y+.487,z],.176,.17,'cloth',18);
        }
      }
    }else{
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
      const x=-.481,z=-.663;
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
