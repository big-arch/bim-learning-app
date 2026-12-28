const CACHE_NAME = "bim-academy-v34";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./academy.css",
  "./clearance.css",
  "./clearance.js",
  "./engineering-preview.js",
  "./engineering-preview.css",
  "./assets/field-models.webp",
  "./assets/inter-cyrillic.woff2",
  "./assets/inter-latin.woff2",
  "./assets/bim-cutaway.webp",
  "./assets/campus-north.webp",
  "./campus.js",
  "./campus.css",
  "./cabinet.css",
  "./assets/program-models.webp",
  "./app.js",
  "./learning.js",
  "./assets/autocad.svg",
  "./assets/bim.svg",
  "./assets/workshop-banner.jpg",
  "./assets/civil3d.svg",
  "./assets/english.svg",
  "./assets/manager.svg",
  "./assets/navisworks.svg",
  "./assets/practice.svg",
  "./assets/revit.svg",
  "./assets/revitserver.svg",
  "./assets/software.svg",

  "./data/campus-kit.js",
  "./data/campus-measure.js",
  "./data/campus-inspect.js",
  "./data/editor-changes.js",
  "./icons/training-sheet.svg",
  "./icons/training-schedule.svg",
  "./heroes.js",
  "./heroes-pixel.js",
  "./heroes.css",
  "./stage.js",
  "./office-model.css",
  "./office-model.js",
  "./office-bot.js",
  "./vendor/three-r187.min.js",
  "./stage.css",
  "./studio-office.css",
  "./sims.js",
  "./labs.css",
  "./lab-ui.js",
  "./lab-scenes.js",
  "./data/lab-sources.js",
  "./data/lab-kit.js",
  "./data/labs-design.js",
  "./data/labs-coordination.js",
  "./data/labs-project.js",
  "./data/labs-modeling.js",
  "./data/labs-delivery.js",
  "./data/labs-terrain.js",
  "./data/labs-visual.js",
  "./data/labs-drawings.js",
  "./data/labs-team.js",
  "./data/labs-server.js",
  "./data/engineering-lessons.js",
  "./data/opening-lesson.js",
  "./covers.js",
  "./vendor/supabase.js",
  "./data/cases.js",
  "./data/paths.js",
  "./manifest.webmanifest",
  "./version.json",
  "./data/figures.js",
  "./data/course-bim.js",
  "./data/course-revit.js",
  "./data/revit-video-notes.js",
  "./data/course-navisworks.js",
  "./data/course-autocad.js",
  "./data/course-civil3d.js",
  "./data/course-practice.js",
  "./data/course-manager.js",
  "./data/course-revit-server.js",
  "./data/course-english.js",
  "./data/course-software.js",
  "./data/workshops.js",
  "./data/glossary.js",
  "./data/videos.js",
  "./data/news.js",
  "./data/checklists.js",
  "./data/warnings.js",
  "./data/questions-extra.js",
  "./icons/bim-icon.svg",
  "./icons/bim-icon-180.png",
  "./icons/bim-icon-192.png",
  "./icons/bim-icon-512.png"
];

const shellUrls = new Set(APP_SHELL.map(path => new URL(path, self.registration.scope).href));
const homeUrl = new URL("index.html", self.registration.scope).href;

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL.map(url => new Request(url, {cache:"reload"})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("bim-academy-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

// Сеть в приоритете, кэш — как резерв: приложение обновляется сразу,
// но продолжает работать без интернета.
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  url.hash = "";
  if (!shellUrls.has(url.href)) return;
  const key = url.href === self.registration.scope ? homeUrl : url.href;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    let response;
    try { response = await fetch(event.request); } catch { /* нет соединения */ }
    if (response && response.ok) {
      try { await cache.put(key, response.clone()); } catch { /* ответ доступен при переполненном кэше */ }
      return response;
    }
    return await cache.match(key) || response || Response.error();
  })());
});
