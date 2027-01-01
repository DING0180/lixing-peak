window.createPeakTrail = function ({app, canvas, camera, modelData, fly, pause, album, hall, Vector3}) {
  if (app.dataset.albumEnabled !== 'true') return;
  const trail = window.peakTrailStories;
  const allPhotos = window.peakWeeks.map(([key,week,title,caption]) => ({
    key,week,title,caption,src:'album/trail/w'+key+'.jpg'
  }));
  const weekNumber = week => '第 '+week+' 周';
  const pad = n => String(n).padStart(2,'0');
  const portraits = window.peakPortraits.map((caption,i) => ({
    title:'第 '+pad(i+1)+' 棵树', caption, src:'album/trail/tree'+pad(i+1)+'.jpg',
    thumb:'album/trail/leaf'+pad(i+1)+'.jpg', week:'1'
  }));
  const byKey = new Map(allPhotos.map(photo => [photo.key,photo]));
  const weeks = [...new Set(allPhotos.map(item => item.week))];
  weeks.splice(1,0,'2');
  const places = new Map(trail.map(stop => [stop.id,stop]));
  const recent = new Map();
  const q = id => document.getElementById(id);
  const stills=JSON.parse(q('trailStills').textContent);
  stills.midterm=stills.motto;
  const still=!camera && document.createElement('div');
  if (still) {
    still.id='trailStill';
    still.hidden=true;
    still.append(new Image());
    app.append(still);
  }
  const icon = path => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
  const route = icon('M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16');
  const close = icon('M6 6l12 12M6 18L18 6');
  const left = icon('M15 5l-7 7 7 7');
  const right = icon('M9 5l7 7-7 7');
  const expand = icon('M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5');
  const grid = icon('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z');
  q('openAlbum').insertAdjacentHTML('beforebegin',
    '<button id="trailEntry" aria-haspopup="dialog" type="button">'+route+'山中故事'+right+'</button>');
  app.insertAdjacentHTML('beforeend',`
    <div id="trailPins"></div>
    <div id="midtermStage" hidden></div>
    <dialog id="trailGuide" aria-labelledby="guideTitle" class="trailPaper">
      <header><div><small>IG 1.5　砺行班</small><h2 id="guideTitle">启程峰 · 山中故事</h2></div>
        <button aria-label="关闭故事地图" id="guideClose">${close}</button>
      </header>
      <div id="guideBody"></div>
    </dialog>
    <aside id="trailSheet" aria-labelledby="trailTitle" class="trailPaper" hidden>
      <div class="trailBar">
        <button id="trailDirectory">${grid}全部地点</button>
        <button id="trailClose" aria-label="收起故事">${close}</button>
      </div>
      <div id="trailBody">
        <header><small id="trailArea"></small><h2 id="trailTitle"></h2><p id="trailIntro"></p></header>
        <div id="trailLeaves" hidden></div>
        <div id="trailWeeks" hidden></div>
        <div id="awardMenu" hidden></div>
        <div id="trailPage" aria-live="polite">
          <button id="trailPicture" aria-label="放大照片"><img alt="">${expand}</button>
          <div id="trailCopy"><small></small><h3></h3><p></p></div>
        </div>
        <div id="trailPages">
          <button id="trailBack" aria-label="上一张">${left}</button>
          <div id="trailThumbs"></div>
          <button id="trailMore" aria-label="下一张">${right}</button>
        </div>
      </div>
      <footer><button id="trailPrev" aria-label="上一个地点">${left}</button><button id="trailNext"></button></footer>
    </aside>
    <dialog id="trailLight" aria-label="照片大图">
      <button id="lightClose" aria-label="关闭大图" autofocus>${close}</button>
      <button id="lightPrev" aria-label="上一张照片">${left}</button>
      <figure><img alt=""><figcaption><h3></h3><p></p></figcaption></figure>
      <button id="lightNext" aria-label="下一张照片">${right}</button>
    </dialog>`);
  const entry=q('trailEntry'), guide=q('trailGuide'), sheet=q('trailSheet'), light=q('trailLight');
  const picture=q('trailPicture'), copy=q('trailCopy'), pages=q('trailPages');
  const leaves=q('trailLeaves'), weekBar=q('trailWeeks'), thumbs=q('trailThumbs');
  let active, photos=[], page=0, week='1', focusView, trackedPivot;
  const enabled = () => app.dataset.albumEnabled === 'true' && !app.hasAttribute('data-hunting') && app.dataset.view !== 'map';
  const narrow = matchMedia('(max-width: 760px) and (orientation: portrait)');
  const button = (parent,label,click) => {
    const item=document.createElement('button');
    item.type='button';
    item.setAttribute('aria-label',label);
    item.onclick=click;
    parent.append(item);
    return item;
  };
  function makeGuide() {
    const body=q('guideBody');
    function section(title) {
      const row=document.createElement('section');
      const heading=document.createElement('h3');
      heading.textContent=title;
      row.append(heading);
      body.append(row);
      return row;
    }
    function place(row,name,subtitle,src,action,key) {
      const b=button(row,name,action);
      b.dataset.key=key;
      b.innerHTML='<img alt="" loading="lazy" src="'+src+'"><span><strong>'+name+'</strong><small>'+subtitle+'</small></span>'+right;
    }
    for (const area of new Set(trail.map(stop=>stop.area))) {
      const row=section(area);
      for (const stop of trail.filter(s=>s.area===area)) {
        const src=stop.id==='midterm'?byKey.get('16-13').src:stop.english ? byKey.get(stop.pics[0]).src : stills[stop.id];
        place(row,stop.name,stop.english||stop.title,src,()=>visit(stop.id),stop.id);
      }
      if (area==='山脚') place(row,'荣誉馆','期中表彰与班级奖杯','nature/hall-wide.jpg',()=>{
        guide.close(); hide(); hall.open(entry);
      },'hall');
    }
    const stations=section('成长画册 · 八站');
    ['开学典礼','家政课直播做饭','金佛山拓展','入班仪式','班级文化建设','生日会','篮球赛','冬日晚会'].forEach((name,i)=>{
      const image=i===7?'winter-class-01.jpg':'1.jpg';
      place(stations,name,['第一张合影','戴上厨师帽','金佛山上的雨','写给初三的信','把山搬进教室','今天一起许愿','球进了！','班级合照与晚会现场'][i],
        'album/'+pad(i+1)+'/'+image,()=>{guide.close(); hide(); album.openEvent(i,entry);},'station'+(i+1));
    });
  }
  function openGuide() {
    if (!enabled()) return;
    pause();
    const current=active?.id;
    if (current) hide();
    for (const b of guide.querySelectorAll('[data-key]')) b.classList.toggle('here',b.dataset.key===current);
    guide.showModal();
    if (current) guide.querySelector('.here')?.scrollIntoView({block:'nearest'});
  }
  makeGuide();
  const hallEntry=button(q('honorHall').querySelector('.honorHeader'),'期中表彰',()=>{
    q('honorHall').close();visit('midterm');
  });
  hallEntry.id='hallMidterm';hallEntry.innerHTML=icon('M5 3h14v9H5zM9 12v9l3-2 3 2v-9M9 7h6')+'期中表彰';
  q('closeHonor').before(hallEntry);
  places.get('midterm').pics.forEach((id,i)=>{
    const title=byKey.get(id).title;
    button(q('awardMenu'),title,()=>select(i)).textContent=title.replace(/之星$/,'');
  });
  entry.onclick=openGuide;
  q('guideClose').onclick=()=>guide.close();
  q('trailDirectory').onclick=openGuide;
  guide.onclick=e=>{if(e.target===guide && !inside(guide,e))guide.close();};
  function inside(node,e) {
    const box=node.getBoundingClientRect();
    return e.clientX>=box.left && e.clientX<=box.right && e.clientY>=box.top && e.clientY<=box.bottom;
  }
  function hide() {
    if (light.open) light.close();
    placeAwardPhoto(false);
    sheet.hidden=true;
    if(trackedPivot)fit();
    if(still) still.hidden=true;
    delete app.dataset.story;
    active=focusView=trackedPivot=null;
    photos=[];
  }
  q('trailClose').onclick=()=>{hide(); canvas.focus({preventScroll:true});};
  for (const id of ['reset','openAlbum','worldToggle','findSquirrel','honorPin','height','sites','natureView']) {
    q(id)?.addEventListener(id==='natureView'?'change':'click',hide,true);
  }
  function flyTo(view,width) {
    if (!camera) return;
    const [x,y,z,yaw,pitch,span,distance]=view;
    focusView={span,width:width||span*1.25};
    trackedPivot={x,y,z,frame:span*3.6,reach:distance*Math.pow(3.6,.81),trail:true};
    fit();
    fly(trackedPivot,yaw,pitch);
  }
  function fit() {
    if(still) {
      still.style.right=narrow.matches?'0':(sheet.offsetWidth+18)+'px';
      still.style.bottom=narrow.matches?(sheet.offsetHeight+8)+'px':'0';
      return;
    }
    if (!trackedPivot) return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    // A full-height journal is an overlay. Fitting the scene into the remaining
    // sliver would leave an extreme field of view after closing the journal.
    focusView.overlay=sheet.hidden || (narrow.matches
      ? sheet.offsetHeight+8>h*.75 : sheet.offsetWidth+22>w*.75);
    const usableWidth=narrow.matches||focusView.overlay?w:w-sheet.offsetWidth-22;
    const usableHeight=narrow.matches&&!focusView.overlay?h-sheet.offsetHeight-8:h;
    trackedPivot.frame=3.6*h*Math.max(focusView.span/Math.max(1,usableHeight),focusView.width/Math.max(1,usableWidth));
  }
  new ResizeObserver(fit).observe(sheet);
  window.addEventListener('resize',fit);
  const wideAward=matchMedia('(min-width: 930px) and (min-height: 600px)');
  function placeAwardPhoto(award){
    const stage=q('midtermStage');
    stage.hidden=!(award&&wideAward.matches);
    if(!stage.hidden)stage.append(picture);
    else if(picture.parentNode!==q('trailPage'))q('trailPage').prepend(picture);
  }
  wideAward.addEventListener('change',()=>placeAwardPhoto(active?.id==='midterm'));
  function visit(key,treeIndex) {
    if (!enabled()) return;
    const stop=places.get(key);
    if (!stop) return;
    guide.close();
    if (light.open) light.close();
    pause();
    active=stop;
    sheet.hidden=false;
    app.dataset.story=key;
    if(still){
      still.firstChild.src=stills[key];
      still.firstChild.alt=stop.name;
      still.style.backgroundImage='url("'+stills[key]+'")';
      still.hidden=false;
    }
    q('trailTitle').textContent=stop.name;
    q('trailArea').textContent=stop.english ? stop.area+'  ·  '+stop.english : stop.area;
    q('trailIntro').textContent=stop.intro||stop.title;
    const forest=key==='grove';
    placeAwardPhoto(key==='midterm');
    journal.setVisible(forest);
    q('awardMenu').hidden=key!=='midterm';
    leaves.hidden=!forest;
    weekBar.hidden=key!=='house';
    q('trailPage').hidden=forest;
    if (forest) {
      pages.hidden=true;
      photos=portraits;
      page=treeIndex??0;
      markLeaf();
    } else if (key==='house') {
      showWeek(week);
    } else {
      setPhotos(stop.pics.map(id=>byKey.get(id)),recent.get(key)||0);
    }
    const idx=trail.indexOf(active);
    const after=trail[(idx+1)%trail.length];
    q('trailNext').innerHTML='<small>下一站</small>'+after.name+right;
    q('trailNext').onclick=()=>visit(after.id);
    q('trailPrev').onclick=()=>visit(trail[(idx+trail.length-1)%trail.length].id);
    q('trailBody').scrollTop=0;
    flyTo(stop.view,stop.width);
    if (treeIndex!==undefined) journal.openTree(treeIndex+1);
  }
  function setPhotos(items,index) {
    photos=items;
    pages.hidden=photos.length<2;
    thumbs.replaceChildren();
    photos.forEach((item,i)=>{
      if (!item.src) return;
      const b=button(thumbs,item.title,()=>select(i));
      b.innerHTML='<img alt="" src="'+item.src+'">';
    });
    select(index);
  }
  function markLeaf() {
    [...leaves.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===page)));
  }
  function select(index) {
    page=(index+photos.length)%photos.length;
    const item=photos[page];
    if (active.id==='grove') {
      markLeaf();
    } else {
      recent.set(active.id==='house'?'week'+week:active.id,page);
      picture.hidden=!item.src;
      if (item.src) {
        picture.firstElementChild.src=item.src;
        picture.firstElementChild.alt=item.title;
      }
      copy.querySelector('small').textContent=weekNumber(item.week)+(photos.length>1?'　·　'+(page+1)+' / '+photos.length:'');
      copy.querySelector('h3').textContent=item.title;
      copy.querySelector('p').textContent=item.caption;
      [...thumbs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===page)));
      center(thumbs,thumbs.children[page]);
      if(active.id==='midterm') [...q('awardMenu').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===page));
    }
    if (light.open) showLight();
  }
  function center(container,item) {
    if (item) container.scrollLeft=item.offsetLeft-(container.clientWidth-item.offsetWidth)/2;
  }
  function showWeek(value) {
    week=value;
    [...weekBar.children].forEach(b=>b.setAttribute('aria-pressed',String(b.value===value)));
    center(weekBar,weekBar.querySelector('[aria-pressed=true]'));
    const items=value==='2'?[{week:'2',title:'那时，你先记住了谁的名字？',
      caption:'留一页给第二周的你。想想那时的座位、午饭时的邻座，还有第一次有人在走廊里叫出你名字的那个瞬间。'}]:allPhotos.filter(item=>item.week===week);
    setPhotos(items,recent.get('week'+week)||0);
  }
  weeks.forEach(value=>{
    const b=button(weekBar,weekNumber(value),()=>showWeek(value));
    b.textContent=value;
    b.value=value;
  });
  portraits.forEach((item,i)=>{
    const b=button(leaves,item.title+' · 入学照',()=>journal.openTree(i+1));
    b.innerHTML='<img src="'+item.thumb+'" alt="" loading="lazy"><span>'+pad(i+1)+'</span>';
  });
  const journal=window.createGrowthJournal({app,portraits,byKey,camera,
    mark(i){page=i;markLeaf();},
    backToGrove(){if(active?.id!=='grove')visit('grove');},
    focusTree(i){
      const [x,y,z]=modelData.positions[i];
      flyTo([x,y+.76,z,0,.08,1.54,1.43],1.35);
    }
  });
  function handleRoute(){
    if(!enabled()||journal.isOpen())return;
    if(location.hash==='#finds')q('findSquirrel')?.click();
    else if(location.hash==='#match')journal.openMatch();
    else if(location.hash==='#check'){visit('grove');journal.openQueue();}
    else if(location.hash==='#cast'){visit('grove');journal.openCast();}
    else if(location.hash.startsWith('#student=')){
      visit('grove');
      let name='';
      try{name=decodeURIComponent(location.hash.slice(9))}catch{}
      if(!journal.openStudent(name))history.replaceState(null,'','#grove');
    }
    else if(location.hash==='#highlights'){visit('grove');journal.openFirstMedia();}
    else if(location.hash==='#growth'){visit('grove');journal.openTree(1,true);}
    else if(location.hash==='#grove')visit('grove');
    else if(location.hash==='#midterm')visit('midterm');
  }
  window.addEventListener('hashchange',handleRoute);
  if(q('loading').hidden)queueMicrotask(handleRoute);
  else {
    const observer=new MutationObserver(()=>{
      if(!q('loading').hidden)return;
      observer.disconnect();handleRoute();
    });
    observer.observe(q('loading'),{attributes:true,attributeFilter:['hidden']});
  }
  function showLight() {
    const item=photos[page];
    const image=light.querySelector('img');
    image.alt=item.title; image.src=item.src;
    light.querySelector('h3').textContent=item.title+'　·　'+(page+1)+' / '+photos.length;
    light.querySelector('p').textContent=item.caption;
    q('lightPrev').hidden=q('lightNext').hidden=photos.length<2;
  }
  function enlarge(i) {
    select(i);
    showLight();
    light.showModal();
  }
  picture.onclick=()=>enlarge(page);
  q('lightClose').onclick=()=>light.close();
  light.onclick=e=>{if(e.target===light)light.close();};
  q('lightPrev').onclick=q('trailBack').onclick=()=>select(page-1);
  q('lightNext').onclick=q('trailMore').onclick=()=>select(page+1);
  let start;
  light.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;},{passive:true});
  light.addEventListener('touchend',e=>{
    if(!start)return;
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.4)select(page+(dx<0?1:-1));
    start=null;
  });
  window.addEventListener('keydown',e=>{
    if(journal.isOpen()||guide.open||(!active&&!light.open))return;
    if(light.open||guide.open||!app.querySelector('dialog[open]')) {
      if(e.key==='Escape'&&!guide.open){e.preventDefault();light.open?light.close():hide();}
      if((e.key==='ArrowLeft'||e.key==='ArrowRight') && active && (light.open||active.id!=='grove')) {
        e.preventDefault();select(page+(e.key==='ArrowLeft'?-1:1));
      }
      e.stopImmediatePropagation();
    }
  },true);

  const pins=[];
  if(camera) for(const stop of [places.get('midterm'),...trail.filter(s=>s.id!=='midterm')]) {
    const b=button(q('trailPins'),'走近'+stop.name,()=>visit(stop.id));
    b.textContent=stop.short||stop.name;
    b.dataset.key=stop.id;
    b.hidden=true;
    pins.push({stop,b,point:new Vector3(...(stop.pin||stop.view.slice(0,3)))});
  }
  const point=camera?new Vector3():null;
  const anchors=[];
  function project(map,flying) {
    if (map||app.hasAttribute('data-hunting')) { if(active)hide();return; }
    if (active||flying||!q('stationPrompt').hidden) {
      for (const pin of pins) pin.b.hidden=true;
      return;
    }
    const w=canvas.clientWidth,h=canvas.clientHeight;
    anchors.length=0;
    for (const item of app.querySelectorAll('.sitePin:not([hidden]),#honorPin:not([hidden])')) {
      const box=item.getBoundingClientRect();
      anchors.push([box.x+box.width/2,box.y+box.height/2,box.width/2]);
    }
    const count=anchors.length;
    for(const {stop,b,point:origin} of pins) {
      point.copy(origin).project(camera);
      const feature=stop.id==='midterm';
      const x=(point.x+1)*w/2-(feature?Math.min(44,w*.05):0),y=(1-point.y)*h/2-23;
      const dist=origin.distanceTo(camera.position);
      const wide=dist*Math.tan(camera.fov*Math.PI/360)*2;
      const radius=(stop.short||stop.name).length*6.5+17;
      const facing=stop.area==='山顶'||(camera.position.x-origin.x)*origin.x+(camera.position.z-origin.z)*origin.z>-140;
      const room=wide<(stop.range||110) && (wide<40||facing) && anchors.length-count<(w<600?3:6);
      const safe=x>radius+6&&x<w-radius-6&&y>62&&y<h-107&&!(x<190&&y<265)&&!(x>w-185&&y<176);
      b.hidden=!(room&&safe&&Math.abs(point.z)<1&&!anchors.some(([px,py,r])=>Math.abs(px-x)<r+radius+6&&Math.abs(py-y)<44));
      if(!b.hidden){
        anchors.push([x,y,radius]);
        b.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
      }
    }
  }
  function pick(hit) {
    if(!enabled()||!hit)return false;
    const data=hit.object.userData;
    const index=hit.instanceId??hit.faceIndex;
    let key=data.trailKey||data.trailRanges?.find(([start,end])=>index>=start&&index<end)?.[2];
    if(data.summitCamp)key='camp';
    if(data.river_part==='streambed'&&!active)key='creek';
    if(key?.startsWith('tree')) {visit('grove',Number(key.slice(4))-1);return true;}
    if(places.has(key)){visit(key);return true;}
    if(active)hide();
    return false;
  }
  // Offset the projected view so the chosen landmark stays beside the open page.
  function frame(pivot) {
    if(!active||!trackedPivot||pivot!==trackedPivot||focusView.overlay)return;
    const projection=camera.projectionMatrix;
    if(narrow.matches)projection.elements[9]-=sheet.offsetHeight/canvas.clientHeight;
    else projection.elements[8]+=(sheet.offsetWidth+18)/canvas.clientWidth;
    camera.projectionMatrixInverse.copy(projection).invert();
  }
  return {visit,project,frame,pick,hide,isOpen:()=>guide.open||light.open||journal.isOpen()};
};
