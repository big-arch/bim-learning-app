#!/usr/bin/env node
// Проверка данных приложения перед выгрузкой.
// Запуск: node deploy/check-content.cjs
//
// Ловит то, что иначе всплывёт уже у пользователя: битые ссылки на схемы,
// вопросы без объяснения, неверные индексы ответов, видео и термины,
// указывающие на несуществующие уроки и курсы.

const path = require("path");
const fs = require("fs");

const root = path.join(__dirname, "..");
global.window = {};

const files = [
  "data/figures.js",
  "data/course-bim.js",
  "data/course-revit.js",
  "data/revit-video-notes.js",
  "data/course-navisworks.js",
  "data/course-autocad.js",
  "data/course-civil3d.js",
  "data/course-practice.js",
  "data/course-manager.js",
  "data/course-revit-server.js",
  "data/course-english.js",
  "data/course-software.js",
  "data/workshops.js",
  "data/lab-sources.js",
  "data/lab-kit.js",
  "data/labs-design.js",
  "data/labs-coordination.js",
  "data/labs-project.js",
  "data/labs-modeling.js",
  "data/labs-delivery.js",
  "data/labs-terrain.js",
  "data/labs-visual.js",
  "data/labs-drawings.js",
  "data/labs-team.js",
  "data/labs-server.js",
  "data/engineering-lessons.js",
  "data/opening-lesson.js",
  "data/campus-kit.js",
  "data/campus-measure.js",
  "data/campus-inspect.js",
  "data/editor-changes.js",
  "data/glossary.js",
  "data/videos.js",
  "data/news.js",
  "data/checklists.js",
  "data/warnings.js",
  "data/questions-extra.js",
  "data/cases.js",
  "data/paths.js"
];

// Все ли файлы данных подключены в index.html и закэшированы service worker'ом.
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");

const errors = [];
const version = JSON.parse(fs.readFileSync(path.join(root, "version.json"), "utf8")).version;
if (!html.includes('name="app-version" content="' + version + '"') ||
    !sw.includes('"bim-academy-' + version.split("-").pop() + '"')) {
  errors.push("Версии приложения, манифеста релиза и офлайн-кэша расходятся");
}
files.forEach((f) => {
  if (!fs.existsSync(path.join(root, f))) return errors.push("нет файла " + f);
  require(path.join(root, f));
  if (!html.includes(f)) errors.push(f + " не подключён в index.html");
  if (!sw.includes("./" + f)) errors.push(f + " не добавлен в APP_SHELL в sw.js");
});

const C = global.window.BIM_CONTENT;
const EXTRA_Q = global.window.BIM_EXTRA_QUESTIONS || {};
const lessonIdSet = new Set();
C.courses.forEach((c) => c.lessons.forEach((l) => lessonIdSet.add(l.id)));
Object.keys(EXTRA_Q).forEach((k) => {
  if (!lessonIdSet.has(k)) errors.push("дополнительные вопросы: нет урока " + k);
});
C.courses.forEach((c) =>
  c.lessons.forEach((l) => {
    if (EXTRA_Q[l.id]) l.questions = (l.questions || []).concat(EXTRA_Q[l.id]);
  })
);
const F = global.window.BIM_FIGURES || {};
const figures = new Set(Object.keys(F));
const courseIds = new Set(C.courses.map((c) => c.id));
const lessonIds = new Set();

