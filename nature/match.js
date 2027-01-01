// The roster is the unique student-name column only. Tree numbers follow upload order.
window.createNameMatcher=function(app,notify,backToGrove){
  const roster=[["韩海晴","hanhaiqing","hhq"],["周亚飞","zhouyafei","zyf"],["李杨思淼","liyangsimiao","lysm"],["周宇飞","zhouyufei","zyf"],["陈吉美","chenjimei","cjm"],["崔哲硕","cuizheshuo","czs"],["李沁诺","liqinnuo","lqn"],["唐子墨","tangzimo","tzm"],["张博鑫","zhangboxin","zbx"],["杨子怡","yangziyi","yzy"],["张雨萌","zhangyumeng","zym"],["刘爱熙","liuaixi","lax"],["朱子昂","zhuziang","zza"],["张博文","zhangbowen","zbw"],["庞卓宸","pangzhuochen","pzc"],["蒋金宸","jiangjinchen","jjc"],["唐琬婷","tangwanting","twt"],["薛佳宁","xuejianing","xjn"],["师甜恬","shitiantian","stt"],["税若骊","shuiruoli","srl"],["王子淇","wangziqi","wzq"],["黄嘉成","huangjiacheng","hjc"],["吴彦颖","wuyanying","wyy"],["程凌薇","chenglingwei","clw"],["刘雨昂","liuyuang","lya"],["卢美琪","lumeiqi","lmq"],["刘宴麟","liuyanlin","lyl"],["Alison","alison","a"]].sort((a,b)=>a[1].localeCompare(b[1]));
  const names=roster.map(row=>row[0]), count=names.length, key='lixing.ig15.2026.term1.names.v1';
  // Confirmed on the teacher's 01–28 review screen. Browser edits always take precedence.
  const confirmed=["张博鑫","薛佳宁","唐子墨","陈吉美","税若骊","刘雨昂","朱子昂","师甜恬","程凌薇","唐琬婷","周宇飞","蒋金宸","李沁诺","崔哲硕","Alison","庞卓宸","张博文","张雨萌","杨子怡","韩海晴","吴彦颖","卢美琪","李杨思淼","刘爱熙","王子淇","周亚飞","黄嘉成","刘宴麟"];
  const pad=i=>String(i+1).padStart(2,'0');
  const file=(i,small=false)=>'album/trail/'+(small?'leaf':'tree')+pad(i)+'.jpg';
  const dialog=document.createElement('dialog');
  dialog.id='pairBook';dialog.setAttribute('aria-labelledby','pairTitle');
  const svg=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
  const arrow=svg('M9 5l7 7-7 7'),prev=svg('M15 5l-7 7 7 7'),check=svg('M5 12l4 4 10-10');
  dialog.innerHTML=`
  <div class="pairWrap">
    <header class="pairTop">
      <div class="pairBrand"><svg viewBox="0 0 46 46" aria-hidden="true"><circle fill="#175448" cx="23" cy="23" r="23"/><circle cx="32" cy="13" r="4" fill="#f1c273"/><path d="M5 31L18 12 28 26 32 21 41 32H5ZM14 19l4 2 3-4M21 31l7-5" fill="none" stroke="#fffae7" stroke-width="2" stroke-linejoin="round"/></svg>
      <div><small>IG 1.5　砺行班　 /　成长之林</small><h1 id="pairTitle">入学照姓名配对</h1></div></div>
      <div class="pairControls">
        <input id="pairInput" type="file" accept=".csv,text/csv" hidden>
        <button id="pairImport">${svg('M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5')}导入</button>
        <button id="pairExport">${svg('M12 3v13m-5-5 5 5 5-5M4 15v5h16v-5')}导出配对表</button>
        <button id="pairExit">回到成长之林${arrow}</button>
      </div>
    </header>
    <div class="pairMain">
      <section class="pairPortrait">
        <button id="pairImage" aria-label="放大查看入学照"><img alt=""><span id="pairIndex"></span>${svg('M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6')}</button>
        <div class="pairTurn">
          <button id="pairPrev" aria-label="上一张">${prev}</button>
          <div><b id="pairSelected"></b><button id="pairRemove" hidden>取消配对</button></div>
          <button id="pairNext" aria-label="下一张">${arrow}</button>
        </div>
      </section>
      <section class="pairChoices">
        <div class="pairQuestion"><h2>这位同学是谁？</h2><div><b id="pairCount"></b><progress id="pairProgress" max="${count}"></progress></div></div>
        <div class="pairSearch"><label>${svg('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6')}<input type="search" id="pairSearch" aria-label="查找姓名" placeholder="搜姓名、拼音或首字母" autocomplete="off" spellcheck="false"></label>
        <button id="pairSkip">跳过这张 ${arrow}</button></div>
        <div id="pairNames"></div>
        <div class="pairUpdate"><span id="pairStatus" role="status"></span><button id="pairUndo">${svg('M4 10h10a6 6 0 0 1 0 12H9M9 5l-5 5 5 5')}撤销</button></div>
      </section>
    </div>
    <section id="pairSummary" hidden></section>
    <footer class="pairFoot"><div><h3>入学照 <small>按成长树编号排列</small></h3>
      <button id="pairOverview">${svg('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z')}<span>核对全班</span></button></div>
      <div id="pairRail"></div>
    </footer>
  </div>
  <dialog id="pairZoom" aria-label="入学照大图"><button aria-label="关闭大图"><img alt=""><span>×</span></button></dialog>`;
  app.append(dialog);
  const el=k=>dialog.querySelector('#pair'+k);
  let data=confirmed.slice(), current=0,history=[],stored=true, reviewing=false,fromHash=false;
  const search=el('Search'),all=el('Names'),rail=el('Rail'),summary=el('Summary'),zoom=el('Zoom');
  function valid(row){
    const used=row.filter(Boolean);
    return row.length===count && new Set(used).size===used.length && row.every(n=>n===''||names.includes(n));
  }
  function read(){
    try{
      const str=localStorage.getItem(key),incoming=str?JSON.parse(str):confirmed.slice();
      if(!Array.isArray(incoming)||!valid(incoming))throw Error();
      data=incoming;stored=true;
    }catch{stored=false;}
  }
  read();
  function publishCreekNames(){
    window.peakCreekNames=data.slice();
    window.dispatchEvent(new Event('creek-names'));
  }
  publishCreekNames();
  const matched=()=>data.filter(Boolean).length;
  const info=msg=>{el('Status').textContent=(stored?'':'无法自动保存，请导出配对表。')+msg;};
  const change=(next,idx,msg)=>{
    if(!valid(next))return;
    history.push({data,current});data=next;save();
    show(idx);info(msg);
  };
  function save(){
    try{localStorage.setItem(key,JSON.stringify(data));stored=true;}
    catch{stored=false;}
    publishCreekNames();notify();
  }
  function blank(start=current+1){
    for(let i=0;i<count;i++)if(!data[(i+start)%count])return (i+start)%count;
    return -1;
  }
  function assign(name){
    if(data.includes(name))return;
    const i=current, next=data.slice();next[i]=name;
    const after=next.findIndex((n,j)=>!n&&j>i), idx=after<0?next.indexOf(''):after;
    change(next,idx<0?i:idx,pad(i)+' 号已配对 '+name+(stored?' · 已保存在本机':''));
    if(idx<0)overview(true);
  }
  function renderNames(){
    const term=search.value.trim().toLowerCase().replace(/\s/g,'');
    let visible=0;
    for(const [i,b] of [...all.children].entries()){
      const [name,pinyin,abbr]=roster[i],pos=data.indexOf(name);
      b.hidden=!!term&&![name.toLowerCase(),pinyin,abbr].some(s=>s.includes(term));
      if(!b.hidden)visible++;
      b.disabled=pos!==-1;
      b.classList.toggle('current',pos===current);
      b.title=pos<0?name:name+' 已配给 '+pad(pos)+' 号，点下方照片可修改';
      b.querySelector('small').textContent=pos<0?'':pad(pos);
    }
    all.classList.toggle('searching',!!term);
    all.dataset.empty=visible?'':'没有找到，试试输入姓氏。';
  }
  for(const [name] of roster){
    const b=document.createElement('button');b.type='button';
    b.innerHTML='<span></span><small></small>';b.firstChild.textContent=name;
    b.addEventListener('mousedown',e=>{if(document.activeElement===search)e.preventDefault();});
    b.onclick=()=>assign(name);all.append(b);
  }
  for(let i=0;i<count;i++){
    const b=document.createElement('button');
    b.innerHTML='<img alt="" src="'+file(i,true)+'"><small>'+pad(i)+'</small><i>'+check+'</i>';
    b.onclick=()=>show(i);rail.append(b);
  }
  function show(index){
    current=(index+count)%count;
    search.value='';
    const main=el('Image').firstChild;
    main.src=file(current);main.alt=pad(current)+' 号入学照';
    el('Index').textContent='第 '+pad(current)+' 棵树';
    el('Selected').textContent=data[current]||'待配对';
    el('Remove').hidden=!data[current];
    el('Undo').disabled=!history.length;
    el('Skip').disabled=matched()===count;
    el('Count').textContent='已配对 '+matched()+' / '+count;
    el('Progress').value=matched();
    renderNames();
    [...rail.children].forEach((b,i)=>{
      b.classList.toggle('done',!!data[i]);b.setAttribute('aria-pressed',i===current);
      b.title=pad(i)+' 号 · '+(data[i]||'待配对');b.setAttribute('aria-label',b.title);
    });
    if(reviewing)overview(true);
    else rail.children[current].scrollIntoView({inline:'nearest',block:'nearest'});
    info(data[current]?'点另一个可用姓名即可改配。':'点姓名自动下一张，进度保存在本机。');
  }
  function overview(active){
    reviewing=active;
    dialog.querySelector('.pairMain').hidden=active;
    summary.hidden=!active;
    rail.hidden=active;
    dialog.classList.toggle('review',active);
    el('Overview').querySelector('span').textContent=active?'继续配对':'核对全班';
    if(!active)return;
    summary.replaceChildren();
    const bar=document.createElement('div');bar.className='pairReviewTop';
    bar.textContent=matched()===count?'全班已配对 · 点照片可修改，导出配对表可留存。':'已配对 '+matched()+' / '+count+'　·　点任意照片继续配对';
    summary.append(bar);
    for(const [i,name] of data.entries()){
      const b=document.createElement('button');
      b.innerHTML='<img alt="" src="'+file(i)+'"><b></b><small>'+pad(i)+'</small>';
      b.querySelector('b').textContent=name||'待配对';b.classList.toggle('todo',!name);
      b.onclick=()=>{overview(false);show(i);};summary.append(b);
    }
    summary.scrollTop=0;
  }
  el('Overview').onclick=()=>{overview(!reviewing);if(!reviewing)show(blank(0)<0?current:blank(0));};
  el('Prev').onclick=()=>show(current-1);el('Next').onclick=()=>show(current+1);
  el('Skip').onclick=()=>{const i=blank();show(i<0||i===current?current+1:i);};
  el('Remove').onclick=()=>{const next=data.slice();next[current]='';change(next,current,'已取消这张照片的配对。');};
  el('Undo').onclick=()=>{
    const old=history.pop();if(!old)return;
    data=old.data;save();show(old.current);info('已撤销上一步。');
  };
  el('Image').onclick=()=>{zoom.querySelector('img').src=file(current);zoom.showModal();};
  zoom.querySelector('button').onclick=()=>zoom.close();
  search.oninput=renderNames;
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation();if(zoom.open||e.isComposing)return;
    if(e.key==='Escape'&&search.value){e.preventDefault();search.value='';renderNames();return;}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&(!search.value||document.activeElement!==search)){
      e.preventDefault();overview(false);el('Undo').click();return;
    }
    if(reviewing)return;
    if(e.key==='Enter'&&e.target===search){
      const available=all.querySelectorAll('button:not([hidden]):enabled');
      if(available.length===1){e.preventDefault();available[0].click();}
      else info(available.length?'有多个匹配，请点选完整姓名。':'没有可选姓名。');
    }
    if(e.target!==search){
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(current+(e.key==='ArrowLeft'?-1:1));}
      if(e.key==='/'||(e.key.length===1&&/^[a-z]$/i.test(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey)){
        search.focus();if(e.key==='/')e.preventDefault();
      }
    }
  });
  el('Export').onclick=()=>{
    const lines=['成长树编号,入学照,学生姓名',...data.map((n,i)=>pad(i)+',tree'+pad(i)+'.jpg,'+n)];
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));
    a.download='砺行班-成长树姓名配对-'+matched()+'人.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    info('已导出姓名、树号和照片文件名。');
  };
  el('Import').onclick=()=>el('Input').click();
  el('Input').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      if(file.size>32000)throw Error();
      const lines=(await file.text()).trim().split(/\r?\n/);
      if(lines.shift()!=='成长树编号,入学照,学生姓名'||lines.length!==count)throw Error();
      const row=Array(count).fill(null);
      for(const line of lines){
        const cells=line.split(',').map(x=>x.trim().replace(/^"|"$/g,''));
        const i=Number(cells[0])-1;
        if(cells.length!==3||!Number.isInteger(i)||i<0||i>=count||cells[1]!=='tree'+pad(i)+'.jpg'||row[i]!==null)throw Error();
        row[i]=cells[2];
      }
      if(!valid(row)||!row.some(Boolean))throw Error();
      const merge=row.map((n,i)=>n||data[i]);
      const conflict=!valid(merge)||data.some((n,i)=>n&&row[i]&&n!==row[i]);
      if(conflict&&!window.confirm('配对表与当前记录有冲突。要用导入的配对表替换当前记录吗？可以撤销。'))return;
      const next=conflict?row:merge;
      overview(false);change(next,Math.max(0,next.indexOf('')),'配对表已导入，可撤销。');
    }catch{overview(false);info('无法导入，请选本页导出的 CSV。原记录已保留。');}
    finally{e.target.value='';}
  };
  function open(start){
    fromHash=location.hash==='#match';
    if(!dialog.open)dialog.showModal();
    overview(false);show(start??Math.max(0,blank(0)));
    if(matched()===count&&start===undefined)overview(true);
  }
  el('Exit').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    if(fromHash)window.history.replaceState(null,'',location.pathname+location.search+'#grove');
    notify();backToGrove();
  });
  window.addEventListener('storage',e=>{
    if(e.key!==key)return;
    history=[];read();if(dialog.open)show(current);publishCreekNames();notify();
  });
  return {open,isOpen:()=>dialog.open,name:i=>data[i],count:matched};
};
