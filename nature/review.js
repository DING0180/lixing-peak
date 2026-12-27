(() => {
  'use strict';
  const $=id=>document.getElementById(id), store=window.ForestReview;
  const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
  const pad=n=>String(n).padStart(2,'0'), clipTime=seconds=>Math.floor(seconds/60)+':'+pad(Math.floor(seconds)%60);
  const message=(text,warn=false)=>{$('persistence').textContent=text;$('persistence').classList.toggle('warn',warn)};
  if(!store){
    $('desk').hidden=true;$('tools')?.setAttribute('hidden','');
    $('empty').hidden=false;$('emptyTitle').textContent='暂时没有可确认的影像';
    $('reset').hidden=true;$('export').disabled=true;message('请从完整的班级文件夹打开页面。',true);return;
  }
  const {items,students,priority}=store.data;
  const labels={pending:'待确认',skipped:'稍后再看',confirmed:'已确认',excluded:'不收录'};
  const entries=()=>store.state.entries;
  const status=id=>entries()[id]?.status||'pending';
  const topics=[...new Set(items.map(x=>x.topic))];
  const storageKey='forest.review.position.v1';
  let previous={};
  try{previous=JSON.parse(sessionStorage.getItem(storageKey)||'{}')||{}}catch{}
  let mode=Object.hasOwn(labels,previous.mode)?previous.mode:'pending',id=previous.id;
  let showAll=false,selected=new Set(),busy=false,revision=store.state.revision,undo=null,notifyTimer,lastNames=[];
  let all=[],current=null,drafts=new Map(),captionError=false;
  const roster=students.filter(n=>!priority.includes(n)).sort((a,b)=>a.localeCompare(b,'zh-Hans-CN'));
  const defaults=()=>store.local?'确认记录只保存在当前浏览器。换设备前请先导出记录。':'确认结果保存在本机，未确认的影像不会加入个人记录。';
  const labelDate=x=>Number(x.day.slice(0,2))+'月'+Number(x.day.slice(2))+'日';
  const shortTitle=x=>labelDate(x)+' · '+x.topic;
  function notify(text){
    clearTimeout(notifyTimer);$('toast').hidden=false;$('toast').textContent=text;
    notifyTimer=setTimeout(()=>$('toast').hidden=true,2800);
  }
  function navTo(name){
    return 'index.html#student='+encodeURIComponent(name);
  }
  function remember(){
    try{sessionStorage.setItem(storageKey,JSON.stringify({id,mode,theme:$('theme').value,type:$('type').value}))}catch{}
  }
  for(const topic of topics)$('theme').add(new Option(topic,topic));
  if(topics.includes(previous.theme))$('theme').value=previous.theme;
  if(['photo','video'].includes(previous.type))$('type').value=previous.type;
  function filtered(){
    return items.filter(item=>(!$('theme').value||item.topic===$('theme').value)&&
      (!$('type').value||item.video===($('type').value==='video')));
  }
  function portrait(name){
    let index=students.indexOf(name);
    try{
      const map=JSON.parse(localStorage.getItem('lixing.ig15.2026.term1.names.v1'));
      if(Array.isArray(map)&&map.length===students.length)index=map.indexOf(name);
    }catch{}
    if(index<0)return null;
    const img=new Image();img.src='album/trail/'+(showAll?'tree':'leaf')+pad(index+1)+'.jpg';
    img.alt='';img.draggable=false;return img;
  }
  function draft(){
    if(!current)return;
    drafts.set(current.id,{names:[...selected],note:$('note').value});
  }
  function change(section,key,scroll=false){
    if(busy)return;
    draft();mode=section;id=key;render();
    if(scroll&&matchMedia('(max-width:579px)').matches)$('desk').scrollIntoView({block:'start'});
  }
  function renderHeader(){
    const count=items.filter(m=>status(m.id)==='confirmed'||status(m.id)==='excluded').length;
    $('progressLabel').textContent='已处理';
    $('progressCount').textContent=count+' / '+items.length;
    $('progress').max=items.length;$('progress').value=count;
    $('tabs').replaceChildren();
    const pool=filtered();
    for(const [k,v] of Object.entries(labels)){
      const b=document.createElement('button');b.textContent=v;
      b.setAttribute('aria-pressed',String(mode===k));b.dataset.mode=k;
      const number=document.createElement('b');number.textContent=pool.filter(m=>status(m.id)===k).length;
      b.append(number);b.onclick=()=>change(k);$('tabs').append(b);
    }
    $('undoLast').disabled=!undo||busy;
    $('goLast').hidden=!lastNames.length;
    if(lastNames.length){$('goLast').textContent='查看'+lastNames[0]+'的成长树 ↗';$('goLast').href=navTo(lastNames[0])}
    $('export').disabled=!Object.keys(entries()).length;
    return pool.filter(m=>status(m.id)===mode);
  }
  function renderMedia(){
    const item=current;
    const at=all.indexOf(item),el=document.createElement(item.video?'video':'img');
    $('media').style.setProperty('--still','url("'+new URL(item.thumb,document.baseURI).href+'")');
    $('media').replaceChildren(el);captionError=false;
    if(item.video){
      el.controls=true;el.playsInline=true;el.preload='metadata';el.poster=item.thumb;
      el.setAttribute('aria-label',item.title);el.controlsList='nodownload';
    }else{el.alt=item.title;el.onclick=openZoom}
    el.onerror=()=>{if(current===item&&el.isConnected){captionError=true;message('这份影像暂时没有加载成功，请检查本机文件或稍后再看。',true);selection()}};
    el.src=item.src;
    $('counter').innerHTML=icon(item.video?'play':'photo')+(item.video?'视频 · '+clipTime(item.duration):'照片');
    $('expand').setAttribute('aria-label',item.video?'放大视频':'放大照片');
    $('earlier').disabled=at===0;$('later').disabled=at===all.length-1;
    $('caption').textContent=item.title;
    $('eventDate').innerHTML=icon('date');$('eventDate').append(shortTitle(item));
    const tips={'1221':'第 16 周周末实践 · 请按画面确认，名单顺序与影像无关。','1109':'立冬茶食分享 · 按实际参与者选择姓名。','1012':'当晚有 3 张复习照，请只确认这一张中出镜的同学。','0923':'教室布置现场 · 只选择画面中你能确认的同学。','1213':'消防安全问答 · 请确认画面中的参与者。','1129':'热身现场已经关联黄嘉成，可补充其他同学。','1210':'商赛决赛开场 · 请只选画面中能确认的乐队成员。','1114':'11 月 13 日晚演出，次日发到班群。可放大辨认。'};
    $('eventHint').textContent=tips[item.day]||'可选择多位同学。';
    $('position').textContent=pad(at+1)+' / '+pad(all.length);
    const strip=$('film');strip.replaceChildren();
    for(const [i,m] of all.entries()){
      const b=document.createElement('button');
      b.setAttribute('aria-current',String(m.id===item.id));b.title=shortTitle(m)+' · '+m.title;
      b.setAttribute('aria-label','第'+(i+1)+'份 '+b.title);
      const img=new Image();img.alt='';img.src=m.thumb;
      b.append(img);b.insertAdjacentHTML('beforeend','<span>'+pad(i+1)+'</span>'+(m.video?icon('play'):''));
      b.onclick=()=>change(mode,m.id);strip.append(b);
    }
    centerFilm();
  }
  function centerFilm(){
    const strip=$('film'),active=strip.querySelector('[aria-current=true]');
    if(active&&strip.clientWidth)strip.scrollLeft=Math.max(0,active.offsetLeft-strip.children[0].offsetLeft+active.offsetWidth/2-strip.clientWidth/2);
  }
  new ResizeObserver(centerFilm).observe($('film'));
  function selection(){
    const prior=entries()[id];
    const same=prior?.status==='confirmed'&&prior.names.length===selected.size&&prior.names.every(n=>selected.has(n))&&prior.note===$('note').value.trim();
    $('selectedCount').textContent=selected.size?'已选 '+selected.size+' 人'+(same?' · 已加入成长之林':' · 确认后加入成长之林'):'可多选，不确定时可稍后再看';
    $('save').disabled=!selected.size||same||busy||captionError;
    $('save').querySelector('span').textContent=same?'已确认':mode==='confirmed'?'保存修改':selected.size?'确认并加入（'+selected.size+'）':'确认并加入';
    for(const b of $('nameGroups').querySelectorAll('button'))b.setAttribute('aria-pressed',String(selected.has(b.dataset.name)));
  }
  function renderNames(){
    const blocked=store.blocked(current);
    const done=new Set(items.flatMap(m=>entries()[m.id]?.names||[]));
    const found=priority.filter(n=>done.has(n)).length;
    $('priorityNote').textContent=found?'已补到 '+found+' / 6 位 · 绿点标记':'上次未补到影像的 6 位';
    $('nameGroups').classList.toggle('portraitMode',showAll);
    $('portraits').setAttribute('aria-pressed',String(showAll));$('portraits').querySelector('span').textContent=showAll?'收起入学照':'对照入学照';
    for(const [region,names] of [['featured',priority],['others',roster]]){
      const group=$(region);group.replaceChildren();
      for(const name of names){
        const b=document.createElement('button');b.dataset.name=name;b.disabled=blocked.includes(name);
        if(showAll||region==='featured'){const pic=portrait(name);if(pic)b.append(pic)}
        b.append(name);b.title=b.disabled?name+' · 这份影像已在该生记录中':name;
        if(region==='featured'&&done.has(name))b.classList.add('hasRecord');
        b.onclick=()=>{if(busy)return;if(selected.has(name))selected.delete(name);else selected.add(name);selection()};
        group.append(b);
      }
    }
    selection();
  }
  function render(){
    all=renderHeader();
    current=all.find(m=>m.id===id)||all[0];id=current?.id;revision=store.state.revision;
    $('desk').hidden=!current;$('empty').hidden=!!current;
    $('media').replaceChildren();remember();
    if(!current){
      const filter=!!($('theme').value||$('type').value);
      $('emptyTitle').textContent=filter?'当前筛选下暂无影像':({pending:'待确认的影像已看完',confirmed:'还没有确认过的影像',skipped:'没有暂存的影像',excluded:'没有标为不收录的影像'})[mode];
      const deferred=items.filter(m=>status(m.id)==='skipped').length;
      $('emptyText').textContent=filter?'清除筛选可查看其他活动或类型。':mode==='pending'?(deferred?'还有 '+deferred+' 份留待稍后确认。':'可以查看已确认的影像，或导出本次记录。'):'可切换上方分组继续核对。';
      const to=mode==='pending'?(deferred?'skipped':items.some(m=>status(m.id)==='confirmed')?'confirmed':'excluded'):'pending';
      $('reset').textContent=filter?'清除筛选':'查看'+labels[to];$('reset').onclick=()=>{if(filter){$('type').value=$('theme').value='';change(mode)}else change(to)};
      return;
    }
    const record=entries()[id],init=drafts.get(id)||record;
    selected=new Set(init?.names||[]);$('note').value=init?.note||'';
    $('linked').replaceChildren();$('linked').hidden=mode!=='confirmed';
    if(mode==='confirmed'){
      $('linked').append('已关联');
      for(const n of record.names){const a=document.createElement('a');a.textContent=n+' ↗';a.href=navTo(n);$('linked').append(a)}
    }
    $('exclude').hidden=mode==='skipped'||mode==='excluded';
    $('exclude').textContent=mode==='confirmed'?'撤回归属':'不收录';
    $('exclude').title=mode==='confirmed'?'撤回此次归属并放回待确认':'保留原片，不加入成长之林';
    $('skip').innerHTML=mode==='pending'?icon('later')+'稍后再看':mode==='skipped'?'不收录':mode==='confirmed'?icon('next')+'下一份':'放回待确认';
    renderMedia();renderNames();$('nameGroups').scrollTop=0;
  }
  function turn(dir){
    if(!current||busy)return;
    const at=all.indexOf(current)+dir;
    if(at>=0&&at<all.length)change(mode,all[at].id);
  }
  function loading(value){
    busy=value;
    $('desk').inert=busy;document.querySelector('.tools').inert=busy;
    $('undoLast').disabled=busy||!undo;
  }
  async function commit(statusCode){
    if(!current||busy)return;
    const names=statusCode==='confirmed'?[...selected]:[];
    const record=statusCode?{status:statusCode,names,note:$('note').value.trim()}:null;
    const previousEntry=entries()[id]||null;
    const next=all[all.indexOf(current)+1]||all[0];
    loading(true);
    try{
      await store.save(id,record,revision);
      undo={id,previousEntry,revision:store.state.revision,mode};
      drafts.delete(id);lastNames=names;
      let text=record?labels[statusCode]:'已放回待确认';
      if(names.length)text=(names.length>3?names.length+' 位同学':names.join('、'))+' · 已加入成长之林';
      else if(statusCode==='skipped')text='已移至「稍后再看」';
      else if(statusCode==='excluded')text='已标为不收录，原片保留';
      notify(text);
      id=mode===statusCode?id:next?.id;
      message(defaults(),store.local);loading(false);render();
      if(matchMedia('(max-width:579px)').matches&&current)$('desk').scrollIntoView({block:'start'});
    }catch(err){
      loading(false);if(revision!==store.state.revision){undo=null;drafts.delete(id);render()}
      if(current)selection();message(err.message,true);notify(err.message);
    }
  }
  $('undoLast').onclick=async()=>{
    if(!undo||busy)return;
    loading(true);
    try{
      await store.save(undo.id,undo.previousEntry,undo.revision);
      draft();id=undo.id;mode=undo.mode;drafts.delete(id);
      $('theme').value=$('type').value='';undo=null;lastNames=[];loading(false);render();notify('已撤销，恢复到上一步');
    }catch(err){loading(false);undo=null;render();notify(err.message)}
  };
  $('save').onclick=()=>commit('confirmed');
  $('skip').onclick=()=>{if(mode==='confirmed'){if(all.length>1)change(mode,all[(all.indexOf(current)+1)%all.length].id);else notify('当前只有这一份已确认影像。')}
    else commit(mode==='pending'?'skipped':mode==='excluded'?null:'excluded')};
  $('exclude').onclick=()=>commit(mode==='confirmed'?null:'excluded');
  $('earlier').onclick=()=>turn(-1);$('later').onclick=()=>turn(1);
  $('portraits').onclick=()=>{showAll=!showAll;renderNames();$('nameGroups').scrollTop=0};
  $('theme').onchange=$('type').onchange=()=>change(mode);
  $('note').oninput=()=>selection();
  function moveMedium(target){
    const el=document.querySelector('#media > img,#media > video,#zoomMedia > img,#zoomMedia > video');
    if(!el)return;
    const play=el.tagName==='VIDEO'&&!el.paused;
    target.append(el);
    if(play)el.play().catch(()=>{});
  }
  function openZoom(){
    if($('zoom').open){$('zoomMedia').classList.toggle('enlarge');return}
    $('zoomTitle').textContent=current.title+(current.video?'':'  ·  点击图片放大或还原');
    $('zoomMedia').classList.remove('enlarge');$('zoom').showModal();moveMedium($('zoomMedia'));
  }
  $('expand').onclick=openZoom;$('closeZoom').onclick=()=>$('zoom').close();
  $('zoom').onclose=()=>{moveMedium($('media'));$('zoomMedia').replaceChildren()};
  document.addEventListener('keydown',e=>{
    if(busy||e.altKey||e.ctrlKey||e.metaKey||$('zoom').open||['INPUT','SELECT','VIDEO'].includes(e.target.tagName))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)}
  });
  $('export').onclick=()=>{
    const rows=[['日期','主题','影像','类型','状态','已确认学生','备注','影像编号','文件位置']];
    for(const m of items){
      const e=entries()[m.id];rows.push(['2026-'+m.day.slice(0,2)+'-'+m.day.slice(2),m.topic,m.title,m.video?'视频':'照片',labels[status(m.id)],e?.names.join('、')||'',e?.note||'',m.id,m.src]);
    }
    const cell=t=>'"'+String(t).replace(/^[\s]*[=+@-]/,s=>"'"+s).replace(/"/g,'""')+'"';
    const csv='\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n');
    const a=document.createElement('a');a.download='砺行班-影像确认记录.csv';a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  };
  window.addEventListener('forest-review-change',()=>{
    if(busy)return;
    if($('zoom').open)$('zoom').close();
    undo=null;lastNames=[];drafts.clear();render();notify('已同步最新的确认记录');
  });
  window.addEventListener('forest-review-offline',()=>message('本机服务连接中断，请刷新后再确认。',true));
  render();message(defaults(),store.local);
  store.sync().catch(e=>message(e.message,true));
})();
