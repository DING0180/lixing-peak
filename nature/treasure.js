// Scene coordinates are in the mountain's world space. Story IDs follow the class selection sheet.
window.createMountainTreasure = function ({T,scene,camera,canvas,app,ground,look,maps}) {
  // [story, landmark, x, z, yaw, side, optional fixed ground height]
  const stops = [
    [1,"山前小径",0.4,48.8,0.46,-1],
    [2,"松林深处",-52.25,30.55,-0.51,1],
    [3,"崖边草坡",14.35,41.65,-1.04,-1],
    [4,"石栏外",38.9,24.4,0.79,1],
    [5,"山道转角",37.5,-0.4,1.72,1],
    [6,"北坡石隙",4.25,-28.55,1.8,-1],
    [7,"后山小径",-22.3,-10.7,-2.82,-1],
    [8,"西侧山坳",-25.15,8.15,-1.19,1],
    [9,"落叶坡",-8.9,43.36,-0.5,-1],
    [10,"山门东边",6.3,29.08,-0.3,-1],
    [11,"石林小径",23.28,35.32,-0.16,-1],
    [12,"临溪石岸",41.92,8.26,1.12,-1],
    [13,"山麓草地",-5.1,38.42,0.32,-1],
    [14,"西岭松下",-37.64,16.68,-1.32,-1],
    [15,"东北坡",40.62,-15.38,1.68,-1],
    [16,"北面山谷",13.92,-38.42,2.53,-1],
    [17,"向阳坡",-7.05,17.3,-0.28,-1],
    [18,"林间空地",-31.08,-31.76,-1.55,-1],
    [19,"半山石阶",1.8,13.05,0.19,-1],
    [20,"西岭石径",-30.26,27.56,0.06,-1],
    [21,"东侧山脊",14.6,4.8,1,1],
    [22,"西北岩壁",-15.74,-11.76,-1.78,-1],
    [23,"回望谷底",14.25,-3.25,0.6,1],
    [24,"峰顶铭志石",-1.8,4.95,0.31,-1,50.5],
    [25,"高山看台",-11.8,-4.8,-1.35,-1],
    [26,"林间舞台",-19,32.6,0.41,-1]
  ];
  const stories = [
    null,
    ["小马达","课间，马达转起来了","课桌上散着电池和导线。小马达一转，旁边的同学凑了过来。听听看，有人想起了哪部动画片？"],
    ["书本","三人行，说的是我的朋友","念完「三人行，必有我师焉」，她放下书，开始讲那两位会耐心给她讲题的朋友。"],
    ["柠檬","从防蚊讲座到柠檬实验","第六周，研究表上写着「什么会吸引蚊子？」十周后，实验桌上多了一颗柠檬。旁边有人小声提醒「小心手啊」。"],
    ["话筒","说完了，先别关机","英语展示结束，镜头还在拍。留心最后几秒，最暖心的一句从画面外传来。"],
    ["积木","轮到同学当老师","「老师，你填对了没有啊？」台上一回头就笑了。后来，又有同学举着笔，讲起了小方块。"],
    ["电路板","手心里的一块电路板","一块电路板刚托到掌心，旁边的人就凑近了。换作你，会先问什么？"],
    ["调色盘","把课桌变成小画廊","这幅画上还留着纸折过的痕迹，举起画的人也进了画框。"],
    ["帐篷","嘉年华里的小讲解员","墙上的人物是怎样拼成的？跟着小讲解员的手势，看看几幅画在哪里接到了一起。"],
    ["扫帚","谁收拾了这间教室","白板上还留着字，柜门也开着。顺着桌椅间的小路，找找谁还在忙。"],
    ["行李箱","又一次带上行李箱","报到时，行李箱跟着大家进了宿舍。去金佛山那天，箱子又在校门口排成一排。"],
    ["金币","第二遍收费","镜头外请他再做一遍，他先说「不行」。再听两秒，价钱就谈起来了。"],
    ["小鼓","再看一遍，这次看左边","老师还低头看着纸。左边两位同学招招手，啪地击了个掌，手却没松开。"],
    ["相框","合影拍完以后","四个脑袋凑到长长的集体照前，几根手指指向同一小块地方。右边的同学已经笑了。"],
    ["信封","什么会让小组落后？","找找第二题的手写答案。三个英文单词，后面还跟着一个感叹号。"],
    ["水瓶","我也要玩！","瓶子刚落地，一圈人就伸手指着笑。这边一句「我也要玩」，那边又有人接上了。"],
    ["相机","你好，你好，你好","听到「看镜头」时，别只盯着正中间。下边还会钻出一个脑袋，连说好几声「你好」。"],
    ["量角器","一百五十度……哦，不对！","答案刚说出口，说话的人就自己改了口。听听后面那一声「哇，我对了！」"],
    ["圆靶","猜猜这是哪门课","瞄准，出手，镜头追到了墙上的圆靶。这段小比赛，竟然藏在政治课的记录里。"],
    ["枕头","枕头朝镜头飞来了","红橙两队还在忙着捡枕头，一个浅蓝色的枕头突然飞过镜头。你看清它从哪边来了吗？"],
    ["眼镜","丁老师的动作，谁最熟","一只手叉腰，另一只手往前一指。只看这两个动作，你能认出他学的是谁吗？"],
    ["音符","准备，开始！","窗边的同学站了起来。听见口令，他停了一下才跟着音乐拍起手来，周围的人也笑了。"],
    ["蓝水杯","走廊里的两件事","左边，两个人边走边看同一张卷子。右边，有人把蓝水杯扛在肩头，还朝镜头笑了一下。"],
    ["黄葛树","那棵树，后来修好了","树叶是一张张写了字的便利贴。听听讲解的同学怎么把断过的树枝接回去。"],
    ["小山峰","我们班的山从哪儿来","先是班徽里的一座山，后来大家真的爬上了金佛山。再看这枚班徽，你会想起哪一段路？"],
    ["篮球","28 号，场内场外","球场上，大家的目光追着篮球跑。到了场边，看看谁从旁边抱住了 28 号。"],
    ["聚光灯","先只做手，先不做脚","教室里还拿着台词纸，排练厅里有人喊「先只做手」。到了球馆，脚步也跟上了音乐。"]
  ];
  const photos = new Set([7,9,10,13,14,25]);
  const pad = id=>String(id).padStart(2,'0');
  const q = id=>document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const key='lixing.qicheng.finds.v1';
  let found=new Set();
  try {
    found=new Set(JSON.parse(localStorage.getItem(key)||'[]').filter(id=>Number.isInteger(id)&&stories[id]));
  } catch {}
  const acorn='<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(25 12 12)"><path d="M5 11c1 8 4 8 7 11 3-3 6-3 7-11M4 10c-1-5 17-6 16 0zM12 6q-1-4 3-5"/><path d="M8 13q0 2 2 3"/></g></svg>';
  q('openAlbum').insertAdjacentHTML('afterend',`
    <button class="glass" id="findSquirrel" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="findBook">${acorn}彩蛋集<small></small></button>`);
  app.insertAdjacentHTML('beforeend',`
    <button id="returnToTrail" type="button" class="glass" hidden><svg viewBox="0 0 24 24"><path d="M20 18v-4q0-5-5-5H4m5-5L4 9l5 5"/></svg>返回原处</button>
    <div id="nutHint" role="status" hidden></div>
    <dialog id="findStory" aria-labelledby="findTitle">
      <header><div><small></small><h2 id="findTitle"></h2></div>
        <button type="button" aria-label="回到松鼠身边" autofocus><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
      </header>
      <figure></figure><p></p><output class="saved" aria-live="polite" hidden></output>
    </dialog>`);
  const entry=q('findSquirrel'), back=q('returnToTrail'), hint=q('nutHint'), dialog=q('findStory');
  const figure=dialog.querySelector('figure'), saved=dialog.querySelector('.saved');
  const plan=scene?null:window.createFindMap({app,stops,found,visit:approach});
  const book=window.createFindBook({app,entry,stories,found,still:!scene,replay:reveal,
    explore(){
      if(active>=0)backToMap();
      if(plan)plan.open();
      else if(found.size<stops.length)say('放大山景，转一转，找找金色微光');
    }
  });
  const target=document.createElement('button');
  target.className='findTarget';target.hidden=true;target.type='button';app.append(target);
  target.onclick=()=>{ if(active>=0) reveal(stops[active][0]); };
  let active=-1, hintTimer, currentMedia, restore;
  function updateTarget(){
    if(active<0)return;
    const [id]=stops[active];
    target.setAttribute('aria-label',stories[id][0]+(found.has(id)?'，已发现':'，打开彩蛋'));
    target.classList.toggle('collected',found.has(id));
  }
  function say(text){
    clearTimeout(hintTimer);
    hint.textContent=text; hint.hidden=false;
    hintTimer=setTimeout(()=>hint.hidden=true,4400);
  }
  function reveal(id){
    if(dialog.open||app.dataset.albumEnabled!=='true'||(!found.has(id)&&stops[active]?.[0]!==id))return;
    stopMedia();
    saved.hidden=true;
    dialog.querySelector('button').setAttribute('aria-label',book.isOpen()?'回到彩蛋集':'回到松鼠身边');
    hint.hidden=true;
    const [name,title,caption]=stories[id],photo=photos.has(id);
    q('findTitle').textContent=title;
    dialog.querySelector('small').textContent='山中彩蛋 '+pad(id)+'　·　'+name+(id===20?'　·　无声片段':'');
    dialog.querySelector('p').textContent=caption;
    const item=document.createElement(photo?'img':'video');
    currentMedia=item;
    item.setAttribute('aria-label',title);
    if(photo)item.alt=title;
    else {item.controls=true;item.playsInline=true;}
    item.dataset.story=id;
    item.addEventListener(photo?'load':'loadeddata',()=>{
      if(item===currentMedia)collect(id);
    },{once:true});
    item.onerror=()=>{
      if(item!==currentMedia)return;
      figure.textContent=location.protocol==='file:'?'暂时无法打开，请检查相册文件是否齐全。':'暂时无法打开，请确认山峰预览正在运行后再试。';
    };
    figure.replaceChildren(item);
    dialog.showModal();
    item.src='album/finds/'+pad(id)+(photo?'.jpg':'.mp4');
    if(!photo)item.play().catch(()=>{}); // native controls remain if autoplay is disabled
  }
  function collect(id){
    if(found.has(id))return;
    found.add(id);
    try { localStorage.setItem(key,JSON.stringify([...found])); } catch {}
    book.render();
    updateTarget();
    saved.hidden=false;
    saved.textContent=found.size===stops.length?'恭喜！山中的 '+stops.length+' 枚彩蛋全部集齐了！':
      '✓ 已收入彩蛋集　'+found.size+' / '+stops.length;
  }
  function stopMedia(){
    const media=currentMedia; currentMedia=null;
    // Decoding can complete a frame before the browser delivers the load event.
    if(media&&(media.naturalWidth>0||media.readyState>=2))collect(+media.dataset.story);
    if(media?.pause){media.pause();media.removeAttribute('src');media.load();}
    figure.replaceChildren();
  }
  function dismiss(){
    stopMedia();dialog.close();
  }
  dialog.querySelector('button').onclick=dismiss;
  dialog.addEventListener('cancel',stopMedia);
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect();
    if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dismiss();
  });
  dialog.addEventListener('close',()=>{if(!dialog.open)stopMedia();});
  const groups=[];
  const front=.12;
  const {cos,sin,PI}=Math;
  function build(){
    const makeSquirrel=window.createRedSquirrel(T),makeItem=window.createKeepsakes(T);
    // Small depth-tested glints are cheap enough for the distance view.
    const spark=document.createElement('canvas');spark.width=spark.height=96;
    const brush=spark.getContext('2d');
    const halo=brush.createRadialGradient(48,48,0,48,48,48);
    halo.addColorStop(0,'#fff9cb');halo.addColorStop(.24,'#ffbb2de0');
    halo.addColorStop(.65,'#ffae123d');halo.addColorStop(1,'#ffb41500');
    brush.fillStyle=halo;brush.fillRect(0,0,96,96);
    brush.beginPath();brush.moveTo(48,5);
    brush.quadraticCurveTo(51,45,82,48);brush.quadraticCurveTo(51,51,48,91);
    brush.quadraticCurveTo(45,51,14,48);brush.quadraticCurveTo(45,45,48,5);
    brush.lineWidth=3;brush.strokeStyle='#ed982a';brush.stroke();brush.fillStyle='#fffde6';brush.fill();
    const glowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(spark),transparent:true,depthWrite:false,toneMapped:false,fog:false});
    const shadeMap=document.createElement('canvas');shadeMap.width=shadeMap.height=96;
    const ctx=shadeMap.getContext('2d'),fade=ctx.createRadialGradient(48,48,4,48,48,48);
    fade.addColorStop(0,'rgba(33,19,9,.88)');fade.addColorStop(1,'rgba(33,19,9,0)');
    ctx.fillStyle=fade;ctx.fillRect(0,0,96,96);
    const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeMap),transparent:true,depthWrite:false});
    const shadowGeo=new T.PlaneGeometry(1,1);
    const stone=new T.MeshStandardMaterial({map:maps.rock,color:0x9bb7cf,flatShading:true,roughness:1});
    // A small, level crown. Uneven lower rings extend into the steep slopes.
    function outcrop(id){
      const n=12,geo=new T.BufferGeometry(),points=[0,0,0],uv=[.5,.5],faces=[];
      for(const [ring,r] of [.40,.51,.64,.70,.78].entries()){
        for(let j=0;j<n;j++){
          const a=j*2*PI/n,b=a+id*3.31;
          const radius=r*(1+.11*cos(3*b)+.09*sin(5*b+ring*.58));
          const dy=[0,-.095,-.32,-.79,-1.83][ring]*(1+.25*sin(4*b+ring));
          const x=radius*cos(a),z=radius*sin(a);
          points.push(x,dy,z);uv.push(.5+x*(.68-.25*dy),.5+z*(.68-.25*dy));
          const k=1+ring*n+j,l=1+ring*n+(j+1)%n;
          if(!ring)faces.push(0,l,k);
          else faces.push(k-n,l-n,k,l-n,l,k);
        }
      }
      geo.setAttribute('position',new T.BufferAttribute(new Float32Array(points),3));
      geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2));
      geo.setIndex(faces);geo.computeVertexNormals();
      return geo;
    }
    const shade=(parent,x,y,z)=>{
      const obj=new T.Mesh(shadowGeo,shadowMat);
      obj.rotation.x=-PI/2;obj.scale.set(1,.66,1);obj.position.set(x,y,z);
      parent.add(obj); return obj;
    };
    stops.forEach(([id,name,x,z,yaw,side,fixedY],index)=>{
      const root=new T.Group(); root.name='松鼠 · '+name;
      // The inscription stone at the summit is higher than the terrain grid.
      const y=fixedY??ground(x,z);
      const height=(u,v)=>fixedY===undefined?ground(x+cos(yaw)*u+sin(yaw)*v,z-sin(yaw)*u+cos(yaw)*v)-y:0;
      root.position.set(x,y,z);root.rotation.y=yaw;
      const item=makeItem(id),u=side*(.68+.055*(id%3));
      const base=height(u,0)+(fixedY===undefined ? .15 : 0);
      if(fixedY===undefined){
        const rock=new T.Mesh(outcrop(id),stone);
        rock.position.set(u,base,0);rock.rotation.y=id*2.4;rock.receiveShadow=true;
        root.add(rock);
      }
      shade(root,u,base+.008,0);
      item.root.position.set(u,base+.01,0);item.root.scale.setScalar(.84);
      root.add(item.root);
      const pet=makeSquirrel(index%6);
      pet.root.scale.setScalar(.76);root.add(pet.root);
      const shadow=shade(root,0,0,front);
      const start=-.71*side-.33,end=start+.66;
      const leftY=height(start,front),rightY=height(end,front);
      const focus=y+(.5*leftY+.5*rightY+base)/2+.47;
      root.visible=false;scene.add(root);
      const glow=new T.Mesh(shadowGeo,glowMat);
      glow.position.set(x,y+Math.max(leftY,rightY,base)+1.24,z);
      glow.visible=false;scene.add(glow);
      groups.push({id,glow,root,item,pet,shadow,start,leftY,rightY,focus,phase:index*1.73});
    });
  }
  // Two landings, with a short anticipation and a longer pause at each end.
  function move(g,t){
    const {pet,shadow,leftY,rightY}=g;
    const phase=reduced.matches?(g.start>0?4:1):(t+g.phase)%5.8;
    const back=phase>=2.9, local=phase%2.9;
    const clamp=u=>Math.max(0,Math.min(1,u));
    const p=clamp((local-.23)/.45),arc=4*p*(1-p);
    const crouch=Math.max(0,1-Math.abs(local-.18)*6,1-Math.abs(local-.72)*8);
    const fraction=back?1-p:p;
    const x=g.start+.66*fraction,y=leftY*(1-fraction)+rightY*fraction;
    const turn=clamp((local-2.34)/.51);
    // Mirror the glance as the body turns so both landings face the visitor.
    const look=(back?-1:1)*(1-2*turn*turn*(3-2*turn));
    const angle=-PI*.5+(PI*.5-.67)*look;
    pet.root.rotation.y=angle;pet.root.position.set(x,y+.37*arc+.015,front);
    pet.pose(t,arc,crouch,look,reduced.matches);
    shadow.position.set(x,y+.022,front);shadow.scale.set(.81-.29*arc,.45-.16*arc,1);
    g.item.update(t);
  }
  if(scene)build();
  // Only a hit in the landscape (or a nearby glint on the fallback map)
  // may approach a clearing. Opening the collection never moves the camera.
  function approach(i){
    if(active>=0||!stops[i])return;
    active=i;app.dataset.hunting='true';
    back.hidden=!scene;target.hidden=true;
    updateTarget();
    if(scene){
      const [,,x,z,yaw]=stops[i],g=groups[i];
      g.pivot={x,y:g.focus,z,frame:4.6*Math.max(3.16,3.55/camera.aspect),reach:17,trail:true};
      restore=look(g.pivot,yaw,.34);
    }else showStill();
    say('点松鼠身边的物件，打开一段回忆');
  }
  function leave(){
    active=-1;delete app.dataset.hunting;
    if(still)still.hidden=true;
    canvas.classList.remove('overFind');
    back.hidden=hint.hidden=target.hidden=true;
    restore=null;spot=null;
  }
  function backToMap(){
    restore?.();
    leave();
    if(plan){plan.refresh();q('findMap').querySelector('.fmField').focus();}
    else canvas.focus({preventScroll:true});
  }
  back.onclick=backToMap;
  book.render();
  let time=0,spot=null;
  const point=new T.Vector3(), visible=[];
  function nearby(x,y){
    return active>=0&&!target.hidden&&spot&&Math.hypot(x-spot.cx,y-spot.cy)<spot.size*.52;
  }
  function glintAt(x,y,limit=Infinity){
    let nearest=null,best=Infinity;
    for(const g of visible){
      if(!g.glow.visible||g.dist>limit+.15)continue;
      const delta=Math.hypot(x-g.cx,y-g.cy);
      if(delta<best&&delta<Math.max(21,g.size*.53)){nearest=g;best=delta;}
    }
    return nearest;
  }
  canvas.addEventListener('pointermove',e=>{
    if(!e.buttons)canvas.classList.toggle('overFind',!!(nearby(e.clientX,e.clientY)||glintAt(e.clientX,e.clientY)));
  });
  function frame(dt,pivot,flying,map){
    if(active>=0&&(map||pivot!==groups[active].pivot))leave();
    if(!reduced.matches)time+=dt;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const focal=h/(2*Math.tan(camera.fov*PI/360));
    visible.length=0;
    for(const g of groups){
      g.root.visible=g.glow.visible=false;
      if(map||active>=0||flying)continue;
      point.copy(g.glow.position).applyMatrix4(camera.matrixWorldInverse);
      const depth=-point.z,span=h*depth/focal;
      // Measure the part of the hillside in view, independent of pixel density.
      if(depth<.3||depth>103||span>77)continue;
      point.applyMatrix4(camera.projectionMatrix);
      if(Math.abs(point.x)>1.03||Math.abs(point.y)>1.03||Math.abs(point.z)>1)continue;
      visible.push(g);
      g.cx=(point.x+1)*w/2;g.cy=(1-point.y)*h/2;
      g.dist=g.glow.position.distanceTo(camera.position);
      g.span=span;
      g.score=span+Math.hypot(point.x,point.y)*8;
      if(found.has(g.id))continue;
      g.size=(26+10*Math.max(0,1-span/65))*(reduced.matches?1:1+.17*sin(3*time+g.phase));
      g.glow.scale.setScalar(g.size*depth/focal);
      g.glow.quaternion.copy(camera.quaternion);
      g.glow.visible=true;
    }
    if(active<0){
      // Keep the detailed fur and limb animations for the two nearest views.
      visible.sort((a,b)=>a.score-b.score);
      for(let i=0;i<Math.min(2,visible.length);i++){
        const g=visible[i];
        if(g.span<42){g.root.visible=true;move(g,time);}
      }
      return;
    }
    const g=groups[active];g.root.visible=true;move(g,time);
    g.pivot.frame=4.6*Math.max(3.16,3.55/camera.aspect);
    point.copy(g.item.root.position);point.y+=.36;
    g.root.localToWorld(point);
    const dist=point.distanceTo(camera.position);
    point.project(camera);
    target.hidden=flying||point.z>1||point.z< -1||Math.abs(point.x)>1||Math.abs(point.y)>1;
    if(target.hidden)return;
    const cx=(point.x+1)*w/2,cy=(1-point.y)*h/2;
    const size=Math.max(44,.87*focal/dist);
    spot={cx,cy,size,dist};target.style.left=cx+'px';target.style.top=cy+'px';target.style.width=size+'px';
  }
  function pick(x,y,ray,hit){
    const limit=hit?.distance??Infinity;
    if(active<0){
      const glint=glintAt(x,y,limit);
      if(glint){approach(groups.indexOf(glint));return true;}
      let chosen=null,distance=limit+.03;
      for(const g of visible){
        if(!g.root.visible)continue;
        const h=ray.intersectObject(g.root,true).find(h=>h.object.material?.depthWrite!==false);
        if(h&&h.distance<distance){chosen=g;distance=h.distance;}
      }
      if(!chosen)return false;
      approach(groups.indexOf(chosen));return true;
    }
    // A tap near a thin handle still counts. Drags stay with the mountain.
    const g=groups[active];
    if(nearby(x,y)&&spot.dist<limit+.60){reveal(g.id);return true;}
    const h=ray.intersectObject(g.root,true).find(h=>h.object.material?.depthWrite!==false);
    if(!h||h.distance>limit+.03||target.hidden)return false;
    for(let node=h.object;node;node=node.parent){
      if(node===g.item.root){reveal(g.id);return true;}
    }
    g.phase=-time;
    say('找找松鼠旁边的'+stories[g.id][0]);
    return true;
  }
  // In browsers without WebGL2, provide one actual render of each clearing.
  // The hit area scales with the photographed view, including on tall screens.
  let still;
  function showStill(){
    if(!still){
      still=document.createElement('section');still.id='woodStill';
      still.innerHTML='<img class="haze" alt=""><div><img alt=""></div><button type="button" class="glass">回到全景</button>';
      app.append(still);still.querySelector('div').append(target);
      still.lastElementChild.textContent='返回探索图';still.lastElementChild.onclick=backToMap;
      const script=document.createElement('script');
      script.src='nature/clearings.js?v=2';
      script.onload=()=>{if(active>=0)showStill();};
      script.onerror=()=>say('无法载入山间近景，请检查离线文件。');
      document.head.append(script);
    }
    still.hidden=false;
    if(!window.peakClearings)return;
    const [id,name]=stops[active];
    const [[cx,cy,size],picture]=window.peakClearings[id-1];
    const img=still.querySelector('div img');
    img.alt=name+'的松鼠和'+stories[id][0]; img.src='data:image/webp;base64,'+picture;
    still.querySelector('.haze').src=img.src;
    target.style.left=cx/1120*100+'%';target.style.top=cy/700*100+'%';
    target.style.width=size/1120*100+'%';target.hidden=false;
  }
  return {frame,pick,isOpen:()=>dialog.open||book.isOpen()};
};
