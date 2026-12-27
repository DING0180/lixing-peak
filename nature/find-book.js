// A blank space has no story title, location, media URL, or action.
function findSlot(id, name) {
  const label=String(id).padStart(2,'0');
  const number=`<small aria-hidden="true">${label}</small>`;
  if(!name) return `<li class="notFound" aria-label="${label} 号，待发现">${number}
    <svg viewBox="0 0 40 44" aria-hidden="true">
      <path d="M20 3C12 3 4 19 4 28a16 14 0 0 0 32 0C36 19 28 3 20 3Z" fill="#e2e2d6" stroke="#b8beb1" stroke-width="1.4" stroke-dasharray="3 3"/>
      <path d="M15 20c0-7 11-7 10 0 0 4-5 4-5 8m0 5v.1" stroke="#84948c" stroke-width="3.4" stroke-linecap="round" fill="none"/>
    </svg></li>`;
  return `<li><button type="button" value="${id}" aria-label="${label} 号，重温${name}">
    ${number}${window.drawFindIcon(id)}<span>${name}</span></button></li>`;
}

window.createFindBook=function({app,entry,stories,found,replay,explore,still}){
  const total=stories.length-1;
  const book=document.createElement('dialog');
  book.id='findBook';
  book.setAttribute('aria-labelledby','findBookTitle');
  const pine=(x,y,k,color)=>`<path transform="translate(${x} ${y}) scale(${k})" fill="${color}"
    d="M0 0-10 21-5 20-15 35-8 34-18 51H18L8 34 15 35 5 20 10 21Z"/>`;
  book.innerHTML=`
    <header>
      <svg class="bookHills" viewBox="0 0 384 120" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
        <circle fill="#ffdc8d" cx="288" cy="59" r="44"/>
        <path fill="#8fc1be" d="M156 87 216 36 241 62 270 41 319 76 374 31 396 68V125H150Z"/>
        <path fill="#fff8df" d="m197 52 19-16 19 20-13-6-6 5-5-6Z"/>
        <path fill="#458b8a" d="M88 117 163 84 183 87 204 72 226 85 287 67 328 85 390 54V125H92Z"/>
        ${pine(217,62,.9,'#246160')}${pine(356,44,1.32,'#246160')}${pine(375,66,1.2,'#174b4d')}
        <path fill="#154348" d="M0 112Q128 128 230 98T400 91V126H0Z"/>
        ${pine(191,79,.65,'#154348')}${pine(231,66,.78,'#154348')}
        <g fill="#fff3be"><path d="m169 18 2 6 6 2-6 2-2 6-2-6-6-2 6-2zm75 19 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/>
          <circle cx="193" cy="19" r="1.6"/><circle cx="148" cy="49" r="1.6"/></g>
        <g transform="translate(243 19)" stroke="#763c28" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
          <path fill="#cb5627" d="M55 68C79 66 47 36 72 19 98 1 118 37 94 48 106 28 78 27 90 46 112 82 80 101 48 92Z"/>
          <path fill="#f59448" stroke="none" d="M83 79C103 56 65 44 83 28 90 23 100 27 101 36 100 13 68 15 68 40 68 57 81 58 69 77Z"/>
          <path fill="#e87533" d="M23 53Q-5 44 17 27L20 8Q30 11 33 21L42 20Q48 7 55 6L54 26Q69 39 50 51C80 53 77 87 60 92H28Q19 89 33 84Q21 74 23 53Z"/>
          <path fill="#ffe4b6" stroke="none" d="M12 40Q28 45 35 37Q49 30 55 43Q53 50 40 52Q57 72 41 85L32 83Q23 65 23 53Q11 49 12 40Z"/>
          <ellipse fill="#382e28" cx="26" cy="33" rx="3.4" ry="4.5"/><circle stroke="none" fill="white" cx="25" cy="31" r="1.5"/>
          <path fill="#453026" d="M9 36Q13 33 16 37L12 40Z"/><path fill="none" d="M13 40q2 6 9 2M50 85q-16 6-6 7"/>
          <g transform="rotate(-20 20 67)"><path fill="#ffbf50" d="M10 61Q8 74 21 79Q34 72 32 61Z"/>
            <path fill="#96522f" d="M9 62C5 50 34 50 33 62Z"/><path d="M21 54q2-6 6-7" fill="none"/></g>
          <path fill="#eb8237" d="M42 57Q22 56 28 66Q33 69 44 65"/>
        </g>
        <path fill="#0d363e" d="M0 120Q144 113 231 106T398 113V122Z"/>
      </svg>
      <h2 id="findBookTitle">彩蛋集</h2>
      <p aria-live="polite"></p>
      <progress max="${total}" value="0" aria-label="彩蛋收集进度"></progress>
      <button type="button" aria-label="收起彩蛋集" autofocus><svg viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
    </header>
    <ol aria-label="山中彩蛋"></ol>
    <footer><p></p><button type="button"></button></footer>`;
  app.append(book);
  const grid=book.querySelector('ol'),progress=book.querySelector('progress');
  const go=book.querySelector('footer button');
  const finish=`<li class="findFinish" aria-hidden="true"><svg viewBox="0 0 160 52">
    <path fill="#cedecc" d="M1 47 36 16 55 36 98 5 144 47Z"/>
    <path d="m76 21 22-16 20 20-18-8-5 6-5-5Z" fill="#fffefa"/>
    ${pine(30,22,.48,'#87a795')}${pine(15,30,.37,'#397773')}${pine(137,10,.74,'#397773')}${pine(149,24,.46,'#85a795')}
    <path d="M39 46Q101 41 74 36T96 24" stroke="#45746b" stroke-width="2" stroke-dasharray="3 4" fill="none"/>
    <path fill="#df9147" d="M99 5h18l-5 4 5 4H99v14h-2V5Z"/></svg></li>`;
  function render(){
    const count=found.size,complete=count===total;
    entry.querySelector('small').textContent=count+' / '+total;
    book.querySelector('header p').innerHTML=complete?'全部集齐！':`已收集 <b>${count}</b> / ${total}`;
    progress.value=count;
    grid.innerHTML=stories.slice(1).map(([name],i)=>findSlot(i+1,found.has(i+1)?name:null)).join('')+finish;
    book.querySelector('footer p').textContent=complete?'你找齐了山里的每一份回忆！点击小物件就能重温。':
      (still?'在山间移动放大镜':'放大山景')+'，点金色微光靠近松鼠，再点它身边的物件。';
    go.textContent=complete?'回到山里':count?'继续探索':'去山里找';
  }
  grid.addEventListener('click',e=>{
    const slot=e.target.closest('button');
    if(slot&&found.has(+slot.value))replay(+slot.value);
  });
  entry.onclick=()=>{
    if(book.open)return;
    book.showModal();
    entry.setAttribute('aria-expanded','true');
  };
  book.addEventListener('close',()=>entry.setAttribute('aria-expanded','false'));
  book.querySelector('header button').onclick=()=>book.close();
  book.addEventListener('click',e=>{
    if(e.target!==book)return;
    const r=book.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)book.close();
  });
  go.onclick=()=>{book.close();explore();};
  return {render,isOpen:()=>book.open};
};
