// A plan view of the same clearings for devices without WebGL. +Z points south.
window.createFindMap = function ({app,stops,found,visit}) {
  const panel=document.createElement('section');
  panel.id='findMap';
  panel.hidden=true;
  panel.setAttribute('aria-label','启程峰探索图');
  const woods=[[-51,-25],[-46,-12],[-37,-34],[-30,14],[-43,26],[-35,36],
    [-21,44],[17,-27],[28,-16],[31,21],[20,41],[35,40],[-14,-31],[8,29]];
  panel.innerHTML=`
    <style>
      #findMap {
        position:absolute; inset:0; z-index:15; display:grid; grid-template-rows:auto 1fr auto;
        padding:clamp(8px,2.5vmin,24px); color:#fff8e5;
        background:radial-gradient(ellipse at 48% 50%,#366556,#153c40 65%,#0f3040);
      }
      #findMap[hidden] { display:none }
      #experience[data-hunting] #findMap { visibility:hidden }
      #findMap .fmBar { display:flex; align-items:center; justify-content:space-between; gap:10px }
      #findMap strong { font:700 clamp(19px,3vmin,26px) KaiTi,serif; letter-spacing:.06em }
      #findMap small { margin-left:8px; color:#ffe09a; font:600 13px system-ui }
      #findMap button {
        background:#103341; color:#ffebbb; border:1px solid #ffefc46b;
        padding:0 15px; height:44px; border-radius:25px; font-size:14px; flex-shrink:0;
      }
      #findMap button:hover { background:#225566 }
      #findMap button.fmVisit:enabled { background:#f8d891; color:#173c3a; font-weight:700 }
      #findMap .fmBar span { font-size:clamp(12px,2vmin,15px); line-height:1.6 }
      #findMap .fmField { position:relative; min-height:0; touch-action:none; cursor:crosshair }
      #findMap .fmField:focus-visible { outline:1px solid #ffe39c66; border-radius:15px }
      #findMap svg { position:absolute; inset:0; width:100%; height:100%; pointer-events:none }
      #findMap .fmGlow { filter:drop-shadow(0 0 1px #ffd779) }
      #findMap .fmGlow[hidden] { display:none }
    </style>
    <div class="fmBar"><div><strong>启程峰</strong><small></small></div>
      <button type="button">回到全景</button></div>
    <div class="fmField" tabindex="0" role="application" aria-label="启程峰探索图，方向键移动光圈，回车查看附近的微光">
      <svg viewBox="-65 -52 128 112" aria-hidden="true">
        <defs>
          <g id="fmGrove">
            <path d="M-3 1v2 M1 0v3 M4 2v2" stroke="#82966b" stroke-width=".55"/>
            <path fill="#244f45" d="M-3-5l-3 6h6z M4-3l-2 5h4z"/>
            <path fill="#3c7453" d="M1-8l-3 6h1l-2 3h8L3-2h1z"/>
            <path fill="#98b67c" d="M1-8l-3 6h1l-2 3h4z"/>
          </g>
          <path id="fmHill" d="M-48-19Q-44-32-25-36T3-41Q22-40 26-30T41-16Q47-3 41 13T28 32Q18 44 0 44T-25 38Q-58 39-56 20T-48-19Z"/>
        </defs>
        <g stroke="#b4d193" stroke-opacity=".33" stroke-width=".24">
          ${['#366b5a','#417759','#51835d','#709365','#8fa772','#acb781','#c9c697','#e7d7aa'].map((fill,i)=>
            `<use href="#fmHill" fill="${fill}" transform="scale(${1.08-.13*i})"/>`).join('')}
        </g>
        <g fill="none" stroke-linecap="round">
          <path id="fmRiver" d="M42-52Q56-30 47-18C46-10 55-8 53 8S44 21 42 36T49 60" stroke="#227a8c" stroke-width="4"/>
          <use href="#fmRiver" stroke="#89d8ce" stroke-width="2.1"/>
          <path d="M-57 30Q-36 32-27 22T-21 2Q-18-21 3-26T29-12Q43 1 29 19T4 31L0 50 M4 31Q-12 21-5 15T14 12Q21 5 11 2T0 4" stroke="#f4d99c" stroke-width="1.05" stroke-dasharray="2.4 1"/>
        </g>
        ${woods.map(([x,z])=>`<use href="#fmGrove" transform="translate(${x} ${z}) scale(.76)"/>`).join('')}
        <path d="M-7 1L0-9 5-1 9-5 14 1Z" fill="#496e64"/>
        <path d="M-4-3L0-9 3-4 0-5 -2-3Z" fill="#fff4d4"/>
        <g font-size="3.5" font-weight="bold" text-anchor="middle" fill="#fff2cb" stroke="#244e48" stroke-width=".75" paint-order="stroke">
          <text x="1" y="-12">启程峰</text><text x="-36" y="-4">西岭</text>
          <text x="1" y="39">山门</text><text x="37" y="-24">东溪</text>
        </g>
        <g class="fmLens">
          <circle r="9" fill="#fff6c9" fill-opacity=".14" stroke="#fff0af" stroke-width=".53"/>
          <circle r="1" fill="#fff5c4" stroke="#876e47" stroke-width=".4"/>
        </g>
        <g class="fmGlow" hidden>
          <circle r="3.1" fill="#22453d" stroke="currentColor" stroke-width=".4"/>
          <path fill="currentColor" d="M0-2.6L.8-.8 2.5 0 .8.8 0 2.6-.8.8-2.5 0-.8-.8Z"/>
        </g>
      </svg>
    </div>
    <div class="fmBar"><span>点按、拖动或用方向键移动光圈，找到微光后点开。</span>
      <button type="button" class="fmVisit" disabled aria-live="polite">查看微光</button></div>`;
  app.append(panel);
  const [back,inspect]=panel.querySelectorAll('button');
  const field=panel.querySelector('.fmField'),svg=field.querySelector('svg');
  const lens=field.querySelector('.fmLens'),glow=field.querySelector('.fmGlow');
  let x=0,z=35,near=-1,drag=null,origin;
  function refresh(){
    panel.querySelector('small').textContent=found.size+' / '+stops.length;
    near=-1;
    let radius=9;
    stops.forEach((stop,i)=>{
      const distance=Math.hypot(stop[2]-x,stop[3]-z);
      if(distance<=radius){radius=distance;near=i;}
    });
    lens.setAttribute('transform',`translate(${x} ${z})`);
    glow.toggleAttribute('hidden',near<0);
    inspect.disabled=near<0;
    const known=near>=0&&found.has(stops[near][0]);
    if(near>=0){
      glow.setAttribute('transform',`translate(${stops[near][2]} ${stops[near][3]})`);
      glow.style.color=known?'#b7ded0':'#ffdf85';
    }
    const title=known?'再看一眼':near<0?'查看微光':'走近看看';
    if(inspect.textContent!==title)inspect.textContent=title;
  }
  function move(px,pz){
    x=Math.max(-57,Math.min(55,px));z=Math.max(-44,Math.min(52,pz));refresh();
  }
  function pointer(event){
    const pt=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    move(pt.x,pt.y);
  }
  field.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    field.focus({preventScroll:true});
    field.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,prior:near};
    pointer(e);
  };
  field.onpointermove=e=>{if(drag?.id===e.pointerId)pointer(e);};
  field.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    const tap=Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<7&&near===drag.prior;
    drag=null;
    if(tap&&near>=0&&Math.hypot(x-stops[near][2],z-stops[near][3])<4)visit(near);
  };
  field.onlostpointercapture=field.onpointercancel=()=>{drag=null;};
  inspect.onclick=()=>{if(near>=0)visit(near);};
  const directions={ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,-3],ArrowDown:[0,3]};
  function onKey(e){
    if(app.hasAttribute('data-hunting')||app.querySelector('dialog[open]'))return;
    if(e.key==='Escape')close();
    else if(Object.hasOwn(directions,e.key)){
      const [dx,dz]=directions[e.key];field.focus();move(x+dx,z+dz);
    }else if(e.key==='Enter'&&e.target===field){if(near>=0)visit(near);}
    else if(e.key==='Tab'){
      const controls=inspect.disabled?[back,field]:[back,field,inspect];
      const i=controls.indexOf(document.activeElement);
      controls[(i+(e.shiftKey?-1:1)+controls.length)%controls.length].focus();
    }else return;
    e.preventDefault();e.stopPropagation();
  }
  function open(){
    if(!panel.hidden)return;
    origin=document.activeElement;
    panel.hidden=false;refresh();field.focus({preventScroll:true});
    window.addEventListener('keydown',onKey,true);
  }
  function close(){
    if(panel.hidden)return;
    panel.hidden=true;drag=null;
    window.removeEventListener('keydown',onKey,true);
    origin?.focus({preventScroll:true});
  }
  back.onclick=close;
  return {open,close,refresh,isOpen:()=>!panel.hidden};
};
