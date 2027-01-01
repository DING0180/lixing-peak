// Keep teacher selections separate from the printed-name and original-photo records.
// Recompute name-based references when a portrait changes its label.
window.createGrowthJournal = function({app, portraits, byKey, camera, focusTree, mark, backToGrove}) {
  const q=id=>document.getElementById(id);
  const pad=n=>String(n).padStart(2,'0');
  const weekLabel=n=>n===12?'第 12–13 周':'第 '+n+' 周';
  const key='lixing.ig15.growth.2026.term1.v1';
  const {moves=[],clues=[],hq={},dates={},confirmedAtArchive=[]}=window.growthMoments||{};
  const {primary:originalPrimary,groups,duo,cueNames,descriptions,sequence}=window.growthMoments.spot;
  const primary={...originalPrimary};
  // Enrollment portraits, peripheral appearances and undated name lists stay outside this selection.
  const candidates=new Set(groups.flatMap(([,ids])=>ids)), couples=new Set(duo);
  const primaryFor=(id,n)=>primary[id]?.includes(matcher.name(n-1));
  const capacity=id=>couples.has(id)?2:1;
  const seed=window.growthSeed||[];
  const notes={...window.growthNotes};
  const activities=[
    [/金龟朝阳/,'在金佛山的木栏旁停下脚步，和写着「寿」字的山石合影。'],
    [/爬山过程/,'沿着林间石阶和木栈道，继续往山上走。'],
    [/卓越圈/,'同学们一起拉紧绳圈，轮流站上去练习平衡。'],
    [/吃蛋糕/,'入班仪式上，把分到的小块蛋糕送到嘴边。'],
    [/图书馆/,'在图书馆的长桌旁，和同伴一起完成活动。'],
    [/美术课作品展示/,'在美术本上练习线条，记录笔下的轮廓和细节。'],
    [/美术课/,'把刚画好的作品举起来，给镜头看一看。'],
    [/主题班会/,'低下头，把自己的想法一笔一画写在纸上。'],
    [/生物课$/,'在课桌旁观察材料，记录课堂里的发现。'],
    [/英语演讲|英语课演讲/,'面对同学，用英语讲述自己准备的内容。'],
    [/化学复习/,'回到课堂练习，逐题梳理学过的知识。'],
    [/化学课/,'对照手边的学习材料，跟上老师的讲解。'],
    [/听写/,'听清词句，再在练习本上逐字写下来。'],
    [/PBL课程制作海报/,'翻开项目笔记，把准备放上海报的内容整理出来。'],
    [/生日会/,'和同学们一起分享蛋糕，给寿星送上祝福。'],
    [/出发/,'坐上开往金佛山的大巴，和身旁的伙伴一起出发。'],
    [/班级文化建设汇演/,'站到台前，把班级的故事讲给大家听。'],
    [/课堂活动/,'在座位上参加课堂活动，和同学交流。'],
    [/生涯规划/,'在课桌前写下自己的生涯规划。'],
    [/CCA嘉年华/,'在活动现场向同学介绍社团项目。'],
    [/批判性思维/,'在课堂上分享自己的判断和理由。'],
    [/化学pbl/,'在实验台前参加化学项目的实践。'],
    [/口语考试/,'隔着一张课桌，面对考官，用英语听问题、说出自己的想法。'],
    [/英语课|英语演讲/,'站到教室前面，用英语向同学介绍这次展示的主题。'],

    [/生物课使用显微镜/,'把玻片放上载物台，低下头，从目镜里观察。'],
    [/家政课做饭/,'从准备食材到动手烹饪，小组成员在操作台前分工合作。'],
    [/口语|发言|今日总结/,'轮到自己发言，把刚才的经历和想法讲给同学们听。'],
    [/回答问题/,'同学们把目光投向发言的方向，听听这道题还有什么想法。'],
    [/制作海报/,'把资料和想法整理到纸上，一起完成项目海报。'],
    [/柠檬精油/,'在实验台前处理柠檬，准备制作柠檬精油驱蚊剂。'],
    [/试镜|彩排/,'为冬日晚会排练节目，跟着同伴练习动作和配合。'],
    [/值日|清洁/,'擦白板、整理桌椅，和同伴一起收拾教室。'],
    [/写给|给初三/,'在信纸上，给初三的自己留一段话。'],
    [/食堂|吃饭/,'和同学坐在一桌，聊聊天，吃顿饭。'],
    [/队列/,'操场上，排好队伍，和前后排的同学对齐。'],
    [/合力制胜/,'大家握着一根绳，试着让两排人同时发力。'],
    [/生日会|吃蛋糕/,'和同学们围坐在一起，为过生日的伙伴庆祝。'],
    [/课下|课间|碎片/,'课间，镜头记录下同学们相处的片刻。'],
    [/小老师|讲题|答疑|问问题/,'和同伴一起看题，梳理解题步骤。'],
    [/自习|复习/,'翻开书本和练习，在座位上继续复习。'],
    [/物理|化学|生物|美术|生涯|国学|语文|政治|经商|心理|地理|课堂|PBL|班级文化/,'镜头记录了这堂课上的学习片段。']
  ];
  const sceneText=topic=>activities.find(([pattern])=>pattern.test(topic))?.[1]||'';
  const originals=window.growthSources.map(([id,week,topic,video,link,date])=>{
    date=date||dates[id]||'';
    const pick=byKey.get(link);
    return {id,week,topic,video,date,link,title:notes[id]?.title||pick?.title||topic,caption:notes[id]?.caption||pick?.caption||sceneText(topic),
      src:pick?.src||'album/growth/'+id+'.jpg',thumb:'album/growth/'+id+'.webp'};
  });
  const byClip=new Map();
  for(const [clip,seconds,src,title,caption] of window.growthCuts||[]){
    const id=clip+'@'+Math.round(seconds*1000);
    const n=notes[clip];
    // Only continuous, documented presentations keep the speaker attribution.
    notes[id]={names:title?n.names:[],kind:title?n.kind:'老师选片',seconds};
    if(!byClip.has(clip))byClip.set(clip,[]);
    byClip.get(clip).push({id,clip,seconds,src,thumb:src,title,caption});
  }
  const sources=originals.flatMap(x=>{
    const cuts=byClip.get(x.id);
    if(!cuts)return x;
    return [x,...cuts.map(k=>({...x,...k,link:'',title:k.title||x.topic,
      caption:k.caption||sceneText(x.topic)}))].sort((a,b)=>(notes[a.id]?.seconds??-1)-(notes[b.id]?.seconds??-1));
  });
  // Keep the original media keys stable, including old manual records and frame offsets.
  const catalog=new Map(sources.map(x=>[x.id,x]));
  for(const m of moves){
    const base=m.base&&catalog.get(m.base);
    const pic={...base,...m};
    if(m.seconds!=null&&base&&m.id!==base.id)pic.clip=base.id;
    if(!pic.src||!pic.thumb)continue;
    if(!catalog.has(m.id)){sources.push(pic);catalog.set(m.id,pic);}
    else Object.assign(catalog.get(m.id),pic);
    notes[m.id]={...notes[m.id],...m};
  }
  for(const [id,[src,thumb]] of Object.entries(hq)){
    const pic=catalog.get(id);
    if(pic){pic.src=src;pic.thumb=thumb;}
  }
  // Confirmed appearances live alongside the original name references. Older
  // manual backups can still apply, and removing one pupil never removes a group.
  const additions=[...(window.growthConfirmed||[]),...(window.growthSupplement||[])];
  for(const {id,source,week,date,topic,seconds,src,thumbs,provisional=false} of additions){
    const names=Object.keys(thumbs),video=seconds!=null;
    const pic={id,week,date,topic,video,src,thumb:thumbs[names[0]],thumbs,provisional,
      title:topic,caption:'',matchIds:[source]};
    if(video)pic.clip=source;
    primary[id]=names;
    notes[id]={names,kind:provisional?'补选待核':'已确认出镜',seconds};
    sources.push(pic);
    catalog.set(id,pic);
  }
  const stamp=pic=>{
    const parts=/(\d+)月(\d+)日/.exec(pic.date||'');
    const clock=pic.date?.match(/\d{1,2}:\d{2}/)?.[0]||'99:99';
    return (parts?pad(parts[1])+pad(parts[2]):'9999')+clock;
  };
  const ordered=(a,b)=>a.week-b.week||stamp(a).localeCompare(stamp(b))||
    ((a.clip||a.id)===(b.clip||b.id)?(notes[a.id]?.seconds??0)-(notes[b.id]?.seconds??0):0);
  sources.sort(ordered);
  if(catalog.has(seed[0]))Object.assign(catalog.get(seed[0]),{
    title:'晚自习 · 课桌上的名字',caption:'晚自习的教室里，桌牌上写着你的名字。翻回这一页，还记得那晚坐在你身旁的是谁吗？'
  });
  if(catalog.has(seed[1]))Object.assign(catalog.get(seed[1]),{
    title:'金佛山拓展 · 一起用餐',caption:'在金佛山，大家围坐在一起吃饭。还记得那顿饭，哪一道菜最先见了底吗？'
  });
  const review=(window.growthReview||[]).map(id=>catalog.get(id)).filter(Boolean);
  const weeks=[...new Set(sources.map(x=>x.week))];
  const treeNumbers=portraits.map((_,i)=>i+1);
  const templateTree=()=>treeNumbers.find(n=>matcher.name(n-1)==='张博鑫')||(!matcher.name(0)?1:0);
  const forStudent=n=>{
    const name=matcher.name(n-1);
    const ids=clues.filter(c=>c.name===name).map(c=>c.id);
    if(n===templateTree())ids.push(...review.map(p=>p.id));
    return [...new Set(ids)].filter(id=>candidates.has(id)&&(!cueNames[id]||cueNames[id]===name)).map(id=>catalog.get(id)).filter(Boolean);
  };
  const pending=(n=current)=>forStudent(n).filter(x=>clues.some(c=>c.name===matcher.name(n-1)&&c.id===x.id)&&!links.get(x.id)?.has(n)&&(links.get(x.id)?.size||0)<capacity(x.id)&&!skipped.has(x.id+'|待核:'+matcher.name(n-1)));
  function basis(id,n){
    const note=notes[id];
    if(!note)return '';
    if(note.trees?.includes(n))return '报到原片'+n;
    const name=matcher.name(n-1);
    if(note.names.includes(name))return name;
    if(seed.includes(id)&&n===templateTree())return '张博鑫';
    return '';
  }
  function updateLinks(){
    links=new Map();
    for(const [id,nums] of manual){
      const visible=[...nums].filter(n=>candidates.has(id)||Object.hasOwn(primary,id)&&(!primary[id].length||primaryFor(id,n)));
      if(visible.length)links.set(id,new Set(visible));
    }
    for(const id of Object.keys(notes))for(const n of treeNumbers){
      const ref=basis(id,n);
      if(!ref||!primaryFor(id,n)||contextOnly({id},n)||skipped.has(id+'|'+ref))continue;
      if(!links.has(id))links.set(id,new Set());
      links.get(id).add(n);
    }
  }
  function checked(obj) {
    if(!obj || obj.version!==1 || obj.classId!=='IG1.5-2026-1' || !Array.isArray(obj.items))throw Error('文件与本届成长之林不匹配');
    const result=new Map();
    for(const row of obj.items){
      if(!Array.isArray(row)||row.length!==2||!catalog.has(row[0])||!Array.isArray(row[1])||
        !row[1].length||row[1].some(n=>!treeNumbers.includes(n)))throw Error('照片或树号不存在，原记录已保留');
      if(result.has(row[0]))throw Error('记录里有重复的照片编号');
      result.set(row[0],new Set(row[1]));
    }
    return result;
  }
  function pack(){return {version:1,classId:'IG1.5-2026-1',items:Array.from(manual,([id,set])=>[id,[...set].sort((a,b)=>a-b)]),excluded:[...skipped]};}
  function exclusions(data){
    const rows=data.excluded||[];
    if(!Array.isArray(rows)||!rows.every(s=>{
      if(typeof s!=='string')return false;
      const [id,ref,...rest]=s.split('|');
      if(!rest.length&&catalog.has(id)&&ref?.startsWith('待核:'))return [...clues,...window.growthMoments.priorClues||[]].some(c=>c.id===id&&ref==='待核:'+c.name)||window.growthReview.includes(id);
      return !rest.length&&catalog.has(id)&&notes[id]&&(notes[id].names.includes(ref)||
        notes[id].trees?.some(n=>ref==='报到原片'+n||ref==='报到原片'));
    }))throw Error('无法核对排除项');
    // Older backups removed a whole collage. Keep their effect, but allow each tree to restore it separately.
    return new Set(rows.flatMap(s=>{
      const [id,ref]=s.split('|');
      return ref==='报到原片'?notes[id].trees.map(n=>s+n):[s];
    }));
  }
  const clone=value=>new Map([...value].map(([id,s])=>[id,new Set(s)]));
  // Published 2026-12-29. Load the reviewed assignments and exclusions together.
  // Keep any later browser edits, including explicit removals, in preference to the snapshot.
  const archive={version:1,classId:'IG1.5-2026-1',items:[
    ["a1af2c083f973465",[27]],
    ["9bdb7276b5f8e969",[27]],
    ["bf391398742c35ce",[4]],
    ["3dff171f26cc0020@4900",[27]],
    ["ae50de3d0f0ff9ad",[27]],
    ["b076b6abcb1f8bf4",[4]],
    ["19b43f8af631f82c",[1]],
    ["9eb154f62df41837@3800",[1]],
    ["b1ca27172cae984a",[1]],
    ["21d71ccc0e81c9a4",[2]],
    ["check08-c4ad5f20353a5bc9-3",[1]],
    ["check08-c4ad5f20353a5bc9-5",[28]],
    ["check08-a49979c50a9b5bfd-1",[14]],
    ["2b44cd1e06492776@8600",[27]],
    ["84e1919a9c43bf21",[3]],
    ["check08-ef1e7360a01c343f-2",[3]],
    ["4a7a19831d044849",[3]],
    ["a748a700cda5b8cf",[15]],
    ["check08-ef1e7360a01c343f-1",[4]],
    ["dadaed53c4631e2b",[4]],
    ["39a2f82bba4ba9c7",[4]],
    ["check08-4b3fbea686494125-1",[21]],
    ["ede8d5e60299f761",[21]],
    ["391db22ff727eb40",[21]],
    ["26bd2c062a1d4874",[21]],
    ["ccd2faaa8c0c36f7",[5]],
    ["check08-c4ad5f20353a5bc9-6",[16]],
    ["f9f6d2388b61ce5e",[6]],
    ["51b1474b075a3c34",[6]],
    ["9d2b468583c32520",[6]],
    ["a49979c50a9b5bfd",[6]],
    ["ea7215cdbab13229",[6]],
    ["3bc9ae99fb1e6263@7400",[11]],
    ["ff9f90a89eab93d7@15500",[11]],
    ["check08-c4ad5f20353a5bc9-7",[12]],
    ["c8af3094b2715117",[10]],
    ["check08-c4ad5f20353a5bc9-2",[7]],
    ["a475ffd89a0e1312",[8]],
    ["5a354eb830e624e9",[8]],
    ["e577126a531de3d6",[8]],
    ["406a02c3113bde02",[8]],
    ["16a40947158742b0",[9]],
    ["ce6fbc9c054b719f",[9]],
    ["d271e5f719bfa209",[9]],
    ["2830f41825437581",[9]],
    ["check08-ede8d5e60299f761-1",[9]],
    ["902de02c7a0017e8",[21]],
    ["d775f751f34f4585",[10]],
    ["a56f5e39e7ec78a2",[10]],
    ["0258fed0fd2c99eb",[10]],
    ["9b28b1f499262df9",[22]],
    ["aa64c69a920bf045@4000",[11]],
    ["329cf3af65771846@1900",[11]],
    ["d7322d85c742f758",[11]],
    ["9278fed1453ffd46",[12]],
    ["8e89a93f10489eb4",[13]],
    ["ef1e7360a01c343f",[13]],
    ["f98462a6454b93b0",[13]],
    ["6bde164816a573ee",[13]],
    ["3bd9038a9da8d583",[13]],
    ["0dade01d2c07667f",[15]],
    ["96dea088bc7f530c",[15]],
    ["1886bd467f707be8",[27]],
    ["56e6a2d2d36af894",[16]],
    ["666acb42b9abb8ac",[24]],
    ["check08-c4ad5f20353a5bc9-1",[5]],
    ["1a7908617d683d9b",[17]],
    ["c8a249fb58920793@1200",[18]],
    ["e23e10f4504d8a5e",[18]],
    ["a8949090be446c0d",[18]],
    ["4b3fbea686494125",[18]],
    ["check08-c4ad5f20353a5bc9-8",[18]],
    ["1cdd422ae61d1369",[19]],
    ["2b1c2a7efb2e15e6",[19]],
    ["check08-16a40947158742b0-2",[20]],
    ["check08-d271e5f719bfa209-1",[20]],
    ["e7711a6e061da171",[20]],
    ["7faebbe2b88c84be",[21]],
    ["check08-c4ad5f20353a5bc9-4",[21]],
    ["f7158d3c211e8749",[22]],
    ["check08-4a7a19831d044849-1",[22]],
    ["15d15f0508c44321",[22]],
    ["397ddbd3c9dacefa",[22]],
    ["check08-16a40947158742b0-1",[25]],
    ["check08-8e89a93f10489eb4-1",[25]],
    ["7a6a4f0b12a62bbf@5600",[25]],
    ["c4ad5f20353a5bc9",[25]]
  ],excluded:[
    "21d71ccc0e81c9a4|待核:张博鑫",
    "check08-a49979c50a9b5bfd-1|待核:黄嘉成",
    "84e1919a9c43bf21|待核:黄嘉成",
    "7a6a4f0b12a62bbf@14750|待核:唐子墨",
    "a748a700cda5b8cf|待核:唐子墨",
    "check08-4b3fbea686494125-1|待核:陈吉美",
    "ede8d5e60299f761|待核:陈吉美",
    "391db22ff727eb40|待核:陈吉美",
    "26bd2c062a1d4874|待核:陈吉美",
    "check08-c4ad5f20353a5bc9-6|待核:税若骊",
    "3bc9ae99fb1e6263@7400|待核:刘雨昂",
    "ff9f90a89eab93d7@15500|待核:刘雨昂",
    "check08-c4ad5f20353a5bc9-7|待核:刘雨昂",
    "c8af3094b2715117|待核:朱子昂",
    "902de02c7a0017e8|待核:唐琬婷",
    "b4971048243082e7|待核:唐琬婷",
    "9b28b1f499262df9|待核:唐琬婷",
    "9278fed1453ffd46|待核:周宇飞",
    "1886bd467f707be8|待核:Alison",
    "666acb42b9abb8ac|待核:庞卓宸",
    "check08-c4ad5f20353a5bc9-1|待核:庞卓宸",
    "7d7c26159359fd6c|待核:李沁诺"
  ]};
  let manual=checked(archive),skipped=exclusions(archive),links=new Map(),undo=null,storageIssue='',current=1,bookPhotos=[],at=0;
  try{const existing=localStorage.getItem(key);if(existing){const data=JSON.parse(existing),m=checked(data);skipped=exclusions(data);manual=m;}}
  catch{storageIssue='无法读取本机记录，请先检查备份。';}
  const getPhotos=n=>sources.filter(x=>links.get(x.id)?.has(n)).map(x=>
    x.thumbs?{...x,thumb:x.thumbs[matcher.name(n-1)]||x.thumb}:x);
  const contextKinds=new Set(['桌牌','获奖名单','课堂原声点名','家长发言','署名作品','任命名单','课堂点名屏','报到原片']);
  const contextOnly=(x,n)=>!manual.get(x.id)?.has(n)&&
    (contextKinds.has(notes[x.id]?.kind)||x.id==='7faebbe2b88c84be');
  function reviewedPhotos(n,own){
    const selected=window.ForestReview?.confirmed(matcher.name(n-1))||[];
    return selected.filter(a=>[a.id,...a.matchIds].some(id=>primaryFor(id,n)||candidates.has(id))&&!own.some(x=>[a.id,...a.matchIds].includes(x.id)||a.matchIds.includes(x.clip)||x.src===a.src||x.play===a.src))
      .map(a=>{
        const m=+a.day.slice(0,2),d=+a.day.slice(2);
        const w=1+Math.floor((Date.UTC(2026,m-1,d)-Date.UTC(2026,7,30))/604800000);
        return {...a,reviewed:true,week:w===13?12:w,date:'班群 '+m+'月'+d+'日 '+a.time,
          play:a.video?a.src:null,src:a.video?a.thumb:a.src,caption:a.note||''};
      });
  }
  const appearances=n=>{
    const own=getPhotos(n).filter(x=>!contextOnly(x,n));
    return [...own,...reviewedPhotos(n,own)].sort(ordered);
  };
  const cueFor=(x,n)=>clues.find(c=>c.id===x.id&&c.name===matcher.name(n-1));

  const sourceCount=items=>new Set(items.map(x=>x.clip||x.id)).size;
  const distinctCount=n=>sourceCount(appearances(n));
  const minimum=18,maximum=25;
  const inRange=n=>n>=minimum&&n<=maximum;
  const targetText=minimum+'–'+maximum+' 张';
  const countHint=n=>n<minimum?'还差 '+(minimum-n)+' 张':n>maximum?'超出 '+(n-maximum)+' 张':'';
  function classTotals(){
    const rows=treeNumbers.map(appearances);
    const enough=rows.filter(items=>inRange(items.length)).length;
    const all=rows.flat(),extra=all.filter(x=>x.provisional).length;
    return enough+'/'+rows.length+' 人有 '+targetText+' · 共 '+all.length+' 张'+(extra?'（含 '+extra+' 张补选待核）':'');
  }
  // Pair by confirmed name, never by the order in the source notebook.
  const praiseByName=new Map();
  for(const [name,day,time,title,text,period,remarks] of window.growthPraise||[]){
    if(!praiseByName.has(name))praiseByName.set(name,[]);
    const entries=praiseByName.get(name);
    if(!entries.some(x=>x.day===day&&x.time===time&&x.title===title)){
      entries.push({day,time,title,text,period,remarks});
    }
  }
  // Match each group's attachments to a dated commendation, not a tree number.
  // A shared photograph may belong to several students, but only once per person.
  for(const media of window.growthEventMedia||[]){
    const {name,day,time,id,src,thumb}=media;
    const entries=praiseByName.get(name);
    const entry=entries?.find(row=>row.day===day&&row.time===time);
    if(!entry||!id||!src||!thumb||entries.some(row=>row.media?.some(x=>x.id===id||x.src===src)))continue;
    (entry.media??=[]).push(media);
  }
  const praiseFor=n=>praiseByName.get(matcher.name(n-1))||[];
  const topics={
    '周末实践':/周末|星光榜|立冬|茶食|节气日志/,
    '立冬茶食':/立冬|茶食|节气日志/,
    '布置教室':/布置|班级文化/,
    '晚自习复习':/复习/,
    '消防安全':/消防/
  };
  function journalEntries(n,annotations=new Map()){
    const name=matcher.name(n-1),entries=praiseFor(n);
    const confirmed=name?window.ForestReview?.confirmed(name)||[]:[];
    if(!confirmed.length&&!entries.some(row=>row.media))return entries;
    // Keep a student's existing album or attachment as the single display source.
    // A still and its video, or two differently named copies, share an identity.
    const used=new Map();
    function register(item){
      const ids=[item.id,item.clip,item.src,...(item.matchIds||[]),...(item.already||[])]
        .filter(Boolean).map(id=>String(id).replace(/@\d+$/,'').replace(/[?#].*$/,''));
      const existing=ids.map(id=>used.get(id)).find(Boolean);
      for(const id of ids)if(!used.has(id))used.set(id,existing||item);
      return existing;
    }
    // Match the photos actually shown by timelinePhotos, including after a filter change.
    const old=getPhotos(n).filter(isTimelinePhoto);
    old.forEach(register);
    const rows=entries.map(row=>({...row,media:row.media?.map(m=>({...m})).filter(m=>!register(m))||[]}));
    for(const item of [...confirmed].sort((a,b)=>(a.day+a.time).localeCompare(b.day+b.time))){
      const {day,time,topic}=item;
      const media={...item,reviewed:true,reviewNote:item.note?.trim()||'',note:''};
      const existing=register(media);
      if(existing){
        if(old.includes(existing))annotations.set(existing.id,media);
        else {existing.reviewed=true;existing.reviewNote=media.reviewNote;}
        continue;
      }
      const rule=topics[topic];
      let row=rows.find(r=>r.day===day&&(r.standalone?r.title===topic:rule?.test(r.title+r.text)));
      if(!row){
        row={day,time:time||'',title:topic||'班群影像',standalone:true,media:[]};
        rows.push(row);
      }
      row.media.push(media);
    }
    // A class announcement or a mention of a group doesn't put its photo into anyone's album.
    for(const row of rows)row.media=row.media.filter(m=>m.reviewed||
      moves.some(x=>x.names.includes(name)&&(x.id==='ev-'+m.id||x.play===m.src||x.src===m.src)));
    return rows;
  }
  let timeline=false, praiseOnly=true,month="";
  const sym=(p,cls='')=>'<svg class="'+cls+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+p+'"/></svg>';
  const x=sym('M6 6l12 12M6 18L18 6'),back=sym('M15 5l-7 7 7 7'),next=sym('M9 5l7 7-7 7');
  const plus=sym('M5 12h14M12 5v14'), zoom=sym('M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6');
  const leaf=sym('M5 19C-1 10 10 4 21 3c0 11-4 19-14 16m-4 3 12-12');
  const playIcon=sym('M7 4v16l13-8z');
  const photoIcon=sym('M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M16 9h.1','gbPhotoIcon');
  const action=(parent,label,handler,cls='')=>{
    const b=document.createElement('button');
    b.type='button';b.className=cls;b.setAttribute('aria-label',label);
    b.onclick=handler;parent.append(b);return b;
  };
  q('trailLeaves').insertAdjacentHTML('afterend','<div id="groveTools" hidden><button type="button" id="groveQueue" hidden></button><button type="button" id="groveMatch">配对姓名 <span id="groveCount"></span></button><button type="button" id="groveManage">'+plus+'整理成长照</button><button type="button" id="groveSingles" hidden></button><span id="groveHint"></span></div>');
  q('groveSingles').insertAdjacentHTML('beforebegin','<button id="groveCast" type="button">补齐个人照</button>');
  if(window.ForestReview&&!window.peakMediaVersion?.bundled)q('groveCast').insertAdjacentHTML('afterend','<a id="groveReview" href="review.html">确认班群影像</a>');
  app.insertAdjacentHTML('beforeend',`
    <dialog id="treeBook" class="growthUI" aria-labelledby="gbTitle">
      <header class="ghead"><div class="gbrand">${leaf}<div><small>砺行班　/　成长之林</small><a id="gbReturn" href="review.html" hidden>← 回到影像确认</a><h2 id="gbTitle"></h2></div></div>
        <div class="gactions"><button id="gbTree" ${camera?'':'hidden'}>去看这棵树</button><button id="gbEarlier" aria-label="上一位同学">${back}</button><button id="gbLater" aria-label="下一位同学">${next}</button><button id="gbClose" aria-label="返回成长之林">${x}</button></div>
      </header>
      <div class="gbContent">
        <section id="gbTimeline" aria-label="成长时间线" hidden>
          <header><div><small>2026　/　砺行班</small><h3 id="gbPraiseTitle">班群夸夸</h3></div>
            <select id="gbMonth" aria-label="按月份查看夸夸"></select><button type="button" id="gbOnly" aria-pressed="false">只看表扬</button>
          </header>
          <div id="gbStream" tabindex="0" aria-label="按时间排列的成长记录"></div>
        </section>
        <div class="gbFeature">
          <div class="gbPhoto">
            <button id="gbLarge" aria-label="查看大图"><img alt="">${zoom}</button>
            <button id="gbPrev" aria-label="上一张">${back}</button>
            <button id="gbNext" aria-label="下一张">${next}</button>
          </div>
          <div class="gbCaption" aria-live="polite"><small id="gbWeek"></small><h3 id="gbHeading"></h3><p id="gbText"></p><small id="gbSource"></small></div><button id="gbLatest" hidden></button><section id="gbVerify" hidden><img alt=""><div><strong></strong><small></small></div><button id="gbYes">是本人</button><button id="gbNo">排除</button><select id="gbReassign" aria-label="改给其他同学"></select></section>
        </div>
        <aside class="gbSide">
          <div class="gbTabs"><button id="gbPersonal">出镜照</button><button type="button" id="gbDiary" aria-controls="gbTimeline" hidden>${leaf}班群夸夸<span></span></button></div>
          <div id="gbChapters" role="navigation" aria-label="按日期查找表扬" hidden></div>
          <div id="gbList"></div>
          <div id="gbFoot"><p id="gbHelp"></p><button id="gbCast" class="gprimary">看图确认出镜</button><button id="gbAdd">${plus}按周选片</button>
          <button id="gbPlay" hidden>播放片段</button><button id="gbRemove" hidden>从这棵树移除</button><button id="gbUndo" hidden>撤销上次修改</button></div>
        </aside>
      </div>
    </dialog>
    <dialog id="treeDesk" class="growthUI" aria-labelledby="gdTitle">
      <header class="ghead">
        <div class="gbrand">${leaf}<div><small>成长之林　/　按周整理</small><h2 id="gdTitle">整理成长照</h2></div></div>
        <div class="gactions"><button id="gdExport">导出记录</button><button id="gdImport">导入记录</button>
        <input id="gdFile" type="file" accept="application/json,.json" hidden>
        <button id="gdClose" aria-label="完成整理">${x}</button></div>
      </header>
      <div class="gdWeekBar" aria-label="按周筛选"></div>
      <div class="gdContent">
        <div class="gdCollection">
          <div class="gdFilters">
            <select id="gdActivity" aria-label="筛选活动"></select>
            <select id="gdType" aria-label="筛选影像类型"><option value="all">全部影像</option><option value="photo">照片</option><option value="video">视频静帧</option></select>
            <label><input type="checkbox" id="gdOnly">未归档</label>
          </div>
          <div class="gdTools"><span id="gdTotal"></span><button id="gdAll">全选本页</button><button id="gdClear">清空已选</button></div>
          <div id="gdGrid"></div>
          <div id="gdSingle" hidden><img alt=""><div><button id="gdPrevious">上一张</button><span></span><button id="gdSkip">跳过</button></div></div>
        </div>
        <aside class="gdPeople">
          <div class="gdPeopleTitle"><h3>放到谁的树上？</h3><button id="gdDeselect">清空</button></div>
          <p>只选清楚的主角，双人近照可选两人。</p>
          <div id="gdTrees"></div>
          <div id="gdSelected"></div>
        </aside>
      </div>
      <footer class="gdBottom">
        <div><span id="gdStatus" role="status"></span><small>保存在此浏览器。换设备或打开离线版前，请先导出记录。</small></div>
        <button id="gdUndo" disabled>撤销</button><button id="gdCommit" class="gprimary" disabled>确认归档</button>
      </footer>
    </dialog>
    <dialog id="growthZoom" class="growthUI" aria-label="放大查看">
      <img alt=""><video id="gzVideo" controls playsinline muted preload="none" hidden></video>
      <button id="gzClose" aria-label="关闭大图">${x}</button>
      <button id="gzBack" aria-label="前一张">${back}</button><button id="gzNext" aria-label="后一张">${next}</button>
      <footer><span></span><button id="gzChoice" class="gprimary"></button></footer>
    </dialog>`);
  const book=q('treeBook'),desk=q('treeDesk'),large=q('growthZoom');
  const singles=sources.filter(x=>candidates.has(x.id)&&notes[x.id]?.single);
  const unfiled=()=>singles.filter(x=>!links.has(x.id));
  const matcher=window.createNameMatcher(app,()=>{
    updateLinks();drawCounts();
    if(book.open)showBook();
    if(desk.open){renderPeople();renderGrid();}
  },backToGrove);
  updateLinks();
  const treeLabel=n=>'第 '+pad(n)+' 棵树'+(matcher.name(n-1)?' · '+matcher.name(n-1):'');
  q('groveMatch').onclick=()=>matcher.open();
  const status=message=>{q('gdStatus').textContent=storageIssue||message;};
  function drawCounts(){
    let count=0,written=0;
    [...q('trailLeaves').children].forEach((b,i)=>{
      const n=appearances(i+1).length;
      const total=praiseFor(i+1).length;
      written+=total;
      const label=treeLabel(i+1)+' · 入学照'+(n?'和 '+n+' 张出镜照':' · 待补出镜照')+(total?' · '+total+' 条表扬':'');
      b.querySelector('span').textContent=matcher.name(i)||pad(i+1);
      const extra=pending(i+1).length; b.classList.toggle("needsCheck",!!extra);b.dataset.check=extra||"";if(extra){b.title+=" · 待核 "+extra+" 张";b.setAttribute("aria-label",b.title)}
      if(n)count++;
      b.title=label+(extra?' · 待核 '+extra+' 张':'');b.setAttribute('aria-label',b.title);b.classList.toggle('hasGrowth',!!n);
    });
    q('groveCount').textContent=matcher.count()+'/'+treeNumbers.length;
    const openCount=new Set(treeNumbers.flatMap(n=>pending(n).map(x=>x.id))).size;
    q('groveQueue').hidden=!openCount;
    q('groveQueue').textContent='逐张核对 · '+openCount+' 张';
    const left=unfiled().length;
    q('groveSingles').hidden=!left;
    q('groveSingles').textContent='第 5 周 · 登山单人照待确认（'+left+'）';
    q('groveHint').textContent=matcher.count()?classTotals()+' · 入学照另计':'配对后，署名素材会自动放入相册';
    q('gdUndo').disabled=!undo;q('gbUndo').hidden=!undo;
  }
  function write(nextMap,excluded=skipped,remember=true){
    undo=remember?{manual,skipped}:null;manual=nextMap;skipped=excluded;updateLinks();
    try{localStorage.setItem(key,JSON.stringify(pack()));storageIssue='';}
    catch{storageIssue='当前浏览器不能保存。请在关闭前导出记录。';}
    drawCounts();
  }
  const copyMap=()=>clone(manual);
  function restore(){
    if(!undo)return;
    write(undo.manual,undo.skipped,false);
    if(book.open)showBook();
    if(desk.open){
      if(quick){focusSingle(lastQuickId);return;}
      renderGrid();renderPeople();status('已撤销上次修改');
    }
  }
  q('gbUndo').onclick=q('gdUndo').onclick=restore;
  drawCounts();

  const dateText=item=>item.date?.replace('文件创建于 ','文件时间 ')||'日期未记录';
  function dateFor(item){return weekLabel(item.week)+'　'+dateText(item);}
  const stream=q('gbStream'),chapters=q('gbChapters');
  const dateLabel=x=>x.period||Number(x.day.slice(0,2))+'月'+Number(x.day.slice(2))+'日';
  const reviewLabel=m=>[m.id?.startsWith('study-')?'已确认本人出镜':'已确认归属',m.reviewNote].filter(Boolean).join(' · ');
  function eventStrip(body,row,date){
    const strip=document.createElement('div');
    strip.className='gbEventMedia';
    strip.setAttribute('role','group');
    strip.setAttribute('aria-label',row.title+' · 班群影像');
    const note=row.media.some(m=>m.reviewed&&m.id.startsWith('study-'))?'同晚复习组图，已核实的照片下方有出镜标记。':row.media.find(item=>item.note)?.note;
    if(note){
      const context=document.createElement('p');
      context.className='gbFilmCaption';
      context.textContent=note;
      body.append(context);
    }
    body.append(strip);
    row.media.forEach((media,index)=>{
      const {video,thumb,title,duration}=media;
      const label=title||row.title;
      const b=action(strip,(video?'播放视频':'查看照片')+' · '+label,
        ()=>openZoom(false,index,{items:row.media,date,title:row.title}));
      b.title=label;
      const img=new Image();img.alt='';img.src=thumb;b.append(img);
      const tag=document.createElement('span');
      tag.innerHTML=video?playIcon:photoIcon;
      const sec=Math.round(duration);
      tag.append(video?(sec>0?Math.floor(sec/60)+':'+pad(sec%60):'视频'):'照片');
      b.append(tag);
      const caption=document.createElement('strong');caption.textContent=label;b.append(caption);
      if(media.reviewed){
        const detail=document.createElement('em');
        detail.textContent=reviewLabel(media);
        b.append(detail);
        b.setAttribute('aria-label',b.getAttribute('aria-label')+' · '+detail.textContent);
      }
    });
  }
  function isTimelinePhoto(item){
    return !item.verify&&!item.entry&&!item.play&&!item.reviewed&&!item.id?.startsWith('ev-');
  }
  function timelinePhotos(){
    const photos=new Map();
    bookPhotos.forEach((item,i)=>{
      if(!isTimelinePhoto(item))return;
      const date=/(\d+)月(\d+)日/.exec(item.date||'');
      // File timestamps and inferred dates keep their original qualifications.
      // Use the week only for ordering when the actual day isn't known.
      const start=new Date(Date.UTC(2026,7,30+(item.week-1)*7));
      const day=date?pad(date[1])+pad(date[2]):pad(start.getUTCMonth()+1)+pad(start.getUTCDate());
      const label=!date?weekLabel(item.week):(item.date.includes('推算')?'约':item.date.includes('文件')?'文件 ':'')+dateLabel({day});
      if(!photos.has(label))photos.set(label,{day,time:item.date?.match(/\d\d:\d\d/)?.[0]||'',label,images:[]});
      photos.get(label).images.push(i);
    });
    return [...photos.values()];
  }
  function renderTimeline(entries){
    const hasStandalone=entries.some(row=>row.standalone);
    const rows=entries.filter(row=>!praiseOnly||!row.standalone).map(row=>({...row}));
    if(!praiseOnly)for(const scene of timelinePhotos()){
      // Some students have an award photo for only part of the same ceremony.
      const ceremony=rows.find(row=>row.day===scene.day&&row.text?.includes('期中表彰')&&
        row.text.includes('之星')&&scene.images.every(i=>bookPhotos[i].title.endsWith('之星')));
      if(ceremony)ceremony.images=scene.images;
      else rows.push(scene);
    }
    rows.sort((a,b)=>a.day.localeCompare(b.day)||a.time.localeCompare(b.time));
    stream.replaceChildren();chapters.replaceChildren();
    const dates=new Set(entries.map(e=>e.day.slice(0,2)));
    if(!dates.has(month))month='';
    const menu=q('gbMonth');
    menu.replaceChildren(new Option('全部月份',''),...[...dates].sort().map(d=>new Option(Number(d)+' 月',d)));
    menu.hidden=dates.size<2;
    menu.value=month;
    if(month)for(let i=rows.length-1;i>=0;i--)if(rows[i].day.slice(0,2)!==month)rows.splice(i,1);
    q('gbPraiseTitle').textContent=praiseOnly?'班群夸夸':'成长时间线';
    q('gbOnly').setAttribute('aria-pressed',praiseOnly);
    q('gbOnly').textContent=praiseOnly?'配上照片':'只看夸夸';
    q('gbOnly').hidden=(!hasStandalone&&bookPhotos.length===1)||!entries.some(row=>!row.standalone);
    const add=(parent,tag,txt,cls='')=>{
      const el=document.createElement(tag);el.className=cls;el.textContent=txt;parent.append(el);return el;
    };
    const mixed=!praiseOnly;
    chapters.setAttribute('aria-label',mixed?'按日期查找成长记录':'按日期查找表扬');
    add(chapters,'h3',mixed?'成长目录':'夸夸目录');
    const jumps=add(chapters,'div','','gbJumps');
    const reached=[];
    for(const row of rows){
      const photo=!!row.label,date=photo?row.label:dateLabel(row);
      const article=add(stream,'article','',photo?'gbScene':row.standalone?'gbMemory':'gbMention');
      const stamp=add(article,'small',date,'gbStamp');
      if(row.remarks?.length){add(stamp,'time',row.time);const wk=row.remarks[0][3];if(wk)add(stamp,'em','第 '+wk+' 周');}
      const body=add(article,'div','','gbEntry');
      if(!photo){
        if(row.remarks){
          for(const [by,topic,note] of row.remarks){
            const part=add(body,'div','','gbRemark');
            const line=add(part,'div','','gbByline');
            add(line,'span',by,'gbBy');
            add(line,'h3',topic);
            add(part,'p',note);
          }
        }else{
          add(body,'h3',row.title);
          add(body,'small',['班群影像',row.time].filter(Boolean).join(' · '));
        }
        if(row.media?.length)eventStrip(body,row,date);
      }
      if(row.images){
        const strip=add(body,'div','','gbFilm');
        for(const i of row.images){
          const pic=bookPhotos[i];
          const b=action(strip,'放大查看 · '+pic.title,()=>openZoom(false,i));
          b.title=dateFor(pic)+' · '+pic.title;
          const img=new Image();img.alt=pic.title;img.src=pic.thumb;b.append(img);
        }
        add(body,'p',[...new Set(row.images.map(i=>{
          const pic=bookPhotos[i];
          return pic.confirmation?pic.title+'（'+reviewLabel(pic.confirmation)+'）':pic.title;
        }))].join('  ·  '),'gbFilmCaption');
      }
      if(photo)continue;
      const jump=action(jumps,date+' · '+row.title,()=>{
        stream.scrollTop+=article.getBoundingClientRect().top-stream.getBoundingClientRect().top-8;
        for(const [el,button] of reached){
          el.classList.toggle('isReading',el===article);
          button.setAttribute('aria-current',String(button===jump));
        }
      });
      add(jump,'small',date);add(jump,'span',row.title);
      if(row.media?.length){
        const clip=row.media.some(x=>x.video);
        jump.classList.add('hasMedia');
        if(row.media.some(m=>m.reviewed))jump.classList.add('hasConfirmation');
        jump.insertAdjacentHTML('beforeend',clip?playIcon:photoIcon);
        jump.setAttribute('aria-label',date+' · '+row.title+' · '+row.media.length+' 份班群影像');
      }
      reached.push([article,jump]);
    }
    add(chapters,'p','时间为班群发布时间。内容根据群消息摘编，同条消息中的不同评价分开列出。');
    stream.scrollTop=0;
  }
  q('gbMonth').onchange=()=>{month=q('gbMonth').value;renderTimeline(journalEntries(current));};
  q('gbOnly').onclick=()=>{praiseOnly=!praiseOnly;renderTimeline(journalEntries(current));};
  function showBook(preferId){
    const own=appearances(current);
    const annotations=new Map();
    const entries=journalEntries(current,annotations);
    const praiseCount=praiseFor(current).length;
    if(!praiseCount)praiseOnly=false;
    if(!entries.length||preferId)timeline=false;
    book.classList.toggle('reading',timeline);
    q('gbDiary').hidden=!entries.length;
    const scenes=entries.filter(row=>row.media?.length).length;
    q('gbDiary').querySelector('span').textContent=praiseCount+' 条';
    q('gbDiary').setAttribute('aria-pressed',timeline);
    q('gbTimeline').hidden=chapters.hidden=!timeline;
    book.querySelector('.gbFeature').hidden=q('gbList').hidden=q('gbFoot').hidden=timeline;
    const queue=pending();
    const attached=own.map(x=>{
      const cue=cueFor(x,current);
      const archived=confirmedAtArchive.find(([id,n])=>id===x.id&&n===current);
      if(archived&&manual.get(x.id)?.has(current))return {...x,title:archived[2],caption:archived[3]};
      if(manual.get(x.id)?.has(current)&&(cue||!basis(x.id,current)||contextKinds.has(notes[x.id]?.kind))){
        return {...x,title:cue?.title||(x.single||notes[x.id]?.single?'金佛山 · 金龟朝阳':x.kind==='老师选片'?x.title:x.topic),caption:descriptions[x.id]||sceneText(x.topic)||x.caption||''};
      }
      const individual=notes[x.id]?.details?.[matcher.name(current-1)];
      return individual?{...x,...individual}:x;
    }).map(pic=>{
      const confirmation=annotations.get(pic.id);
      return confirmation?{...pic,confirmation,caption:[pic.caption,reviewLabel(confirmation)].filter(Boolean).join('　')}:pic;
    });
    for(const pic of queue){
      if(attached.some(a=>a.id===pic.id))continue;
      const c=cueFor(pic,current);if(!c)continue;
      attached.push({...pic,verify:true,reason:c.reason,title:c.title||pic.title,caption:descriptions[pic.id]||pic.caption||''});
    }
    attached.sort(ordered);
    const portrait=portraits[current-1];
    bookPhotos=[{...portrait,week:1,title:'入学那天',date:'报到日',topic:'新生报到',entry:true},...attached];
    q('gbTitle').textContent=treeLabel(current);
    q('gbPersonal').textContent=timeline?'返回出镜照':queue.length?'已收 '+own.length+' · 待核 '+queue.length:'出镜照 · '+own.length+' 张';
    q('gbPersonal').setAttribute('aria-pressed',!timeline);
    q('gbPersonal').disabled=!timeline;
    if(timeline){renderTimeline(entries);return;}
    const remaining=pending().length;
    q('gbCast').textContent=remaining?'核对本人 · '+remaining+' 张':'补充照片';
    const extra=own.filter(x=>x.provisional).length;
    q('gbHelp').textContent=storageIssue||[remaining?'已收 '+own.length+' 张 · 待核 '+remaining+' 张':sourceCount(own)+' 份原片',
      extra?'补选待核 '+extra+' 张':'',countHint(own.length),'入学照另计'].filter(Boolean).join(' · ');
    q('gbHelp').hidden=!q('gbHelp').textContent;
    const list=q('gbList');list.replaceChildren();
    bookPhotos.forEach((item,i)=>{
      const label=(item.verify?'待核 · ':item.provisional?'补选 · ':'')+item.title;
      const b=action(list,dateFor(item)+' · '+label,()=>turn(i),'gbRow');
      b.innerHTML='<img loading="lazy" src="'+item.thumb+'" alt=""><span><small></small><strong></strong></span>';
      b.classList.toggle('verifyPhoto',!!item.verify);
      b.querySelector('small').textContent=dateFor(item);
      b.querySelector('strong').textContent=label;
      b.title=dateFor(item)+' · '+label;
    });
    const selected=preferId?bookPhotos.findIndex(x=>x.id===preferId):0;
    turn(Math.max(0,selected));
  }
  function presentPhoto(img,item){
    img.classList.remove('magnified');
    const thumb=item.thumb;
    if(thumb&&thumb!==item.src&&!thumb.startsWith('data:')){
      img.style.background='center/contain no-repeat url("'+thumb+'")';
      img.onload=()=>{img.style.background='';img.onload=null;};
    }else{img.style.background='';img.onload=null;}
    // Remove the previous decoded frame before the teacher can confirm the new one.
    if(img.getAttribute('src')!==item.src){
      img.removeAttribute('src');
      img.src=item.src;
    }else if(img.complete)img.style.background='';
  }
  function turn(index){
    at=(index+bookPhotos.length)%bookPhotos.length;
    const item=bookPhotos[at],img=q('gbLarge').firstElementChild;
    presentPhoto(img,item);img.alt=item.title;
    q('gbWeek').textContent=[weekLabel(item.week),dateText(item),item.topic===item.title?'':item.topic,(at+1)+' / '+bookPhotos.length].filter(Boolean).join(' · ');
    q('gbHeading').textContent=(item.provisional?'补选待核 · ':'')+item.title;
    const t=notes[item.id]?.seconds;
    const still=item.video&&t!=null?'视频 '+pad(Math.floor(t/60))+':'+(t%60).toFixed(2).padStart(5,'0'):'';
    q('gbSource').textContent=still;
    q('gbSource').hidden=!still;
    q('gbText').textContent=item.entry?'背上书包，来到砺行班。':(item.caption||'');
    q('gbText').hidden=!q('gbText').textContent;
    q('gbPlay').hidden=!item.play;
    q('gbPlay').onclick=()=>openZoom(false,0,{items:[{...item,src:item.play,video:true}],title:item.title,date:dateFor(item)});
    q('gbWeek').parentElement.scrollTop=0;
    q('gbRemove').hidden=!item.id||item.reviewed||item.verify;
    showReview(item);
    q('gbPrev').hidden=q('gbNext').hidden=bookPhotos.length<2;
    const list=q('gbList');
    [...list.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===at));
    list.children[at]?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function openTree(number,read=false){
    reviewingAll=false;current=number;mark(number-1);timeline=read;
    const fromReview=window.ForestReview&&location.hash.startsWith('#student=');
    q('gbReturn').hidden=!fromReview;
    book.querySelector('.gbrand small').hidden=!!fromReview;
    month='';if(!book.open)praiseOnly=true;
    if(!book.open)book.showModal();
    showBook();
  }
  function openFirstMedia(){
    const n=treeNumbers.find(i=>journalEntries(i).some(row=>row.media?.some(m=>m.video)))||
      treeNumbers.find(i=>journalEntries(i).some(row=>row.media?.length));
    openTree(n||1,true);
    const first=chapters.querySelector('.hasMedia:has(svg:not(.gbPhotoIcon))')||chapters.querySelector('.hasMedia');
    first?.scrollIntoView({block:'nearest',inline:'nearest'});
    first?.click();
  }
  function locateConfirmation(){
    const first=chapters.querySelector('.hasConfirmation');
    first?.scrollIntoView({block:'nearest',inline:'nearest'});
    first?.click();
  }
  function openStudent(name){
    const student=name&&treeNumbers.find(i=>matcher.name(i-1)===name);
    if(!student)return false;
    praiseOnly=false;
    openTree(student,true);
    locateConfirmation();
    return true;
  }
  function refreshReview(){
    drawCounts();
    if(!book.open)return;
    const top=stream.scrollTop,left=chapters.querySelector('.gbJumps')?.scrollLeft;
    // The local preview may fetch persisted decisions just after the initial render.
    const awaiting=timeline&&!top&&!praiseOnly&&!chapters.querySelector('.hasConfirmation')&&
      location.hash==='#student='+encodeURIComponent(matcher.name(current-1));
    if(eventGroup&&large.open)large.close();
    showBook(!timeline?bookPhotos[at]?.id:null);
    if(awaiting)locateConfirmation();
    else if(timeline){
      stream.scrollTop=top;
      if(left)chapters.querySelector('.gbJumps').scrollLeft=left;
    }
  }
  window.addEventListener('forest-review-change',refreshReview);
  window.addEventListener('pageshow',e=>{if(e.persisted&&window.ForestReview)refreshReview();});
  q('gbDiary').onclick=()=>{reviewingAll=false;if(!timeline){praiseOnly=true;month='';timeline=true;showBook();}};
  q('gbLatest').onclick=()=>{reviewingAll=false;const last=praiseFor(current).at(-1);timeline=true;praiseOnly=true;month=last?.day.slice(0,2)||'';showBook();chapters.querySelector('.gbJumps button:last-child')?.click();};
  q('gbPersonal').onclick=()=>{timeline=false;showBook();};
  q('gbPrev').onclick=()=>turn(at-1);q('gbNext').onclick=()=>turn(at+1);
  q('gbEarlier').onclick=()=>openTree(current===1?treeNumbers.length:current-1,timeline);
  q('gbLater').onclick=()=>openTree(current===treeNumbers.length?1:current+1,timeline);
  q('gbClose').onclick=()=>book.close();
  book.addEventListener('close',()=>{if(['#growth','#highlights','#check'].includes(location.hash)||location.hash.startsWith('#student='))history.replaceState(null,'','#grove');});
  q('gbTree').onclick=()=>{book.close();focusTree(current-1);};
  q('gbRemove').onclick=()=>{
    const item=bookPhotos[at];if(item.reviewed||!item.id)return;
    const update=copyMap();
    const ids=update.get(item.id);ids?.delete(current);
    if(!ids?.size)update.delete(item.id);
    const excluded=new Set(skipped),ref=basis(item.id,current);
    if(ref)excluded.add(item.id+'|'+ref);
    const neighbor=bookPhotos[at+1]||bookPhotos[at-1];
    write(update,excluded);showBook(neighbor?.id);
  };
  let reviewingAll=false,lastDecision=null;
  const smallPortrait=q('gbVerify').querySelector('img');
  smallPortrait.tabIndex=0;smallPortrait.setAttribute('role','button');
  smallPortrait.title='放大入学照，关闭后继续核对';
  let returnFromPortrait=null;smallPortrait.onclick=()=>{returnFromPortrait=at;openZoom(false,0);};
  smallPortrait.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();smallPortrait.click();}};
  const queueOrder=()=>treeNumbers.map(n=>({n,amount:appearances(n).length}))
    .sort((a,b)=>a.amount-b.amount||a.n-b.n).map(o=>o.n);
  const classQueue=()=>new Set(treeNumbers.flatMap(n=>pending(n).map(x=>x.id)));
  function openQueue(selected){
    const n=selected||queueOrder().find(k=>pending(k).length);
    if(!n)return false;
    openTree(n);reviewingAll=true;
    const i=bookPhotos.findIndex(x=>x.verify);if(i>=0)turn(i);
    return true;
  }
  q('groveQueue').onclick=()=>openQueue();
  const skip=action(q('gbFoot'),'暂时跳过这张照片',()=>{
    const ids=bookPhotos.map((x,i)=>x.verify?i:-1).filter(i=>i>=0);
    const pos=ids.find(i=>i>at);
    if(pos!=null)return turn(pos);
    if(reviewingAll){
      const others=treeNumbers.slice(current).concat(treeNumbers.slice(0,current-1));
      const n=others.find(t=>pending(t).length&&appearances(t).length<minimum)||others.find(t=>pending(t).length);
      if(n)return openQueue(n);
    }
    if(ids.length)turn(ids[0]);
  });
  skip.id='gbSkipCheck';skip.textContent='暂时跳过';skip.hidden=true;
  const restoreDecision=()=>{
    const point=lastDecision;
    const back=point&&undo===point.undo;
    restore();
    if(back){
      openTree(point.tree);reviewingAll=point.continuous;
      showBook(point.id);lastDecision=null;
    }
  };
  q('gbUndo').onclick=restoreDecision;
  // Suggested pictures stay outside the confirmed count until a teacher chooses a name.
  function showReview(item){
    const verify=q('gbVerify'),latest=q('gbLatest'),last=praiseFor(current).at(-1);
    latest.hidden=!item.entry||!last;
    if(!latest.hidden){
      const [by,topic]=last.remarks[0];
      latest.textContent=dateLabel(last)+'　'+by+' · '+topic+'　›';
      latest.title=last.text;
    }
    verify.hidden=!item.verify;
    skip.hidden=!item.verify||!(reviewingAll?classQueue().size>1:pending().length>1);
    if(!item.verify)return;
    if(reviewingAll)q('gbHelp').textContent=storageIssue||('全班待核 '+classQueue().size+' 张 · 本人待核 '+pending().length+' 张');

    verify.querySelector('img').src=portraits[current-1].thumb;
    verify.querySelector('img').alt='放大'+matcher.name(current-1)+'的入学照';
    verify.querySelector('strong').textContent='待核对 · '+matcher.name(current-1);
    verify.querySelector('small').textContent=item.reason;
    const menu=q('gbReassign');
    const other=treeNumbers.filter(n=>n!==current&&!links.get(item.id)?.has(n));
    const also=n=>!!cueFor(item,n)&&!skipped.has(item.id+'|待核:'+matcher.name(n-1));
    menu.replaceChildren(new Option('改给…',''),...other.sort((a,b)=>Number(also(b))-Number(also(a))).map(n=>new Option((also(n)?'候选 · ':'')+(matcher.name(n-1)||pad(n)),String(n))));
    menu.value='';
  }
  function decide(n){
    const pic=bookPhotos[at];
    if(!pic?.verify)return;
    const changes=copyMap(),ex=new Set(skipped);
    if(n!==current)ex.add(pic.id+'|待核:'+matcher.name(current-1));
    if(n){
      const set=changes.get(pic.id)||new Set();
      if((links.get(pic.id)?.size||0)>=capacity(pic.id))return showBook();
      set.add(n);changes.set(pic.id,set);ex.delete(pic.id+'|待核:'+matcher.name(n-1));
    }
    const next=bookPhotos.find((x,i)=>i>at&&x.verify)||bookPhotos.find(x=>x.verify&&x!==pic);
    const continuous=reviewingAll,tree=current;
    write(changes,ex);lastDecision={undo,tree,continuous,id:pic.id};
    if(continuous&&!next&&openQueue())return;
    if(continuous&&!next)reviewingAll=false;
    showBook(next?.id||(n===current?pic.id:null));
    if(continuous&&!storageIssue){
      if(!next)q('gbHelp').textContent='本轮已核对完 · '+classTotals();
      return;
    }
    if(!storageIssue){
      q('gbHelp').hidden=false;
      q('gbHelp').textContent=(n?'已放入'+matcher.name(n-1)+'的树':'已排除这张照片')+' · 还剩 '+pending().length+' 张待核';
    }
  }
  q('gbYes').onclick=()=>decide(current);
  q('gbNo').onclick=()=>decide(0);
  q('gbReassign').onchange=e=>{if(e.target.value)decide(Number(e.target.value));};

  q('gbAdd').onclick=()=>organize(current);

  q('groveManage').onclick=()=>organize();

  let week=1, filtered=[],chosen=new Set(),people=new Set(),lastAdded=null;
  let quick=false,singleIndex=0,lastQuickId=null;
  const activity=q('gdActivity'),kind=q('gdType'),only=q('gdOnly'),list=q('gdGrid');
  const weekBar=desk.querySelector('.gdWeekBar');
  function setQuick(active){
    quick=active;
    desk.classList.toggle('singleMode',quick);
    q('gdSingle').hidden=!quick;
    q('gdTitle').textContent=quick?'金龟朝阳 · 登山照':'整理成长照';
    desk.querySelector('.gdPeopleTitle h3').textContent=quick?'这张照片放到谁的树上？':'放到谁的树上？';
    desk.querySelector('.gdPeople>p').textContent=quick?'点入学照即可归档，自动进入下一张。':'只选清楚的主角，双人近照可选两人。';
  }
  function focusSingle(id){
    const left=unfiled();
    const first=left.findIndex(x=>x.id===id);
    singleIndex=first<0?Math.min(singleIndex,Math.max(0,left.length-1)):first;
    const entry=left[singleIndex];
    const img=q('gdSingle').querySelector('img');
    img.hidden=!entry;
    if(entry){img.src=entry.src;img.alt='金龟朝阳登山照 '+(singleIndex+1);}
    q('gdSingle').querySelector('span').textContent=entry?'待确认 '+(singleIndex+1)+' / '+left.length:'登山单人照已全部归档';
    q('gdPrevious').disabled=q('gdSkip').disabled=left.length<2;
    for(const [i,b] of [...q('gdTrees').children].entries()){
      b.disabled=!entry;
      b.classList.toggle('hasSummit',singles.some(x=>links.get(x.id)?.has(i+1)));
    }
    q('gdSelected').textContent='已整理 '+(singles.length-left.length)+' / '+singles.length+' 张';
    status('第 5 周 · 金佛山');
  }
  function nextSingle(delta){
    const left=unfiled();
    if(left.length)focusSingle(left[(singleIndex+delta+left.length)%left.length].id);
  }
  q('gdPrevious').onclick=()=>nextSingle(-1);
  q('gdSkip').onclick=()=>nextSingle(1);
  q('groveSingles').onclick=()=>{
    setQuick(true);chosen.clear();people.clear();lastAdded=null;singleIndex=0;
    desk.showModal();renderPeople();focusSingle();
  };
  function organize(number,reviewing=false){
    setQuick(false);
    chosen.clear();people=new Set(number?[number]:[]);lastAdded=null;
    weekBar.firstElementChild.hidden=!number||!pending(number).length;
    weekBar.firstElementChild.textContent=number===templateTree()?'上次选片':'署名线索';
    desk.showModal();renderPeople();updateWeek(reviewing?0:week||1);
    weekBar.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function counters(){
    q('gdTotal').textContent='本页 '+filtered.length+' 张 · 已选 '+chosen.size+' 张';
    q('gdClear').disabled=!chosen.size;
    q('gdAll').disabled=chosen.size===filtered.length;
    q('gdDeselect').disabled=!people.size;
    q('gdSelected').textContent=people.size?'选中 '+[...people].sort((a,b)=>a-b).map(pad).join('、')+' 号':'请点选学生的入学照';
    q('gdCommit').textContent=chosen.size&&people.size?'放入 '+people.size+' 棵树 · '+chosen.size+' 张':'确认归档';
    q('gdCommit').disabled=!chosen.size||!people.size;
  }
  function renderPeople(){
    const target=q('gdTrees');target.replaceChildren();
    for(const n of treeNumbers){
      const b=action(target,'选择'+treeLabel(n),()=>{
        if(quick){
          const item=unfiled()[singleIndex];if(!item)return;
          const update=copyMap();update.set(item.id,new Set([n]));
          lastQuickId=item.id;write(update);focusSingle();
          status('已放入 '+treeLabel(n));return;
        }
        people.has(n)?people.delete(n):people.add(n);
        b.setAttribute('aria-pressed',people.has(n));counters();
      });
      b.innerHTML='<img src="'+portraits[n-1].thumb+'" alt=""><span></span>';
      b.querySelector('span').textContent=matcher.name(n-1)||pad(n);
      b.setAttribute('aria-pressed',people.has(n));
      b.title=treeLabel(n)+' · 已添加 '+getPhotos(n).length+' 张';
    }
  }
  const weekEntries=()=>week===0?pending():sources.filter(x=>x.week===week&&candidates.has(x.id));
  function updateWeek(value){
    week=value;
    if(!week){
      kind.value='all';only.checked=false;people=new Set([current]);renderPeople();
      status(pending()[0]&&notes[pending()[0].id]?.why||'请核对 '+pad(current)+' 号的照片，勾选后点击右下方按钮确认归档。');
    }else status('已核对 '+[...candidates].filter(id=>links.has(id)).length+' / '+candidates.size+' 张主角照');
    [...weekBar.children].forEach(b=>b.setAttribute('aria-pressed',b.value===String(week)));
    const entries=weekEntries();
    const options=Array.from(new Set(entries.map(x=>x.topic)));
    activity.replaceChildren(new Option('全部活动',''),...options.map(name=>new Option(name,name)));
    chosen.clear();renderGrid();list.scrollTop=0;
  }
  for(const n of [0,...weeks.filter(w=>sources.some(x=>x.week===w&&candidates.has(x.id)))]){
    const b=action(weekBar,n?weekLabel(n):'上次选片',()=>{updateWeek(n);b.scrollIntoView({block:'nearest',inline:'nearest'});});
    b.value=n;b.textContent=!n?'上次选片':n===12?'12–13':'第'+n+'周';
  }
  function togglePhoto(item,b){
    chosen.has(item.id)?chosen.delete(item.id):chosen.add(item.id);
    b.setAttribute('aria-pressed',chosen.has(item.id));counters();
  }
  function renderGrid(){
    const before=list.scrollTop;
    filtered=weekEntries().filter(x=>(!activity.value||x.topic===activity.value)&&
      (kind.value==='all'||x.video===(kind.value==='video'))&&(!only.checked||!links.has(x.id)));
    chosen=new Set(filtered.filter(x=>chosen.has(x.id)).map(x=>x.id));
    list.replaceChildren();
    if(!filtered.length){
      const note=document.createElement('p');note.textContent=week===0&&!pending().length?'上次选片已全部归档。':'没有符合条件的影像，试试切换活动或取消筛选。';list.append(note);
    }
    filtered.forEach((item,i)=>{
      const tile=document.createElement('div');tile.className='gdTile';list.append(tile);
      const b=action(tile,'选择照片 '+(i+1)+' '+item.title,()=>togglePhoto(item,b),'gdSelect');
      b.innerHTML='<img loading="lazy" decoding="async" src="'+item.thumb+'" alt=""><strong></strong><small></small>';
      b.setAttribute('aria-pressed',chosen.has(item.id));
      b.querySelector('strong').textContent=item.title;
      const linked=links.get(item.id);
      const saved=linked?'已放 '+[...linked].map(pad).join('、')+' 号':'';
      b.querySelector('small').textContent=[item.video?'静帧':'照片',item.date,saved].filter(Boolean).join(' · ');
      b.title=[item.topic,saved].join(' ');
      const expand=action(tile,'放大照片 '+(i+1),()=>openZoom(true,i),'gdExpand');expand.innerHTML=zoom;
    });
    counters();list.scrollTop=before;
  }
  for(const input of [activity,kind,only])input.onchange=()=>{chosen.clear();renderGrid();list.scrollTop=0;};
  q('gdClear').onclick=()=>{chosen.clear();renderGrid();};
  q('gdAll').onclick=()=>{chosen=new Set(filtered.map(x=>x.id));renderGrid();};
  q('gdDeselect').onclick=()=>{people.clear();renderPeople();counters();};
  q('gdCommit').onclick=()=>{
    if(!chosen.size||!people.size)return;
    for(const id of chosen){
      if(new Set([...(links.get(id)||[]),...people]).size>capacity(id)){
        status('选中的照片包含单人照或已有归属，请减少人数或先取消原有归属。');return;
      }
    }
    const nextMap=copyMap(),excluded=new Set(skipped);let added=0;
    for(const id of chosen){
      const set=nextMap.get(id)||new Set();
      for(const n of people)if(!links.get(id)?.has(n)){
        const ref=basis(id,n);
        if(ref)excluded.delete(id+'|'+ref);
        excluded.delete(id+'|待核:'+matcher.name(n-1));
        if(!ref||!primaryFor(id,n)||contextOnly({id},n))set.add(n);
        added++;if(n===current)lastAdded=id;
      }
      if(set.size)nextMap.set(id,set);
    }
    if(added)write(nextMap,excluded);
    status(added?'已更新所选相册，新增 '+added+' 条记录':'这些照片已经在所选树上了');
    chosen.clear();renderGrid();renderPeople();
  };
  q('gdClose').onclick=()=>desk.close();
  desk.addEventListener('close',()=>{
    if(book.open)showBook(lastAdded);
  });
  q('gdExport').onclick=()=>{
    const blob=new Blob([JSON.stringify(pack(),null,2)],{type:'application/json'});
    const u=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=u;a.download='砺行班-成长之林-归属记录.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(u),30000);
    status('已导出手动整理记录。姓名请在配对页单独导出。');
  };
  q('gdImport').onclick=()=>q('gdFile').click();
  q('gdFile').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      if(file.size>1000000)throw Error();
      const data=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
      const extra=checked(data),merged=copyMap(),excluded=new Set([...skipped,...exclusions(data)]);
      let added=0;
      for(const [id,nums] of extra){
        const set=merged.get(id)||new Set();
        for(const n of nums)if(!set.has(n)){set.add(n);added++;}
        merged.set(id,set);
      }
      if(added||excluded.size!==skipped.size)write(merged,excluded);
      if(quick){focusSingle();status('已合并 '+added+' 条新记录，原记录保留。');return;}
      renderGrid();renderPeople();status('已合并 '+added+' 条新记录，原记录保留。');
    }catch{status('无法导入。请选本届成长之林导出的 JSON 记录。');}
    finally{e.target.value='';}
  };

  let browse=[],zoomAt=0,picker=false,eventGroup=null;
  const player=q('gzVideo');
  player.onerror=()=>{
    if(!player.hidden)large.querySelector('footer span').textContent=player.getAttribute('aria-label')+' · 当前浏览器无法播放这段视频';
  };
  function stopVideo(){
    if(!player.hasAttribute('src'))return;
    player.pause();player.hidden=true;
    player.removeAttribute('src');player.removeAttribute('poster');player.load();
  }
  function openZoom(isPicking,i,media=null){
    picker=isPicking;eventGroup=media;browse=media?.items||(picker?filtered:bookPhotos);zoomAt=i;
    drawZoom();large.showModal();
    if(!player.hidden)player.play().catch(()=>{}); // Native controls remain available if playback is blocked.
  }
  function drawZoom(delta=0){
    stopVideo();
    zoomAt=(zoomAt+delta+browse.length)%browse.length;
    const item=browse[zoomAt],img=large.querySelector('img');
    // In the original album 'video' denotes a still. Only event clips have a playable source.
    const clip=!!(eventGroup&&item.video),title=item.title||eventGroup?.title;
    img.hidden=clip;
    img.classList.remove('magnified');
    if(clip){
      player.hidden=false;player.muted=true;player.poster=item.thumb;player.src=item.src;
      player.setAttribute('aria-label',title);
    }else{presentPhoto(img,item);img.alt=title;}
    const when=item.sceneDay?'':(eventGroup?.date||dateFor(item))+' · ';
    large.querySelector('footer span').textContent=when+title+'　'+(zoomAt+1)+' / '+browse.length;
    q('gzClose').setAttribute('aria-label',clip?'关闭视频':'关闭大图');
    q('gzBack').setAttribute('aria-label',eventGroup?'上一份影像':'前一张');
    q('gzNext').setAttribute('aria-label',eventGroup?'下一份影像':'后一张');
    q('gzChoice').hidden=!picker;
    q('gzChoice').textContent=chosen.has(item.id)?'已选中 · 取消':'选这张';
    q('gzBack').hidden=q('gzNext').hidden=browse.length<2;
  }
  q('gzChoice').onclick=()=>{
    if(!picker)return;
    togglePhoto(browse[zoomAt],list.children[zoomAt].firstElementChild);drawZoom();
  };
  q('gbLarge').onclick=()=>openZoom(false,at);
  q('gzBack').onclick=()=>drawZoom(-1);q('gzNext').onclick=()=>drawZoom(1);
  q('gzClose').onclick=()=>large.close();
  large.addEventListener('close',()=>{
    stopVideo();
    if(!picker&&!eventGroup&&book.open&&!timeline)turn(returnFromPortrait??zoomAt);returnFromPortrait=null;
    eventGroup=null;
  });


  const clueLabel=(x,n)=>cueFor(x,n)?.reason||'上次整理的待核原片，需确认本人在画面中。';
  const rejected=(x,n)=>skipped.has(x.id+'|待核:'+matcher.name(n-1));

  app.insertAdjacentHTML('beforeend',`
    <dialog class="growthUI" id="castDesk" aria-labelledby="castHeading">
      <header class="ghead"><div class="gbrand">${leaf}<div><small>成长之林　/　17 周影像</small><h2 id="castHeading">看图确认出镜</h2></div></div>
        <div class="gactions"><button id="castRapid">逐张确认</button><button id="castSave">导出记录</button><button id="castClose">回到相册</button></div></header>
      <div class="castPair"></div>
      <div id="castChips" aria-label="按活动筛选"></div>
      <div class="castLine"><div><select id="castWeek" aria-label="限定周次"></select><span id="castTotal"></span></div><span>点照片放大，点姓名归档</span></div>
      <div id="castGrid"></div>
      <footer class="castBottom"><span id="castStatus" role="status"></span><button id="castUndo">撤销上次</button></footer>
    </dialog>
    <dialog class="growthUI" id="castFocus" aria-label="放大核对出镜">
      <header class="ghead"><div id="castTitle"></div><button id="castBack">返回选片</button></header>
      <div class="castStage"><img alt=""><button id="castPrev" aria-label="前一张">${back}</button><button id="castNext" aria-label="后一张">${next}</button></div>
      <div id="castActions"></div><span id="castNotice" role="status"></span></dialog>`);
  const cast=q('castDesk'),focus=q('castFocus'),grid=q('castGrid'),filters=q('castChips');
  const broad=sources.filter(x=>candidates.has(x.id)||Object.hasOwn(primary,x.id));
  const recentShots=broad.filter(x=>candidates.has(x.id));
  const picks=[
    ['待确认',()=>forStudent(pair[0])],
    ['待确认',()=>forStudent(pair[1])],
    ['主角近景',()=>recentShots],
    ['乘车出发',()=>recentShots.filter(x=>x.topic==='出发')],
    ['登山单人照',()=>singles],
    ['口语考试',()=>recentShots.filter(x=>x.topic==='口语考试')],
    ['上台发言',()=>recentShots.filter(x=>/英语课|英语演讲|班会积极|精彩发言|今日总结|汇演/.test(x.topic))],
    ['实验与手作',()=>recentShots.filter(x=>/PBL|pbl|显微镜|制作|家政|美术/.test(x.topic))],
    ['课间与生日',()=>recentShots.filter(x=>/课间|课下|生日|片段|碎片|食堂|蛋糕/.test(x.topic))],

    ['视频近景',()=>recentShots.filter(x=>x.clip)],
    ['全部候选',()=>recentShots],
    ['已入树',()=>broad.filter(x=>pair.some(n=>filed(x,n)))]
  ];
  let pair=[],castList=[],selectedGroup=0,focusAt=0,focusList=[],lastPick=null;
  const nameOf=n=>matcher.name(n-1)||pad(n)+' 号';
  const priority=()=>[...treeNumbers].sort((a,b)=>distinctCount(a)-distinctCount(b)||a-b);
  const filed=(x,n)=>!!links.get(x.id)?.has(n)&&!contextOnly(x,n);
  const castWeek=q('castWeek');
  castWeek.add(new Option('所有周次',''));
  for(const n of weeks)castWeek.add(new Option(weekLabel(n),String(n)));
  const timecode=x=>{
    const s=notes[x.id]?.seconds;
    return s==null?'视频静帧':pad(Math.floor(s/60))+':'+(s%60).toFixed(2).padStart(5,'0');
  };
  const selectionLabel=x=>[weekLabel(x.week),x.topic,x.date,x.video?timecode(x):''].filter(Boolean).join(' · ');
  function castProgress(message){
    const target=pair[selectedGroup];
    const counts=pair.map(n=>forStudent(n).filter(p=>!filed(p,n)&&!rejected(p,n)).length);
    const text=storageIssue||message||(target?nameOf(target)+' · 还需核对 '+counts[selectedGroup]+' 张':classTotals()+' · 入学照另计');
    for(const [i,n] of pair.entries()){
      filters.children[i].hidden=!forStudent(n).length;
      filters.children[i].textContent=nameOf(n)+' · 待核 '+counts[i];
    }
    cast.querySelector('.castLine>span').textContent=target?'点照片放大，确认后入树':'点照片放大，点姓名归档';
    q('castClose').textContent=book.open?'回到相册':target?'查看成长树':'回到树林';
    cast.classList.toggle('personalReview',!!target);
    q('castStatus').textContent=text;
    q('castNotice').textContent=text;
    q('castUndo').disabled=!undo;
    [...cast.querySelectorAll('.castPerson')].forEach((slot,i)=>{
      const n=pair[i],m=distinctCount(n);
      slot.classList.toggle('reviewing',i===selectedGroup);
      slot.querySelector('small').textContent=appearances(n).length+' 张 · '+m+' 份原片';
      slot.querySelector('img').alt=nameOf(n)+'入学照';
      slot.querySelector('img').src=portraits[n-1].thumb;
      slot.querySelector('select').value=n;
    });
  }
  function students(){
    const holder=cast.querySelector('.castPair');holder.replaceChildren();
    const available=priority();
    for(let k=0;k<2;k++){
      const box=document.createElement('div');box.className='castPerson';
      box.innerHTML='<img><div><select></select><small></small></div>';
      const s=box.querySelector('select');
      s.setAttribute('aria-label','切换第 '+(k+1)+' 位同学');
      for(const n of available)s.add(new Option(pad(n)+' '+nameOf(n),n));
      s.value=pair[k];
      s.onchange=()=>{
        if(+s.value===pair[1-k])pair[1-k]=pair[k];
        pair[k]=+s.value;selectedGroup=forStudent(pair[k]).length?k:2;castWeek.value='';paintCast();
        filters.children[selectedGroup].scrollIntoView({block:'nearest',inline:'nearest'});
      };
      holder.append(box);
    }
  }
  function bindPhoto(x,idx){
    const n=pair[idx],already=filed(x,n),hand=manual.get(x.id)?.has(n);
    if(already&&!hand){castProgress('原先已收录，需在这棵树的相册中移除。');return;}
    if(!already&&(!candidates.has(x.id)||(links.get(x.id)?.size||0)>=capacity(x.id))){castProgress('这张照片的主角已归档。请先核对原来的归属。');return;}
    const update=copyMap(),set=update.get(x.id)||new Set();
    if(hand)set.delete(n);else set.add(n);
    if(set.size)update.set(x.id,set);else update.delete(x.id);
    const excluded=new Set(skipped);
    excluded.delete(x.id+'|待核:'+nameOf(n));
    write(update,excluded);lastPick=!hand?{id:x.id,n}:null;
    const info=hand?'已取消 '+nameOf(n)+' 的出镜确认':'已放入 '+nameOf(n)+' 的成长树 · '+weekLabel(x.week);
    if(selectedGroup===picks.length-1)paintCast(true);else refreshCard(x);
    if(focus.open)paintFocus();
    castProgress(info);
  }
  function bindButtons(parent,x){
    parent.replaceChildren();
    if(selectedGroup<2){
      const n=pair[selectedGroup],yes=filed(x,n),no=rejected(x,n);
      const b=action(parent,(yes?'取消确认 ':'确认出镜 ')+nameOf(n),()=>bindPhoto(x,selectedGroup));
      b.textContent=(yes?'✓ 已确认 ':'是')+nameOf(n);
      b.setAttribute('aria-pressed',yes);
      if(yes&&!manual.get(x.id)?.has(n))b.disabled=true;
      const reject=action(parent,no?'撤销排除':'排除这张',()=>{
        const id=x.id+'|待核:'+nameOf(n),ex=new Set(skipped);
        if(no)ex.delete(id);else ex.add(id);
        write(copyMap(),ex);refreshCard(x);
        if(focus.open)paintFocus();
        castProgress(no?'这张照片已恢复待核':'已排除，只影响'+nameOf(n)+'的候选照片');
      },'castReject');
      reject.textContent=no?'已排除 · 恢复':'排除';
      reject.hidden=yes;
      if(parent===q('castActions')){
        const img=new Image();img.alt='';img.src=portraits[n-1].thumb;b.prepend(img);
      }else parent.parentElement.classList.toggle('rejected',no);
      return;
    }
    for(const [j,n] of pair.entries()){
      const on=filed(x,n),locked=on&&!manual.get(x.id)?.has(n);
      const b=action(parent,(locked?'已收录 ':on?'取消确认 ':'确认出镜 ')+nameOf(n),()=>bindPhoto(x,j));
      b.textContent=(on?'✓ ':'＋ ')+nameOf(n);b.setAttribute('aria-pressed',on);b.disabled=locked;
      if(focus.open&&parent===q('castActions')){
        const img=new Image();img.src=portraits[n-1].thumb;img.alt='';b.prepend(img);
      }
    }
  }
  function refreshCard(x){
    const card=grid.children[castList.indexOf(x)];if(card)bindButtons(card.lastElementChild,x);
  }
  function paintCast(keep=false){
    const top=keep?grid.scrollTop:0;
    const all=picks[selectedGroup][1]();
    castList=all.filter(x=>!castWeek.value||x.week===+castWeek.value);
    for(const [i,b] of [...filters.children].entries())b.setAttribute('aria-pressed',i===selectedGroup);
    q('castTotal').textContent=castList.length+' 张';
    grid.replaceChildren();
    const block=document.createDocumentFragment();
    castList.forEach((x,i)=>{
      const card=document.createElement('article');block.append(card);
      const tile=action(card,'放大 '+selectionLabel(x),()=>{focusList=castList;focusAt=i;focus.showModal();paintFocus();},'castTile');
      tile.innerHTML='<img alt="" loading="lazy" decoding="async"><span></span>';
      tile.firstElementChild.src=x.thumb;tile.lastElementChild.textContent=selectionLabel(x);
      tile.title=selectionLabel(x);
      if(selectedGroup<2){
        const n=pair[selectedGroup],cue=cueFor(x,n);
        const label=tile.lastElementChild;
        label.textContent=[weekLabel(x.week),x.date?.replace('文件创建于 ','文件 ')||'',x.video?timecode(x):''].filter(Boolean).join(' · ');
        const title=document.createElement('strong');title.textContent=cue?.title||x.topic;tile.append(title);
        const desc=document.createElement('small');desc.textContent=clueLabel(x,n);tile.append(desc);
        tile.title+=' · '+desc.textContent;
      }
      const foot=document.createElement('div');card.append(foot);bindButtons(foot,x);
    });
    grid.append(block);
    if(!castList.length){
      const p=document.createElement('p');p.textContent='这里还没有符合条件的照片。';grid.append(p);
      action(p,'查看全部候选',()=>{castWeek.value='';selectedGroup=picks.length-2;paintCast();filters.children[selectedGroup].scrollIntoView({block:'nearest'});}).textContent='查看全部候选';
    }
    grid.scrollTop=top;castProgress();
  }
  function paintFocus(){
    const x=focusList[focusAt];
    const img=focus.querySelector('.castStage img');presentPhoto(img,x);img.alt=x.title;
    q('castTitle').textContent=[(focusAt+1)+' / '+focusList.length,weekLabel(x.week),x.date||'未记录日期',x.topic,x.video?timecode(x):''].filter(Boolean).join(' · ');
    q('castPrev').hidden=q('castNext').hidden=focusList.length<2;
    bindButtons(q('castActions'),x);
    q('castNotice').textContent=selectedGroup<2?clueLabel(x,pair[selectedGroup]):'只给确认在画面中的同学点选姓名。';
    img.classList.remove('magnified');
  }
  function shiftFrame(delta){
    focusAt=(focusAt+delta+focusList.length)%focusList.length;paintFocus();
  }
  for(const [i,[label]] of picks.entries()){
    const b=action(filters,label,()=>{
      selectedGroup=i;castWeek.value='';paintCast();b.scrollIntoView({block:'nearest',inline:'center'});
    });b.textContent=label;
  }
  castWeek.onchange=()=>paintCast();
  function openCast(n){
    if(!n){openRapid();return;}
    const priorities=['陈吉美','黄嘉成'].map(s=>treeNumbers.find(i=>nameOf(i)===s)).filter(Boolean);
    pair=[...new Set([n,...priorities,...priority()].filter(Boolean))].slice(0,2);
    selectedGroup=forStudent(pair[0]).length?0:2;castWeek.value='';lastPick=null;filters.scrollLeft=0;
    students();cast.showModal();filters.scrollLeft=0;paintCast();
  }
  q('castSave').onclick=()=>{q('gdExport').click();castProgress('已导出本机手动整理记录。');};
  q('castUndo').onclick=()=>{restore();lastPick=null;paintCast(true);castProgress('已撤销上次修改。');};
  q('castClose').onclick=()=>{
    const n=pair[selectedGroup];
    cast.close();
    if(n&&!book.open)openTree(n);
  };
  q('castBack').onclick=()=>focus.close();
  q('castPrev').onclick=()=>shiftFrame(-1);q('castNext').onclick=()=>shiftFrame(1);
  cast.onkeydown=e=>e.stopPropagation();
  focus.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();shiftFrame(e.key==='ArrowRight'?1:-1);}
  };
  focus.onclose=()=>{
    const pos=castList.indexOf(focusList[focusAt]);if(pos>=0)grid.children[pos]?.scrollIntoView({block:'nearest'});
  };
  cast.onclose=()=>{
    if(book.open&&lastPick?.n===current)showBook(lastPick.id);
    else if(book.open)showBook(bookPhotos[at]?.id);
    if(location.hash==='#cast')history.replaceState(null,'','#grove');
    grid.replaceChildren();
  };
  // Review one foreground subject at a time. Use the same storage, undo and exports as the albums.
  app.insertAdjacentHTML('beforeend',`
    <dialog id="rapidDesk" class="growthUI" aria-labelledby="rapidTitle">
      <header class="ghead">
        <div class="gbrand">${leaf}<div><small>成长之林　/　个人相册</small><h2 id="rapidTitle">这张照片里是谁？</h2></div></div>
        <div class="gactions"><button id="rapidPair">按人选片</button><button id="rapidExport">导出记录</button><button id="rapidExit">返回</button></div>
      </header>
      <div class="rapidBody">
        <section class="rapidLeft">
          <div class="rapidBar"><select id="rapidGroup" aria-label="选择活动"></select><button id="rapidSheet">整组看</button><span id="rapidPage"></span></div>
          <div id="rapidTiles" hidden></div>
          <button id="rapidPhoto" aria-label="放大或还原照片"><img alt=""><i>${zoom}</i><span hidden></span></button>
          <div class="rapidCaption"><strong id="rapidTopic"></strong><span id="rapidWhen"></span></div>
          <div class="rapidTools"><button id="rapidSkip">先跳过</button><button id="rapidUndo">撤销上次</button><button id="rapidNext" hidden>确认两人</button><span id="rapidHint"></span></div>
        </section>
        <section class="rapidClass">
          <div class="rapidHead"><b id="rapidMeter"></b><span>入学照另计</span></div>
          <div id="rapidPeople"></div>
        </section>
      </div>
      <footer><span id="rapidMsg" role="status"></span><button id="rapidRevisit">回看跳过的照片</button></footer>
    </dialog>`);
  const rapid=q('rapidDesk'),groupSelect=q('rapidGroup'),roster=q('rapidPeople'),stage=q('rapidPhoto');
  const deferredKey=key+'.deferred',pickNames=new Set();
  let deferred=new Set(),active=null,rapidUndo=null,groupIndex=0,viewLater=false,lock=false;
  try{deferred=new Set(JSON.parse(localStorage.getItem(deferredKey)||'[]').filter(id=>candidates.has(id)));}catch{}
  const persistLater=()=>{try{localStorage.setItem(deferredKey,JSON.stringify([...deferred]));}catch{}};
  const remainingIn=g=>groups[g][1].filter(id=>!links.has(id)&&viewLater===deferred.has(id));
  function rapidNote(s){q('rapidMsg').textContent=storageIssue||s;}
  function rapidNames(){
    const two=active&&couples.has(active.id);
    const hints=active?clues.filter(c=>c.id===active.id&&(!cueNames[c.id]||cueNames[c.id]===c.name)).map(c=>c.name):[];
    for(const [k,b] of [...roster.children].entries()){
      const n=k+1, name=nameOf(n),photos=appearances(n),have=photos.length,originals=sourceCount(photos),selected=pickNames.has(n),complete=inRange(have);
      const possible=hints.includes(name)&&!rejected(active,n);
      b.classList.toggle('possible',possible);
      b.classList.toggle('enough',complete);
      b.querySelector('strong').textContent=name;
      b.querySelector('small').textContent=selected?'已选':(complete?'✓ '+have:have<minimum?have+'/'+minimum:have+'/'+maximum);
      b.title=name+' · '+have+' 张照片 · '+originals+' 份原片'+(possible?' · 有待核线索':'');
      b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',selected);
      b.disabled=!active||!matcher.name(k)||rejected(active,n)||(two&&!selected&&pickNames.size>=2);
    }
    q('rapidMeter').textContent=classTotals();
    q('rapidNext').hidden=!two;
    q('rapidNext').disabled=!pickNames.size;
    q('rapidNext').textContent=pickNames.size?'确认 '+pickNames.size+' 人':'确认';
    q('rapidHint').textContent=!active?'':two?'可选一至两人':hints.length?'金框为待核线索':'点姓名，自动下一张';
  }
  function paintRapid(message,preferId){
    stage.classList.remove('expanded');pickNames.clear();
    const counts=groups.map((_,i)=>remainingIn(i).length);
    if(!counts[groupIndex]){
      const i=counts.findIndex((v,i)=>v&&i>groupIndex);
      groupIndex=i>=0?i:Math.max(0,counts.findIndex(Boolean));
    }
    groupSelect.replaceChildren(...groups.map(([label],i)=>{
      const opt=new Option(label+' · '+counts[i]+' 张',String(i));opt.disabled=!counts[i];return opt;
    }));
    groupSelect.value=String(groupIndex);
    const left=remainingIn(groupIndex);
    active=catalog.get(left.includes(preferId)?preferId:left[0]);
    const count=counts.reduce((a,b)=>a+b,0);
    const skippedCount=[...deferred].filter(id=>!links.has(id)).length;
    q('rapidPage').textContent=(viewLater?'已跳过 ':'待核对 ')+count+' 张';
    q('rapidRevisit').hidden=!viewLater&&!skippedCount;
    q('rapidRevisit').textContent=viewLater?'返回待核对':'回看跳过的 '+skippedCount+' 张';
    const img=stage.querySelector('img'),empty=stage.querySelector('span');
    img.hidden=!active;stage.querySelector('i').hidden=!active;empty.hidden=!!active;
    empty.textContent=viewLater?'跳过的照片已看完':'本轮候选已看完';
    q('rapidSkip').disabled=!active;stage.disabled=!active;q('rapidUndo').disabled=!rapidUndo;
    groupSelect.disabled=!active;
    if(active){
      presentPhoto(img,active);img.alt=active.topic;
      q('rapidTopic').textContent=sequence[active.id]?'金佛山 · 照片 '+pad(sequence[active.id]):active.kind==='老师选片'&&active.title?active.title:active.topic;
      q('rapidWhen').textContent=[weekLabel(active.week),dateText(active),active.video?timecode(active):''].filter(Boolean).join(' · ');
      const upcoming=left.find(id=>id!==active.id);
      if(upcoming)new Image().src=catalog.get(upcoming).src;
    }else{
      img.removeAttribute('src');q('rapidTopic').textContent='';q('rapidWhen').textContent='';
    }
    q('rapidSheet').disabled=!active;
    showTiles(false);
    rapidNames();
    rapidNote(message||(viewLater?'点姓名收录，也可以再次跳过。':'只选画面主角。拿不准就跳过，稍后可回看。'));
  }
  function showTiles(on){
    const tiles=q('rapidTiles');
    tiles.hidden=!on;stage.hidden=on;rapid.classList.toggle('sheetMode',on);
    q('rapidSheet').textContent=on?'看单张':'整组看';
    for(const elem of [roster,rapid.querySelector('.rapidCaption'),rapid.querySelector('.rapidTools')])elem.inert=on;
    if(on){
      tiles.replaceChildren();
      for(const id of remainingIn(groupIndex)){
        const x=catalog.get(id), serial=pad(sequence[id]||groups[groupIndex][1].indexOf(id)+1);
        const b=action(tiles,'第 '+serial+' 张 · '+x.topic,()=>paintRapid('',id));
        b.innerHTML='<img loading="eager" alt=""><small>'+serial+'</small>';b.firstChild.src=x.thumb;
        if(id===active?.id)b.classList.add('active');
      }
      tiles.scrollTop=0;
      q('rapidTopic').textContent='点照片单独查看';q('rapidWhen').textContent='左上角为照片编号';
      rapidNote('点选照片后，核对姓名并归档。');
    }
  }
  q('rapidSheet').onclick=()=>q('rapidTiles').hidden?showTiles(true):paintRapid('',active?.id);
  function commitRapid(){
    if(!active||!pickNames.size||lock||links.has(active.id))return;
    const id=active.id,chosen=[...pickNames],update=copyMap(),ex=new Set(skipped);
    for(const n of chosen)ex.delete(id+'|待核:'+nameOf(n));
    update.set(id,new Set(chosen));
    rapidUndo={id,groupIndex,viewLater,wasDeferred:deferred.has(id),saved:true};
    deferred.delete(id);persistLater();write(update,ex);
    lock=true;setTimeout(()=>lock=false,280);
    paintRapid('已加入 '+chosen.map(nameOf).join('、')+' 的成长树 · '+weekLabel(active.week));
  }
  for(const n of treeNumbers){
    const b=action(roster,nameOf(n),()=>{
      if(!active||lock||!q('rapidTiles').hidden)return;
      if(pickNames.has(n))pickNames.delete(n);else pickNames.add(n);
      if(couples.has(active.id))rapidNames();else commitRapid();
    });
    b.innerHTML='<img alt=""><strong></strong><small></small>';
    b.firstChild.src=portraits[n-1].thumb;
  }
  q('rapidNext').onclick=commitRapid;
  q('rapidSkip').onclick=()=>{
    if(!active)return;
    const id=active.id;
    rapidUndo={id,groupIndex,viewLater,wasDeferred:deferred.has(id),saved:false};
    if(viewLater){
      const list=remainingIn(groupIndex),i=list.indexOf(id);
      const next=list[(i+1)%list.length];
      paintRapid('暂保留在跳过列表。',next);
    }else{deferred.add(id);persistLater();paintRapid('已跳过，随时可以回看。');}
  };
  q('rapidUndo').onclick=()=>{
    const a=rapidUndo;if(!a)return;
    if(a.saved)restore();
    if(a.wasDeferred)deferred.add(a.id);else deferred.delete(a.id);
    groupIndex=a.groupIndex;viewLater=a.viewLater;rapidUndo=null;
    persistLater();paintRapid('已撤销上次操作。',a.id);
  };
  groupSelect.onchange=()=>{groupIndex=+groupSelect.value;paintRapid();};
  q('rapidRevisit').onclick=()=>{viewLater=!viewLater;groupIndex=0;paintRapid();};
  q('rapidExport').onclick=()=>{q('gdExport').click();rapidNote('已导出手动归档记录。');};
  stage.onclick=e=>{
    const img=stage.querySelector('img'),r=img.getBoundingClientRect();
    img.style.transformOrigin=e.detail?((e.clientX-r.left)*100/r.width)+'% '+((e.clientY-r.top)*100/r.height)+'%':'center';
    stage.classList.toggle('expanded');
  };
  q('rapidExit').onclick=()=>rapid.close();
  q('rapidPair').onclick=()=>{rapid.close();openCast(priority().find(n=>pending(n).length)||priority()[0]);};
  q('castRapid').onclick=()=>{cast.close();openRapid();};
  rapid.onkeydown=e=>e.stopPropagation();
  rapid.onclose=()=>{
    if(book.open)showBook(bookPhotos[at]?.id);
    if(location.hash==='#cast'&&!cast.open)history.replaceState(null,'','#grove');
  };
  function openRapid(){
    if(!matcher.count()){matcher.open();return;}
    viewLater=false;rapidUndo=null;groupIndex=0;paintRapid();rapid.showModal();
  }

  q('groveCast').onclick=()=>openCast();
  q('gbCast').onclick=()=>{const index=bookPhotos.findIndex(x=>x.verify);if(index>=0)turn(index);else openCast(current);};
  // Inspect the selected part of a wide classroom picture without losing the original.
  for(const img of [large.querySelector('img'),focus.querySelector('.castStage img')]){
    img.title='点一下放大这里，再点一下还原';
    img.tabIndex=0;
    function magnify(e){
      const r=img.getBoundingClientRect();
      const x=e.type==='keydown'?50:100*(e.clientX-r.left)/r.width;
      const y=e.type==='keydown'?50:100*(e.clientY-r.top)/r.height;
      img.style.transformOrigin=x+'% '+y+'%';
      img.classList.toggle('magnified');
    }
    img.onclick=magnify;
    img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();magnify(e);}};
  }
  const isOpen=()=>rapid.open||large.open||book.open||desk.open||cast.open||focus.open||matcher.isOpen();
  for(const dialog of [book,desk,large]){
    dialog.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(e.key==='Escape'||dialog===desk||(dialog===book&&timeline)||e.target===player)return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();const delta=e.key==='ArrowRight'?1:-1;
        if(dialog===large)drawZoom(delta);else turn(at+delta);
      }
    });
  }
  for (const node of [large,book.querySelector('.gbPhoto')]){
    let start;
    node.addEventListener('touchstart',e=>{start=e.target!==player&&e.touches.length===1?e.touches[0]:null;},{passive:true});
    node.addEventListener('touchend',e=>{
      if(!start)return;
      const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
      start=null;
      if(Math.abs(dx)<50||Math.abs(dx)<1.5*Math.abs(dy))return;
      if(node===large)drawZoom(dx<0?1:-1);else turn(at+(dx<0?1:-1));
    },{passive:true});
  }
  return {openTree,openFirstMedia,openStudent,openCast,openQueue,openMatch:matcher.open,isOpen,setVisible(value){q('groveTools').hidden=!value;}};
};


