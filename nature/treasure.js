// Scene coordinates are in the mountain's world space. Story IDs follow the class selection sheet.
window.createMountainTreasure = function ({T,scene,camera,canvas,app,ground,look,maps,geology}) {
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
    [15,"东北坡",40.6,-14.33,1.68,-1],
    [16,"北面山谷",13.92,-38.42,2.53,-1],
    [17,"向阳坡",-7.05,17.3,-0.28,-1],
    [18,"林间空地",-31.08,-31.76,-1.55,-1],
    [19,"半山石阶",1.781,13.197,0.19,-1,30.098],
    [20,"西岭石径",-30.26,27.56,0.06,-1],
    [21,"东侧山脊",14.6,4.8,1,1],
    [22,"西北岩壁",-15.74,-11.76,-1.78,-1],
    [23,"回望谷底",14.25,-3.25,0.6,1],
    [24,"峰顶铭志石",-1.8,4.95,0.31,-1,50.5],
    [25,"高山看台",-11.8,-4.8,-1.35,-1],
    [26,"林间舞台",-19,32.6,0.41,-1],
    [27,"茶花坡",-19.6,20.8,0.55,-1],
    [28,"山道小亭",18.3,20.75,-0.6,1]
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
    ["聚光灯","先只做手，先不做脚","教室里还拿着台词纸，排练厅里有人喊「先只做手」。到了球馆，脚步也跟上了音乐。"],
    ["茶花","唐琬婷《茶花开了》","冬日晚会 · 唐琬婷独唱"],
    ["双话筒","李沁诺与张博文妈妈《Count on Me》","冬日晚会 · 李沁诺与张博文妈妈合唱"]
  ];
  const photos = new Set([7,9,10,13,14,25]);
  const winterFinds = new Set([27,28]);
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
  let active=-1, hintTimer, currentMedia, restore, albumTrigger;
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
  function openSeasonFind(id, trigger=document.activeElement){
    if(winterFinds.has(id))reveal(id,trigger);
  }
  function reveal(id, trigger){
    if(dialog.open||app.dataset.albumEnabled!=='true'||(!trigger&&!found.has(id)&&stops[active]?.[0]!==id))return;
    if(!window.peakPack.ready){window.peakPack.show();return;}
    stopMedia();
    saved.hidden=true;
    albumTrigger=trigger;
    const returnLabel=trigger?'回到冬日晚会':book.isOpen()?'回到彩蛋集':!scene&&winterFinds.has(id)?'回到彩蛋旁':'回到松鼠身边';
    dialog.querySelector('button').setAttribute('aria-label',returnLabel);
    hint.hidden=true;
    const [name,title,caption]=stories[id],photo=photos.has(id);
    q('findTitle').textContent=title;
    dialog.querySelector('small').textContent='山中彩蛋 '+pad(id)+'　·　'+name+(id===20?'　·　无声片段':'');
    dialog.querySelector('p').textContent=caption;
    const item=document.createElement(photo?'img':'video');
    currentMedia=item;
    item.setAttribute('aria-label',title);
    if(photo)item.alt=title;
    else {
      item.controls=true;item.playsInline=true;
      if(winterFinds.has(id))item.poster='album/finds/'+pad(id)+'-poster.jpg';
    }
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
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    stopMedia();
    albumTrigger?.focus({preventScroll:true});
    albumTrigger=null;
  });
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
    const stone=geology.finish(new T.MeshStandardMaterial({color:0x928b7f,roughness:.94}),'crag');
    function stump(root){
      // One sawn trunk under both landing points of the jumping squirrel.
      // Keep the interior of the cut level. Only the live edge rises above it.
      let seed=141;
      const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const surface=document.createElement('canvas');surface.width=surface.height=768;
      const c=surface.getContext('2d'),data=c.createImageData(768,768);
      for(let y=0;y<768;y++)for(let x=0;x<768;x++){
        const dx=x-351,dy=y-412,a=Math.atan2(dy,dx);
        const r=Math.hypot(dx,dy)*(1+.035*cos(a*5)+.011*cos(11*a)+.005*sin(17*a));
        const phase=r*.54+sin(r*.093)*1.05+1.11*cos(r*.11+a*3)+.24*random();
        const late=Math.pow(.5+.5*sin(phase),5),fine=sin(phase*3.99);
        const tint=164+52*random()-64*late+9*fine+9*sin(a*6+r*.056)
          -44*Math.exp(-r*.011)-Math.max(0,Math.hypot(x-384,y-384)-335)*1.45;
        const j=4*(y*768+x);
        data.data[j]=tint;data.data[j+1]=tint*.77;data.data[j+2]=tint*.54;data.data[j+3]=255;
      }
      c.putImageData(data,0,0);
      for(let j=0;j<22;j++){
        const a=2*PI*(j+random())/22,depth=92+random()**2*199;
        let x=384+cos(a)*390,y=384+sin(a)*390;
        for(let i=0;i<depth;i+=9){
          const u=x-10*cos(a)+random()*4-2,v=y-10*sin(a)+random()*4-2;
          c.beginPath();c.moveTo(x+1.3,y+1.2);c.lineTo(u+1.3,v+1.2);
          c.lineWidth=5*(1-i/depth);c.strokeStyle='#f6e5be';c.stroke();
          c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
          c.lineWidth=5.6*(1-i/depth);c.strokeStyle='#473426';c.stroke();
          x=u;y=v;
        }
      }
      const top=new T.CanvasTexture(surface);top.colorSpace='srgb';top.anisotropy=8;
      const bark=new T.MeshStandardMaterial({map:maps.bark,normalMap:maps.barkN,
        roughness:.97,side:T.DoubleSide,vertexColors:true});
      bark.normalScale.set(1.12,1.12);
      const cut=new T.MeshStandardMaterial({map:top,roughness:.91,bumpMap:top,bumpScale:.007,side:T.DoubleSide});
      const n=256,points=[],uv=[],indices=[],pigments=[],cap=[0,-.001,.04],capUv=[.5,.5],faces=[];
      const rim=[],grain=[];
      for(let i=0;i<=n;i++){
        const a=2*PI*i/n;
        rim.push(1+.039*sin(5*a)+.028*cos(7*a)+.018*sin(19*a)+.019*random());
        grain.push(random());
      }
      rim[n]=rim[0];grain[n]=grain[0];
      // Extra rows put bends and splits into the silhouette of the bark.
      const bands=[-2.65,-1.92,-1.62,-1.33,-1.12,-.902,-.731,-.576,-.429,-.304,-.185,-.086,-.024,.023,0];
      for(let k=0;k<bands.length;k++){
        const y=bands[k],base=Math.max(0,-y/2.65);
        for(let j=0;j<=n;j++){
          const a=2*PI*j/n,r=rim[j],height=Math.max(0,-y);
          const groove=sin(29*a+1.63*sin(7*a+height)+.89*sin(5*height+13*a)+.36*cos(18*a+9*height));
          const flake=.5+.5*sin(64*a+1.42*sin(19*a-2.3*height)+2.1*grain[j]+sin(height*3.2+7*a));
          const split=Math.pow(Math.max(0,groove),7)*(.68+.32*sin(4*a+10*y));
          const lift=(.024*flake-.039*split+.022*(grain[j]-.5));
          const factor=k===14 ? .932 : k===13 ? .984 : 1+.27*base**1.59;
          const spur=.126*base**1.33*sin(a*8+1.8);
          const radius=(factor+spur)*r+lift;
          const bend=a+.013*sin(4*a+1.6*height)+.008*sin(6*height+8*a);
          const x=cos(bend)*radius*1.314,z=.04+sin(bend)*(radius-.186*base)*.708;
          const h=k===14?0:y+(k>10 ? .017 : .04)*cos(a*19+.31*k)+.014*(grain[j]-.5);
          points.push(x,h,z);uv.push(j/n*5+.0037*sin(y*6+8*a),1+y*.79);
          const patina=.148*sin(15*a)-.077*cos(a*17-k*.11)+.116*grain[j];
          const shade=(k===0 ? .42 : k===13 ? 1.09 : k===14 ? .36 : .75)
            *Math.max(.17,.857+patina+.29*flake-.612*split);
          // Moisture follows the rising inside edge of the stair.
          const low=height-1.52+.44*cos(a)+.15*sin(9*a);
          const moss=Math.max(0,Math.min(1,low*1.47+.36*flake+.25*sin(34*a)));
          pigments.push(shade*(.828-.38*moss),shade*(1.057+.256*moss),shade*(1.214-.57*moss));
          if(j>0&&k>0){
            const i=k*(n+1)+j,p=i-n-1;
            indices.push(p-1,i-1,i,p-1,i,p);
          }
          if(k===14){
            cap.push(x,h,z);capUv.push(.5+.455*r*cos(a),.5-.455*r*sin(a));
            if(j)faces.push(0,j+1,j);
          }
        }
      }
      // Overlapping papery scales lift from individual bark panels. Their
      // feet share the exact vertices of the unwrapped trunk, including cuts.
      for(let i=0;i<460;i++){
        const j=Math.floor(random()*(n-4)),k=2+Math.floor(10*random());
        const w=random()>.72 ? 2 : 1;
        const row=3*(n+1);
        const a=2*PI*(j+.5*w)/n;
        const first=points.length/3;
        const size=.005+.011*random(),tone=.39+.52*random();
        const amber=random()>.47;
        for(const [u,v,h,s] of [[.5,.71,1,1.2],[.16,.05,-.26,.44],[.02,.676,.45,.7],
            [.172,.941,.88,1.42],[.678,.986,.9,1.47],[.99,.755,.59,1],[.84,.234,-.23,.58]]){
          const x=.5+(u-.5)*(.8+.22*random()),y=v*(.68+.32*random());
          const col=j+x*w,q=k*row+3*Math.floor(col),along=col-Math.floor(col);
          const middle=q+(along>y?3:row),end=q+3+row;
          const pos=l=>points[q+l]*(1-Math.max(along,y))+points[middle+l]*Math.abs(along-y)+points[end+l]*Math.min(along,y);
          points.push(pos(0)+cos(a)*size*h,pos(1),pos(2)+sin(a)*size*h);
          uv.push(col*5/n,1+pos(1)*.79);
          const t=tone*s;
          pigments.push(t*(amber?1.19:.87),t*1.05,t*(amber ? .927 : 1.36));
        }
        for(let l=0;l<6;l++)indices.push(first,first+l+1,first+(l+1)%6+1);
      }
      function add(name,vertices,tex,triangles,material,colors){
        const geo=new T.BufferGeometry();
        const attr=(a,n)=>new T.BufferAttribute(Float32Array.from(a),n);
        geo.setAttribute('position',attr(vertices,3));geo.setAttribute('uv',attr(tex,2));
        if(colors)geo.setAttribute('color',attr(colors,3));
        geo.setIndex(triangles);geo.computeVertexNormals();
        const part=new T.Mesh(geo,material);part.name=name;
        part.receiveShadow=part.castShadow=true;root.add(part);
      }
      add('松木 · 裂皮与根张',points,uv,indices,bark,pigments);
      add('半山 · 松木年轮',cap,capUv,faces,cut);
    }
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
    // Extend a narrow granite shelf into the wall on steep or broken slopes.
    // Its top sits above both landings, the base recedes under the upper lip.
    const shelves={
      4:{rise:.44,offset:.58}, 15:{rise:.45,offset:.58},
      17:{}, 22:{}, 25:{rise:.476,lift:.48}
    };
    function shelf(root,id,x,y){
      const geo=outcrop(id+27),pos=geo.getAttribute('position');
      for(let i=0;i<pos.count;i++){
        const t=Math.min(1,-pos.getY(i)/1.16);
        pos.setXYZ(i,pos.getX(i)*(1.56-.81*t),pos.getY(i)*1.03,pos.getZ(i)*(.96-t*.32)-t*.37);
      }
      geo.computeVertexNormals();
      const ledge=new T.Mesh(geo,stone);
      ledge.position.set(x,y,front);ledge.receiveShadow=true;root.add(ledge);
    }
    stops.forEach(([id,name,x,z,yaw,side,fixedY],index)=>{
      const root=new T.Group(); root.name='松鼠 · '+name;
      // The inscription stone at the summit is higher than the terrain grid.
      const y=fixedY??ground(x,z);
      const height=(u,v)=>fixedY===undefined?ground(x+cos(yaw)*u+sin(yaw)*v,z-sin(yaw)*u+cos(yaw)*v)-y:0;
      root.position.set(x,y,z);root.rotation.y=yaw;
      // A close view of the trunk can exclude the glint above the squirrel.
      // Keep the wood rooted, with the same pick area while the story is in view.
      const targets=[root];
      if(id===19){
        const timber=new T.Group();
        timber.name='半山石阶 · 松桩';
        timber.position.copy(root.position);timber.rotation.y=yaw;
        stump(timber);scene.add(timber);targets.push(timber);
      }
      const item=makeItem(id),u=side*(.68+.055*(id%3));
      const footing=shelves[id];
      const base=height(u,0)+(fixedY===undefined ? (footing?.rise??.15) : 0);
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
      const start=-(footing?.offset??.71)*side-.33,end=start+.66;
      let leftY=height(start,front),rightY=height(end,front);
      if(footing){
        leftY=rightY=Math.max(leftY,rightY)+(footing.lift??.082);
        shelf(root,id,start+.33,leftY);
      }
      const focus=y+(.5*leftY+.5*rightY+base)/2+.47;
      root.visible=false;scene.add(root);
      const glow=new T.Mesh(shadowGeo,glowMat);
      glow.position.set(x,y+Math.max(leftY,rightY,base)+1.24,z);
      glow.visible=false;scene.add(glow);
      groups.push({id,glow,root,targets,item,pet,shadow,start,leftY,rightY,focus,phase:index*1.73});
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
  // Yaw offsets turn the camera only. Keep the jump, the prop, its shadow
  // and the saved story index in their original local coordinate system.
  // The final flag asks the forest to part only along a congested sightline.
  const clearings={
    2:[0,0.41,6.35,true],
    4:[0.876,0.324,9.214,false],
    5:[-0.14,0.41,10.8,true],
    7:[0,0.34,14,true],
    8:[0.15,0.38,11.762,true],
    10:[0,0.34,14,true],
    11:[-0.21,0.384,11.481,true],
    13:[0,0.43,9.35,true],
    14:[0.26,0.33,8.7,true],
    15:[-0.581,0.287,12.66,false],
    16:[0.1,0.381,11.28,true],
    17:[0,0.38,12.65,true],
    18:[-0.14,0.428,8.5,true],
    20:[0.049,0.32,11.44,true],
    21:[0,0.381,10.3,true],
    25:[0.083,0.424,10.16,false],
    26:[-0.22,0.283,8.62,true],
    27:[0,0.35,10,true],
    28:[0,0.35,10,true]
  };
  function approach(i){
    if(active>=0||!stops[i])return;
    active=i;app.dataset.hunting='true';
    back.hidden=!scene;target.hidden=true;
    updateTarget();
    if(scene){
      const [,,x,z,yaw]=stops[i],g=groups[i];
      const [turn,pitch,reach,clearing]=clearings[g.id]||[0,.34,17,false];
      const span=clearings[g.id]?2.84:3.16;
      g.pivot={x,y:g.focus,z,span,frame:4.6*Math.max(span,3.55/camera.aspect),reach,trail:true,clearing};
      restore=look(g.pivot,yaw+turn,pitch);
    }else showStill();
    const [id]=stops[i];
    say(!scene&&winterFinds.has(id)?'点'+stories[id][0]+'，打开一段回忆':'点松鼠身边的物件，打开一段回忆');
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
    // The world map temporarily covers the same view. Only a new destination
    // ends the approach and releases the saved return camera.
    if(active>=0&&pivot!==groups[active].pivot)leave();
    if(active>=0&&back.hidden!==map)back.hidden=map;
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
    if(map){
      target.hidden=hint.hidden=true;spot=null;
      return;
    }
    if(active<0){
      // Keep the detailed fur and limb animations for the two nearest views.
      visible.sort((a,b)=>a.score-b.score);
      for(let i=0;i<Math.min(2,visible.length);i++){
        const g=visible[i];
        if(g.span<42){g.pet.detail(g.span<10);g.root.visible=true;move(g,time);}
      }
      return;
    }
    const g=groups[active];g.pet.detail(true);g.root.visible=true;move(g,time);
    g.pivot.frame=4.6*Math.max(g.pivot.span,3.55/camera.aspect);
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
        const h=ray.intersectObjects(g.targets,true).find(h=>h.object.material?.depthWrite!==false);
        if(h&&h.distance<distance){chosen=g;distance=h.distance;}
      }
      if(!chosen)return false;
      approach(groups.indexOf(chosen));return true;
    }
    // A tap near a thin handle still counts. Drags stay with the mountain.
    const g=groups[active];
    if(nearby(x,y)&&spot.dist<limit+.60){reveal(g.id);return true;}
    const h=ray.intersectObjects(g.targets,true).find(h=>h.object.material?.depthWrite!==false);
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
    const [id,name]=stops[active];
    const img=still.querySelector('div img'),haze=still.querySelector('.haze');
    const winter=winterFinds.has(id);
    still.classList.toggle('winterClearing',winter);
    if(winter){
      img.alt=name;
      img.src=haze.src='nature/still.webp';
      target.innerHTML=window.drawFindIcon(id);
      target.style.left='50%';target.style.top='50%';target.style.width='clamp(64px,22vmin,130px)';
      target.hidden=false;
      return;
    }
    target.replaceChildren();
    if(!window.peakClearings)return;
    const [[cx,cy,size],picture]=window.peakClearings[id-1];
    img.alt=name+'的松鼠和'+stories[id][0]; img.src='data:image/webp;base64,'+picture;
    haze.src=img.src;
    target.style.left=cx/1120*100+'%';target.style.top=cy/700*100+'%';
    target.style.width=size/1120*100+'%';target.hidden=false;
  }
  return {frame,pick,openSeasonFind,isOpen:()=>dialog.open||book.isOpen()};
};