C.courses.forEach((course) => {
  if (C.courses.filter(c => c.id === course.id).length !== 1) errors.push("повтор курса " + course.id);
  if (!course.title || !course.icon) errors.push("курс " + course.id + ": нет title или icon");
  course.lessons.forEach((lesson) => {
    const tag = lesson.id;
    if (lessonIds.has(tag)) errors.push("дублируется id урока: " + tag);
    lessonIds.add(tag);
    if (!lesson.title) errors.push(tag + ": нет заголовка");
    if (!lesson.goal) errors.push(tag + ": нет цели урока");
    if (lesson.questions.length < 6) errors.push(tag + ": вопросов меньше шести (" + lesson.questions.length + ")");

    (lesson.blocks || []).forEach((b) => {
      if (b.type === "workshop" && (!fs.existsSync(path.join(root,"assets",course.id+".svg")) || b.course !== course.id)) errors.push(tag + ": нет иллюстрации мастерской");
      if (b.type === "figure" && !figures.has(b.figure)) {
        errors.push(tag + ": ссылка на несуществующую схему " + b.figure);
      }
      if (b.type === "table" && b.rows) {
        b.rows.forEach((r, i) => {
          if (b.head && r.length !== b.head.length) {
            errors.push(tag + ": в таблице строка " + i + " не совпадает с заголовком по числу столбцов");
          }
        });
      }
    });

    (lesson.questions || []).forEach((q, i) => {
      const qt = tag + " вопрос " + (i + 1);
      if (q.key && lesson.questions.filter(item => item.key === q.key).length !== 1) errors.push(qt + ": повтор ключа");
      if (!q.q) errors.push(qt + ": нет текста");
      if (!q.explain) errors.push(qt + ": нет объяснения");
      if (!["single", "multi", "bool", "input"].includes(q.type)) {
        errors.push(qt + ": неизвестный тип " + q.type);
        return;
      }
      if (q.type === "single") {
        if (!Array.isArray(q.options) || q.options.length < 2) errors.push(qt + ": нужно минимум два варианта");
        else if (typeof q.answer !== "number" || q.answer < 0 || q.answer >= q.options.length) {
          errors.push(qt + ": индекс ответа вне списка вариантов");
        }
      }
      if (q.type === "multi") {
        if (!Array.isArray(q.answer) || !q.answer.length) errors.push(qt + ": пустой список верных ответов");
        else if (q.answer.some((a) => a < 0 || a >= (q.options || []).length)) {
          errors.push(qt + ": индекс ответа вне списка вариантов");
        }
      }
      if (q.type === "bool" && typeof q.answer !== "boolean") errors.push(qt + ": ответ должен быть true или false");
      if (q.type === "input" && (!Array.isArray(q.answer) || !q.answer.length)) {
        errors.push(qt + ": нужен список допустимых ответов");
      }
    });
  });
});

C.videos.forEach((v) => {
  if (!courseIds.has(v.course)) errors.push("видео " + v.id + ": нет курса " + v.course);
  if (v.lesson && !lessonIds.has(v.lesson)) errors.push("видео " + v.id + ": нет урока " + v.lesson);
  if (!v.query) errors.push("видео " + v.id + ": нет поискового запроса");
});

const videoSeries = C.revitVideoSeries;
const videoIds = new Set();
const chapters = new Set();
const revitLessons = new Set(C.courses.find(c => c.id === "revit").lessons.map(l => l.id));
for (const note of videoSeries.notes) {
  if (!/^[\w-]{11}$/.test(note.videoId) || videoIds.has(note.videoId)) errors.push("Некорректный или повторный ID ролика " + note.videoId);
  if (!note.chapter || chapters.has(note.chapter)) errors.push("Повтор номера разбора " + note.chapter);
  if (!revitLessons.has(note.lesson)) errors.push("У конспекта нет урока Revit: " + note.lesson);
  if (!note.title || !note.intro || !note.task || !note.check || !note.moment ||
      !Array.isArray(note.steps) || !note.steps.length || note.steps.some(step => !step.trim())) errors.push("Неполный разбор " + note.videoId);
  if (!Number.isInteger(note.duration) || !Number.isInteger(note.seconds) || note.seconds < 0 || note.seconds >= note.duration) errors.push("Неверный таймкод " + note.videoId);
  videoIds.add(note.videoId);
  chapters.add(note.chapter);
}

const terms = C.glossary.map((g) => g.term.toLowerCase());
C.glossary.forEach((g) => {
  if (!courseIds.has(g.course)) errors.push('термин "' + g.term + '": нет курса ' + g.course);
  if (!g.text) errors.push('термин "' + g.term + '": нет определения');
});

const orphanTerms = new Set();
C.courses.forEach((c) =>
  c.lessons.forEach((l) =>
    (l.terms || []).forEach((t) => {
      const lower = t.toLowerCase();
      if (!terms.some((g) => g.includes(lower) || lower.includes(g))) orphanTerms.add(t);
    })
  )
);

