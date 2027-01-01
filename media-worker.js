// Only serve the class media in this project. Leave navigation, the 3D scene
// and the teacher's separate review and matching tools to the normal network.
'use strict';
const base = self.registration.scope;
const storeName = 'peak-media-v1:' + base;
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(base) || req.mode === 'navigate') return;
  const url = new URL(req.url);
  if (url.searchParams.has('peak_download')) return;
  const name = url.href.slice(base.length).split('?')[0];
  if (!/^(album\/|nature\/views\/|nature\/hall-(wide|portrait)\.jpg$)/.test(name)) return;
  event.respondWith(serve(event, base + name));
});

async function serve(event, canonical) {
  const req = event.request;
  const client = event.clientId && await self.clients.get(event.clientId);
  if (client && /\/(review|match)\.html$/.test(new URL(client.url).pathname)) return fetch(req);
  const response = await caches.match(canonical, {cacheName:storeName});
  if (!response) {
    client?.postMessage({type:'peak-missing'});
    return new Response(null, {status:404});
  }
  const range = req.headers.get('Range');
  if (!range || !canonical.endsWith('.mp4') && !canonical.endsWith('.webm')) return response;
  // WebKit and Chromium both seek by requesting subranges of a video. Slice
  // the disk-backed Blob, without loading the whole movie into JS memory.
  const file = await response.blob();
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const end = match?.[1] && match[2] ? Math.min(+match[2], file.size-1) : file.size-1;
  const start = match?.[1] ? +match[1] : Math.max(0, file.size - Number(match?.[2]));
  if (!match || !Number.isSafeInteger(start) || start > end) {
    return new Response(null, {status:416, headers:{'Content-Range':'bytes */'+file.size}});
  }
  const headers = new Headers(response.headers);
  headers.set('Content-Range','bytes '+start+'-'+end+'/'+file.size);
  headers.set('Content-Length',String(end-start+1));
  headers.set('Accept-Ranges','bytes');
  return new Response(file.slice(start,end+1,file.type),{status:206,headers});
}
