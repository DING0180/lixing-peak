// The first visit renders just the scene. Bring photo-backed controls to life
// only after every file in the current release has been saved and checked.
(() => {
  'use strict';
  const app = document.getElementById('experience');
  const entry = document.getElementById('packEntry');
  const version = window.peakMediaVersion;
  const base = new URL('./', location.href).href;
  const storeName = 'peak-media-v1:' + base;
  const url = name => new URL(name, base).href;
  const size = n => (n / 1e6).toFixed(n < 10e6 ? 1 : 0) + ' MB';
  const waiting = [];
  const allowed = app.dataset.albumEnabled === 'true';
  const supported = isSecureContext && location.protocol !== 'file:' && 'caches' in window && 'serviceWorker' in navigator;
  const icons = {
    download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    saved:'M4 12l5 5L20 6',
    close:'M6 6l12 12M6 18 18 6'
  };
  const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
  const panel = document.createElement('dialog');
  panel.id = 'packPanel';
  panel.setAttribute('aria-labelledby','packTitle');
  panel.innerHTML = `
    <button class="packClose" aria-label="关闭资源包窗口">${icon('close')}</button>
    <small class="packLabel">启程峰　/　初一上</small>
    <h2 id="packTitle">班级影像资源包</h2>
    <p class="packIntro">下载后可翻看成长画册、28 位同学的照片与视频，也能查看木屋相框和山中彩蛋。</p>
    <div class="packMeter">
      <div><strong id="packStage"></strong><span id="packBytes"></span></div>
      <progress id="packProgress" max="100" value="0" aria-label="资源包下载进度"></progress>
    </div>
    <p id="packInfo" role="status"></p>
    <div class="packActions">
      <button id="packClear" hidden>清理资源包</button>
      <button id="packAction">开始下载</button>
    </div>`;
  app.append(panel);
  const find = selector => panel.querySelector(selector);
  const action = find('#packAction'), clear = find('#packClear');
  const info = find('#packInfo'), meter = find('#packProgress');
  let ready = false, state = 'idle', done = 0, saved = 0, session, waitingForClear = false;
  let beforeClear = 'ready';
  let files, parts, cache, registered, frame = 0, measured = false;
  const total = version?.bytes || 0;
  const pack = window.peakPack = {
    get ready(){return ready;},
    get isOpen(){return panel.open;},
    offerTree(hit) {
      if(!allowed || ready)return false;
      const {trailKey,trailRanges}=hit.object.userData, ix=hit.instanceId??hit.faceIndex;
      const key=trailKey||trailRanges?.find(([start,end])=>ix>=start&&ix<end)?.[2];
      if(!/^tree\d+$/.test(key))return false;
      pack.show();
      return true;
    },
    whenReady(handler){if(ready) handler(); else if(allowed) waiting.push(handler);},
    show(){if (allowed && !panel.open) panel.showModal();},
    restore
  };
  if (!allowed) return;
  const mediaLink=()=>/^#(?:student=.+|highlights|growth|midterm|match|check|cast|finds)$/.test(location.hash);
  function offerLink(){
    if (ready || !mediaLink() || !document.getElementById('loading').hidden) return;
    if (state!=='checking' && state!=='opening')pack.show();
  }
  window.addEventListener('hashchange',offerLink);
  entry.innerHTML = icon('download')+'<span>下载资源包</span>';
  entry.hidden = false;
  entry.onclick = pack.show;
  const label = entry.querySelector('span');
  find('.packClose').onclick = () => panel.close();
  panel.addEventListener('close', () => {
    if (waitingForClear) render(beforeClear);
  });
  function progress() {
    frame = 0;
    // A previous cache can exist before the new manifest has been requested.
    // Its coverage is unknown until the local file versions have been compared.
    meter.hidden = !measured || state === 'checking';
    if (meter.hidden) {
      find('#packBytes').textContent = total ? '整包约 '+size(total) : '';
      return;
    }
    const value = total ? Math.min(100, done/total*100) : 0;
    meter.value = value;
    const fewLeft=version && saved<version.count && done>0 && total-done<1e6;
    find('#packBytes').textContent = done>0 && done<50000 ? '已保存 '+saved+' 个文件' : fewLeft?'还差 '+(version.count-saved)+' 个文件':size(done)+' / '+size(total);
    if (state === 'running') {
      const pct = Math.min(99, Math.floor(value)) + '%';
      label.textContent = '下载中 '+pct;
      find('#packStage').textContent = '正在下载 '+pct;
    }
  }
  function render(next, message) {
    state = app.dataset.media = next;
    waitingForClear = next === 'confirm';
    const [title, button, caption, help] = {
      idle:['尚未下载','开始下载','下载资源包','影像会保存在当前浏览器。建议使用个人设备，连接 Wi-Fi 后下载。'],
      update:['发现旧版资源包','核对并下载','核对资源包','核对后会保留可复用的文件，只补齐缺少或有变化的影像。'],
      checking:['正在核对文件','请稍候','核对资源包','正在检查已下载的文件。'],
      running:['正在下载','暂停下载','正在下载','可以关闭此窗口继续看山。离开网页后，回来可继续下载。'],
      paused:['已暂停','继续下载','继续下载','已保存上次进度。完成后可预览所有影像。'],
      error:['下载未完成','重新尝试',done ? '继续下载' : '下载资源包','检查网络后重试，已保存的文件会保留。'],
      opening:['下载完成','请稍候','正在打开','正在整理树牌、相框和成长画册。'],
      ready:['已下载','返回山景','资源包已下载','影像已保存在此浏览器，可从左侧「山中故事」和「成长画册」进入。'],
      confirm:['清理本机影像？','取消',ready?'资源包已下载':'继续下载','清理后需重新下载才能预览。保留配对、影像确认和彩蛋收集记录。'],
      unsupported:['当前浏览器无法存储','知道了','下载资源包','请通过 HTTPS 网站或「双击启动山峰.cmd」打开，并允许浏览器存储网站数据。']
    }[state];
    find('#packStage').textContent = title;
    info.textContent = message || help;
    label.textContent = caption;
    action.textContent = button;
    action.disabled = ['checking','opening'].includes(state);
    clear.hidden = !['ready','confirm','update'].includes(state) && !(done && ['paused','error'].includes(state));
    clear.textContent = waitingForClear ? '确认清理' : '清理资源包';
    if (state === 'ready') entry.querySelector('path').setAttribute('d',icons.saved);
    progress();
  }
  render(!version || !supported ? 'unsupported' : 'idle');
  function fail(error) {
    const quota = error.name === 'QuotaExceededError';
    if (quota && !measured) return render('error','浏览器空间不足，请释放空间后重试。');
    render('error', quota ? '浏览器空间不足。请释放空间后继续，尚需约 '+size(total-done)+'。'
      : error.name === 'TypeError' ? '网络中断或文件校验失败，请检查网络后重试。' : error.message);
    console.warn('班级影像资源包',error);
  }
  // A worker scoped to this directory lets existing <img>, <video> and WebGL
  // loaders use their original relative paths, including on /repository/ Pages.
  async function connect() {
    const sw = navigator.serviceWorker;
    const registration = await sw.register(url('media-worker.js'),{scope:base});
    if (sw.controller?.scriptURL === url('media-worker.js')) return;
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => finish(Error('浏览器尚未启用媒体缓存，请刷新重试。')), 15000);
      function finish(err) {
        clearTimeout(timeout);
        sw.removeEventListener('controllerchange',check);
        if (err) reject(err); else resolve();
      }
      function check(){if(sw.controller?.scriptURL === url('media-worker.js'))finish();}
      sw.addEventListener('controllerchange',check);
      if(registration.active) check();
    });
  }
  function integrity(hash) {
    return 'sha256-' + btoa(String.fromCharCode(...hash.match(/../g).map(n => parseInt(n,16))));
  }
  async function inventory(allowDownload) {
    cache ||= await caches.open(storeName);
    if (!files) {
      const key = url('nature/media-index.json');
      let index = await cache.match(key);
      if (index?.headers.get('x-release') !== version.revision) {
        if (!allowDownload) return null;
        const response = await fetch(key+'?v='+version.revision,{cache:'no-store',integrity:integrity(version.revision)});
        if (!response.ok) throw Error('找不到资源清单，请检查发布的文件。');
        index = new Response(await response.blob(), {headers:{'x-release':version.revision}});
        await cache.put(key,index.clone());
      }
      const manifest = await index.json();
      const entries = manifest.files || manifest;
      if (entries.length !== version.count || entries.reduce((n,a)=>n+a[1],0)!==total ||
          (version.bundled && !manifest.parts?.length)) throw Error('影像清单版本不一致，请刷新后重试。');
      files=entries;
      parts=manifest.parts;
    }
    const known = new Map((await cache.keys()).map(req => [req.url,req.headers.get('x-peak-version')]));
    if (allowDownload) {
      // Only the site pack cache is touched. Keep class records in local storage intact.
      const keep = new Set(files.map(item => url(item[0])));
      keep.add(url('nature/media-index.json'));
      const stale = [...known.keys()].filter(address => !keep.has(address));
      for (let i=0;i<stale.length;i+=12) {
        await Promise.all(stale.slice(i,i+12).map(address=>cache.delete(address)));
      }
    }
    done = 0; saved = 0; measured = true;
    const pending = [];
    if(parts){
      // A Pages export combines neighbouring small files into a bounded
      // download. A changed file never invalidates another file in the cache.
      for(const [name,bytes,hash,first,end] of parts){
        let offset=0;
        const needed=[];
        for(let i=first;i<end;i++){
          const item=files[i];
          if(known.get(url(item[0]))===item[2]){done+=item[1];saved++;}
          else needed.push([item,offset]);
          offset+=item[1];
        }
        if(offset!==bytes)throw Error('影像分包不完整，请重新发布网页。');
        if(needed.length)pending.push([name,bytes,hash,needed]);
      }
      return pending;
    }
    for (const item of files) {
      if (known.get(url(item[0])) === item[2]) {done += item[1];saved++;}
      else pending.push(item);
    }
    return pending;
  }
  async function restore() {
    if (!allowed || !supported || !version || state !== 'idle') return offerLink();
    try {
      if (!await caches.has(storeName) || state !== 'idle') return;
      render('checking');
      const pending = await inventory(false);
      if (!pending) return render('update');
      if (pending.length) return render(done ? 'paused' : 'idle');
      await openPack();
    } catch(error) {fail(error);}
    finally {offerLink();}
  }
  const modules = new Map();
  function script(path) {
    if (!modules.has(path)) modules.set(path,new Promise((resolve,reject) => {
      const el = document.createElement('script');
      el.onload = resolve;
      el.onerror = () => {modules.delete(path);reject(Error('相册组件未载入，请检查网络后重试。'));};
      el.src = url('nature/'+path);
      document.head.append(el);
    }));
    return modules.get(path);
  }
  async function openPack() {
    render('opening');
    await (registered ||= connect().catch(err=>{registered=null;throw err;}));
    const data = await cache.match(url('nature/album-data.json'));
    if (!data) throw Error('影像索引缺失，请继续下载。');
    const catalog = await data.json();
    for (const key of Object.keys(catalog)) {
      if (/^(peakWeeks|peakPortraits|peakTrailStories|peakCreekWorks|growth[A-Z]\w*|ForestReviewData)$/.test(key)) window[key]=catalog[key];
    }
    const modules=['match.js?v=21','growth.js?v=88','trail.js?v=87'];
    if (!version.bundled) modules.push('review-state.js');
    else if (catalog.ForestReviewState) window.ForestReviewState=catalog.ForestReviewState;
    await Promise.all(modules.map(script));
    if (window.ForestReviewData?.items?.length)await script('review-bridge.js?v=13');
    ready = true;
    render('ready');
    if(panel.open&&mediaLink())panel.close();
    for (const handler of waiting.splice(0)) handler();
    if (!panel.open && !location.hash) entry.setAttribute('aria-live','polite');
  }
  const types={jpg:'image/jpeg', jpeg:'image/jpeg',png:'image/png',webp:'image/webp',
    mp4:'video/mp4',webm:'video/webm',json:'application/json'};
  async function saveFile([name,length,hash], blob) {
    if (blob.size !== length) throw Error('文件不完整，请重新下载。');
    const headers = {'Content-Type':types[name.split('.').pop()]||blob.type, 'Content-Length':String(length),'Accept-Ranges':'bytes'};
    // Only cache keys carry the revision header. No custom request headers go to the host.
    const key = new Request(url(name),{headers:{'x-peak-version':hash}});
    await cache.put(key, new Response(blob,{headers}));
    done += length;saved++;
    if (!frame) frame = requestAnimationFrame(progress);
  }
  async function downloadOne(item, signal) {
    const [name,length,hash,portions]=item;
    const address = url(name);
    let blob;
    for (let attempt=0;attempt<3;attempt++) {
      try {
        const result = await fetch(address+'?peak_download='+hash.slice(0,16), {
          signal,cache:'no-store',integrity:integrity(hash)
        });
        if (!result.ok) throw Error('下载失败（'+result.status+'）。请检查服务器上的 '+name);
        blob = await result.blob();
        if (blob.size !== length) throw Error('文件不完整，请重新下载。');
        break;
      } catch (err) {
        if (signal.aborted || err.name!=='TypeError' || !navigator.onLine || attempt===2) {
          if (!signal.aborted && err.name==='TypeError' && navigator.onLine)
            throw Error('没有收到完整的 '+name+'，请核对服务器文件后重试。');
          throw err;
        }
        await new Promise(resolve=>setTimeout(resolve,600*(attempt+1)));
      }
    }
    if(!portions)return saveFile(item,blob);
    // Each batch is already checked by fetch integrity. Blobs are sliced in
    // small groups, so the browser never has to unpack the whole album in RAM.
    for(let i=0;i<portions.length&&!signal.aborted;i+=4){
      const results=await Promise.allSettled(portions.slice(i,i+4).map(([entry,start])=>
        saveFile(entry,blob.slice(start,start+entry[1]))));
      const failed=results.find(r=>r.status==='rejected');
      if(failed)throw failed.reason;
    }
  }
  async function start() {
    if (session) return;
    render('checking');
    const controller = session = new AbortController();
    try {
      await (registered ||= connect().catch(err=>{registered=null;throw err;}));
      const pending = await inventory(true);
      const estimate = await navigator.storage?.estimate?.().catch(()=>null);
      if (estimate && estimate.quota - estimate.usage < total - done) {
        const shortfall=total-done-(estimate.quota-estimate.usage);
        return render('error','浏览器空间不足。请至少再释放 '+Math.ceil(shortfall/1e6)+' MB 空间后继续下载。');
      }
      // Keep at most one large movie in flight alongside the small images.
      const movies = [], photos = [];
      for (const item of pending) (item[1] > (parts ? 9000000 : 2400000) ? movies : photos).push(item);
      render('running');
      let error;
      async function run(queue) {
        while(queue.length && !controller.signal.aborted) {
          try {await downloadOne(queue.pop(),controller.signal);}
          catch(e) {
            if (!controller.signal.aborted) {error=e;controller.abort();}
          }
        }
      }
      const slots = parts ? (navigator.connection?.saveData ? 1 : 2) : (navigator.connection?.saveData ? 2 : 5);
      await Promise.all([run(movies),...Array.from({length:slots},()=>run(photos))]);
      if (error) throw error;
      if (controller.signal.aborted) return render('paused');
      if ((await inventory(false)).length || done!==total) throw Error('部分影像未保存，请点击继续下载。');
      await openPack();
    } catch(error) {fail(error);}
    finally {session = null;}
  }
  function withLock(callback) {
    if (!navigator.locks) return callback();
    return navigator.locks.request(storeName,{ifAvailable:true},lock=>{
      if(lock) return callback();
      info.textContent='另一个窗口正在下载，请在那个窗口查看进度。';
    });
  }
  action.onclick = () => {
    if (state === 'ready' || state === 'unsupported') panel.close();
    else if (state === 'running') session?.abort();
    else if (waitingForClear) render(beforeClear);
    else withLock(start).catch(fail);
  };
  clear.onclick = () => {
    if (!waitingForClear) {beforeClear=state;return render('confirm');}
    withLock(async()=>{
      await caches.delete(storeName);
      location.reload();
    }).catch(fail);
  };
  navigator.serviceWorker?.addEventListener('message',event=>{
    if (event.data?.type !== 'peak-missing' || !ready) return;
    action.onclick = () => location.reload();
    render('error','浏览器清理了部分影像。请刷新后补齐缺少的文件。');
    action.textContent='刷新页面';
    pack.show();
  });
})();
