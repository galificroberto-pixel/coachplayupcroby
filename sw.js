const CACHE = 'coach-play-up-v9.39-f33ad1dc';
const FILES = [
    "./",
    "./icons/android-maskable-192.png",
    "./icons/android-maskable-512.png",
    "./icons/coach-play-up.ico",
    "./icons/iphone-1024.png",
    "./icons/iphone-120.png",
    "./icons/iphone-152.png",
    "./icons/iphone-167.png",
    "./icons/iphone-180.png",
    "./icons/pc-128.png",
    "./icons/pc-16.png",
    "./icons/pc-256.png",
    "./icons/pc-32.png",
    "./icons/pc-48.png",
    "./icons/pc-512.png",
    "./icons/pc-64.png",
    "./app.js",
    "./i18n.js",
    "./index.html",
    "./lib/fonts/BarlowCondensed-Bold.ttf",
    "./lib/fonts/BarlowCondensed-Medium.ttf",
    "./lib/fonts/BarlowCondensed-SemiBold.ttf",
    "./lib/fonts/BowlbyOneSC-Regular.ttf",
    "./lib/fonts/IBMPlexMono-Medium.ttf",
    "./lib/fonts/IBMPlexMono-Regular.ttf",
    "./lib/fonts/IBMPlexSans.ttf",
    "./lib/fonts/RussoOne-Regular.ttf",
    "./lib/fonts/fonts.css",
    "./lib/ocr/eng.traineddata.gz",
    "./lib/ocr/ocr-worker.js",
    "./lib/ocr/tesseract-core-lstm.wasm.js",
    "./lib/ocr/tesseract-core-simd-lstm.wasm.js",
    "./lib/pdfjs/pdf.js",
    "./lib/pdfjs/pdf.worker.js",
    "./lib/xlsx.full.min.js",
    "./manifest.webmanifest",
    "./pdf/jspdf.js",
    "./pose/movenet.js",
    "./pose/tf.js"
];
const FRESH = ['./', './index.html', './app.js', './i18n.js', './manifest.webmanifest'];
const HEAVY = FILES.filter(f => /^\.\/(lib\/ocr|lib\/pdfjs|lib\/xlsx|pose)\//.test(f)), CORE = FILES.filter(f => !HEAVY.includes(f));
const keepOld = (c, f) => caches.match(f, { ignoreSearch: true }).then(old => old ? c.put(f, old) : null).catch(() => null);
self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => Promise.all(HEAVY.map(f => keepOld(c, f)).concat(CORE.map(f => (FRESH.includes(f) ? Promise.resolve(null) : caches.match(f, { ignoreSearch: true }))
        .then(old => old ? c.put(f, old) : fetch(f, { cache: 'no-cache' }).then(res => { if (!res.ok)
        throw new Error(f + ' ' + res.status); return c.put(f, res); })))))).then(() => self.skipWaiting()));
});
self.addEventListener('message', e => {
    if (e.data !== 'heavy')
        return;
    e.waitUntil(caches.open(CACHE).then(c => Promise.all(HEAVY.map(f => c.match(f, { ignoreSearch: true }).then(h => h || caches.match(f, { ignoreSearch: true }).then(o => o ? c.put(f, o) : fetch(f).then(res => res.ok ? c.put(f, res) : null))).catch(() => null)))));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'cpu-condivisi' && k !== 'cpu-modelli').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
    const r = e.request;
    if (r.method === 'POST' && new URL(r.url).searchParams.get('condividi') === '1') {
        e.respondWith((async () => {
            try {
                const fd = await r.formData();
                const fs = [...fd.getAll('file'), ...[...fd.values()].filter(v => v && typeof v === 'object')].filter((v, i, a) => a.indexOf(v) === i).slice(0, 4);
                const c = await caches.open('cpu-condivisi');
                for (let i = 0; i < 5; i++)
                    await c.delete('./__condiviso' + (i ? i : ''));
                for (let i = 0; i < fs.length; i++) {
                    const f = fs[i];
                    await c.put('./__condiviso' + (i ? i : ''), new Response(f, { headers: { 'x-nome': encodeURIComponent(f.name || 'backup.json'), 'x-tipo': f.type || '', 'x-n': String(fs.length) } }));
                }
                await c.delete('./__testo');
                if (!fs.length) {
                    const tx = [fd.get('title'), fd.get('text'), fd.get('url')].filter(v => typeof v === 'string' && v.trim()).join(' ');
                    if (tx)
                        await c.put('./__testo', new Response(tx));
                }
            }
            catch (_a) { }
            return Response.redirect('./?condividi=1', 303);
        })());
        return;
    }
    if (r.method !== 'GET')
        return;
    const url = new URL(r.url);
    if (url.origin !== location.origin)
        return;
    if (url.pathname.startsWith('/.netlify/'))
        return;
    if (url.pathname.endsWith('.mp4'))
        return;
    if (url.pathname.endsWith('version.json')) {
        e.respondWith(fetch(r, { cache: 'no-store' }));
        return;
    }
    if (url.pathname.includes('/pose/thunder')) {
        e.respondWith(caches.open('cpu-modelli').then(c => c.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => { if (res.ok)
            c.put(r, res.clone()); return res; }))));
        return;
    }
    if (r.mode === 'navigate') {
        const home = url.pathname === '/' || url.pathname.endsWith('/index.html');
        if (!home) {
            e.respondWith(fetch(r).catch(() => caches.match('./index.html', { ignoreSearch: true })));
            return;
        }
        if (url.searchParams.has('v')) {
            e.respondWith(fetch(r).then(res => { if (res.ok) {
                const cp = res.clone();
                caches.open(CACHE).then(c => c.put('./index.html', cp)).catch(() => { });
            } return res; }).catch(() => caches.match('./index.html', { ignoreSearch: true })));
            return;
        }
        e.respondWith((async () => {
            const saved = await caches.match('./index.html', { ignoreSearch: true });
            if (saved)
                return saved;
            const res = await fetch(r);
            if (res.ok) {
                const cp = res.clone();
                caches.open(CACHE).then(c => c.put('./index.html', cp)).catch(() => { });
            }
            return res;
        })());
        return;
    }
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => { if (res.ok) {
        const cp = res.clone();
        caches.open(CACHE).then(c => c.put(r, cp));
    } return res; })));
});
