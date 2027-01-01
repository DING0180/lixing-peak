// Both views read the same dated media and individual confirmation decisions.
(()=>{
  'use strict';
  const data=window.ForestReviewData;
  if(!data?.items?.length) return;
  const {items,students}=data, byId=new Map(items.map(m=>[m.id,m]));
  // The desktop preview serves /api/review. Static Pages and offline files use browser storage.
  const local=location.protocol==='file:' || location.hostname.endsWith('.github.io') || !!window.peakMediaVersion?.bundled;
  const key='ig15.review.autumn2026.v1';
  const read=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
  const valid=s=>!!s&&Number.isSafeInteger(s.revision)&&s.entries&&typeof s.entries==='object';
  let state=valid(window.ForestReviewState)?window.ForestReviewState:{revision:0,entries:{}};
  const prior=local&&read(key);
  if(valid(prior)&&prior.revision>state.revision)state=prior;
  function publish(newState,notify=true){
    if(!valid(newState))throw Error('未收到保存结果，请刷新后核对。');
    if(newState.revision<=state.revision)return;
    state=newState;
    if(notify)window.dispatchEvent(new Event('forest-review-change'));
  }
  function blocked(item){
    const set=new Set(item.blocked);
    // Hand selections have tree numbers. Use the current mapping, not the Excel order.
    const map=read('lixing.ig15.2026.term1.names.v1')||students;
    const record=read('lixing.ig15.growth.2026.term1.v1');
    const ids=new Set([item.id,...item.matchIds]);
    if(Array.isArray(record?.items)&&Array.isArray(map))for(const pair of record.items){
      if(!Array.isArray(pair)||!Array.isArray(pair[1])||!ids.has(String(pair[0]).split('@')[0]))continue;
      for(const number of pair[1])if(map[number-1])set.add(map[number-1]);
    }
    return [...set];
  }
  function confirmed(name){
    if(!students.includes(name))return [];
    const result=[],seen=new Set();
    for(const item of items){
      const decision=state.entries[item.id];
      if(decision?.status!=='confirmed'||!decision.names.includes(name)||item.blocked.includes(name))continue;
      if([item.id,item.src,...item.matchIds].some(x=>seen.has(x)))continue;
      [item.id,item.src,...item.matchIds].forEach(x=>seen.add(x));
      result.push({...item,note:decision.note||''});
    }
    return result.sort((a,b)=>(a.day+a.time).localeCompare(b.day+b.time));
  }
  async function sync(){
    if(local){const s=read(key);if(valid(s))publish(s);return}
    const res=await fetch('api/review',{cache:'no-store'});
    if(!res.ok)throw Error('暂时无法读取确认记录，请重新打开本机确认页。');
    publish(await res.json());
  }
  const changed='其他页面有新记录，列表已更新。请核对后再确认。';
  async function save(id,entry,revision){
    const item=byId.get(id);
    if(!item||revision!==state.revision)throw Error(changed);
    if(entry!==null){
      const {status,names,note}=entry;
      if(!['confirmed','skipped','excluded'].includes(status)||!Array.isArray(names)||
        new Set(names).size!==names.length||(status==='confirmed')!==!!names.length||
        names.some(n=>!students.includes(n)||blocked(item).includes(n))||
        typeof note!=='string'||note.length>80)throw Error('请检查选中的姓名和备注。');
    }
    if(local){
      const latest=read(key);
      if(valid(latest)&&latest.revision>state.revision){publish(latest);throw Error(changed)}
      const entries={...state.entries};
      if(entry)entries[id]=entry;else delete entries[id];
      const next={revision:state.revision+1,entries};
      try{localStorage.setItem(key,JSON.stringify(next))}catch{throw Error('无法写入浏览器，请双击确认页启动文件。')}
      publish(next);return;
    }
    let res;
    try{
      res=await fetch('api/review',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({revision,id,entry})});
    }catch{throw Error('连接中断，未能核实保存结果，请刷新后检查。')}
    if(res.status===409){publish(await res.json());throw Error(changed)}
    if(!res.ok)throw Error('没有保存成功，请检查本机服务或文件写入权限。');
    publish(await res.json());
    try{localStorage.setItem(key+'.notify',String(state.revision))}catch{}
  }
  window.ForestReview={data,local,confirmed,blocked,sync,save,get state(){return state}};
  const resync=()=>sync().catch(()=>window.dispatchEvent(new Event('forest-review-offline')));
  window.addEventListener('storage',e=>{if(e.key===key||e.key===key+'.notify')resync()});
  window.addEventListener('pageshow',e=>{if(e.persisted)resync()});
  window.addEventListener('focus',resync);
  if(!document.getElementById('reviewApp'))resync();
})();