// Dated excerpts grouped by student and message. Each remark keeps its own attribution.
window.growthPraise = [["张博鑫","0830","14:30","积极回答校长的问题","新学期见面时，博鑫主动回答了 Nancy 校长的问题。","",[["张慧婷老师","积极回答校长的问题","新学期见面时，博鑫主动回答了 Nancy 校长的问题。",0]]],["张博鑫","0830","20:37","分享爱丁堡的见闻","当天晚上，博鑫主动把自己对爱丁堡的了解分享给大家。","",[["班群记录 · 未署名","分享爱丁堡的见闻","当天晚上，博鑫主动把自己对爱丁堡的了解分享给大家。",0]]],["张博鑫","0901","21:16","新学期的晚自习","晚自习时，博鑫专心看书，认真预习，老师注意到了这份专注。","",[["晚自习老师","新学期的晚自习","晚自习时，博鑫专心看书，认真预习，老师注意到了这份专注。",0]]],["张博鑫","0909","17:04","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。","",[["丁昊萱老师","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。",1]]],["张博鑫","1012","21:52","月度练习前的专注","第一次月度练习前，博鑫在第二节晚自习认真复习，受到点名表扬。","",[["晚自习表扬 · 署名待核","月度练习前的专注","第一次月度练习前，博鑫在第二节晚自习认真复习，受到点名表扬。",0]]],["张博鑫","1015","13:33","枕头大战里的活跃身影","在解压趣味活动“枕头大战”中，博鑫积极参与，得到丁老师点赞。","",[["丁昊萱老师","枕头大战里的活跃身影","在解压趣味活动“枕头大战”中，博鑫积极参与，得到丁老师点赞。",0]]],["张博鑫","1024","12:01","把英语演讲讲得生动 等 2 项","演讲准备充分、条理清楚，博鑫在台上说得生动又流利。 数学课上主动回答问题、认真记笔记，作业质量好，准确率也高。","",[["Ryan 老师","把英语演讲讲得生动","演讲准备充分、条理清楚，博鑫在台上说得生动又流利。",8],["汪老师","课上认真记，课后认真做","数学课上主动回答问题、认真记笔记，作业质量好，准确率也高。",8]]],["张博鑫","1027","11:16","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。","",[["丁昊萱老师","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。",8]]],["张博鑫","1102","09:29","和搭档拿下男双季军","在青少年巡回赛重庆两江站，博鑫和搭档获得 U14 男子双打季军。11 月 4 日班群也分享了乒乓球捷报。","",[["班群喜报 · 未署名","和搭档拿下男双季军","在青少年巡回赛重庆两江站，博鑫和搭档获得 U14 男子双打季军。11 月 4 日班群也分享了乒乓球捷报。",0]]],["张博鑫","1107","13:55","发言积极，作业认真 等 3 项","博鑫在语文课上积极发言，课后也用心完成了作业。 第 10 周，博鑫在英语学习反馈中获评“口语之星”。 课上积极回答问题、认真记笔记。课后作业正确率高，做错的题也认真订正。","",[["语文老师","发言积极，作业认真","博鑫在语文课上积极发言，课后也用心完成了作业。",10],["Ryan 老师","英语口语之星","第 10 周，博鑫在英语学习反馈中获评“口语之星”。",10],["汪老师","数学作业里的认真订正","课上积极回答问题、认真记笔记。课后作业正确率高，做错的题也认真订正。",10]]],["张博鑫","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["张博鑫","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["张博鑫","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["张博鑫","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["张博鑫","1206","20:29","主动提出问题","博鑫积极提问，丁老师专门在班群里为他点赞。","",[["丁昊萱老师","主动提出问题","博鑫积极提问，丁老师专门在班群里为他点赞。",0]]],["张博鑫","1210","16:08","商赛舞台上的川剧变脸","博鑫参加了商赛决赛前的川剧变脸展演。老师肯定了同学们登台的勇气和表现。","",[["活动老师集体表扬","商赛舞台上的川剧变脸","博鑫参加了商赛决赛前的川剧变脸展演。老师肯定了同学们登台的勇气和表现。",0]]],["张博鑫","1213","21:37","期中表彰中的五份肯定","获评卓越学习之星、语文素养之星、物理探究之星、化学实践之星和德行之星。","",[["张慧婷老师公布","期中表彰中的五份肯定","获评卓越学习之星、语文素养之星、物理探究之星、化学实践之星和德行之星。",0]]],["张博鑫","1219","09:25","语文课堂上的主动发言","本周语文课上，博鑫又因积极发言受到贺老师的表扬。","",[["贺娜老师","语文课堂上的主动发言","本周语文课上，博鑫又因积极发言受到贺老师的表扬。",16]]],["薛佳宁","0909","17:04","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。","",[["丁昊萱老师","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。",1]]],["薛佳宁","0916","18:57","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。","",[["丁昊萱老师","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。",2]]],["薛佳宁","0919","09:27","每天都写计划和反思","佳宁每天认真填写计划和反思，这一周的语文作业也完成得很出色。","",[["语文老师","每天都写计划和反思","佳宁每天认真填写计划和反思，这一周的语文作业也完成得很出色。",4]]],["薛佳宁","0923","20:19","主动帮忙布置教室","佳宁自发加入教室布置，和同学一起为班级出力。丁老师特别肯定了这份主动。","",[["丁昊萱老师","主动帮忙布置教室","佳宁自发加入教室布置，和同学一起为班级出力。丁老师特别肯定了这份主动。",0]]],["薛佳宁","1007","21:37","第一次主持入班仪式","第一次担任主持，佳宁和搭档一起从开场走到结束，出色地完成了整场主持。","",[["张慧婷老师","第一次主持入班仪式","第一次担任主持，佳宁和搭档一起从开场走到结束，出色地完成了整场主持。",0]]],["薛佳宁","1021","21:05","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。","",[["丁昊萱老师","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。",7]]],["薛佳宁","1027","11:16","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。","",[["丁昊萱老师","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。",8]]],["薛佳宁","1103","15:05","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。","",[["丁昊萱老师","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。",9]]],["薛佳宁","1107","13:55","按时交出高质量作业 等 3 项","佳宁及时提交了数学作业，完成质量也得到老师的表扬。 佳宁认真完成本周语文作业，登上了老师的表扬名单。 在第 10 周的英语学习反馈里，佳宁获评“口语之星”。","",[["丁老师","按时交出高质量作业","佳宁及时提交了数学作业，完成质量也得到老师的表扬。",10],["语文老师","认真完成语文作业","佳宁认真完成本周语文作业，登上了老师的表扬名单。",10],["Ryan 老师","英语口语之星","在第 10 周的英语学习反馈里，佳宁获评“口语之星”。",10]]],["薛佳宁","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["薛佳宁","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["薛佳宁","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["薛佳宁","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["薛佳宁","1210","17:55","商赛决赛上的打击乐","佳宁和搭档一起走上商赛决赛的舞台，打击乐表演得到了丁老师的称赞。","",[["丁昊萱老师","商赛决赛上的打击乐","佳宁和搭档一起走上商赛决赛的舞台，打击乐表演得到了丁老师的称赞。",0]]],["薛佳宁","1213","21:37","英语风采之星","在十一月期中表彰中，佳宁获评“英语风采之星”。","",[["张慧婷老师公布","英语风采之星","在十一月期中表彰中，佳宁获评“英语风采之星”。",0]]],["薛佳宁","1214","14:31","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。","",[["丁昊萱老师","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。",15]]],["薛佳宁","1219","09:25","语文作业获表扬 等 2 项","这周的语文反馈里，贺老师肯定了佳宁认真完成作业的态度。 同一周，佳宁的英语作业也被 Ryan 老师评为优秀。","",[["贺娜老师","语文作业获表扬","这周的语文反馈里，贺老师肯定了佳宁认真完成作业的态度。",16],["Ryan 老师","英语优秀作业","同一周，佳宁的英语作业也被 Ryan 老师评为优秀。",16]]],["薛佳宁","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["唐子墨","1213","21:37","期中获评奋进突破之星","子墨在十一月期中表彰中获得了“奋进突破之星”的荣誉。","",[["张慧婷老师公布","期中获评奋进突破之星","子墨在十一月期中表彰中获得了“奋进突破之星”的荣誉。",0]]],["唐子墨","1219","09:25","把学过的方法用到新题里","子墨认真完成英语练习并仔细订正，还努力把课堂上学到的方法用到新题里。","",[["Lynn 老师","把学过的方法用到新题里","子墨认真完成英语练习并仔细订正，还努力把课堂上学到的方法用到新题里。",16]]],["陈吉美","1219","09:29","英语作业获点名表扬","在 Lynn 老师班上的英语作业夸夸里，林老师特意补充了吉美的名字。","",[["林静怡老师补充 · Lynn 老师班","英语作业获点名表扬","在 Lynn 老师班上的英语作业夸夸里，林老师特意补充了吉美的名字。",16]]],["税若骊","0916","18:57","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。","",[["丁昊萱老师","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。",2]]],["税若骊","0919","09:27","英语听写获表扬 等 2 项","第四周，若骊的英语听写完成得很出色，得到了老师的点名表扬。 这一周，若骊每天都认真填写计划和反思，记录完成得很出色。","",[["Lily 老师","英语听写获表扬","第四周，若骊的英语听写完成得很出色，得到了老师的点名表扬。",4],["班群记录 · 未署名","坚持记录计划和反思","这一周，若骊每天都认真填写计划和反思，记录完成得很出色。",4]]],["税若骊","1017","13:34","用英语完成课堂演讲","若骊认真准备了这次英语演讲，把准备好的内容讲给同学们听。","",[["Lily 老师","用英语完成课堂演讲","若骊认真准备了这次英语演讲，把准备好的内容讲给同学们听。",7]]],["税若骊","1021","21:05","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。","",[["丁昊萱老师","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。",7]]],["税若骊","1024","12:01","听写一个单词也没错","在第八周的英语听写中，若骊把所有单词都准确地写了下来。","",[["英语老师","听写一个单词也没错","在第八周的英语听写中，若骊把所有单词都准确地写了下来。",8]]],["税若骊","1027","11:16","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。","",[["丁昊萱老师","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。",8]]],["税若骊","1103","15:05","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。","",[["丁昊萱老师","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。",9]]],["税若骊","1107","13:55","率先完成英语背诵 等 2 项","若骊率先完成英语背诵，单词测验的正确率也达到了九成以上。 这周，若骊上数学课认真投入，交上来的作业也完成得很出色。","",[["英语老师","率先完成英语背诵","若骊率先完成英语背诵，单词测验的正确率也达到了九成以上。",10],["李丹老师","数学作业质量高","这周，若骊上数学课认真投入，交上来的作业也完成得很出色。",10]]],["税若骊","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["税若骊","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["税若骊","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["税若骊","1128","11:42","听写正确率达到九成以上 等 2 项","第十三周，若骊的英语单词听写正确率达到九成以上，受到表扬。 在数学课上，若骊认真记下课堂笔记，也积极回答老师的问题。","",[["英语老师","听写正确率达到九成以上","第十三周，若骊的英语单词听写正确率达到九成以上，受到表扬。",13],["汪老师","记笔记，也主动发言","在数学课上，若骊认真记下课堂笔记，也积极回答老师的问题。",13]]],["税若骊","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["税若骊","1205","10:47","从课堂笔记到课后练习","若骊的数学课堂笔记连续两周受到肯定，这周老师还特别提到了她的作业准确率。","",[["汪老师","从课堂笔记到课后练习","若骊的数学课堂笔记连续两周受到肯定，这周老师还特别提到了她的作业准确率。",14]]],["税若骊","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["税若骊","1211","19:09","从景德镇讲到手艺传承","若骊把景德镇之行带进课堂，从自己的制瓷体验讲起，讲述传统手艺怎样一代代传下去。","",[["贺娜老师","从景德镇讲到手艺传承","若骊把景德镇之行带进课堂，从自己的制瓷体验讲起，讲述传统手艺怎样一代代传下去。",0]]],["税若骊","1212","11:07","举手分享自己的想法","第十五周，若骊上英语课时专注投入，乐意举手和同学分享自己的想法。","",[["英语老师","举手分享自己的想法","第十五周，若骊上英语课时专注投入，乐意举手和同学分享自己的想法。",15]]],["税若骊","1213","21:37","物理探究之星","在十一月的期中表彰中，若骊获评“物理探究之星”。","",[["张慧婷老师公布","物理探究之星","在十一月的期中表彰中，若骊获评“物理探究之星”。",0]]],["税若骊","1214","14:31","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。","",[["丁昊萱老师","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。",15]]],["税若骊","1219","09:25","主动举手，乐于分享","若骊在英语课上继续主动举手、分享想法，这周的英语作业也受到肯定。","",[["Lily 老师","主动举手，乐于分享","若骊在英语课上继续主动举手、分享想法，这周的英语作业也受到肯定。",16]]],["税若骊","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["刘雨昂","0919","09:27","英语课上表现出色","第4周，雨昂在英语课堂上的出色表现得到了老师的表扬。","",[["Ryan 老师","英语课上表现出色","第4周，雨昂在英语课堂上的出色表现得到了老师的表扬。",4]]],["刘雨昂","1024","12:01","英语课堂表现优秀","第8周，雨昂在英语课堂上表现优秀，老师在本周反馈中表扬了他。","",[["Ryan 老师","英语课堂表现优秀","第8周，雨昂在英语课堂上表现优秀，老师在本周反馈中表扬了他。",8]]],["刘雨昂","1107","13:55","英语作业获评优秀 等 2 项","雨昂认真完成了第10周的英语作业，老师把这份作业评为优秀。 数学课上，雨昂积极记笔记、回答问题。作业正确率高，做错的题也认真订正。","",[["Ryan 老师","英语作业获评优秀","雨昂认真完成了第10周的英语作业，老师把这份作业评为优秀。",10],["汪老师","认真记笔记和订正","数学课上，雨昂积极记笔记、回答问题。作业正确率高，做错的题也认真订正。",10]]],["刘雨昂","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["刘雨昂","1123","09:33","市游泳锦标赛夺冠","雨昂获得重庆市游泳锦标赛冠军，张老师邀请大家一起为他欢呼。","",[["张老师","市游泳锦标赛夺冠","雨昂获得重庆市游泳锦标赛冠军，张老师邀请大家一起为他欢呼。",0]]],["刘雨昂","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["刘雨昂","1125","21:28","老师点名点赞","丁老师在班群里点名为雨昂点赞。消息没有写明具体缘由。","",[["丁老师","老师点名点赞","丁老师在班群里点名为雨昂点赞。消息没有写明具体缘由。",0]]],["刘雨昂","1125","22:43","来自家长的鼓励","当天晚上，一位同学的家长也送来鼓励，说要“给超级优秀的雨昂点赞”。","",[["同学家长","来自家长的鼓励","当天晚上，一位同学的家长也送来鼓励，说要“给超级优秀的雨昂点赞”。",0]]],["刘雨昂","1128","11:42","用心完成语文作业 等 3 项","第13周，雨昂认真完成语文作业，老师在本周反馈中表扬了他。 第13周的英语课堂上，雨昂学习专注、肯下功夫，受到了老师的表扬。 第13周，雨昂在数学课上积极参与，得到了老师的肯定。","",[["语文老师","用心完成语文作业","第13周，雨昂认真完成语文作业，老师在本周反馈中表扬了他。",13],["Ryan 老师","专心投入英语学习","第13周的英语课堂上，雨昂学习专注、肯下功夫，受到了老师的表扬。",13],["朱老师","主动参与数学课","第13周，雨昂在数学课上积极参与，得到了老师的肯定。",13]]],["刘雨昂","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["刘雨昂","1205","10:47","英语口语之星 等 2 项","第14周，雨昂凭借英语口语表现，获评“英语口语之星”。 雨昂在数学课上积极参与，交上来的作业也获评优秀。","",[["英语老师","英语口语之星","第14周，雨昂凭借英语口语表现，获评“英语口语之星”。",14],["朱老师","课堂和作业都出彩","雨昂在数学课上积极参与，交上来的作业也获评优秀。",14]]],["刘雨昂","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["刘雨昂","1210","16:08","登上商赛开场舞台","雨昂随打击乐校队参加商赛开场表演，老师称赞队员们登台的勇气和现场表现。","",[["带队老师","登上商赛开场舞台","雨昂随打击乐校队参加商赛开场表演，老师称赞队员们登台的勇气和现场表现。",0]]],["刘雨昂","1212","11:07","数学作业再次获评优秀","第15周，雨昂交上来的数学作业再次得到老师的优秀评价。","",[["朱老师","数学作业再次获评优秀","第15周，雨昂交上来的数学作业再次得到老师的优秀评价。",15]]],["刘雨昂","1213","21:37","期中表彰的两颗星","在11月期中表彰中，雨昂获得英语听音之星、物理探究之星。","",[["张慧婷老师公布","期中表彰的两颗星","在11月期中表彰中，雨昂获得英语听音之星、物理探究之星。",0]]],["刘雨昂","1214","14:31","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。","",[["丁昊萱老师","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。",15]]],["刘雨昂","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["刘雨昂","1226","11:27","英语课堂有进步 等 2 项","老师看到了雨昂在英语课堂上的进步，鼓励他保持专注，继续积极参与。 雨昂在数学课上认真思考，积极回答老师提出的问题。","",[["Ryan 老师","英语课堂有进步","老师看到了雨昂在英语课堂上的进步，鼓励他保持专注，继续积极参与。",17],["朱珠老师","想好后主动作答","雨昂在数学课上认真思考，积极回答老师提出的问题。",17]]],["朱子昂","0909","17:04","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。","",[["丁昊萱老师","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。",1]]],["朱子昂","0913","19:27","暑假作业综合表现优秀","在暑假作业表彰大会上，子昂因各项作业综合表现优秀受到表扬。","",[["张慧婷老师","暑假作业综合表现优秀","在暑假作业表彰大会上，子昂因各项作业综合表现优秀受到表扬。",0]]],["朱子昂","0916","18:57","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。","",[["丁昊萱老师","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。",2]]],["朱子昂","0918","17:47","周志送来祝贺","第3周班级周志再次祝贺子昂获得优秀暑假作业表彰。","",[["第3周班级周志","周志送来祝贺","第3周班级周志再次祝贺子昂获得优秀暑假作业表彰。",0]]],["朱子昂","0919","09:27","英语作业获评优秀 等 2 项","子昂这周提交的英语作业表现出色，入选老师的优秀作业名单。 在第4周的学习反馈中，子昂因出色地完成计划与反思受到表扬。","",[["Ryan 老师","英语作业获评优秀","子昂这周提交的英语作业表现出色，入选老师的优秀作业名单。",4],["班群记录 · 未署名","计划与反思做得好","在第4周的学习反馈中，子昂因出色地完成计划与反思受到表扬。",4]]],["朱子昂","1017","13:34","作业和笔记都出色","子昂的英语书面作业和学习笔记都完成得很出色，受到老师肯定。","",[["Ryan 老师","作业和笔记都出色","子昂的英语书面作业和学习笔记都完成得很出色，受到老师肯定。",7]]],["朱子昂","1021","21:05","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。","",[["丁昊萱老师","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。",7]]],["朱子昂","1024","12:01","一张清楚的思维导图","子昂画的英语思维导图条理清楚，内容之间的联系一目了然，读起来也很吸引人。","",[["Ryan 老师","一张清楚的思维导图","子昂画的英语思维导图条理清楚，内容之间的联系一目了然，读起来也很吸引人。",8]]],["朱子昂","1027","11:16","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。","",[["丁昊萱老师","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。",8]]],["朱子昂","1103","15:05","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。","",[["丁昊萱老师","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。",9]]],["朱子昂","1107","13:55","再次入选英语优秀作业 等 2 项","第10周，子昂又一次凭借英语作业的出色表现受到表扬。 子昂这周的数学作业完成得好，入选了数学老师的优秀作业名单。","",[["Ryan 老师","再次入选英语优秀作业","第10周，子昂又一次凭借英语作业的出色表现受到表扬。",10],["朱老师","数学作业获评优秀","子昂这周的数学作业完成得好，入选了数学老师的优秀作业名单。",10]]],["朱子昂","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["朱子昂","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["朱子昂","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["朱子昂","1125","13:27","赛后收获一群球迷","篮球赛后，老师分享了同学们围着子昂的照片，打趣说他收获了一群忠实球迷。","",[["丁老师","赛后收获一群球迷","篮球赛后，老师分享了同学们围着子昂的照片，打趣说他收获了一群忠实球迷。",0]]],["朱子昂","1125","13:30","家长眼中的全场最佳","看到子昂在球场上的表现，一位同学的爸爸称赞这位28号球员是全场最佳。","",[["同学家长","家长眼中的全场最佳","看到子昂在球场上的表现，一位同学的爸爸称赞这位28号球员是全场最佳。",0]]],["朱子昂","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["朱子昂","1204","18:45","赛前就想到复盘","比赛还没开始，子昂就请老师多拍些视频，方便赛后复盘。他和队友拼到最后，险胜对手。","",[["带队老师","赛前就想到复盘","比赛还没开始，子昂就请老师多拍些视频，方便赛后复盘。他和队友拼到最后，险胜对手。",0]]],["朱子昂","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["朱子昂","1210","16:08","商赛决赛前的手鼓声","子昂参加了世界音乐手鼓演出。大家没有专门彩排就登台，老师为全组的勇气和表现点赞。","",[["带队老师","商赛决赛前的手鼓声","子昂参加了世界音乐手鼓演出。大家没有专门彩排就登台，老师为全组的勇气和表现点赞。",0]]],["朱子昂","1213","21:37","期中五项荣誉","十一月期中，子昂获评卓越学习之星、数学进阶之星、英语风采之星、英语听音之星和物理探究之星。","",[["张慧婷老师公布","期中五项荣誉","十一月期中，子昂获评卓越学习之星、数学进阶之星、英语风采之星、英语听音之星和物理探究之星。",0]]],["朱子昂","1214","14:31","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。","",[["丁昊萱老师","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。",15]]],["朱子昂","1219","09:25","认真完成语文作业","第16周，子昂因认真完成语文作业，受到语文老师的表扬。","",[["贺娜老师","认真完成语文作业","第16周，子昂因认真完成语文作业，受到语文老师的表扬。",16]]],["朱子昂","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["师甜恬","0909","17:04","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。","",[["丁昊萱老师","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。",1]]],["师甜恬","0916","18:57","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。","",[["丁昊萱老师","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。",2]]],["师甜恬","1015","17:14","面试中大方表达","参加学院学生干部选拔面试时，甜恬思路清晰，表达大方，表现出很强的责任感。","",[["张慧婷老师","面试中大方表达","参加学院学生干部选拔面试时，甜恬思路清晰，表达大方，表现出很强的责任感。",0]]],["师甜恬","1017","13:34","准备充分，演讲出色","甜恬为英语课堂演讲做了充分准备，站上讲台后也表现得很出色。","",[["Lily 老师","准备充分，演讲出色","甜恬为英语课堂演讲做了充分准备，站上讲台后也表现得很出色。",7]]],["师甜恬","1021","21:05","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。","",[["丁昊萱老师","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。",7]]],["师甜恬","1024","12:01","英语听写全对","第八周的英语听写中，甜恬把听到的每个单词都写对了。","",[["英语老师","英语听写全对","第八周的英语听写中，甜恬把听到的每个单词都写对了。",8]]],["师甜恬","1027","11:16","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。","",[["丁昊萱老师","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。",8]]],["师甜恬","1103","15:05","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。","",[["丁昊萱老师","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。",9]]],["师甜恬","1107","13:55","积极参与英语课堂 等 2 项","第十周，甜恬在英语课堂上积极参与，表现得到了老师的肯定。 甜恬上数学课时很认真，这一周交上来的数学作业质量也很高。","",[["Lily 老师","积极参与英语课堂","第十周，甜恬在英语课堂上积极参与，表现得到了老师的肯定。",10],["李丹老师","课堂认真，作业扎实","甜恬上数学课时很认真，这一周交上来的数学作业质量也很高。",10]]],["师甜恬","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["师甜恬","1111","17:32","年级长和学院的集体荣誉","甜恬担任赤子学院的 IG1 年级长。学院在文化建设评比中获得第一名，老师点名为她点赞。","",[["张老师","年级长和学院的集体荣誉","甜恬担任赤子学院的 IG1 年级长。学院在文化建设评比中获得第一名，老师点名为她点赞。",0]]],["师甜恬","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["师甜恬","1128","11:42","单词听写达到九成以上","第十三周，甜恬的英语单词听写正确率达到九成以上，登上了表扬榜。","",[["英语老师","单词听写达到九成以上","第十三周，甜恬的英语单词听写正确率达到九成以上，登上了表扬榜。",13]]],["师甜恬","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["师甜恬","1205","10:47","英语课堂获点名肯定 等 2 项","第十四周，甜恬在英语课上的表现得到了老师的点名肯定。 甜恬这周的英语课堂表现也进入了 Ryan 老师的表扬名单。","",[["Lily 老师","英语课堂获点名肯定","第十四周，甜恬在英语课上的表现得到了老师的点名肯定。",14],["Ryan 老师","英语课堂再获肯定","甜恬这周的英语课堂表现也进入了 Ryan 老师的表扬名单。",14]]],["师甜恬","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["师甜恬","1210","17:55","为商赛决赛敲响开场节拍","甜恬和打击乐校队的伙伴们一起为商赛决赛开场，老师特意为她的舞台表现点赞。","",[["丁昊萱老师","为商赛决赛敲响开场节拍","甜恬和打击乐校队的伙伴们一起为商赛决赛开场，老师特意为她的舞台表现点赞。",0]]],["师甜恬","1212","11:07","认真参与数学课堂","第十五周，甜恬上数学课时认真投入，积极参加课堂活动。","",[["李丹老师","认真参与数学课堂","第十五周，甜恬上数学课时认真投入，积极参加课堂活动。",15]]],["师甜恬","1214","14:31","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。","",[["丁昊萱老师","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。",15]]],["师甜恬","1219","09:25","数学课上积极思考","继上周认真参与课堂后，甜恬这周又因为上数学课积极思考受到表扬。","",[["李丹老师","数学课上积极思考","继上周认真参与课堂后，甜恬这周又因为上数学课积极思考受到表扬。",16]]],["师甜恬","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["师甜恬","1226","11:27","完整讲出准备好的内容","甜恬为这次英语课堂演讲做足了准备，上台后表达完整。她的英语作业也完成得很出色。","",[["英语老师","完整讲出准备好的内容","甜恬为这次英语课堂演讲做足了准备，上台后表达完整。她的英语作业也完成得很出色。",17]]],["程凌薇","0909","17:04","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。","",[["丁昊萱老师","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。",1]]],["程凌薇","0916","18:57","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。","",[["丁昊萱老师","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。",2]]],["程凌薇","0919","09:27","英语听写表现优秀","第4周，凌薇出色地完成了英语听写，得到了老师的表扬。","",[["Lily 老师","英语听写表现优秀","第4周，凌薇出色地完成了英语听写，得到了老师的表扬。",4]]],["程凌薇","0923","20:19","晚自习一起布置教室","晚自习时，凌薇主动和同学们一起布置教室，不怕麻烦，愿意为班级出力。","",[["丁老师","晚自习一起布置教室","晚自习时，凌薇主动和同学们一起布置教室，不怕麻烦，愿意为班级出力。",0]]],["程凌薇","1024","12:01","英语课上积极作答","第8周，凌薇在英语课上积极回答老师提出的问题。","",[["英语老师","英语课上积极作答","第8周，凌薇在英语课上积极回答老师提出的问题。",8]]],["程凌薇","1107","13:55","认真对待语文作业 等 4 项","第10周，凌薇认真完成了语文作业，受到了老师的表扬。 第10周，老师在英语学习反馈里肯定了凌薇的课堂表现。 凌薇在第10周积极参加英语课堂活动，得到了老师的肯定。 在第10周的英语单词测验中，凌薇的正确率达到了90%以上。","",[["语文老师","认真对待语文作业","第10周，凌薇认真完成了语文作业，受到了老师的表扬。",10],["Ryan 老师","英语课堂表现获肯定","第10周，老师在英语学习反馈里肯定了凌薇的课堂表现。",10],["Lily 老师","主动参与英语课","凌薇在第10周积极参加英语课堂活动，得到了老师的肯定。",10],["英语老师","单词测验正确率达九成","在第10周的英语单词测验中，凌薇的正确率达到了90%以上。",10]]],["程凌薇","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["程凌薇","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["程凌薇","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["程凌薇","1128","11:42","语文作业里的用心 等 3 项","第13周，老师在语文学习反馈中表扬凌薇认真完成作业。 第13周，凌薇上英语课时的表现得到了老师的肯定。 凌薇的英语作业获评A+，英语单词听写正确率也达到了90%以上。","",[["语文老师","语文作业里的用心","第13周，老师在语文学习反馈中表扬凌薇认真完成作业。",13],["Lily 老师","英语课上的好表现","第13周，凌薇上英语课时的表现得到了老师的肯定。",13],["英语老师","英语作业拿到A+","凌薇的英语作业获评A+，英语单词听写正确率也达到了90%以上。",13]]],["程凌薇","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["程凌薇","1205","10:47","又一次认真完成作业 等 3 项","凌薇这一周仍然认真完成语文作业，连续两周得到了老师的肯定。 第14周，凌薇在英语课堂上的表现得到了老师的肯定。 凌薇的英语作业获得A及以上，单词听写正确率连续两周达到90%以上。","",[["语文老师","又一次认真完成作业","凌薇这一周仍然认真完成语文作业，连续两周得到了老师的肯定。",14],["Lily 老师","英语课堂获表扬","第14周，凌薇在英语课堂上的表现得到了老师的肯定。",14],["英语老师","听写连续两周达九成","凌薇的英语作业获得A及以上，单词听写正确率连续两周达到90%以上。",14]]],["程凌薇","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["程凌薇","1212","11:07","主动举手发言 等 2 项","凌薇专注地参与英语课，主动举手，把自己的想法讲给大家听。 凌薇上数学课时很认真，也积极参与了当堂的学习活动。","",[["英语老师","主动举手发言","凌薇专注地参与英语课，主动举手，把自己的想法讲给大家听。",15],["李丹老师","认真参与数学课","凌薇上数学课时很认真，也积极参与了当堂的学习活动。",15]]],["程凌薇","1213","21:37","期中表彰的三颗星","在11月期中表彰中，凌薇获得语文素养之星、数学进阶之星、英语听音之星。","",[["张慧婷老师公布","期中表彰的三颗星","在11月期中表彰中，凌薇获得语文素养之星、数学进阶之星、英语听音之星。",0]]],["程凌薇","1219","09:25","举起手分享想法 等 2 项","英语课上，凌薇专注地听课，主动举手，乐于和同学分享自己的想法。 第16周的数学课上，老师特别肯定了凌薇积极思考的表现。","",[["Lily 老师","举起手分享想法","英语课上，凌薇专注地听课，主动举手，乐于和同学分享自己的想法。",16],["李丹老师","数学课上肯动脑","第16周的数学课上，老师特别肯定了凌薇积极思考的表现。",16]]],["程凌薇","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["程凌薇","1226","11:27","投入英语课堂 等 2 项","第17周，凌薇积极参与英语课堂活动，上课时认真投入。 凌薇认真完成了第17周的英语作业，作业质量得到了老师的表扬。","",[["Lily 老师","投入英语课堂","第17周，凌薇积极参与英语课堂活动，上课时认真投入。",17],["英语老师","英语作业表现出色","凌薇认真完成了第17周的英语作业，作业质量得到了老师的表扬。",17]]],["唐琬婷","0916","19:57","周末任务完成出色","琬婷把这周的周末任务完成得很出色，老师特意又发来一条消息，单独为她点赞。","",[["丁昊萱老师","周末任务完成出色","琬婷把这周的周末任务完成得很出色，老师特意又发来一条消息，单独为她点赞。",0]]],["唐琬婷","0919","09:27","语文作业获评优秀","琬婷这周交上来的语文作业质量高，完成情况获评优秀。","",[["语文老师","语文作业获评优秀","琬婷这周交上来的语文作业质量高，完成情况获评优秀。",4]]],["唐琬婷","1024","12:01","积极回答英语问题","第八周，琬婷在英语课上积极回答问题，课堂表现受到肯定。","",[["英语老师","积极回答英语问题","第八周，琬婷在英语课上积极回答问题，课堂表现受到肯定。",8]]],["唐琬婷","1107","13:55","语文课上主动发言 等 2 项","这一周，琬婷积极参与语文课堂发言，把自己的想法讲给大家听。 在第十周的英语学习反馈中，琬婷因积极参与课堂受到表扬。","",[["语文老师","语文课上主动发言","这一周，琬婷积极参与语文课堂发言，把自己的想法讲给大家听。",10],["Lily 老师","英语课上积极参与","在第十周的英语学习反馈中，琬婷因积极参与课堂受到表扬。",10]]],["唐琬婷","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["唐琬婷","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["唐琬婷","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["唐琬婷","1128","11:42","语文课堂再获肯定","继第十周之后，琬婷再一次因为上语文课积极发言受到表扬。","",[["贺老师","语文课堂再获肯定","继第十周之后，琬婷再一次因为上语文课积极发言受到表扬。",13]]],["唐琬婷","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["唐琬婷","1205","10:47","英语课堂表现出色 等 2 项","第十四周，琬婷的英语课堂表现再次得到了老师的肯定。 第十四周的数学反馈中，老师特意表扬了琬婷近来在数学学习上的进步。","",[["Lily 老师","英语课堂表现出色","第十四周，琬婷的英语课堂表现再次得到了老师的肯定。",14],["李昌海老师","数学学习有了进步","第十四周的数学反馈中，老师特意表扬了琬婷近来在数学学习上的进步。",14]]],["唐琬婷","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["唐琬婷","1212","11:07","举手说出自己的想法","琬婷专注地听英语课，主动举手，愿意把自己的想法分享给同学。","",[["英语老师","举手说出自己的想法","琬婷专注地听英语课，主动举手，愿意把自己的想法分享给同学。",15]]],["唐琬婷","1213","21:45","把消防安全讲成互动问答","琬婷主动上台讲消防安全，提前做了课件，还结合实例设计了问答。老师夸她用心又勇敢。","",[["张老师","把消防安全讲成互动问答","琬婷主动上台讲消防安全，提前做了课件，还结合实例设计了问答。老师夸她用心又勇敢。",0]]],["唐琬婷","1214","14:31","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。","",[["丁昊萱老师","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。",15]]],["唐琬婷","1219","09:25","乐于和同学分享 等 2 项","这一周，琬婷在英语课上依然专注投入，主动举手和同学分享。 第十六周，琬婷学习数学时表现出的认真态度受到了老师的肯定。","",[["Lily 老师","乐于和同学分享","这一周，琬婷在英语课上依然专注投入，主动举手和同学分享。",16],["李昌海老师","认真对待数学学习","第十六周，琬婷学习数学时表现出的认真态度受到了老师的肯定。",16]]],["唐琬婷","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["唐琬婷","1226","11:27","主动参与英语课 等 3 项","第十七周，琬婷在英语课堂上主动参与，学习时认真投入。 琬婷为英语课堂演讲做足了准备，上台后把想说的内容完整地讲了出来。 这周，琬婷继续认真学习数学，在课堂上积极参与，得到老师的点名肯定。","",[["Lily 老师","主动参与英语课","第十七周，琬婷在英语课堂上主动参与，学习时认真投入。",17],["英语老师","把演讲内容讲完整","琬婷为英语课堂演讲做足了准备，上台后把想说的内容完整地讲了出来。",17],["李昌海老师","数学课堂积极认真","这周，琬婷继续认真学习数学，在课堂上积极参与，得到老师的点名肯定。",17]]],["周宇飞","0909","17:04","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。","",[["丁昊萱老师","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。",1]]],["周宇飞","0916","18:57","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。","",[["丁昊萱老师","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。",2]]],["周宇飞","1017","13:34","主动回答问题","英语课上，宇飞积极回答老师的问题，得到表扬。","",[["Lily 老师","主动回答问题","英语课上，宇飞积极回答老师的问题，得到表扬。",7]]],["周宇飞","1024","12:01","再一次积极发言","这周的夸夸里，Lily 老师又提到了宇飞在英语课上的积极回答。","",[["Lily 老师","再一次积极发言","这周的夸夸里，Lily 老师又提到了宇飞在英语课上的积极回答。",8]]],["周宇飞","1107","13:55","语文课堂上主动发言","在第 10 周的语文反馈中，宇飞因积极发言受到表扬。","",[["语文老师","语文课堂上主动发言","在第 10 周的语文反馈中，宇飞因积极发言受到表扬。",10]]],["周宇飞","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["周宇飞","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["周宇飞","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["周宇飞","1213","21:37","奋进突破之星","十一月期中表彰名单公布，宇飞获评“奋进突破之星”。","",[["张慧婷老师公布","奋进突破之星","十一月期中表彰名单公布，宇飞获评“奋进突破之星”。",0]]],["周宇飞","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["蒋金宸","0916","18:57","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。","",[["丁昊萱老师","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。",2]]],["蒋金宸","0919","09:27","英语听写完成出色 等 2 项","第四周的英语听写中，金宸完成得很出色，受到了老师的特别肯定。 金宸每天都认真填写计划和反思，这一周的记录完成得十分出色。","",[["Lily 老师","英语听写完成出色","第四周的英语听写中，金宸完成得很出色，受到了老师的特别肯定。",4],["班群记录 · 未署名","把计划和反思写进每一天","金宸每天都认真填写计划和反思，这一周的记录完成得十分出色。",4]]],["蒋金宸","1021","21:05","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。","",[["丁昊萱老师","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。",7]]],["蒋金宸","1024","12:01","听写一个也没错","第八周英语听写时，金宸把听到的单词全部正确地写了下来。","",[["英语老师","听写一个也没错","第八周英语听写时，金宸把听到的单词全部正确地写了下来。",8]]],["蒋金宸","1027","11:16","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。","",[["丁昊萱老师","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。",8]]],["蒋金宸","1103","15:05","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。","",[["丁昊萱老师","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。",9]]],["蒋金宸","1107","13:55","课堂上积极发言 等 2 项","第十周，金宸在语文课上积极发言，主动把自己的想法说给大家听。 金宸在这一周的英语单词测验里，答题正确率达到九成以上。","",[["语文老师","课堂上积极发言","第十周，金宸在语文课上积极发言，主动把自己的想法说给大家听。",10],["英语老师","单词小测获表扬","金宸在这一周的英语单词测验里，答题正确率达到九成以上。",10]]],["蒋金宸","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["蒋金宸","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["蒋金宸","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["蒋金宸","1128","11:42","英语作业拿到 A+ 等 2 项","第十三周，金宸认真完成英语作业，这一周获得了 A+ 的评价。 金宸上数学课时积极记录课堂笔记，也主动回答老师提出的问题。","",[["英语老师","英语作业拿到 A+","第十三周，金宸认真完成英语作业，这一周获得了 A+ 的评价。",13],["汪老师","数学课堂上主动应答","金宸上数学课时积极记录课堂笔记，也主动回答老师提出的问题。",13]]],["蒋金宸","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["蒋金宸","1205","10:47","笔记和作业都获肯定","连续两周，金宸的数学课堂笔记都得到肯定。这一周，他的作业准确率也受到表扬。","",[["汪老师","笔记和作业都获肯定","连续两周，金宸的数学课堂笔记都得到肯定。这一周，他的作业准确率也受到表扬。",14]]],["蒋金宸","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["蒋金宸","1213","21:37","期中获三项表彰","十一月期中表彰中，金宸获评“数学思维之星”“物理探究之星”和“思辨励志之星”。","",[["张慧婷老师公布","期中获三项表彰","十一月期中表彰中，金宸获评“数学思维之星”“物理探究之星”和“思辨励志之星”。",0]]],["蒋金宸","1214","14:31","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。","",[["丁昊萱老师","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。",15]]],["蒋金宸","1218","18:41","答对题的那一秒","视频播到一分零七秒，正是金宸答对题的瞬间。隔着屏幕也能感受到他的喜悦。","",[["丁昊萱老师","答对题的那一秒","视频播到一分零七秒，正是金宸答对题的瞬间。隔着屏幕也能感受到他的喜悦。",0]]],["蒋金宸","1219","09:25","英语作业得到肯定","第十六周的英语学习反馈中，金宸因认真完成作业受到了肯定。","",[["Lily 老师","英语作业得到肯定","第十六周的英语学习反馈中，金宸因认真完成作业受到了肯定。",16]]],["蒋金宸","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["蒋金宸","1226","11:27","在英语课堂主动参与","第十七周，金宸在英语课上主动参与课堂活动，学习时认真投入。","",[["Lily 老师","在英语课堂主动参与","第十七周，金宸在英语课上主动参与课堂活动，学习时认真投入。",17]]],["李沁诺","0916","18:57","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。","",[["丁昊萱老师","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。",2]]],["李沁诺","1021","21:05","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。","",[["丁昊萱老师","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。",7]]],["李沁诺","1103","15:05","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。","",[["丁昊萱老师","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。",9]]],["李沁诺","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["李沁诺","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["李沁诺","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["李沁诺","1205","10:47","获评英语口语之星","沁诺在英语课堂上的表现得到肯定，作业获评优秀，还当选了“英语口语之星”。","",[["Ryan 老师","获评英语口语之星","沁诺在英语课堂上的表现得到肯定，作业获评优秀，还当选了“英语口语之星”。",14]]],["李沁诺","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["李沁诺","1212","11:07","认真参与数学课堂","上数学课时，沁诺学习认真、积极参与课堂活动，受到老师表扬。","",[["李丹老师","认真参与数学课堂","上数学课时，沁诺学习认真、积极参与课堂活动，受到老师表扬。",15]]],["李沁诺","1214","14:31","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。","",[["丁昊萱老师","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。",15]]],["李沁诺","1219","09:25","数学课上积极思考","继上周认真参与数学课堂后，沁诺这周又因为积极思考受到老师肯定。","",[["李丹老师","数学课上积极思考","继上周认真参与数学课堂后，沁诺这周又因为积极思考受到老师肯定。",16]]],["李沁诺","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["崔哲硕","0909","17:04","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。","",[["丁昊萱老师","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。",1]]],["崔哲硕","0916","18:57","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。","",[["丁昊萱老师","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。",2]]],["崔哲硕","0919","09:27","主动参与课堂交流","上语文课时，哲硕主动思考问题，积极参加课堂互动。","",[["语文老师","主动参与课堂交流","上语文课时，哲硕主动思考问题，积极参加课堂互动。",4]]],["崔哲硕","0923","20:19","晚自习帮忙布置教室","晚自习时，哲硕主动和同学一起布置教室，不怕麻烦，愿意为班级出力。","",[["丁老师","晚自习帮忙布置教室","晚自习时，哲硕主动和同学一起布置教室，不怕麻烦，愿意为班级出力。",0]]],["崔哲硕","0930","11:45","默契配合，合力过关","哲硕和搭档在训练中不断调整技巧，比赛时一起承担最费力的任务，帮全班顺利过关。","",[["张老师","默契配合，合力过关","哲硕和搭档在训练中不断调整技巧，比赛时一起承担最费力的任务，帮全班顺利过关。",0]]],["崔哲硕","0930","11:57","辛苦付出被看见","哲硕和搭档一同帮大家完成比赛任务，家长也在群里为两人的付出点赞。","",[["同学家长","辛苦付出被看见","哲硕和搭档一同帮大家完成比赛任务，家长也在群里为两人的付出点赞。",0]]],["崔哲硕","1024","12:01","获评英语演讲之星 等 2 项","哲硕为演讲做了充分准备，登台后讲得流畅、有条理，表达也很有感染力。 数学课上，哲硕认真记笔记、积极回答问题，课后作业完成得好，正确率高。","",[["英语老师","获评英语演讲之星","哲硕为演讲做了充分准备，登台后讲得流畅、有条理，表达也很有感染力。",8],["汪老师","边听边记，主动回答","数学课上，哲硕认真记笔记、积极回答问题，课后作业完成得好，正确率高。",8]]],["崔哲硕","1025","16:04","登上舞台，成为“小宇”","在教育论坛的微剧《关于成长的瞬间》里，哲硕扮演“小宇”，老师为他勇敢登台点赞。","",[["丁老师","登上舞台，成为“小宇”","在教育论坛的微剧《关于成长的瞬间》里，哲硕扮演“小宇”，老师为他勇敢登台点赞。",0]]],["崔哲硕","1025","16:09","为“小宇”加油","微剧里的“小宇”登场了，张老师也在班群里为哲硕的演出加油。","",[["张老师","为“小宇”加油","微剧里的“小宇”登场了，张老师也在班群里为哲硕的演出加油。",0]]],["崔哲硕","1027","11:16","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。","",[["丁昊萱老师","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。",8]]],["崔哲硕","1103","15:05","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。","",[["丁昊萱老师","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。",9]]],["崔哲硕","1107","13:55","积极参与语文课 等 3 项","在第10周的语文课上，哲硕积极发言，受到老师的表扬。 老师肯定了哲硕在英语课上的表现，还把他的作业评为优秀作业。 课堂上认真记笔记、积极作答，数学作业正确率高，做错的题也认真订正。","",[["语文老师","积极参与语文课","在第10周的语文课上，哲硕积极发言，受到老师的表扬。",10],["Ryan 老师","英语课堂和作业双双获赞","老师肯定了哲硕在英语课上的表现，还把他的作业评为优秀作业。",10],["汪老师","数学错题认真订正","课堂上认真记笔记、积极作答，数学作业正确率高，做错的题也认真订正。",10]]],["崔哲硕","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["崔哲硕","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["崔哲硕","1128","11:42","语文课上踊跃发言 等 3 项","这周的语文课上，哲硕发言积极，获得了贺老师的肯定。 凭着这一周的英语口语表现，哲硕获评“英语口语之星”。 哲硕在数学课上表现积极，入选第13周的课堂表扬名单。","",[["贺老师","语文课上踊跃发言","这周的语文课上，哲硕发言积极，获得了贺老师的肯定。",13],["Ryan 老师","获评英语口语之星","凭着这一周的英语口语表现，哲硕获评“英语口语之星”。",13],["朱老师","数学课堂积极参与","哲硕在数学课上表现积极，入选第13周的课堂表扬名单。",13]]],["崔哲硕","1205","10:47","语文课上再次获赞 等 3 项","哲硕继续积极参与语文课堂发言，连续两周受到老师表扬。 第14周，哲硕在英语课堂上的表现得到了任课老师的肯定。 数学课上积极参与，课后的数学作业也获得了老师的优秀评价。","",[["贺娜老师","语文课上再次获赞","哲硕继续积极参与语文课堂发言，连续两周受到老师表扬。",14],["Ryan 老师","英语课堂表现获肯定","第14周，哲硕在英语课堂上的表现得到了任课老师的肯定。",14],["朱老师","作业优秀，课堂积极","数学课上积极参与，课后的数学作业也获得了老师的优秀评价。",14]]],["崔哲硕","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["崔哲硕","1211","19:09","从《双面猎犬》谈勇气","哲硕在演讲中分享《双面猎犬》，和同学们谈起成长路上面对困境的勇气。","",[["贺娜老师","从《双面猎犬》谈勇气","哲硕在演讲中分享《双面猎犬》，和同学们谈起成长路上面对困境的勇气。",0]]],["崔哲硕","1212","11:07","主动参与英语活动 等 3 项","在英语课的各项课堂活动中，哲硕主动参与，老师特别肯定了这一点。 这周哲硕在语文课上依旧积极发言，连续三周得到了老师的表扬。 继上周之后，哲硕的数学作业又一次入选老师的优秀作业名单。","",[["Ryan 老师","主动参与英语活动","在英语课的各项课堂活动中，哲硕主动参与，老师特别肯定了这一点。",15],["贺娜老师","连续三周积极发言","这周哲硕在语文课上依旧积极发言，连续三周得到了老师的表扬。",15],["朱老师","数学作业再次获评优秀","继上周之后，哲硕的数学作业又一次入选老师的优秀作业名单。",15]]],["崔哲硕","1213","21:37","期中两项英语荣誉","在十一月期中表彰中，哲硕获评英语风采之星和英语听音之星。","",[["张慧婷老师公布","期中两项英语荣誉","在十一月期中表彰中，哲硕获评英语风采之星和英语听音之星。",0]]],["崔哲硕","1219","09:25","坚持在语文课上发言","第16周，哲硕因为语文课堂发言积极，再次受到贺老师的表扬。","",[["贺娜老师","坚持在语文课上发言","第16周，哲硕因为语文课堂发言积极，再次受到贺老师的表扬。",16]]],["崔哲硕","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["崔哲硕","1226","11:27","连续五周积极发言 等 3 项","从第13周到第17周，哲硕每周都因语文课上积极发言受到表扬。 第17周，老师特别肯定了哲硕在英语课上积极主动的表现。 在数学课上，哲硕认真思考老师提出的问题，还主动说出自己的答案。","",[["贺娜老师","连续五周积极发言","从第13周到第17周，哲硕每周都因语文课上积极发言受到表扬。",17],["Ryan 老师","英语课上主动参与","第17周，老师特别肯定了哲硕在英语课上积极主动的表现。",17],["朱珠老师","数学课上思考后作答","在数学课上，哲硕认真思考老师提出的问题，还主动说出自己的答案。",17]]],["Alison","1024","12:01","一张清晰的思维导图 等 2 项","Alison 做的英语思维导图条理清晰，内容有逻辑，也很吸引人。 第8周，老师在课堂反馈中肯定了 Alison 在数学学习上的进步。","",[["Ryan 老师","一张清晰的思维导图","Alison 做的英语思维导图条理清晰，内容有逻辑，也很吸引人。",8],["朱老师","数学学习有进步","第8周，老师在课堂反馈中肯定了 Alison 在数学学习上的进步。",8]]],["Alison","1027","11:16","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。","",[["丁昊萱老师","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。",8]]],["Alison","1027","12:18","从备菜到出锅都自己来","从切菜、下锅到翻炒，Alison 全程自己动手，张老师特意为她的独立点赞。","",[["张老师","从备菜到出锅都自己来","从切菜、下锅到翻炒，Alison 全程自己动手，张老师特意为她的独立点赞。",0]]],["Alison","1103","15:05","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。","",[["丁昊萱老师","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。",9]]],["Alison","1107","13:55","英语口语之星","在第10周的英语学习反馈中，Alison 获评“英语口语之星”。","",[["Ryan 老师","英语口语之星","在第10周的英语学习反馈中，Alison 获评“英语口语之星”。",10]]],["Alison","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["Alison","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["Alison","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["Alison","1128","11:42","英语作业获评优秀","第13周，Alison 交上来的英语作业被老师评为优秀。","",[["Ryan 老师","英语作业获评优秀","第13周，Alison 交上来的英语作业被老师评为优秀。",13]]],["Alison","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["Alison","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["Alison","1213","21:37","英语听音之星","在11月期中表彰中，Alison 获评“英语听音之星”。","",[["张慧婷老师公布","英语听音之星","在11月期中表彰中，Alison 获评“英语听音之星”。",0]]],["Alison","1226","11:27","主动参与英语课 等 2 项","第17周，Alison 在英语课堂上积极主动，受到了老师的表扬。 Alison 在英语 List 6 词汇小测中表现优异，得到了老师的肯定。","",[["Ryan 老师","主动参与英语课","第17周，Alison 在英语课堂上积极主动，受到了老师的表扬。",17],["英语老师","第六组词汇小测","Alison 在英语 List 6 词汇小测中表现优异，得到了老师的肯定。",17]]],["庞卓宸","0909","17:04","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。","",[["丁昊萱老师","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。",1]]],["庞卓宸","0919","09:27","英语听写表现出色 等 2 项","第四周，卓宸的英语听写完成得很出色，得到了老师的肯定。 除了听写表现出色，卓宸在这周的英语课上也积极回答了老师的问题。","",[["Lily 老师","英语听写表现出色","第四周，卓宸的英语听写完成得很出色，得到了老师的肯定。",4],["英语老师","英语课堂积极应答","除了听写表现出色，卓宸在这周的英语课上也积极回答了老师的问题。",4]]],["庞卓宸","1012","21:52","月度练习前专心复习","第一次月度练习前，卓宸在第二节晚自习专心复习，学习状态得到了肯定。","",[["晚自习表扬 · 署名待核","月度练习前专心复习","第一次月度练习前，卓宸在第二节晚自习专心复习，学习状态得到了肯定。",0]]],["庞卓宸","1024","12:01","用心准备课堂演讲 等 2 项","第八周，卓宸为英语课上的演讲做了认真准备，这份用心受到老师表扬。 在第八周的数学学习反馈中，卓宸的作业获评优秀。","",[["Lily 老师","用心准备课堂演讲","第八周，卓宸为英语课上的演讲做了认真准备，这份用心受到老师表扬。",8],["朱老师","数学作业获评优秀","在第八周的数学学习反馈中，卓宸的作业获评优秀。",8]]],["庞卓宸","1107","13:55","积极参与英语课 等 3 项","第十周，卓宸在英语课上积极参与，课堂表现得到了老师的肯定。 这一周的英语单词测验中，卓宸的答题正确率达到九成以上。 继第八周之后，卓宸又一次凭借出色的数学作业获得优秀评价。","",[["Lily 老师","积极参与英语课","第十周，卓宸在英语课上积极参与，课堂表现得到了老师的肯定。",10],["英语老师","单词测验答对九成以上","这一周的英语单词测验中，卓宸的答题正确率达到九成以上。",10],["朱老师","数学作业再获优秀","继第八周之后，卓宸又一次凭借出色的数学作业获得优秀评价。",10]]],["庞卓宸","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["庞卓宸","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["庞卓宸","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["庞卓宸","1128","11:42","英语课堂再获肯定 等 3 项","第十三周，卓宸在英语课上的表现又一次得到了老师的点名肯定。 卓宸的英语单词听写正确率达到九成以上，作业获得 A+。 这周的数学课上，卓宸积极记下课堂笔记，也主动回答问题。","",[["Lily 老师","英语课堂再获肯定","第十三周，卓宸在英语课上的表现又一次得到了老师的点名肯定。",13],["英语老师","听写和作业都有好成绩","卓宸的英语单词听写正确率达到九成以上，作业获得 A+。",13],["汪老师","边记笔记边回答问题","这周的数学课上，卓宸积极记下课堂笔记，也主动回答问题。",13]]],["庞卓宸","1205","10:47","连续两周获课堂表扬 等 3 项","从第十三周到第十四周，卓宸连续两周因为英语课堂表现受到肯定。 本周卓宸的英语作业继续保持较高水平，获得了 A 及以上评价。 卓宸的数学课堂笔记再次受到肯定，这一周老师还特别提到了他的作业准确率。","",[["Lily 老师","连续两周获课堂表扬","从第十三周到第十四周，卓宸连续两周因为英语课堂表现受到肯定。",14],["英语老师","英语作业保持好水平","本周卓宸的英语作业继续保持较高水平，获得了 A 及以上评价。",14],["汪老师","从课堂笔记到作业","卓宸的数学课堂笔记再次受到肯定，这一周老师还特别提到了他的作业准确率。",14]]],["庞卓宸","1212","11:07","举手分享自己的想法","上英语课时，卓宸听得专注，也愿意主动举手，把自己的想法说给同学听。","",[["英语老师","举手分享自己的想法","上英语课时，卓宸听得专注，也愿意主动举手，把自己的想法说给同学听。",15]]],["庞卓宸","1213","21:37","三项期中表彰","十一月期中表彰中，卓宸获评“数学进阶之星”“物理探究之星”和“思辨励志之星”。","",[["张慧婷老师公布","三项期中表彰","十一月期中表彰中，卓宸获评“数学进阶之星”“物理探究之星”和“思辨励志之星”。",0]]],["庞卓宸","1219","09:25","主动分享，认真完成作业","卓宸这周在英语课上依然主动举手，乐于分享，英语作业的完成情况也得到肯定。","",[["Lily 老师","主动分享，认真完成作业","卓宸这周在英语课上依然主动举手，乐于分享，英语作业的完成情况也得到肯定。",16]]],["庞卓宸","1226","11:27","英语作业再获表扬","从上周到这周，卓宸连续两周凭借出色的英语作业受到肯定。","",[["英语老师","英语作业再获表扬","从上周到这周，卓宸连续两周凭借出色的英语作业受到肯定。",17]]],["张博文","0919","09:27","课堂互动有思考 等 2 项","语文课上，博文主动思考老师提出的问题，积极参与课堂交流。 第4周的英语课堂反馈中，博文入选了课堂表现出色的同学名单。","",[["语文老师","课堂互动有思考","语文课上，博文主动思考老师提出的问题，积极参与课堂交流。",4],["Ryan 老师","英语课堂表现出色","第4周的英语课堂反馈中，博文入选了课堂表现出色的同学名单。",4]]],["张博文","0923","20:19","主动帮忙布置教室","博文自发加入班级文化布置，和同学一起装点教室，不怕麻烦，愿意为集体出力。","",[["丁老师","主动帮忙布置教室","博文自发加入班级文化布置，和同学一起装点教室，不怕麻烦，愿意为集体出力。",0]]],["张博文","0930","11:45","和搭档一起帮同学过关","训练时反复调整技巧，比赛中和搭档承担最费力的任务，靠默契配合帮助全班过关。","",[["张老师","和搭档一起帮同学过关","训练时反复调整技巧，比赛中和搭档承担最费力的任务，靠默契配合帮助全班过关。",0]]],["张博文","0930","11:57","谢谢两位搭档的付出","比赛中，博文和搭档合力帮助同学完成任务，家长也特意肯定了两人的辛苦付出。","",[["同学家长","谢谢两位搭档的付出","比赛中，博文和搭档合力帮助同学完成任务，家长也特意肯定了两人的辛苦付出。",0]]],["张博文","1007","21:37","第一次担任全程主持","博文第一次担任主持人，就和搭档一起出色地完成了整场入班仪式的主持工作。","",[["张慧婷老师","第一次担任全程主持","博文第一次担任主持人，就和搭档一起出色地完成了整场入班仪式的主持工作。",0]]],["张博文","1024","12:01","英语课上获肯定 等 2 项","博文在这一周英语课上的表现，得到了任课老师的肯定。 博文上数学课时认真记笔记、积极回答问题，课后作业质量好，正确率高。","",[["Ryan 老师","英语课上获肯定","博文在这一周英语课上的表现，得到了任课老师的肯定。",8],["汪老师","数学笔记和课堂回答","博文上数学课时认真记笔记、积极回答问题，课后作业质量好，正确率高。",8]]],["张博文","1107","13:55","英语作业获评优秀","第10周，博文的英语作业入选了老师公布的优秀作业名单。","",[["Ryan 老师","英语作业获评优秀","第10周，博文的英语作业入选了老师公布的优秀作业名单。",10]]],["张博文","1213","21:37","期中两项荣誉","在十一月期中表彰中，博文获评数学思维之星和化学实践之星。","",[["张慧婷老师公布","期中两项荣誉","在十一月期中表彰中，博文获评数学思维之星和化学实践之星。",0]]],["张雨萌","0909","17:04","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。","",[["丁昊萱老师","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。",1]]],["张雨萌","0916","18:57","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。","",[["丁昊萱老师","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。",2]]],["张雨萌","0923","20:19","晚自习来帮忙","雨萌主动和同伴一起布置教室，不怕麻烦，愿意为班级出一份力。","",[["丁昊萱老师","晚自习来帮忙","雨萌主动和同伴一起布置教室，不怕麻烦，愿意为班级出一份力。",0]]],["张雨萌","1015","17:14","面试时大方表达","参加学院学生干部选拔面试时，雨萌思路清楚，表达大方，还表现出很强的责任感。","",[["张慧婷老师","面试时大方表达","参加学院学生干部选拔面试时，雨萌思路清楚，表达大方，还表现出很强的责任感。",0]]],["张雨萌","1021","21:05","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。","",[["丁昊萱老师","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。",7]]],["张雨萌","1107","13:55","英语考试有进步 等 2 项","第十周的英语反馈里，雨萌因为这次考试比之前有进步，受到了点名表扬。 这一周，雨萌交上来的数学作业比以前完成得更好了。","",[["Peter 老师","英语考试有进步","第十周的英语反馈里，雨萌因为这次考试比之前有进步，受到了点名表扬。",10],["李丹老师","数学作业有进步","这一周，雨萌交上来的数学作业比以前完成得更好了。",10]]],["张雨萌","1111","20:46","为学院设计海报","身为宣传委员，雨萌主动参加学院设计活动，提交的海报还获得了加分。","",[["张老师","为学院设计海报","身为宣传委员，雨萌主动参加学院设计活动，提交的海报还获得了加分。",0]]],["张雨萌","1212","11:07","认真参与数学课","第十五周，雨萌上数学课听得认真，积极参与课堂活动。","",[["李丹老师","认真参与数学课","第十五周，雨萌上数学课听得认真，积极参与课堂活动。",15]]],["张雨萌","1213","21:37","物理探究之星","十一月期中表彰名单上，雨萌获得了“物理探究之星”的称号。","",[["张慧婷老师公布","物理探究之星","十一月期中表彰名单上，雨萌获得了“物理探究之星”的称号。",0]]],["张雨萌","1219","09:25","数学课上积极思考","继上周积极参与课堂后，雨萌这一周又因为上数学课积极思考受到表扬。","",[["李丹老师","数学课上积极思考","继上周积极参与课堂后，雨萌这一周又因为上数学课积极思考受到表扬。",16]]],["杨子怡","0919","09:27","语文作业质量高 等 3 项","第4周的语文作业完成得很出色，作业质量得到了老师的肯定。 子怡的英语听写完成得很出色，课堂上也积极回答老师的问题。 子怡每天都认真填写计划与反思，这份坚持在第4周的反馈中受到表扬。","",[["语文老师","语文作业质量高","第4周的语文作业完成得很出色，作业质量得到了老师的肯定。",4],["Lily 老师","听写优秀，主动回答","子怡的英语听写完成得很出色，课堂上也积极回答老师的问题。",4],["班群记录 · 未署名","每天写下计划与反思","子怡每天都认真填写计划与反思，这份坚持在第4周的反馈中受到表扬。",4]]],["杨子怡","1012","21:52","月度练习前的晚自习","第一次月度练习临近，子怡在第二节晚自习专心复习，老师特别表扬了她当晚的学习状态。","",[["晚自习表扬 · 署名待核","月度练习前的晚自习","第一次月度练习临近，子怡在第二节晚自习专心复习，老师特别表扬了她当晚的学习状态。",0]]],["杨子怡","1017","13:34","坚持在英语课上发言","英语课上，子怡一直积极回答问题，老师特别肯定了她持续参与的表现。","",[["Lily 老师","坚持在英语课上发言","英语课上，子怡一直积极回答问题，老师特别肯定了她持续参与的表现。",7]]],["杨子怡","1024","12:01","英语听写全对","这一周，子怡在英语课堂上积极回答问题，听写也全部答对了。","",[["英语老师","英语听写全对","这一周，子怡在英语课堂上积极回答问题，听写也全部答对了。",8]]],["杨子怡","1107","13:55","发言和作业都受表扬 等 2 项","子怡在语文课上积极发言，课后也认真完成了语文作业。 子怡率先完成了英语背诵，课堂表现积极，单词测验的正确率也达到九成以上。","",[["语文老师","发言和作业都受表扬","子怡在语文课上积极发言，课后也认真完成了语文作业。",10],["Lily 老师","率先完成英语背诵","子怡率先完成了英语背诵，课堂表现积极，单词测验的正确率也达到九成以上。",10]]],["杨子怡","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["杨子怡","1128","11:42","语文作业做得认真 等 3 项","第13周的语文作业完成得认真，子怡因此受到老师表扬。 老师肯定了子怡的英语课堂表现。她的单词听写正确率达到九成以上，英语作业获评 A+。 子怡在数学课上学习认真，积极参与课堂活动，得到老师肯定。","",[["语文老师","语文作业做得认真","第13周的语文作业完成得认真，子怡因此受到老师表扬。",13],["Lily 老师","英语作业拿到 A+","老师肯定了子怡的英语课堂表现。她的单词听写正确率达到九成以上，英语作业获评 A+。",13],["李丹老师","认真参加数学课堂活动","子怡在数学课上学习认真，积极参与课堂活动，得到老师肯定。",13]]],["杨子怡","1129","17:35","和啦啦操队一起上场","子怡跟着啦啦操队的伙伴们一起上场，老师特意在班群里点名为她点赞。","",[["带队老师","和啦啦操队一起上场","子怡跟着啦啦操队的伙伴们一起上场，老师特意在班群里点名为她点赞。",0]]],["杨子怡","1205","10:47","语文发言和作业获赞 等 3 项","课堂上积极发言，课后认真写作业，子怡的两项表现都得到了肯定。 子怡的英语课堂表现受到肯定，作业获评 A 或以上，听写正确率也达到九成以上。 这一周，子怡继续认真参与数学课堂，得到了李老师的肯定。","",[["贺娜老师","语文发言和作业获赞","课堂上积极发言，课后认真写作业，子怡的两项表现都得到了肯定。",14],["Lily 老师","听写正确率达到九成以上","子怡的英语课堂表现受到肯定，作业获评 A 或以上，听写正确率也达到九成以上。",14],["李丹老师","数学课上认真参与","这一周，子怡继续认真参与数学课堂，得到了李老师的肯定。",14]]],["杨子怡","1211","19:09","跟着海蒂走进阿尔卑斯山","子怡在演讲中分享《海蒂和爷爷》，带同学们感受阿尔卑斯山的自然之美。","",[["贺娜老师","跟着海蒂走进阿尔卑斯山","子怡在演讲中分享《海蒂和爷爷》，带同学们感受阿尔卑斯山的自然之美。",0]]],["杨子怡","1212","11:07","英语语法小测满分 等 3 项","语法小测全对，听写正确率连续三周达到九成以上。上课也专注投入，主动举手分享。 子怡在语文课上积极发言，也继续认真完成课后作业，得到老师表扬。 连续三周，李老师都肯定了子怡在数学课堂上的认真投入和积极参与。","",[["Lily 老师","英语语法小测满分","语法小测全对，听写正确率连续三周达到九成以上。上课也专注投入，主动举手分享。",15],["贺娜老师","语文课上积极发言","子怡在语文课上积极发言，也继续认真完成课后作业，得到老师表扬。",15],["李丹老师","连续三周认真参与数学课","连续三周，李老师都肯定了子怡在数学课堂上的认真投入和积极参与。",15]]],["杨子怡","1213","21:37","期中两项荣誉","在十一月期中表彰中，子怡获评化学实践之星和操行之星。","",[["张慧婷老师公布","期中两项荣誉","在十一月期中表彰中，子怡获评化学实践之星和操行之星。",0]]],["杨子怡","1219","09:25","语文作业坚持认真完成 等 3 项","子怡这周继续认真完成语文作业，连续四周因此获得老师肯定。 第16周的课堂反馈里，老师特意表扬了子怡的英语作业完成情况。 继连续三周认真参与数学课堂后，这周子怡又因为积极思考受到表扬。","",[["贺娜老师","语文作业坚持认真完成","子怡这周继续认真完成语文作业，连续四周因此获得老师肯定。",16],["Lily 老师","英语作业获得肯定","第16周的课堂反馈里，老师特意表扬了子怡的英语作业完成情况。",16],["李丹老师","从认真参与到主动思考","继连续三周认真参与数学课堂后，这周子怡又因为积极思考受到表扬。",16]]],["杨子怡","1226","11:27","连续五周认真完成语文作业 等 2 项","从第13周到第17周，子怡每周都因认真完成语文作业受到表扬。 第17周的表扬中，子怡因英语作业完成得格外出色获得肯定。","",[["语文老师","连续五周认真完成语文作业","从第13周到第17周，子怡每周都因认真完成语文作业受到表扬。",17],["英语老师","英语作业完成出色","第17周的表扬中，子怡因英语作业完成得格外出色获得肯定。",17]]],["韩海晴","0913","19:27","暑假作业获表彰","海晴的暑假作业综合表现优秀，在表彰大会上受到肯定。9 月 18 日的周志也记录了这份荣誉。","",[["张慧婷老师","暑假作业获表彰","海晴的暑假作业综合表现优秀，在表彰大会上受到肯定。9 月 18 日的周志也记录了这份荣誉。",0]]],["韩海晴","1009","20:47","九月英语作业之星","九月英语学习反馈里，海晴的名字出现在“作业之星”名单上。","",[["林静怡老师发布","九月英语作业之星","九月英语学习反馈里，海晴的名字出现在“作业之星”名单上。",0]]],["韩海晴","1012","21:52","月度练习前的晚自习","第一次月度练习前，海晴在第二节晚自习专心复习，得到点名表扬。","",[["晚自习表扬 · 署名待核","月度练习前的晚自习","第一次月度练习前，海晴在第二节晚自习专心复习，得到点名表扬。",0]]],["韩海晴","1024","12:01","英语课上的变化 等 2 项","海晴在英语课堂上的表现比之前有了进步。 数学课上，海晴认真记下课堂笔记，也主动回答问题。","",[["Peter 老师","英语课上的变化","海晴在英语课堂上的表现比之前有了进步。",8],["汪老师","边听边记，举手回答","数学课上，海晴认真记下课堂笔记，也主动回答问题。",8]]],["韩海晴","1030","10:30","再一次获得作业之星","继九月之后，海晴又一次登上了英语“作业之星”榜。","",[["英语月度反馈 · 未署名","再一次获得作业之星","继九月之后，海晴又一次登上了英语“作业之星”榜。",0]]],["韩海晴","1107","13:55","数学课上的好习惯","第 10 周，海晴又因认真记笔记、积极回答问题受到表扬。","",[["汪老师","数学课上的好习惯","第 10 周，海晴又因认真记笔记、积极回答问题受到表扬。",10]]],["韩海晴","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["韩海晴","1129","17:20","把新年印在蓝布上","海晴用扎染做了一幅 2027 年的年历。张老师把这件作品分享给大家。","",[["张老师","把新年印在蓝布上","海晴用扎染做了一幅 2027 年的年历。张老师把这件作品分享给大家。",0]]],["韩海晴","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["韩海晴","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["韩海晴","1214","14:31","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。","",[["丁昊萱老师","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。",15]]],["韩海晴","1219","09:25","积极思考数学问题","数学课上，海晴积极思考问题。李老师把这份投入写进了本周反馈。","",[["李丹老师","积极思考数学问题","数学课上，海晴积极思考问题。李老师把这份投入写进了本周反馈。",16]]],["韩海晴","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["吴彦颖","0830","14:30","主动回答校长的问题","听到 Nancy 校长的提问，彦颖主动回答，张老师为她的积极参与点赞。","",[["张老师","主动回答校长的问题","听到 Nancy 校长的提问，彦颖主动回答，张老师为她的积极参与点赞。",0]]],["吴彦颖","0909","17:04","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。","",[["丁昊萱老师","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。",1]]],["吴彦颖","0916","18:57","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。","",[["丁昊萱老师","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。",2]]],["吴彦颖","0919","09:27","主动思考，积极互动 等 2 项","上语文课时，彦颖主动思考问题，积极参与课堂交流。 这周的英语听写完成得很出色，上课时也主动回答老师的提问。","",[["语文老师","主动思考，积极互动","上语文课时，彦颖主动思考问题，积极参与课堂交流。",4],["Lily 老师","英语听写和课堂发言","这周的英语听写完成得很出色，上课时也主动回答老师的提问。",4]]],["吴彦颖","1015","17:14","学生干部面试里的从容","参加学院学生干部选拔面试时，彦颖表达大方、思路清楚，还表现出了责任感。","",[["张慧婷老师","学生干部面试里的从容","参加学院学生干部选拔面试时，彦颖表达大方、思路清楚，还表现出了责任感。",0]]],["吴彦颖","1017","13:34","英语课上积极作答","在这周的英语课上，彦颖积极回答问题，得到了老师的表扬。","",[["Lily 老师","英语课上积极作答","在这周的英语课上，彦颖积极回答问题，得到了老师的表扬。",7]]],["吴彦颖","1021","21:05","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。","",[["丁昊萱老师","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。",7]]],["吴彦颖","1024","12:01","又一次主动发言 等 2 项","这一周，彦颖依旧积极回答英语课上的问题，老师再次为她点赞。 数学课上认真记笔记、积极回答问题，课后作业也完成得好，正确率高。","",[["Lily 老师","又一次主动发言","这一周，彦颖依旧积极回答英语课上的问题，老师再次为她点赞。",8],["汪老师","课堂笔记和数学作业","数学课上认真记笔记、积极回答问题，课后作业也完成得好，正确率高。",8]]],["吴彦颖","1027","11:16","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。","",[["丁昊萱老师","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。",8]]],["吴彦颖","1103","15:05","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。","",[["丁昊萱老师","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。",9]]],["吴彦颖","1107","13:55","发言积极，作业认真 等 3 项","课堂上积极发言，课后认真完成语文作业，两项表现都获得了肯定。 彦颖的英语演讲受到表扬，单词小测的正确率也达到九成以上。 上课认真记笔记、积极作答，数学作业正确率高，做错的题也认真订正。","",[["语文老师","发言积极，作业认真","课堂上积极发言，课后认真完成语文作业，两项表现都获得了肯定。",10],["Lily 老师","英语演讲和单词小测","彦颖的英语演讲受到表扬，单词小测的正确率也达到九成以上。",10],["汪老师","数学错题认真订正","上课认真记笔记、积极作答，数学作业正确率高，做错的题也认真订正。",10]]],["吴彦颖","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["吴彦颖","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["吴彦颖","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["吴彦颖","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["吴彦颖","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["吴彦颖","1213","21:37","期中四项荣誉","在十一月期中表彰中，彦颖获评数学思维之星、物理探究之星、化学实践之星和德行之星。","",[["张慧婷老师公布","期中四项荣誉","在十一月期中表彰中，彦颖获评数学思维之星、物理探究之星、化学实践之星和德行之星。",0]]],["吴彦颖","1214","14:31","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。","",[["丁昊萱老师","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。",15]]],["吴彦颖","1219","09:25","语文课上积极发言 等 2 项","彦颖在语文课上积极发言，入选本周的课堂表扬名单。 英语课上专注听讲，主动举手分享自己的想法，课后作业也完成得不错。","",[["贺娜老师","语文课上积极发言","彦颖在语文课上积极发言，入选本周的课堂表扬名单。",16],["Lily 老师","主动举手，乐于分享","英语课上专注听讲，主动举手分享自己的想法，课后作业也完成得不错。",16]]],["吴彦颖","1223","18:47","带着来访作家一路讲解","在“作家走进德普”活动中，彦颖担任双语主持，全程带队讲解，临场发挥大方，分享也很有层次。","",[["来访作家和老师","带着来访作家一路讲解","在“作家走进德普”活动中，彦颖担任双语主持，全程带队讲解，临场发挥大方，分享也很有层次。",0]]],["吴彦颖","1223","18:53","为双语主持点赞","听到彦颖为来访作家带队讲解的好消息，张老师为她点赞，鼓励她继续挑战自己。","",[["张慧婷老师","为双语主持点赞","听到彦颖为来访作家带队讲解的好消息，张老师为她点赞，鼓励她继续挑战自己。",0]]],["吴彦颖","1223","19:01","家长也夸起小主持人","彦颖为来访作家担任双语主持、带队讲解，也赢得了同学家长的称赞。","",[["同学家长","家长也夸起小主持人","彦颖为来访作家担任双语主持、带队讲解，也赢得了同学家长的称赞。",0]]],["卢美琪","0909","17:04","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。","",[["丁昊萱老师","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。",1]]],["卢美琪","0916","18:57","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。","",[["丁昊萱老师","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。",2]]],["卢美琪","1015","17:14","选拔面试中的从容","参加学院学生干部选拔面试时，美琪思路清晰，表达大方，老师还肯定了她的责任感。","",[["张慧婷老师","选拔面试中的从容","参加学院学生干部选拔面试时，美琪思路清晰，表达大方，老师还肯定了她的责任感。",0]]],["卢美琪","1021","21:05","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。","",[["丁昊萱老师","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。",7]]],["卢美琪","1027","11:16","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。","",[["丁昊萱老师","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。",8]]],["卢美琪","1103","15:05","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。","",[["丁昊萱老师","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。",9]]],["卢美琪","1107","13:55","听写有进步","第10周，英语老师在学习反馈中肯定了美琪在听写上的进步。","",[["英语老师","听写有进步","第10周，英语老师在学习反馈中肯定了美琪在听写上的进步。",10]]],["卢美琪","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["卢美琪","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["卢美琪","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["卢美琪","1128","11:42","英语课上的主动参与","美琪积极参加第13周的英语课堂活动，受到了老师的表扬。","",[["Lynn 老师","英语课上的主动参与","美琪积极参加第13周的英语课堂活动，受到了老师的表扬。",13]]],["卢美琪","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["卢美琪","1205","10:47","积极参与英语课堂","第14周，老师再次肯定了美琪在英语课堂上的积极参与。","",[["Lynn 老师","积极参与英语课堂","第14周，老师再次肯定了美琪在英语课堂上的积极参与。",14]]],["卢美琪","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["卢美琪","1213","21:37","思辨励志之星","在11月期中表彰中，美琪获评“思辨励志之星”。","",[["张慧婷老师公布","思辨励志之星","在11月期中表彰中，美琪获评“思辨励志之星”。",0]]],["卢美琪","1214","14:31","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。","",[["丁昊萱老师","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。",15]]],["卢美琪","1219","09:25","从订正到尝试新题","美琪做完英语练习后认真改错，碰到新题也努力用上学过的知识。","",[["Lynn 老师","从订正到尝试新题","美琪做完英语练习后认真改错，碰到新题也努力用上学过的知识。",16]]],["卢美琪","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["卢美琪","1226","11:27","用学过的方法做新题","美琪认真完成英语练习和订正，还尝试把学过的方法用到新题里。","",[["Lynn 老师","用学过的方法做新题","美琪认真完成英语练习和订正，还尝试把学过的方法用到新题里。",17]]],["李杨思淼","0830","14:30","回答校长的提问","听到 Nancy 校长提问，思淼主动回答，张老师为他点赞。","",[["张慧婷老师","回答校长的提问","听到 Nancy 校长提问，思淼主动回答，张老师为他点赞。",0]]],["李杨思淼","0913","19:27","暑假作业获表彰","思淼的暑假作业综合表现优秀，获评优秀暑假作业。9 月 18 日的周志也记录了这次表彰。","",[["张慧婷老师","暑假作业获表彰","思淼的暑假作业综合表现优秀，获评优秀暑假作业。9 月 18 日的周志也记录了这次表彰。",0]]],["李杨思淼","0919","09:27","听写和发言都出色","思淼这周的英语听写完成得很出色，课上也积极回答问题。","",[["Lily 老师","听写和发言都出色","思淼这周的英语听写完成得很出色，课上也积极回答问题。",4]]],["李杨思淼","1015","17:14","在面试中说清自己的想法","学生干部选拔面试中，思淼思路清晰、表达大方。老师特别肯定了他的责任感。","",[["张慧婷老师","在面试中说清自己的想法","学生干部选拔面试中，思淼思路清晰、表达大方。老师特别肯定了他的责任感。",0]]],["李杨思淼","1017","13:34","主动回答英语问题","英语课上，思淼一直很积极，愿意举手回答老师的问题。","",[["Lily 老师","主动回答英语问题","英语课上，思淼一直很积极，愿意举手回答老师的问题。",7]]],["李杨思淼","1021","13:34","登上学院积分榜","思淼在赤子学院积分榜上名列第七，丁老师向他道贺。","",[["丁昊萱老师","登上学院积分榜","思淼在赤子学院积分榜上名列第七，丁老师向他道贺。",0]]],["李杨思淼","1024","12:01","保持课堂参与","这周的英语课堂反馈中，思淼又因主动回答问题受到肯定。","",[["Lily 老师","保持课堂参与","这周的英语课堂反馈中，思淼又因主动回答问题受到肯定。",8]]],["李杨思淼","1027","11:16","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。","",[["丁昊萱老师","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。",8]]],["李杨思淼","1102","19:38","一下课就去讨论数学题","下课铃一响，思淼就去找丁老师讨论数学问题。张老师看到这一幕，特意为他点赞。","",[["张慧婷老师","一下课就去讨论数学题","下课铃一响，思淼就去找丁老师讨论数学问题。张老师看到这一幕，特意为他点赞。",0]]],["李杨思淼","1103","15:05","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。","",[["丁昊萱老师","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。",9]]],["李杨思淼","1107","13:55","主动发言 等 3 项","思淼上课积极发言，登上了本周语文表扬名单。 思淼是第一批完成英语背诵的同学之一，单词小测的正确率达到九成以上。 数学作业提交及时、完成质量高，课上遵守纪律，也积极参与。","",[["语文老师","主动发言","思淼上课积极发言，登上了本周语文表扬名单。",10],["Lily 老师","率先完成英语背诵","思淼是第一批完成英语背诵的同学之一，单词小测的正确率达到九成以上。",10],["丁老师","按时交出高质量作业","数学作业提交及时、完成质量高，课上遵守纪律，也积极参与。",10]]],["李杨思淼","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["李杨思淼","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["李杨思淼","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["李杨思淼","1214","14:31","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。","",[["丁昊萱老师","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。",15]]],["李杨思淼","1219","09:25","发言积极，作业认真 等 2 项","语文课上，思淼积极发言，课后也认真完成作业。 英语课上，思淼主动举手，专注地参与分享，作业完成得也不错。","",[["贺娜老师","发言积极，作业认真","语文课上，思淼积极发言，课后也认真完成作业。",16],["Lily 老师","举手分享自己的想法","英语课上，思淼主动举手，专注地参与分享，作业完成得也不错。",16]]],["李杨思淼","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["刘爱熙","0919","09:27","认真完成语文作业 等 2 项","第四周，爱熙交上来的语文作业质量高，完成情况被评为优秀。 这一周，爱熙认真完成了英语作业，作业质量格外突出。","",[["语文老师","认真完成语文作业","第四周，爱熙交上来的语文作业质量高，完成情况被评为优秀。",4],["英语老师","英语作业获肯定","这一周，爱熙认真完成了英语作业，作业质量格外突出。",4]]],["刘爱熙","0923","20:19","晚自习一起布置教室","爱熙利用晚自习主动来帮忙布置教室，和同伴一起为班级出力。","",[["丁昊萱老师","晚自习一起布置教室","爱熙利用晚自习主动来帮忙布置教室，和同伴一起为班级出力。",0]]],["刘爱熙","1014","19:43","把教室后墙讲给大家听","班级文化建设检查时，爱熙和同伴负责介绍后墙，两人的讲解串起了整场展示。","",[["班群记录 · 未署名","把教室后墙讲给大家听","班级文化建设检查时，爱熙和同伴负责介绍后墙，两人的讲解串起了整场展示。",0]]],["刘爱熙","1015","17:14","说清自己的想法","在学院学生干部选拔面试中，爱熙大方地说清了自己的想法，还展现出很强的责任感。","",[["张慧婷老师","说清自己的想法","在学院学生干部选拔面试中，爱熙大方地说清了自己的想法，还展现出很强的责任感。",0]]],["刘爱熙","1025","14:20","登台参加开场合唱","爱熙和伙伴们一起登台，为活动献上开场合唱，老师特意为她点赞。","",[["张老师","登台参加开场合唱","爱熙和伙伴们一起登台，为活动献上开场合唱，老师特意为她点赞。",0]]],["刘爱熙","1114","10:18","唱响重庆大剧院","爱熙和室内合唱团的伙伴们坚持排练，在重庆大剧院的演出效果超出了预期。","",[["张老师","唱响重庆大剧院","爱熙和室内合唱团的伙伴们坚持排练，在重庆大剧院的演出效果超出了预期。",0]]],["刘爱熙","1116","12:46","百人合唱中的一员","在校级合唱团的百人演出视频里，爱熙也是其中一员，老师点名为她点赞。","",[["张老师","百人合唱中的一员","在校级合唱团的百人演出视频里，爱熙也是其中一员，老师点名为她点赞。",0]]],["刘爱熙","1128","11:42","听写和作业双双获肯定","爱熙这周的英语单词听写正确率达到九成以上，英语作业还拿到了 A+。","",[["英语老师","听写和作业双双获肯定","爱熙这周的英语单词听写正确率达到九成以上，英语作业还拿到了 A+。",13]]],["刘爱熙","1129","17:20","从扎染到肖像画","爱熙的扎染作品得到老师称赞。她还向大家讲解了自己在美术课上创作肖像的过程。","",[["张老师","从扎染到肖像画","爱熙的扎染作品得到老师称赞。她还向大家讲解了自己在美术课上创作肖像的过程。",0]]],["刘爱熙","1205","10:47","认真对待语文作业 等 2 项","第十四周，爱熙因认真完成语文作业，登上了本周表扬榜。 爱熙的英语听写正确率再次达到九成以上，这周的英语作业获得 A 及以上评价。","",[["语文老师","认真对待语文作业","第十四周，爱熙因认真完成语文作业，登上了本周表扬榜。",14],["英语老师","听写保持九成以上","爱熙的英语听写正确率再次达到九成以上，这周的英语作业获得 A 及以上评价。",14]]],["刘爱熙","1211","19:09","从奥运会的起源讲起","爱熙在演讲中追溯奥运会的起源，讲述自己对体育竞技和生命力量的理解。","",[["贺娜老师","从奥运会的起源讲起","爱熙在演讲中追溯奥运会的起源，讲述自己对体育竞技和生命力量的理解。",0]]],["刘爱熙","1212","11:07","语法小测满分 等 2 项","爱熙连续三周的英语听写正确率达到九成以上，这次语法小测还答对了所有题目。 这周的数学课上，爱熙听课认真，也积极参与了课堂活动。","",[["Lily 老师","语法小测满分","爱熙连续三周的英语听写正确率达到九成以上，这次语法小测还答对了所有题目。",15],["李丹老师","积极参与数学课堂","这周的数学课上，爱熙听课认真，也积极参与了课堂活动。",15]]],["刘爱熙","1213","21:37","思辨励志之星","十一月的期中表彰名单上，爱熙获评“思辨励志之星”。","",[["张慧婷老师公布","思辨励志之星","十一月的期中表彰名单上，爱熙获评“思辨励志之星”。",0]]],["刘爱熙","1219","09:25","语文作业再获肯定","第十六周，爱熙又一次因为认真完成语文作业受到表扬。","",[["贺娜老师","语文作业再获肯定","第十六周，爱熙又一次因为认真完成语文作业受到表扬。",16]]],["刘爱熙","1226","11:27","连续两周认真写作业 等 2 项","从上周到这周，爱熙连续两次因认真完成语文作业受到肯定。 第十七周的英语作业表扬名单上，爱熙因作业完成得出色再度上榜。","",[["语文老师","连续两周认真写作业","从上周到这周，爱熙连续两次因认真完成语文作业受到肯定。",17],["英语老师","英语作业表现出色","第十七周的英语作业表扬名单上，爱熙因作业完成得出色再度上榜。",17]]],["王子淇","0909","17:04","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。","",[["丁昊萱老师","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。",1]]],["王子淇","0916","18:57","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。","",[["丁昊萱老师","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。",2]]],["王子淇","1017","13:34","准备好再上讲台","子淇认真准备了英语课堂演讲，并在课上完成了展示。","",[["Lily 老师","准备好再上讲台","子淇认真准备了英语课堂演讲，并在课上完成了展示。",7]]],["王子淇","1021","21:10","老师特意补上的表扬","第7周的周末幸福派活动结束后，丁老师特意补充表扬子淇出色地完成了实践任务。","",[["丁老师","老师特意补上的表扬","第7周的周末幸福派活动结束后，丁老师特意补充表扬子淇出色地完成了实践任务。",0]]],["王子淇","1027","11:16","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。","",[["丁昊萱老师","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。",8]]],["王子淇","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["王子淇","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["王子淇","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["王子淇","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["王子淇","1205","10:47","英语课上的好表现","第14周，子淇在英语课堂上的表现得到了老师的肯定。","",[["Lily 老师","英语课上的好表现","第14周，子淇在英语课堂上的表现得到了老师的肯定。",14]]],["王子淇","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["王子淇","1213","21:37","期中表彰的两颗星","在11月期中表彰中，子淇获得物理探究之星、思辨励志之星。","",[["张慧婷老师公布","期中表彰的两颗星","在11月期中表彰中，子淇获得物理探究之星、思辨励志之星。",0]]],["王子淇","1214","14:31","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。","",[["丁昊萱老师","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。",15]]],["王子淇","1215","15:11","机器人比赛三等奖","子淇参加重庆市巴南区第十五届科技节机器人比赛，获得三等奖。","",[["张老师","机器人比赛三等奖","子淇参加重庆市巴南区第十五届科技节机器人比赛，获得三等奖。",0]]],["王子淇","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["王子淇","1226","11:27","主动参与英语课堂","第17周的英语课上，子淇主动参与课堂活动，学习时十分投入。","",[["Lily 老师","主动参与英语课堂","第17周的英语课上，子淇主动参与课堂活动，学习时十分投入。",17]]],["周亚飞","0919","09:27","课上有回应，课后有坚持","亚飞主动发言，积极参与英语课堂活动，课后的作业也完成得不错。","",[["Peter 老师","课上有回应，课后有坚持","亚飞主动发言，积极参与英语课堂活动，课后的作业也完成得不错。",4]]],["周亚飞","0923","20:19","一起布置教室","晚自习时，亚飞主动和同学们一起布置教室，不怕麻烦，愿意为班级出力。","",[["丁昊萱老师","一起布置教室","晚自习时，亚飞主动和同学们一起布置教室，不怕麻烦，愿意为班级出力。",0]]],["周亚飞","1009","20:47","九月英语作业之星","九月英语学习反馈中，亚飞获评“作业之星”。","",[["林静怡老师发布","九月英语作业之星","九月英语学习反馈中，亚飞获评“作业之星”。",0]]],["周亚飞","1017","13:34","主动开口学英语","亚飞在英语课上积极发言，得到 Peter 老师的肯定。","",[["Peter 老师","主动开口学英语","亚飞在英语课上积极发言，得到 Peter 老师的肯定。",7]]],["周亚飞","1024","12:01","课堂发言再次获肯定","本周的英语反馈里，老师再次提到了亚飞的积极发言。","",[["Peter 老师","课堂发言再次获肯定","本周的英语反馈里，老师再次提到了亚飞的积极发言。",8]]],["周亚飞","1030","10:30","两份名单里都有亚飞","亚飞同时登上了“课堂积极”和“作业之星”两份英语表扬名单。","",[["英语月度反馈 · 未署名","两份名单里都有亚飞","亚飞同时登上了“课堂积极”和“作业之星”两份英语表扬名单。",0]]],["周亚飞","1107","13:55","语文课堂上的声音","第 10 周，亚飞在语文课上积极发言，得到了老师的点名表扬。","",[["语文老师","语文课堂上的声音","第 10 周，亚飞在语文课上积极发言，得到了老师的点名表扬。",10]]],["周亚飞","1219","09:25","英语课上发言更多了","亚飞开口表达的次数比以前多了，课堂参与也有了明显进步。","",[["Peter 老师","英语课上发言更多了","亚飞开口表达的次数比以前多了，课堂参与也有了明显进步。",16]]],["黄嘉成","0909","17:04","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。","",[["丁昊萱老师","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。",1]]],["黄嘉成","0916","18:57","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。","",[["丁昊萱老师","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。",2]]],["黄嘉成","0919","09:27","语文课上主动思考","嘉成上语文课时主动思考问题，积极参与课堂互动。","",[["语文老师","语文课上主动思考","嘉成上语文课时主动思考问题，积极参与课堂互动。",4]]],["黄嘉成","1009","20:47","九月英语课堂上榜","九月英语学习反馈公布时，嘉成的名字出现在“课堂积极”名单中。","",[["英语老师","九月英语课堂上榜","九月英语学习反馈公布时，嘉成的名字出现在“课堂积极”名单中。",0]]],["黄嘉成","1021","21:05","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。","",[["丁昊萱老师","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。",7]]],["黄嘉成","1027","11:16","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。","",[["丁昊萱老师","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。",8]]],["黄嘉成","1027","12:21","切菜的刀功获赞","周末下厨时，嘉成自己动手切菜备料，张老师看到后夸他的刀功好。","",[["张老师","切菜的刀功获赞","周末下厨时，嘉成自己动手切菜备料，张老师看到后夸他的刀功好。",0]]],["黄嘉成","1030","10:30","月度课堂表扬","在十月底的英语月度反馈中，嘉成入选了“课堂积极”名单。","",[["英语老师","月度课堂表扬","在十月底的英语月度反馈中，嘉成入选了“课堂积极”名单。",0]]],["黄嘉成","1103","15:05","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。","",[["丁昊萱老师","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。",9]]],["黄嘉成","1107","13:55","主动用英语发言 等 3 项","第10周的英语课上，嘉成积极发言，老师专门为他点赞。 第10周，老师在英语学习反馈里特别提到了嘉成在听写上的进步。 嘉成上数学课时认真投入，交上来的数学作业质量也很高。","",[["Lynn 老师","主动用英语发言","第10周的英语课上，嘉成积极发言，老师专门为他点赞。",10],["英语老师","英语听写有进步","第10周，老师在英语学习反馈里特别提到了嘉成在听写上的进步。",10],["李丹老师","从课堂到数学作业","嘉成上数学课时认真投入，交上来的数学作业质量也很高。",10]]],["黄嘉成","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["黄嘉成","1116","12:48","第一次参加轮滑冰球赛","嘉成第一次参加轮滑冰球比赛，就和队友一起取得了团体第三名。","",[["张老师","第一次参加轮滑冰球赛","嘉成第一次参加轮滑冰球比赛，就和队友一起取得了团体第三名。",0]]],["黄嘉成","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["黄嘉成","1128","11:42","积极参与英语课 等 2 项","第13周的英语课上，嘉成积极参与课堂活动，受到了老师的表扬。 嘉成上数学课时十分认真，也积极参与了课堂活动。","",[["Lynn 老师","积极参与英语课","第13周的英语课上，嘉成积极参与课堂活动，受到了老师的表扬。",13],["李丹老师","数学课堂上的专注","嘉成上数学课时十分认真，也积极参与了课堂活动。",13]]],["黄嘉成","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["黄嘉成","1204","18:40","单排轮滑球赛的喜讯","嘉成在单排轮滑球比赛中获得第三名，丁老师在班群里向他道贺。","",[["丁老师","单排轮滑球赛的喜讯","嘉成在单排轮滑球比赛中获得第三名，丁老师在班群里向他道贺。",0]]],["黄嘉成","1205","10:47","投入英语课堂 等 2 项","第14周，老师肯定了嘉成在英语课堂上的积极参与。 第14周的数学课上，嘉成认真参与课堂学习，受到老师表扬。","",[["Lynn 老师","投入英语课堂","第14周，老师肯定了嘉成在英语课堂上的积极参与。",14],["李丹老师","认真参与数学课","第14周的数学课上，嘉成认真参与课堂学习，受到老师表扬。",14]]],["黄嘉成","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["黄嘉成","1212","11:07","边练习边纠错","嘉成主动参与英语问答和练习，能说出自己的判断依据，还会尝试纠错。","",[["Lynn 老师","边练习边纠错","嘉成主动参与英语问答和练习，能说出自己的判断依据，还会尝试纠错。",15]]],["黄嘉成","1214","14:31","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。","",[["丁昊萱老师","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。",15]]],["黄嘉成","1219","09:25","说说为什么这样选 等 2 项","英语课上，嘉成主动回答问题，说出判断的依据，并尝试改正错误。 第16周，嘉成在数学课上积极思考问题，得到了老师的肯定。","",[["Lynn 老师","说说为什么这样选","英语课上，嘉成主动回答问题，说出判断的依据，并尝试改正错误。",16],["李丹老师","数学课上主动思考","第16周，嘉成在数学课上积极思考问题，得到了老师的肯定。",16]]],["黄嘉成","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["黄嘉成","1226","11:27","讲评时说出解题思路","嘉成积极参与英语问答和讲评，愿意和同学分享思路，也尝试自己改错。","",[["Lynn 老师","讲评时说出解题思路","嘉成积极参与英语问答和讲评，愿意和同学分享思路，也尝试自己改错。",17]]],["刘宴麟","0909","17:04","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。","",[["丁昊萱老师","第一次周末实践","分享美食、参加运动、整理自己的小空间，三项任务都完成得很出色。",1]]],["刘宴麟","0916","18:57","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。","",[["丁昊萱老师","认真参加周末实践","入选本周实践表扬名单。老师肯定了同学们在运动、烹饪和家务中的投入。",2]]],["刘宴麟","0919","09:27","主动思考，积极互动","第4周，宴麟上语文课时主动思考问题，积极参与课堂互动。","",[["语文老师","主动思考，积极互动","第4周，宴麟上语文课时主动思考问题，积极参与课堂互动。",4]]],["刘宴麟","0923","20:19","晚自习一起布置教室","晚自习时，宴麟主动帮忙布置教室，老师表扬他不怕麻烦，愿意为班级出力。","",[["丁老师","晚自习一起布置教室","晚自习时，宴麟主动帮忙布置教室，老师表扬他不怕麻烦，愿意为班级出力。",0]]],["刘宴麟","0928","14:35","担任队长获赞","在这次集体活动中，宴麟担任队长，张老师特意为他点赞。","",[["张老师","担任队长获赞","在这次集体活动中，宴麟担任队长，张老师特意为他点赞。",0]]],["刘宴麟","0928","17:00","代表全班上台接受考察","宴麟代表全班上台接受学习成果考察，熟练完成了各项操作，得到教官的肯定。","",[["教官","代表全班上台接受考察","宴麟代表全班上台接受学习成果考察，熟练完成了各项操作，得到教官的肯定。",0]]],["刘宴麟","1009","20:47","九月英语课堂获表扬","在九月英语月度反馈中，宴麟入选了“课堂积极”名单。","",[["英语老师","九月英语课堂获表扬","在九月英语月度反馈中，宴麟入选了“课堂积极”名单。",0]]],["刘宴麟","1014","19:43","和搭档讲解教室后墙","班级文化建设检查时，宴麟和同伴负责讲解教室后墙，两人用精彩的讲述串起了整场展示。","",[["带队老师","和搭档讲解教室后墙","班级文化建设检查时，宴麟和同伴负责讲解教室后墙，两人用精彩的讲述串起了整场展示。",0]]],["刘宴麟","1021","21:05","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。","",[["丁昊萱老师","三项实践上榜","分享美食、运动打卡、整理自己的小天地，三项都认真完成，登上了周末星光榜。",7]]],["刘宴麟","1024","12:01","笔记和作业都认真","数学课上，宴麟积极记笔记、回答问题，作业也完成得好，正确率高。","",[["汪老师","笔记和作业都认真","数学课上，宴麟积极记笔记、回答问题，作业也完成得好，正确率高。",8]]],["刘宴麟","1024","12:10","英语课上积极发言","宴麟在英语课上积极发言，林静怡老师把这份表扬转达给了大家。","",[["Lynn 老师","英语课上积极发言","宴麟在英语课上积极发言，林静怡老师把这份表扬转达给了大家。",8]]],["刘宴麟","1027","11:16","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。","",[["丁昊萱老师","从餐桌到自己的小天地","美食分享、运动和收纳三项都高质量完成，获得本周星光榜表扬。",8]]],["刘宴麟","1027","11:25","像个美食主播","宴麟和大家分享周末实践中的美食，一位同学的家长夸他“像个美食主播”。","",[["同学家长","像个美食主播","宴麟和大家分享周末实践中的美食，一位同学的家长夸他“像个美食主播”。",0]]],["刘宴麟","1030","10:30","十月课堂表现上榜","在十月底的英语月度反馈中，宴麟再次入选“课堂积极”名单。","",[["英语老师","十月课堂表现上榜","在十月底的英语月度反馈中，宴麟再次入选“课堂积极”名单。",0]]],["刘宴麟","1103","15:05","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。","",[["丁昊萱老师","周末三项坚持打卡","用心完成美食分享、运动打卡和空间整理，入选第 9 周星光榜。",9]]],["刘宴麟","1107","13:55","语文课上的发言 等 3 项","第10周，宴麟在语文课上积极发言，语文作业也完成得很认真。 英语课上，宴麟积极发言，老师在第10周的反馈中肯定了他的表现。 数学课上，宴麟积极记笔记，遇到老师的提问也主动回答。","",[["语文老师","语文课上的发言","第10周，宴麟在语文课上积极发言，语文作业也完成得很认真。",10],["Lynn 老师","主动用英语发言","英语课上，宴麟积极发言，老师在第10周的反馈中肯定了他的表现。",10],["汪老师","认真记录，积极回答","数学课上，宴麟积极记笔记，遇到老师的提问也主动回答。",10]]],["刘宴麟","1109","15:15","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。","",[["丁昊萱老师","把立冬写进节气日志","亲手做立冬茶食，用文字记录节气。老师肯定了制作时的细致和对劳动的投入。",10]]],["刘宴麟","1116","15:42","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。","",[["丁昊萱老师","美食、收纳和运动","认真完成美食制作、收纳服务与运动打卡，三项实践都得到了肯定。",11]]],["刘宴麟","1123","15:24","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。","",[["丁昊萱老师","实践任务获评 A","在美食制作、收纳服务和运动打卡中都认真投入，登上星光榜，获得 A。",12]]],["刘宴麟","1128","11:42","积极发言，认真写作业 等 3 项","宴麟在语文课上积极发言，也认真完成了这一周的语文作业。 第13周，宴麟主动参与英语课堂活动，得到了老师的表扬。 宴麟在数学课上积极记笔记，还主动回答老师提出的问题。","",[["贺老师","积极发言，认真写作业","宴麟在语文课上积极发言，也认真完成了这一周的语文作业。",13],["Lynn 老师","积极参与英语活动","第13周，宴麟主动参与英语课堂活动，得到了老师的表扬。",13],["汪老师","记笔记，也主动作答","宴麟在数学课上积极记笔记，还主动回答老师提出的问题。",13]]],["刘宴麟","1130","14:20","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。","",[["丁昊萱老师","小雪时节的一道创意菜","完成小雪创意菜、收纳服务和长跑打卡，登上本周星光榜。",13]]],["刘宴麟","1205","10:47","语文课内外都用心 等 3 项","宴麟积极参与语文课上的发言，课后的语文作业也做得认真。 第14周，宴麟提交的英语作业获得了A及以上的评价。 老师肯定了宴麟上数学课时记的笔记，也表扬了他作业的准确率。","",[["贺娜老师","语文课内外都用心","宴麟积极参与语文课上的发言，课后的语文作业也做得认真。",14],["英语老师","英语作业获评A及以上","第14周，宴麟提交的英语作业获得了A及以上的评价。",14],["汪老师","数学笔记与作业","老师肯定了宴麟上数学课时记的笔记，也表扬了他作业的准确率。",14]]],["刘宴麟","1207","14:25","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。","",[["丁昊萱老师","把三件小事做扎实","做菜、收纳或服务体验、运动打卡，三项任务都用心完成，本周实践获评 A。",14]]],["刘宴麟","1208","12:54","上场时的鼓励","12月8日中午，张老师特意在班群里为上场的宴麟点赞。","",[["张老师","上场时的鼓励","12月8日中午，张老师特意在班群里为上场的宴麟点赞。",0]]],["刘宴麟","1210","22:06","课前三分钟，分享经典","国学奖竞选时，宴麟从容地讲起学习简体字的经历，平时还主动利用课前三分钟和同伴分享经典。","",[["贺娜老师","课前三分钟，分享经典","国学奖竞选时，宴麟从容地讲起学习简体字的经历，平时还主动利用课前三分钟和同伴分享经典。",0]]],["刘宴麟","1210","22:39","读经典的耐心和韧劲","读经典时，宴麟表现出的耐心和韧劲得到了张老师的肯定。","",[["张老师","读经典的耐心和韧劲","读经典时，宴麟表现出的耐心和韧劲得到了张老师的肯定。",0]]],["刘宴麟","1212","11:07","专注听课，主动举手 等 2 项","英语课上，宴麟专注投入，主动举手和大家分享自己的想法。 宴麟在语文课堂上踊跃发言，交上来的语文作业也完成得很认真。","",[["英语老师","专注听课，主动举手","英语课上，宴麟专注投入，主动举手和大家分享自己的想法。",15],["贺娜老师","课堂发言和课后作业","宴麟在语文课堂上踊跃发言，交上来的语文作业也完成得很认真。",15]]],["刘宴麟","1213","21:37","期中表彰的五颗星","11月期中表彰中，宴麟获得卓越学习之星、语文素养之星、数学进阶之星、物理探究之星、化学实践之星。","",[["张慧婷老师公布","期中表彰的五颗星","11月期中表彰中，宴麟获得卓越学习之星、语文素养之星、数学进阶之星、物理探究之星、化学实践之星。",0]]],["刘宴麟","1214","14:31","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。","",[["丁昊萱老师","周末实践登上星光榜","认真完成这周的烹饪、收纳或服务体验以及运动任务，获得 A。",15]]],["刘宴麟","1215","15:11","机器人比赛二等奖","宴麟参加重庆市巴南区第十五届科技节机器人比赛，获得二等奖。","",[["张老师","机器人比赛二等奖","宴麟参加重庆市巴南区第十五届科技节机器人比赛，获得二等奖。",0]]],["刘宴麟","1219","09:25","语文课上积极发言 等 2 项","宴麟在语文课上积极发言，课后也认真完成了老师布置的作业。 宴麟在英语课上主动举手，乐于分享自己的想法，英语作业也得到了老师的肯定。","",[["贺娜老师","语文课上积极发言","宴麟在语文课上积极发言，课后也认真完成了老师布置的作业。",16],["Lily 老师","举手分享自己的想法","宴麟在英语课上主动举手，乐于分享自己的想法，英语作业也得到了老师的肯定。",16]]],["刘宴麟","1221","11:31","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。","",[["丁昊萱老师","第 16 周的实践获评 A","在美食制作、整理或服务和运动三项实践中认真投入，入选周末星光榜。",16]]],["刘宴麟","1223","22:30","活动结束后留下来擦桌子","活动结束后，宴麟主动留下来擦桌子、打扫卫生，老师特意为他点赞。","",[["丁老师","活动结束后留下来擦桌子","活动结束后，宴麟主动留下来擦桌子、打扫卫生，老师特意为他点赞。",0]]],["刘宴麟","1226","11:27","语文表现连续五周获赞 等 3 项","从第13周到第17周，宴麟连续五周因语文课积极发言、认真完成作业受到表扬。 宴麟积极参加英语课堂活动，学习时认真投入，受到了老师的表扬。 在第17周的英语学习反馈中，宴麟的作业完成情况获评优异。","",[["贺娜老师","语文表现连续五周获赞","从第13周到第17周，宴麟连续五周因语文课积极发言、认真完成作业受到表扬。",17],["Lily 老师","主动参与英语课","宴麟积极参加英语课堂活动，学习时认真投入，受到了老师的表扬。",17],["英语老师","英语作业表现优异","在第17周的英语学习反馈中，宴麟的作业完成情况获评优异。",17]]]];