const news = C.news || { sources: [], timeline: [] };
const seenSources = new Set();
news.sources.forEach((s) => {
  if (seenSources.has(s.id)) errors.push("источник новостей: дублируется id " + s.id);
  seenSources.add(s.id);
  if (!s.title || !s.url) errors.push("источник " + s.id + ": нет названия или ссылки");
  if (!/^https?:\/\//.test(s.url || "")) errors.push("источник " + s.id + ": ссылка должна начинаться с http");
  if (s.feed && !/^https?:\/\//.test(s.feed)) errors.push("источник " + s.id + ": некорректная ссылка на ленту");
  if (!["ru", "world"].includes(s.region)) errors.push("источник " + s.id + ": region должен быть ru или world");
});
news.timeline.forEach((t, i) => {
  if (!t.year || !t.title || !t.text) errors.push("хронология, запись " + (i + 1) + ": нет года, заголовка или текста");
  if (!["ru", "world"].includes(t.region)) errors.push("хронология, запись " + (i + 1) + ": region должен быть ru или world");
});

const checklists = C.checklists || [];
const seenItems = new Set();
checklists.forEach((c) => {
  if (!c.id || !c.title || !c.intro) errors.push("чек-лист " + (c.id || "?") + ": нет id, названия или описания");
  if (!c.groups || !c.groups.length) errors.push("чек-лист " + c.id + ": нет групп пунктов");
  (c.groups || []).forEach((g) => {
    if (!g.title) errors.push("чек-лист " + c.id + ": группа без заголовка");
    (g.items || []).forEach((i) => {
      if (!i.id || !i.text) errors.push("чек-лист " + c.id + ": пункт без id или текста");
      if (seenItems.has(i.id)) errors.push("чек-лист: дублируется id пункта " + i.id + " — отметки пользователей перепутаются");
      seenItems.add(i.id);
    });
  });
});

const warnings = C.warnings || [];
const seenWarn = new Set();
warnings.forEach((w) => {
  if (seenWarn.has(w.id)) errors.push("предупреждение: дублируется id " + w.id);
  seenWarn.add(w.id);
  if (!w.en || !w.ru || !w.why) errors.push("предупреждение " + w.id + ": нет текста, описания или последствий");
  if (!Array.isArray(w.fix) || !w.fix.length) errors.push("предупреждение " + w.id + ": нет шагов исправления");
  if (!["warn", "error"].includes(w.kind)) errors.push("предупреждение " + w.id + ": kind должен быть warn или error");
  if (w.lesson && !lessonIds.has(w.lesson)) errors.push("предупреждение " + w.id + ": ссылка на несуществующий урок " + w.lesson);
});

// Словарь английского: питает игры, поэтому пустых и повторяющихся слов быть не должно.
const vocab = C.vocab || [];
const seenEn = new Set();
vocab.forEach((v, i) => {
  if (!v.en || !v.ru) errors.push("словарь, запись " + (i + 1) + ": нет английского слова или перевода");
  const k = String(v.en || "").toLowerCase();
  if (seenEn.has(k)) errors.push("словарь: повторяется слово " + v.en);
  seenEn.add(k);
});

// Тренажёры, траектории, кейсы: ссылки должны вести на существующие уроки и тренажёры.
if (!fs.existsSync(path.join(root, "sims.js"))) errors.push("нет файла sims.js");
else {
  if (!html.includes("sims.js")) errors.push("sims.js не подключён в index.html");
  if (!sw.includes("./sims.js")) errors.push("sims.js не добавлен в APP_SHELL в sw.js");
  require(path.join(root, "sims.js"));
}
const SIMS = global.window.BIM_SIMS || {};
Object.keys(SIMS).forEach((k) => {
  if (!lessonIds.has(SIMS[k].lesson)) errors.push("тренажёр " + k + ": нет урока " + SIMS[k].lesson);
});
C.courses.forEach((c) =>
  c.lessons.forEach((l) =>
    (l.blocks || []).forEach((b) => {
      if (b.type === "sim" && !SIMS[b.sim]) errors.push(l.id + ": ссылка на несуществующий тренажёр " + b.sim);
    })
  )
);
(C.paths || []).forEach((p) => {
  if (!p.id || !p.title || !p.lessons || !p.lessons.length) errors.push("траектория " + (p.id || "?") + ": нет id, названия или уроков");
  (p.lessons || []).forEach((id) => {
    if (!lessonIds.has(id)) errors.push("траектория " + p.id + ": нет урока " + id);
  });
});
(C.cases || []).forEach((cs) => {
  if (!lessonIds.has(cs.lesson)) errors.push("кейс " + cs.id + ": нет урока " + cs.lesson);
  (cs.steps || []).forEach((st, i) => {
    if (!st.options || st.options.length < 2) errors.push("кейс " + cs.id + ", шаг " + (i + 1) + ": мало вариантов");
    if (!(st.options || []).some((o) => o.score === 2)) errors.push("кейс " + cs.id + ", шаг " + (i + 1) + ": нет лучшего решения");
    (st.options || []).forEach((o) => {
      if (!o.why) errors.push("кейс " + cs.id + ", шаг " + (i + 1) + ": вариант без разбора");
    });
  });
});

// Обложки курсов и сцена главной: файл подключён и рисует каждую обложку.
if (!fs.existsSync(path.join(root, "covers.js"))) errors.push("нет файла covers.js");
else {
  if (!html.includes("covers.js")) errors.push("covers.js не подключён в index.html");
  if (!sw.includes("./covers.js")) errors.push("covers.js не добавлен в APP_SHELL в sw.js");
  require(path.join(root, "covers.js"));
  const COV = global.window.BIM_COVERS;
  if (!COV) errors.push("covers.js: нет window.BIM_COVERS");
  else {
    C.courses.forEach((c) => {
      try {
        if (!/<svg/.test(COV.cover(c))) errors.push("обложка " + c.id + ": пустая");
      } catch (e) {
        errors.push("обложка " + c.id + ": " + e.message);
      }
    });
    if (!/<svg/.test(COV.scene()) || !/<svg/.test(COV.desk())) errors.push("covers.js: сцена главной не рисуется");
  }
}

// Компаньоны: оба стиля должны рисовать каждого героя во всех состояниях.
["heroes.js", "heroes-pixel.js", "heroes.css", "stage.js", "stage.css", "studio-office.css", "office-model.css"].forEach((f) => {
  if (!fs.existsSync(path.join(root, f))) return errors.push("нет файла " + f);
  if (!html.includes(f)) errors.push(f + " не подключён в index.html");
  if (!sw.includes("./" + f)) errors.push(f + " не добавлен в APP_SHELL в sw.js");
});
// Интерактивный корпус загружается при прокрутке до бюро и работает без сети.
const stageCode = fs.readFileSync(path.join(root, "stage.js"), "utf8");
const modelCode = fs.readFileSync(path.join(root, "office-model.js"), "utf8");
for (const file of ["office-model.js", "office-bot.js", "vendor/three-r187.min.js"]) {
  if (!(stageCode + modelCode).includes("./" + file) || !sw.includes("./" + file) || !fs.existsSync(path.join(root, file))) {
    errors.push("не подключён модуль 3D-бюро " + file);
  }
}
if (!fs.existsSync(path.join(root, "vendor/three-LICENSE"))) errors.push("нет лицензии Three.js");
for (const id of ["eng-revit-monitor", "lab-revit-floor", "duct-opening", "lab-revit-roof"]) {
  if (!lessonIds.has(id) || !modelCode.includes('"' + id + '"')) errors.push("нет урока для уровня 3D-модели " + id);
}

require(path.join(root, "heroes.js"));
require(path.join(root, "heroes-pixel.js"));
const HR = global.window.BIM_HEROES;
const HPX = global.window.BIM_HEROES_PX;
if (HR && HPX) {
  const svgIds = new Set();
  HR.chars.forEach((c) => {
    if (!c.phrases || c.phrases.length < 3) errors.push("компаньон " + c.id + ": мало фраз");
    HR.states.forEach((st) => {
      [0, 6].forEach((lvl) => {
        try {
          const svg = HR.svg(c.id, st.id, lvl);
          const parts = new Set([...svg.matchAll(/class="([^"]+)"/g)].flatMap(m => m[1].split(" ")));
          for (const part of ["hero-svg", "st-" + st.id, "eye-lid", "voice", "limb-l", "limb-r", "step-l", "step-r", "posture"]) {
            if (!parts.has(part)) errors.push(c.id + "/" + st.id + ": нет подвижной части " + part);
          }
          const ids = new Set([...svg.matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
          for (const id of ids) {
            if (svgIds.has(id)) errors.push("повтор идентификатора в SVG " + id);
            svgIds.add(id);
          }
          for (const [,ref] of svg.matchAll(/url\(#([^)]+)\)/g)) {
            if (!ids.has(ref)) errors.push(c.id + ": не найден градиент " + ref);
          }
          if (!/<rect/.test(HPX.svg(c.id, st.id, lvl))) errors.push("компаньон " + c.id + "/" + st.id + ": пустой пиксель-арт");
        } catch (e) {
          errors.push("компаньон " + c.id + "/" + st.id + ": " + e.message);
        }
      });
    });
  });
} else errors.push("компаньоны не загрузились");

const lessons = C.courses.reduce((a, c) => a + c.lessons.length, 0);
const questions = C.courses.reduce((a, c) => a + c.lessons.reduce((b, l) => b + l.questions.length, 0), 0);

const { labs, byId: labsById } = global.window.BIM_LABS;
const labZones = new Set(["tab", "tool", "tree", "dialog", "field", "number", "point"]);
const editor = fs.readFileSync(path.join(root, "editor.html"), "utf8");
for (const file of files.filter(f => f.startsWith("data/lab") || f.startsWith("data/campus-") || f.endsWith("-lessons.js") || f.endsWith("-lesson.js"))) {
  if (!editor.includes(file)) errors.push("редактор не загружает " + file);
}
const academyStyle = fs.readFileSync(path.join(root, "academy.css"), "utf8");
const appCode = fs.readFileSync(path.join(root, "app.js"), "utf8");
const previews = fs.readFileSync(path.join(root, "engineering-preview.js"), "utf8");
const previewIds = new Set();
for (const file of ["assets/campus-north.webp", "assets/bim-cutaway.webp", "assets/program-models.webp", "assets/field-models.webp", "assets/inter-cyrillic.woff2", "assets/inter-latin.woff2"]) {
  if (!sw.includes("./" + file) || !fs.existsSync(path.join(root, file)) || !(appCode + academyStyle).includes(file)) {
    errors.push("не подключён ресурс главной " + file);
  }
}
for (const id of ["duct-opening", "lab-revit-roof", "lab-revit-floor"]) {
  if (!lessonIds.has(id)) errors.push("нет задания для точки на разрезе " + id);
}
for (const file of ["cabinet.css", "campus.css", "campus.js", "lab-ui.js", "lab-scenes.js", "labs.css", "clearance.js", "clearance.css", "academy.css", "engineering-preview.js", "engineering-preview.css"]) {
  if (!html.includes(file) || !sw.includes("./" + file) || !fs.existsSync(path.join(root,file))) {
    errors.push("нет рабочего или офлайн-подключения " + file);
  }
}
for (const course of C.courses) {
  for (const lesson of course.lessons) {
    if (lesson.id === "duct-opening" && !lesson.blocks?.some(b => b.type === "clearance")) errors.push("в уроке нет тренажёра проёма");
    for (const block of lesson.blocks || []) {
      if (block.type === "preview") {
        if (!previews.includes('"' + lesson.id + '":')) errors.push(lesson.id + ": нет интерактивной схемы");
        previewIds.add(lesson.id);
      }
      if (block.type === "lab" && !labsById[block.lab]) errors.push(lesson.id + ": отсутствует рабочее место");
      if (block.type === "labset" && (!block.ids.length || block.ids.some(id => !labsById[id]))) errors.push(lesson.id + ": недоступная практика");
    }
  }
}
for (const lab of labs) {
  if (!lessonIds.has(lab.id) || !lab.brief || !lab.diagnosis || !lab.result) errors.push(lab.id + ": нет урока или разбора");
  if (!/^https:\/\//.test(global.window.BIM_LAB_SOURCES[lab.source]?.url || "")) errors.push(lab.id + ": нет ссылки на материал разработчика");
  for (const [i, step] of lab.steps.entries()) {
    const fail = message => errors.push(lab.id + ", шаг " + (i+1) + ": " + message);
    if (!labZones.has(step.zone) || !step.prompt || !step.why) fail("нет действия или объяснения");
    const options = [step.answer, ...step.alternatives];
    if (step.zone === "number") {
      if (!step.unit || !global.window.BIM_LABS.matchesNumber(step.answer,step.answer)) fail("нет числового ответа с единицей");
    } else if (options.length < 2 || options.some(s => !s) || new Set(options).size !== options.length) fail("выбор неоднозначен");
    if (step.zone === "point" && (step.places.length !== options.length || step.places.some(pos =>
      pos.length !== 2 || pos.some(v => !Number.isFinite(v) || v <= 0 || v >= 100)))) fail("мишень вне чертежа");
  }
}

console.log(
  "Курсов: " + C.courses.length +
  " | уроков: " + lessons +
  " | вопросов: " + questions +
  " | терминов: " + C.glossary.length +
  " | видео: " + C.videos.length +
  " | конспектов по видео: " + videoIds.size +
  " | схем: " + figures.size +
  " | источников новостей: " + news.sources.length +
  " | пунктов чек-листов: " + seenItems.size +
  " | предупреждений: " + warnings.length +
  " | слов в словаре: " + vocab.length +
  " | компаньонов: " + (HR ? HR.chars.length : 0) +
  " | тренажёров: " + Object.keys(SIMS).length +
  " | интерактивных схем: " + previewIds.size +
  " | практикумов в интерфейсе: " + labs.length +
  " | действий в практикумах: " + labs.reduce((n, l) => n + l.steps.length, 0) +
  " | задач кампуса: " + C.courses.reduce((n,c) => n + c.lessons.filter(l=>l.campus).length, 0) +
  " | траекторий: " + (C.paths || []).length +
  " | кейсов: " + (C.cases || []).length
);

if (orphanTerms.size) {
  console.log("Предупреждение — термины уроков без статьи в глоссарии: " + [...orphanTerms].join(", "));
}

if (errors.length) {
  console.error("\nОшибки (" + errors.length + "):");
  errors.forEach((e) => console.error("  - " + e));
  process.exit(1);
}

console.log("Проверка пройдена.");
