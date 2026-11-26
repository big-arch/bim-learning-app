/* Учебные операции и регистрация обычных уроков. Данные не зависят от DOM. */
(function () {
  "use strict";
  const labs = [];
  const byId = Object.create(null);
  const courses = window.BIM_CONTENT.courses;
  const owners = new Map(courses.flatMap(course => course.lessons.map(lesson => [lesson.id, lesson])));

  function operation(zone, prompt, answer, alternatives, why, details) {
    return Object.assign({ zone, prompt, answer, alternatives: alternatives ? alternatives.split("|") : [], why }, details);
  }

  function actions(zone) {
    return (prompt, answer, alternatives, why) => operation(zone, prompt, answer, alternatives, why);
  }

  function field(label, prompt, answer, alternatives, why) {
    return operation("field", prompt, answer, alternatives, why, { label });
  }

  function number(label, prompt, answer, unit, why) {
    return operation("number", prompt, String(answer), "", why, { label, unit });
  }

  function matchesNumber(input, expected) {
    const text = String(input).trim();
    if (!/^[+-]?(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,]\d+)?$/.test(text)) return false;
    return Number(text.replace(/\s/g,"").replace(",", ".")) === Number(expected);
  }

  function point(prompt, answer, place, other, otherPlace, why) {
    return operation("point", prompt, answer, other, why, { places: [place, otherPlace] });
  }

  function orderedOptions(answer, alternatives, seed) {
    const options = [answer, ...alternatives];
    let hash = 0;
    for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    const shift = hash % options.length;
    return options.slice(shift).concat(options.slice(0, shift));
  }

  function question(key, prompt, answer, alternatives, explain) {
    const options = orderedOptions(answer, alternatives, key + prompt);
    return { key, type: "single", q: prompt, options, answer: options.indexOf(answer), explain };
  }

  function courseLab(defaults) {
    return function register(details) {
      const lab = Object.assign({}, defaults, details);
      lab.id = "lab-" + details.id;
      const course = courses.find(c => c.id === lab.course);
      if (!course || byId[lab.id]) throw new Error("Некорректное задание " + lab.id);
      const source = window.BIM_LAB_SOURCES[lab.source];
      const questions = lab.steps.map((s, i) => {
        const key = "step-" + (i + 1);
        if (s.zone === "number") return { key, type: "input", numeric: true, q: s.prompt + " Ответ в " + s.unit + ".", answer: [s.answer], explain: s.why };
        return question(key, s.prompt, s.answer, s.alternatives, s.why);
      });
      questions.push(question("verify", "Какой результат подтверждает, что задача выполнена?", lab.result, [lab.nearMiss], lab.diagnosis));
      questions.push({ key: "transfer", type: "bool", q: lab.transfer[0], answer: lab.transfer[1], explain: lab.transfer[2] });
      questions.forEach(q => { q.context = lab.brief; });

      const lesson = {
        id: lab.id, title: lab.title, minutes: lab.steps.length + 2, level: "В тренажёре",
        goal: lab.brief, tags: [lab.product, ...lab.steps.filter(s => s.zone === "tool").map(s => s.answer)],
        source: { title: source.title, url: source.url, checked: "26.11.2026" },
        blocks: [
          { type: "lab", lab: lab.id },
          { type: "solution", title: "Разбор типичной ошибки", text: lab.nearMiss + " " + lab.diagnosis },
          { type: "solution", title: "Если исходные данные изменятся", text: lab.transfer[0] + " " + lab.transfer[2] }
        ], questions
      };
      course.lessons.push(lesson);
      labs.push(lab);
      byId[lab.id] = lab;
      for (const id of [].concat(lab.related || [])) {
        const original = owners.get(id);
        if (!original) throw new Error("Нет связанного урока " + id);
        let group = original.blocks.find(b => b.type === "labset");
        if (!group) {
          group = { type: "labset", ids: [] };
          original.blocks.splice(Math.min(2, original.blocks.length), 0, group);
        }
        group.ids.push(lab.id);
      }
    };
  }

  window.BIM_LABS = {
    labs, byId, courseLab, orderedOptions, matchesNumber, tab: actions("tab"), tool: actions("tool"),
    tree: actions("tree"), dialog: actions("dialog"), field, number, point
  };
})();
