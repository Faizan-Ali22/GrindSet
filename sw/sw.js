/*
 * GrindSet service worker: lets the app open with no connection.
 * Built by the `serviceWorker` plugin in vite.config.ts, which fills in the version and the file list.
 *
 * - Pages: network first (so you get the newest version when online), the saved copy when offline.
 * - The 3D coach's files (coach/, about 6 MB) don't hold up installing: the page asks for them once the app is up
 *   ("save-demos"), and they live in a cache of their own that new versions keep, so an update only fetches what changed.
 * - Built files have a hash in their name, so a saved copy never goes stale: cache first.
 * - Other sites are never touched here (GrindSet makes no network calls of its own).
 * - A new version waits until every GrindSet tab is closed, so an open tab never loses its files,
 *   unless the app asks it to take over now (the "Update" button), which reloads the page straight after.
 */
const VERSION = '__VERSION__'
const PRECACHE = __PRECACHE__
const COACH = __COACH__
const CACHE = `grindset-${VERSION}`
const DEMOS = 'grindset-coach'
const PAGE = new URL('index.html', self.registration.scope).href
const scoped = (file) => new URL(file, self.registration.scope).href

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)))
})

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') void self.skipWaiting()
  if (event.data === 'save-demos') event.waitUntil((saving ??= saveDemos().finally(() => (saving = null))))
})

let saving = null

/** Downloads the demos that aren't saved yet, three at a time, and drops the ones no longer used.
 *  Stops at the first failure (offline, storage full); the next time the app opens it goes on from there. */
async function saveDemos() {
  const cache = await caches.open(DEMOS)
  const wanted = COACH.map(scoped)
  const saved = new Set((await cache.keys()).map((r) => r.url))
  await Promise.all([...saved].filter((url) => !wanted.includes(url)).map((url) => cache.delete(url)))
  const missing = wanted.filter((url) => !saved.has(url))
  const next = async () => {
    for (let url = missing.shift(); url; url = missing.shift()) await cache.add(new Request(url, { priority: 'low' }))
  }
  await Promise.all([next(), next(), next()]).catch(() => (missing.length = 0))
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('grindset-') && k !== CACHE && k !== DEMOS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

const withTimeout = (promise, ms) => new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('timeout')), ms)
  promise.then((v) => (clearTimeout(t), resolve(v)), (e) => (clearTimeout(t), reject(e)))
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  if (req.mode === 'navigate') {
    event.respondWith(
      withTimeout(fetch(req), 4000)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            void caches.open(CACHE).then((cache) => cache.put(PAGE, copy))
          }
          return res
        })
        .catch(() => caches.match(PAGE).then((hit) => hit || fetch(req))),
    )
    return
  }

  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && url.pathname.startsWith(new URL(self.registration.scope).pathname)) {
            const copy = res.clone()
            const demo = url.href.startsWith(scoped('coach/'))
            void caches.open(demo ? DEMOS : CACHE).then((cache) => cache.put(req, copy))
          }
          return res
        }),
    ),
  )
})
