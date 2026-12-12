// Изменение схемы помогает проверить расчёт и не влияет на прохождение урока.
(() => {
  "use strict";

  const metres = mm => (mm / 1000).toFixed(3).replace(".", ",") + " м";
  const line = (x1, y1, x2, y2, style = "") =>
    `<line class="${style}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const label = (x, y, text, anchor = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;
  const dot = (x, y) => `<circle class="ep-dot" cx="${x}" cy="${y}" r="4"/>`;

  function monitor(mode) {
    const floor = mode === 0 ? 6600 : 6680;
    const offset = mode === 2 ? 2320 : 2400;
    const bottom = floor + offset;
    // Разница отметок увеличена, чтобы сдвиг был виден на маленьком экране.
    const floorY = floor === 6600 ? 176 : 158;
    const lightY = bottom === 9000 ? 83 : 65;
    const drawing =
      '<path class="ep-solid" d="M32 18 H232 V28 H32 Z"/>' +
      line(113, 28, 113, lightY - 14) + line(151, 28, 151, lightY - 14) +
      line(35, 83, 266, 83, "ep-dash") + line(35, 176, 266, 176, "ep-dash") +
      `<rect class="ep-fill" x="77" y="${lightY - 14}" width="110" height="14" rx="3"/>` +
      line(187, lightY, 254, lightY, "ep-blue") +
      label(265, lightY + 5, "+" + metres(bottom), "start") +
      line(32, floorY, 254, floorY, "ep-blue") +
      label(265, floorY + 5, "+" + metres(floor), "start") +
      line(58, lightY, 58, floorY) + line(52, lightY, 64, lightY) + line(52, floorY, 64, floorY) +
      label(77, (floorY + lightY) / 2 + 6, offset + " мм", "start");
    const messages = [
      "Исходное положение. Запомните отметку низа светильника и поднимите этаж.",
      "После согласованного подъёма на 80 мм прежнее смещение поднимает и светильник.",
      "Смещение уменьшили на 80 мм. Прибор вернулся на исходную высоту при новом уровне."
    ];
    return { drawing, result: "Низ светильника +" + metres(bottom), detail: messages[mode] };
  }

  function measure(mode) {
    // В поперечном сечении 1 мм соответствует 0,6 единицы схемы.
    const insulated = mode === 2;
    const left = [120, 180, 198][mode];
    const right = [300, 255, 237][mode];
    const clearance = [300, 125, 65][mode];
    function pipe(x, radius) {
      const ring = insulated ? `<circle class="ep-insulation" cx="${x}" cy="124" r="${radius + 18}"/>` : "";
      return ring + `<circle class="ep-fill" cx="${x}" cy="124" r="${radius}"/>` +
        line(x - 8, 124, x + 8, 124) + line(x, 116, x, 132) +
        label(x, 152, "Ø" + Math.round(radius / 0.3));
    }
    const drawing = pipe(120, 60) + pipe(300, 45) +
      line(left, 38, left, 124, "ep-dash") + line(right, 38, right, 124, "ep-dash") +
      line(left, 38, right, 38, "ep-blue") + dot(left, 38) + dot(right, 38) +
      label((left + right) / 2, 24, clearance + " мм");
    const details = [
      "Измерение идёт от центра одной трубы до центра другой.",
      "От межосевого расстояния вычитаем радиусы труб. 300 − 100 − 75 = 125 мм.",
      "Наружные оболочки по 30 мм занимают часть просвета с каждой стороны. 125 − 30 − 30 = 65 мм."
    ];
    return { drawing, result: (mode === 0 ? "Между осями " : "Просвет ") + clearance + " мм", detail: details[mode] };
  }

  function align(mode) {
    const scaled = mode === 1;
    const endY = scaled ? 38 : 43;
    const ordinate = scaled ? "312,5" : "300";
    const drawing =
      line(38, 163, 396, 163, "ep-dash") + line(38, 38, 396, 38, "ep-dash") +
      '<path class="ep-solid" d="M48 133 H168 V163 H48 Z"/>' +
      dot(48, 163) + dot(168, 163) + label(48, 186, "A") + label(168, 186, "B") +
      label(108, 119, "1200 мм") + label(108, 81, "Исходный узел") +
      '<path class="ep-blue" d="M199 113 Q224 113 224 88 M216 96 L224 88 L232 96"/>' +
      `<path class="ep-fill" d="M${scaled ? 263.75 : 265} 163 V${endY} H295 V163 Z"/>` +
      dot(295, 163) + dot(295, endY) + label(295, 186, "A′") +
      label(295, 24, "Цель B′") + line(341, 38, 341, 163) + line(335, 38, 347, 38) +
      line(335, 163, 347, 163) + label(350, 106, "1250 мм", "start") +
      label(282, 206, ordinate + " мм");
    return {
      drawing, result: scaled ? "Между центрами 1250 мм" : "Между центрами 1200 мм",
      detail: scaled
        ? "Второй центр совпал с целью. Коэффициент 1250 / 1200 изменил также ширину узла с 300 до 312,5 мм."
        : "Отверстия сохранили исходный шаг. До второй цели осталось 50 мм. Проверьте размеры подосновы."
    };
  }

  function grade(fall) {
    const end = 118420 - fall * 24;
    const endY = 51 + fall * 3.2;
    const middleY = 51 + fall * 3.2 / 3;
    const drawing =
      line(38, 51, 392, 51, "ep-dash") +
      `<path class="ep-fill" d="M38 51 L392 ${endY} V164 H38 Z"/>` +
      line(38, 51, 392, endY, "ep-blue") + line(156, middleY, 156, 164, "ep-dash") +
      dot(38, 51) + dot(156, middleY) + dot(392, endY) +
      label(32, 31, "A · 118,420 м", "start") + label(402, endY - 13, "B · " + metres(end), "end") +
      label(156, middleY + 29, metres(118420 - 8 * fall)) +
      label(38, 190, "0 м") + label(156, 190, "8 м") + label(392, 190, "24 м");
    return {
      drawing, result: "Отметка B " + metres(end),
      detail: `На каждом метре линия опускается на ${fall} мм. Перепад за 24 м равен ${fall * 24} мм.`
    };
  }

  const examples = {
    "eng-revit-monitor": {
      title: "Проверьте привязку светильника", caption: "Разрез · сдвиг показан увеличенно",
      choices: ["Исходный этаж", "Поднять на 80 мм", "Вернуть прибор"], draw: monitor
    },
    "eng-navis-measure": {
      title: "Выберите, что измерить", caption: "Сечение труб · размеры в миллиметрах",
      choices: ["Между осями", "Между трубами", "С изоляцией"], draw: measure
    },
    "eng-cad-align": {
      title: "Как ответить на запрос ALIGN?", caption: "Поворот на 90° · цели разнесены на 1250 мм",
      choices: ["Нет, сохранить размер", "Да, масштабировать"], draw: align
    },
    "eng-civil-grade": {
      title: "Измените уклон от A к B", caption: "Продольный профиль · высоты показаны увеличенно",
      draw: grade
    }
  };

  function mount(root, lessonId) {
    const example = examples[lessonId];
    if (!root || !example) return;
    const controls = example.choices
      ? example.choices.map((choice, i) => `<button type="button" data-choice="${i}">${choice}</button>`).join("")
      : '<label>Спуск <input type="range" min="0" max="30" step="1" value="15"><output></output></label>';
    root.innerHTML = `<section class="ep-box" aria-label="${example.title}">
      <h3>${example.title}</h3>
      <div class="ep-controls">${controls}</div>
      <div class="ep-plot">
        <svg viewBox="0 0 440 214" role="img" aria-label="${example.caption}"></svg>
        <small>${example.caption}</small>
      </div>
      <div class="ep-result" aria-live="polite" aria-atomic="true"><strong></strong><p></p></div>
    </section>`;
    const box = root.querySelector(".ep-box");
    const buttons = box.querySelectorAll("button");
    const input = box.querySelector("input");
    const diagram = box.querySelector("svg");
    function update(value) {
      const state = example.draw(value);
      buttons.forEach((button, index) => button.setAttribute("aria-pressed", String(index === value)));
      if (input) {
        const display = value ? "−" + value + " ‰" : "0 ‰";
        box.querySelector("output").textContent = display;
        input.setAttribute("aria-valuetext", display);
      }
      diagram.innerHTML = "<g>" + state.drawing + "</g>";
      box.querySelector("strong").textContent = state.result;
      box.querySelector("p").textContent = state.detail;
    }
    buttons.forEach((button, index) => button.addEventListener("click", () => update(index)));
    if (input) input.addEventListener("input", () => update(Number(input.value)));
    update(input ? Number(input.value) : 0);
  }

  window.BIM_PREVIEW = { mount };
})();
