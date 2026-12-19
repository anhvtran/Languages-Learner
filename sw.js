// Service worker cho "Từ vựng Séc · Pháp" (bản V2/V3 có âm thanh tích hợp).
// - Trang (index.html) và danh sách từ: lấy bản mới từ mạng trước, mất mạng mới dùng bản đã lưu.
//   => Upload index.html mới lên GitHub là app nhận ngay, không cần đổi phiên bản.
// - File âm thanh audio-xx-<mã>.js: tên có mã riêng nên lưu một lần, dùng mãi.
// Tên bộ nhớ đệm phải trùng với cacheName trong index.html (dòng trạng thái "Sẵn sàng offline").
const CACHE = "languages-learner-v3-efd9a26a2034";
const AUDIO = ["audio-cs-73de0611999a.js", "audio-cs-469e15eb9fc2.js", "audio-cs-30b7d3676c42.js", "audio-fr-9007f75a12f8.js", "audio-fr-a40631b7dc60.js", "audio-fr-08f8b9a2c61a.js"];
const CORE = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "words-cs.txt", "words-fr.txt"];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // Âm thanh đã có thì giữ nguyên, không tải lại.
    for (const u of AUDIO) { if (!(await c.match(u))) await c.add(u).catch(() => {}); }
    // Các file khác luôn lấy bản mới; file nào không có trong repo thì bỏ qua.
    await Promise.all(CORE.map(u => fetch(u, {cache: "no-cache"}).then(r => r.ok && c.put(u, r)).catch(() => {})));
  })());
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keep = new Set(AUDIO.map(u => new URL(u, self.registration.scope).href));
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    // Dọn các file âm thanh cũ không còn dùng (khi tạo lại bộ âm thanh có mã mới).
    const c = await caches.open(CACHE);
    for (const req of await c.keys()) if (/\/audio-[a-z]{2}-[0-9a-f]+\.js$/.test(new URL(req.url).pathname) && !keep.has(req.url)) await c.delete(req);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Âm thanh: dùng bản đã lưu trước.
  if (/\/audio-[a-z]{2}-[0-9a-f]+\.js$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  // Mọi thứ khác: mạng trước (bỏ qua bộ nhớ đệm HTTP), lỗi mạng thì dùng bản đã lưu.
  e.respondWith(fetch(req, {cache: "no-cache"}).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(async () => (await caches.match(req, {ignoreSearch: true})) ||
    (req.mode === "navigate" ? (await caches.match("index.html")) || (await caches.match("./")) : Response.error())));
});
