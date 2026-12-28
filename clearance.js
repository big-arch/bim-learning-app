// Учебное сечение. Все размеры в мм, X направлен вправо, Y вверх от центра проёма.
(function () {
  "use strict";

  const tasks = [
    {
      title: "Сместите воздуховод",
      brief: "Проём 700 × 400 мм уже согласован. Перетащите канал в сечении или сдвиньте его оси ползунками.",
      duct: [600, 300], insulation: 0, gap: 50,
      alignment: {x: 0, y: 0},
      initial: {width: 700, height: 400, x: -40, y: 20},
      fields: ["x", "y"],
      solution: "По каждой оси остаётся 100 мм свободного места. Если совместить центры, на каждую сторону придётся по 50 мм."
    },
    {
      title: "Подберите минимальный проём",
      brief: "Ось трассы закреплена на 30 мм правее и на 20 мм ниже центра. Найдите наименьшие ширину и высоту проёма без переноса его центра.",
      duct: [500, 300], insulation: 0, gap: 40,
      initial: {width: 580, height: 380, x: 30, y: -20},
      fields: ["width", "height"],
      solution: "Справа нужен запас на сдвиг 30 мм, снизу — на 20 мм. Ширина равна 500 + 2 × (40 + 30) = 640 мм, высота — 300 + 2 × (40 + 20) = 420 мм."
    },
    {
      title: "Учтите изоляцию и отметку",
      brief: "Изоляция добавляет по 30 мм с каждой стороны. Совместите вертикальные оси и поднимите центр воздуховода на 20 мм. Подберите минимальный проём.",
      duct: [600, 300], insulation: 30, gap: 50,
      alignment: {x: 0, y: 20},
      initial: {width: 740, height: 440, x: -40, y: 0},
      fields: ["width", "height", "x", "y"],
      solution: "С изоляцией габарит равен 660 × 360 мм. При X = 0 ширина проёма равна 660 + 2 × 50 = 760 мм. При Y = +20 высота равна 360 + 2 × (50 + 20) = 500 мм."
    }
  ];
  const controls = {
    width: {label: "Ширина проёма", min: 520, max: 880, step: 20},
    height: {label: "Высота проёма", min: 320, max: 560, step: 20},
    x: {label: "По X → вправо", min: -100, max: 100, step: 10},
    y: {label: "По Y ↑ вверх", min: -100, max: 100, step: 10}
  };
  const labels = ["Слева", "Справа", "Сверху", "Снизу"];
  const cacheKey = "bim-clearance.v1";
  let mountId = 0;

  function measure(task, model) {
    const width = task.duct[0] + 2 * task.insulation;
    const height = task.duct[1] + 2 * task.insulation;
    const halfX = (model.width - width) / 2;
    const halfY = (model.height - height) / 2;
    return {
      width, height,
      gaps: [halfX + model.x, halfX - model.x, halfY - model.y, halfY + model.y]
    };
  }

  function answer(task) {
    const {width, height} = measure(task, task.initial);
    const {x, y} = task.alignment || task.initial;
    return {
      width: width + 2 * (task.gap + Math.abs(x)),
      height: height + 2 * (task.gap + Math.abs(y)),
      x, y
    };
  }

  function problem(task, model) {
    const {gaps} = measure(task, model);
    const min = Math.min(...gaps);
    if (min < task.gap) {
      const side = labels[gaps.indexOf(min)];
      const detail = min < 0 ? "пересечение на " + -min + " мм" : "зазор " + min + " мм";
      return side + " " + detail + ". До требуемого зазора не хватает " + (task.gap - min) + " мм.";
    }
    const goal = answer(task);
    if (model.x !== goal.x || model.y !== goal.y) return "Зазоры выдержаны. Проверьте привязку осей по условию задания.";
    if (model.width > goal.width) return "Зазоры выдержаны, но ширину ещё можно уменьшить. Сравните зазоры по бокам.";
    if (model.height > goal.height) return "Зазоры выдержаны, но высоту ещё можно уменьшить. Проверьте верх и низ.";
    return "";
  }

  function signed(value) {
    return value > 0 ? "+" + value : String(value);
  }

  function section(task, model, previous, hatch) {
    const {width, height, gaps} = measure(task, model);
    const w = model.width / 2;
    const h = model.height / 2;
    const x = model.x;
    const y = -model.y;
    const edges = [x - width / 2, x + width / 2, y - height / 2, y + height / 2];
    const origins = [-w, w, -h, h];
    const stops = [-478, 478, -306, 306];
    const sides = gaps.map((gap, i) => {
      const horizontal = i < 2;
      const point = pos => horizontal ? pos + " " + y : x + " " + pos;
      const tick = pos => "M" + point(pos) + "m-8 8l16 -16";
      const place = horizontal ? 'x="' + (i === 0 ? -514 : 514) + '" y="' + y + '"' :
        'x="' + x + '" y="' + (i === 2 ? -334 : 334) + '"';
      return '<g class="cl-dimension ' + (gap < task.gap ? "cl-short" : "") + '">' +
        '<path d="M' + point(stops[i]) + 'L' + point(edges[i]) + tick(edges[i]) + tick(origins[i]) + '"/>' +
        '<text ' + place + '>' + gap + '</text></g>';
    }).join("");
    const ghost = previous ? `
      <g class="cl-ghost">
        <rect x="${-previous.width / 2}" y="${-previous.height / 2}" width="${previous.width}" height="${previous.height}"/>
        <rect x="${previous.x - width / 2}" y="${-previous.y - height / 2}" width="${width}" height="${height}"/>
      </g>` : "";
    const [dw, dh] = task.duct;
    const wrap = task.insulation ? `<rect class="cl-insulation" x="${-width/2}" y="${-height/2}" width="${width}" height="${height}"/>` : "";
    return `
      <rect x="-465" y="-294" width="930" height="588" fill="url(#${hatch})"/>
      <rect class="cl-opening" x="${-w}" y="${-h}" width="${model.width}" height="${model.height}"/>
      <rect class="cl-limit" x="${task.gap-w}" y="${task.gap-h}" width="${model.width-2*task.gap}" height="${model.height-2*task.gap}"/>
      <path class="cl-axes" d="M-468 0H468 M0 -300V300"/>
      <g transform="translate(${x} ${y})" data-cl-duct>
        ${wrap}
        <rect class="cl-duct" x="${-dw/2}" y="${-dh/2}" width="${dw}" height="${dh}"/>
        <path class="cl-cross" d="M${-dw/2} ${-dh/2}L${dw/2} ${dh/2} M${-dw/2} ${dh/2}L${dw/2} ${-dh/2}"/>
        <rect class="cl-plate" x="-137" y="-35" width="274" height="70" rx="8"/>
        <text class="cl-size" x="0" y="0">${dw} × ${dh}</text>
      </g>
      ${ghost}${sides}`;
  }

  function restore(resetAt) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(cacheKey));
      const task = tasks[saved?.index];
      if (task && (saved.resetAt || 0) === resetAt && Number.isInteger(saved.index) && task.fields.every(key => {
        const n = saved.model[key];
        const {min, max, step} = controls[key];
        return Number.isInteger(n) && n >= min && n <= max && (n - min) % step === 0;
      })) {
        const model = {...task.initial};
        for (const key of task.fields) model[key] = saved.model[key];
        return {index: saved.index, model};
      }
    } catch { /* Хранилище может быть недоступно в приватном режиме. */ }
    return {index: 0, model: {...tasks[0].initial}};
  }

  function mount(root, onComplete, resetAt = 0) {
    let {index, model} = restore(resetAt);
    let task = tasks[index];
    let preview = false;
    let passed = false;
    let drag = null;
    const hatch = "cl-hatch-" + ++mountId;
    const widget = document.createElement("section");
    widget.className = "cl-lab";
    widget.setAttribute("aria-label", "Согласование отверстия под воздуховод");
    root.replaceChildren(widget);
    const get = selector => widget.querySelector(selector);

    function save() {
      try { sessionStorage.setItem(cacheKey, JSON.stringify({index, model, resetAt})); } catch {}
    }

    function update() {
      const current = preview ? answer(task) : model;
      const {gaps} = measure(task, current);
      const adjustable = !preview && !passed;
      widget.dataset.draggable = String(adjustable && task.fields.includes("x"));
      get(".cl-layer").innerHTML = section(task, current, preview ? model : null, hatch);
      get(".cl-svg").setAttribute("aria-label", "Сечение в миллиметрах. " + labels.map((label, i) => label + " " + gaps[i]).join(", "));
      get(".cl-opening-size").textContent = "Проём " + current.width + " × " + current.height + " мм";
      widget.querySelectorAll(".cl-gap").forEach((cell, i) => {
        const short = gaps[i] < task.gap;
        cell.classList.toggle("cl-short", short);
        cell.querySelector("strong").textContent = gaps[i] + " мм";
        cell.querySelector("small").textContent = gaps[i] < 0 ? "Пересечение" : short ? "Мало" : "В норме";
      });
      for (const input of widget.querySelectorAll("[data-clear-field]")) {
        const key = input.dataset.clearField;
        const value = key === "x" || key === "y" ? signed(current[key]) : current[key];
        input.disabled = !adjustable;
        input.value = current[key];
        input.setAttribute("aria-valuetext", value + " мм");
        input.parentElement.querySelector("output").textContent = value + " мм";
      }
      const last = index === tasks.length - 1;
      get(".cl-preview").hidden = passed;
      get(".cl-preview").textContent = preview ? "Мой вариант" : "Показать решение";
      get(".cl-preview").setAttribute("aria-pressed", String(preview));
      get(".cl-submit").disabled = preview;
      get(".cl-submit").textContent = passed ? (last ? "Пройти заново" : "Следующее задание") : "Проверить";
      get(".cl-feedback").classList.remove("cl-short");
      let message = "";
      if (preview) message = "Оранжевый пунктир показывает ваш вариант. " + task.solution;
      if (passed) message = (last ? "Готово! Выполнены все три задания. " : "Верно. ") + task.solution;
      get(".cl-feedback").textContent = message;
    }

    function render() {
      const fields = task.fields.map(key => {
        const {min, max, step, label} = controls[key];
        return `<label>${label}<output aria-hidden="true"></output>
          <input type="range" data-clear-field="${key}" min="${min}" max="${max}" step="${step}" aria-label="${label}"></label>`;
      }).join("");
      widget.innerHTML = `
        <header class="cl-heading">
          <span>Задание ${index + 1} из ${tasks.length}</span>
          <h3 tabindex="-1">${task.title}</h3>
          <p>${task.brief} Требуемый зазор со всех сторон — не менее ${task.gap} мм.</p>
        </header>
        <div class="cl-work">
          <div class="cl-board">
            <div class="cl-caption"><span>Сечение А–А</span><b class="cl-opening-size"></b></div>
            <svg class="cl-svg" role="img" viewBox="-590 -372 1180 744">
              <defs><pattern id="${hatch}" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M0 24L24 0" class="cl-hatch"/>
              </pattern></defs>
              <g class="cl-layer"></g>
            </svg>
            <div class="cl-gaps">${labels.map(label => '<div class="cl-gap"><span>' + label + '</span><strong></strong><small></small></div>').join("")}</div>
          </div>
          <div class="cl-controls">${fields}</div>
        </div>
        <div class="cl-feedback" role="status" aria-live="polite"></div>
        <div class="cl-actions">
          <button type="button" class="cl-submit">Проверить</button>
          <button type="button" class="cl-preview">Показать решение</button>
          <button type="button" class="cl-reset">Сбросить</button>
        </div>`;
      update();
    }

    widget.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button || button.disabled) return;
      if (button.matches(".cl-preview")) {
        preview = !preview;
      } else if (button.matches(".cl-reset")) {
        preview = passed = false;
        model = {...task.initial};
      } else if (passed) {
        index = (index + 1) % tasks.length;
        task = tasks[index];
        passed = false;
        model = {...task.initial};
        save();
        render();
        get(".cl-heading h3").focus();
        return;
      } else {
        const error = problem(task, model);
        if (error) {
          get(".cl-feedback").classList.add("cl-short");
          get(".cl-feedback").textContent = error;
          return;
        }
        passed = true;
        // За начисление XP отвечает общий прогресс, а не черновик в этой вкладке.
        if (index === tasks.length - 1) {
          save();
          update();
          if (onComplete) onComplete();
          return;
        }
      }
      save();
      update();
      if (button.matches(".cl-preview")) get(".cl-board").scrollIntoView({block: "nearest"});
    });

    widget.addEventListener("input", event => {
      const key = event.target.dataset.clearField;
      if (!task.fields.includes(key) || preview || passed) return;
      model[key] = event.target.valueAsNumber;
      save();
      update();
    });

    widget.addEventListener("pointerdown", event => {
      if (widget.dataset.draggable !== "true" || !event.target.closest("[data-cl-duct]") || event.button !== 0 || drag) return;
      const svg = get(".cl-svg");
      svg.setPointerCapture(event.pointerId);
      drag = {id: event.pointerId, x: model.x, y: model.y, startX: event.clientX, startY: event.clientY, scale: svg.getScreenCTM().a};
    });
    widget.addEventListener("pointermove", event => {
      if (drag?.id !== event.pointerId || preview || passed) return;
      const snap = value => Math.min(100, Math.max(-100, Math.round(value / 10) * 10));
      const x = snap(drag.x + (event.clientX - drag.startX) / drag.scale);
      const y = snap(drag.y - (event.clientY - drag.startY) / drag.scale);
      if (x === model.x && y === model.y) return;
      model.x = x;
      model.y = y;
      update();
    });
    widget.addEventListener("lostpointercapture", event => {
      if (drag?.id === event.pointerId) {
        drag = null;
        save();
      }
    });
    render();
  }

  window.BIM_CLEARANCE = {mount};
})();
