// Встроенная практика кампуса. Данные и формулы находятся в data/campus-kit.js.
(() => {
  "use strict";
  const {compute,format,letter,workings,formulas} = window.BIM_CAMPUS;
  const references = {
    bim: ["buildingSMART · требования IDS","https://www.buildingsmart.org/what-is-information-delivery-specification-ids/"],
    revit: ["Revit · границы помещений","https://help.autodesk.com/cloudhelp/2024/ENU/RevitLT-ArchDes/files/GUID-C7338362-6D35-471B-90B0-6A893534FFE2.htm"],
    navisworks: ["Navisworks · инструменты измерения","https://help.autodesk.com/view/NAV/2025/ENU/?guid=GUID-F792FBD7-E753-45B2-99DD-51DFACFD23F7"],
    autocad: ["AutoCAD · команда MEASUREGEOM","https://help.autodesk.com/cloudhelp/2025/ENU/AutoCAD-Core/files/GUID-5D5B0EE1-DD90-47AE-8A55-642FBFF5E4E4.htm"],
    civil3d: ["Civil 3D · объёмы по сечениям","https://help.autodesk.com/cloudhelp/2025/ENG/Civil3D-UserGuide/files/GUID-1E3A9CD9-DFD6-4455-9EB1-D8E46721A0B4.htm"],
    practice: ["Revit · фильтры спецификаций","https://help.autodesk.com/cloudhelp/2024/ENU/Revit-DocumentPresent/files/GUID-C5140A8E-EDB3-4C99-84F0-9299D5136369.htm"],
    manager: ["Autodesk Docs · согласование файлов","https://help.autodesk.com/cloudhelp/ENU/Docs-Reviews/files/Reviews_Review_and_Approve.html"],
    revitserver: ["Revit Server · устройство сервера","https://help.autodesk.com/cloudhelp/2024/ENU/Revit-Collaborate/files/GUID-4DE9A327-583E-40DA-81EB-1150D60E6887.htm"],
    english: ["Revit · Revision Cloud Properties","https://help.autodesk.com/cloudhelp/2023/ENU/Revit-DocumentPresent/files/GUID-8D28AD5A-5217-47C5-AF5E-42A8BD3A235F.htm"],
    software: ["Autodesk Docs · сравнение версий","https://help.autodesk.com/cloudhelp/ENU/Docs-Files/files/files-view/files-viewer-additional-tools/Compare_Files.html"]
  };

  // Условные схемы. Размерная буква на схеме совпадает с обозначением в легенде.
  function diagram(spec, values, reveal, adjustment) {
    const {rule,diagram:kind} = spec;
    const [a,b,c] = values;
    const clamp = (v,min,max) => Math.min(max,Math.max(min,v));
    const path = (d,cls="line") => `<path class="${cls}" d="${d}"/>`;
    const box = (x,y,w,h,cls="part") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}" rx="1.5"/>`;
    const circle = (x,y,r,cls="part") => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
    const label = (x,y,key) => `<g class="tag ${key==="?" ? "wanted" : "known"}" transform="translate(${x} ${y})">
      <circle r="11.5"/><text text-anchor="middle" y="4.7">${key==="?" && reveal ? "✓" : key}</text></g>`;
    const dim = (x1,x2,y,k) => path(`M${x1} ${y}H${x2}M${x1-4} ${y+5}l8 -10M${x2-4} ${y+5}l8 -10`,"dim") + label((x1+x2)/2,y,k);
    const vertical = (x,y1,y2,k) => path(`M${x} ${y1}V${y2}M${x-4} ${y1+4}l8 -8M${x-4} ${y2+4}l8 -8`,"dim") + label(x,(y1+y2)/2,k);
    const leader = (x,y,u,v,k) => path(`M${x} ${y}L${u} ${v}`,"dim")+label(u,v,k);
    let shape = "";
    switch (kind) {
      case "rise": {
        if (rule === "sum" && spec.fields[0].includes("X")) {
          const end = clamp(44+252*a/(a+b),116,244);
          shape=path("M28 91H330m-8 -5 8 5-8 5M44 63V119","line")+box(44,80,end-44,22)+box(end,80,298-end,22,"alt")+
            dim(44,end,53,"A")+dim(end,298,53,"B")+dim(44,298,130,"?");
          break;
        }
        const sum = rule==="sum";
        const high = sum ? "?" : "A";
        const y = sum ? clamp(33+106*b/(a+b),69,105) : clamp(59+76*(a-b)/a,97,128);
        const top = sum ? 31 : 53-2.2*adjustment;
        shape=box(85,top-12,185,12)+box(85,y,185,11,"alt")+
          path(`M35 ${top}H321M35 ${y}H321M35 159H321`,"guide")+
          path(`M59 ${top-12}l8 12 8-12zM59 ${y-12}l8 12 8-12z`,"line")+
          label(42,top,high)+label(42,y,sum?"A":"B")+vertical(298,top,y,sum?"B":"?")+
          path("M81 159H272m-175 0 -8 7m29-7 -8 7m29-7 -8 7m29-7 -8 7m29-7 -8 7m29-7 -8 7m29-7 -8 7m29-7 -8 7m29-7 -8 7","dim");
        break;
      }
      case "rect":
      case "wall": {
        const cut = rule==="opening";
        const h = cut ? 100 : clamp(182*b/a,71,106);
        const y = 93-h/2;
        shape=box(74,y,210,h)+path(`M74 22V${y}M284 22V${y}M284 ${y}H319M284 ${y+h}H319`,"guide");
        if (cut) {
          shape+=label(100,63,"A")+box(144,67,80,48,"cut")+dim(144,224,47,"B")+vertical(246,67,115,"C")+label(107,119,"?");
        } else {
          shape+=dim(74,284,21,"A")+vertical(314,y,y+h,"B");
          if (kind==="wall") shape+=box(177,y+15,60,h-15,"cut")+label(207,99,"C");
          if (rule==="perimeter") shape+=path(`M74 ${y}h210v${h}H74z`,"trace")+label(74,93,"?");
          else shape+=label(kind==="wall"?120:179,93,"?");
        }
        break;
      }
      case "volume": {
        const h=clamp(36+12*c/a,36,69);
        shape=path(`M66 83l65-39h161l-65 39z`,"part")+box(66,83,161,h,"alt")+
          path(`M227 83l65-39v${h}l-65 39z`,"part")+
          dim(66,227,164,"A")+leader(95,65,66,34,"B")+vertical(311,44,44+h,"C")+label(173,64,"?");
        break;
      }
      case "circle": {
        const r = clamp(25 + a * .42,32,57);
        shape=circle(180,94,r)+path(`M${180-r-14} 94h${2*r+28}M180 24V163`,"guide")+
          dim(180-r,180+r,22,"A")+dim(180,180+r,94,"?");
        break;
      }
      case "pipes": {
        const s=159/a, r1=b*s/2,r2=c*s/2; // Пропорция радиусов сохраняется при изменении расстояния.
        shape=circle(94,96,r1)+circle(253,96,r2,"alt")+
          path("M94 19V161M253 19V173M39 96H325","guide")+dim(94,253,19,"A")+
          dim(94-r1,94+r1,96,"B")+dim(253-r2,253+r2,96,"C")+
          path(`M${94+r1} 96V156M${253-r2} 96V156`,"guide")+dim(94+r1,253-r2,156,"?");
        break;
      }
      case "clear": {
        const pad=rule==="envelope";
        const edge=rule==="margin" ? (a-b)/2 : pad ? b+c : b;
        const gap=clamp(254*edge/(pad?a+2*edge:a),34,90);
        shape=box(53,49,254,76,"alt")+box(53+gap,49,254-gap*2,76)+dim(53,307,25,pad?"?":"A");
        if (pad) {
          shape+=box(53+gap/2,49,gap/2,76,"cut")+box(307-gap,49,gap/2,76,"cut")+
            label(180,88,"A")+leader(53+gap*.75,95,103,152,"B")+leader(53+gap*.25,95,38,139,"C");
        } else {
          shape+=label(180,88,rule==="margin"?"B":"?")+dim(53,53+gap,149,rule==="margin"?"?":"B");
        }
        break;
      }
      case "triangle":
      case "slope": {
        const diag=rule==="diagonal";
        const inclined = ["ascent","descent"].includes(rule);
        const down = ["descent","crossfall"].includes(rule);
        const height = kind==="triangle"
          ? clamp(184*(diag?Math.sqrt(a*a-b*b)/b:b/a),58,110)
          : clamp(36+(inclined?c:rule==="slope"?100*a/b:b)*10,44,98);
        const x1=down?273:74, x2=down?74:273;
        shape=path(`M${x1} 137H${x2}V${137-height}Z`,"part")+
          path(`M${x1} 137L${x2} ${137-height}`,"trace")+
          dim(74,273,158,inclined||rule==="slope"||diag?"B":"A");
        if (inclined) shape+=label(53,down?137-height:137,"A")+label(296,down?137:137-height,"?")+label(175,137-height/2,"C");
        else {
          shape+=vertical(down?47:297,137-height,137,diag||down?"?":rule==="slope"?"A":"B")+
            label(175,137-height/2,diag?"A":down?"B":"?");
        }
        break;
      }
      case "ratio": {
        const w=clamp((rule==="factor"?b/a:rule==="percent"?1/(1+b/100):.52)*180,62,155);
        shape=box(60,38,238,31)+box(60,101,w,31,"alt")+label(180,53,rule==="real"?"?":"A")+
          label(60+w/2,116,rule==="factor"?"B":rule==="real"?"A":rule==="percent"?"A":"?")+
          leader(60+w,115,277,115,rule==="factor"?"?":"B");
        if(rule==="percent") shape=box(60,38,w,31)+box(60+w,38,238-w,31,"alt")+
          label(60+w/2,53,"A")+label(179+w/2,53,"B")+dim(60,298,110,"?");
        break;
      }
      case "stack": {
        if (rule==="offset") {
          shape=box(101,34,155,42)+box(86,139,193,13,"alt")+path("M41 55H301M41 139H301","guide")+
            label(48,55,"A")+vertical(81,34,76,"B")+label(48,139,"C")+vertical(277,76,139,"?");
        } else if(rule==="total") {
          shape=path("M65 127V53H282V114","trace")+dim(65,282,30,"A")+vertical(42,53,127,"B")+
            vertical(305,53,114,"C")+leader(175,53,175,110,"?");
        } else {
          const col=clamp(b/a*237,64,181);
          const waste=clamp(c/a*237,33,237-col-28);
          shape=box(55,64,col,46)+box(55+col,64,waste,46,"alt")+box(55+col+waste,64,237-col-waste,46,"cut")+
            dim(55,292,37,"A")+label(55+col/2,87,"B")+label(55+col+waste/2,87,"C")+
            leader(55+col+waste,109,295,145,"?");
        }
        break;
      }
      case "section": {
        if(rule==="combined") {
          shape=box(73,47,205,77)+box(165,57,64,43,"cut")+box(73,124,205,25,"alt")+
            label(112,75,"A")+label(197,78,"B")+vertical(303,124,149,"C")+label(124,136,"?");
        } else {
          const left=clamp(127-69*a/b,31,89);
          shape=path(`M77 131V${left}L275 27V131Z`,"part")+vertical(53,left,131,"A")+
            vertical(301,27,131,"B")+dim(77,275,155,"C")+label(176,89,"?");
        }
        break;
      }
      case "chain": {
        const repeated = ["steps","stations","share"].includes(rule);
        if(repeated) {
          const count=rule==="steps" ? b : rule==="share" ? b+1 : 1+Math.round(a/b);
          const step=248/(count-1);
          shape=path("M56 93H304","line")+dim(56,304,42,"A")+
            Array.from({length:count},(_,i)=>path(`M${56+i*step} 72v42`,"guide")+circle(56+i*step,93,4,"alt")).join("")+
            dim(56,56+step,138,rule==="stations"?"B":"?")+leader(244,93,270,138,rule==="stations"?"?":"B");
        } else {
          shape=box(51,49,258,65)+Array.from({length:5},(_,i)=>box(57+i*50,55,45,53,"alt")).join("")+
            label(180,28,rule==="packages"?"A":"?")+label(81,82,"B")+label(182,138,rule==="packages"?"?":"A");
          if(rule==="batch") shape+=box(268,119,42,35,"cut")+label(289,136,"C");
        }
        break;
      }
    }
    return `<svg class="north-drawing" viewBox="0 0 360 185" aria-hidden="true">${shape}</svg>`;
  }

  function increment(spec, value) {
    // В задачах на пикетаж точка в конце остаётся целой, для счётчиков нужен целый шаг.
    if (spec.rule === "stations") return spec.series[0][1];
    if (/шт\.|Число/.test(spec.fields[0])) return 1;
    if (["ascent","descent"].includes(spec.rule)) return 0.1;
    if (spec.rule==="difference" && value-spec.series[0][1]<1) return 0.05;
    return 10 ** (Math.floor(Math.log10(value)) - 1);
  }

  function mount(root, {lesson,course,finish,done,resetAt,next,esc,speakBtn}) {
    if (!root) return;
    const spec=lesson.campus, numeric=spec.type==="measure";
    const key="campus-practice/"+lesson.id;
    let draft = {};
    try { draft=JSON.parse(sessionStorage.getItem(key)) || {}; } catch { /* Приватный режим */ }
    if (draft.resetAt!==resetAt || typeof draft.value!=="string") draft={};
    let solved = Boolean(done && draft.solved);
    let chosen = !numeric && draft.selected===spec.target;
    let example = false, value=(draft.value||"").slice(0,30), experiment=0;
    const persist = () => {
      try { sessionStorage.setItem(key, JSON.stringify({resetAt,selected:chosen?spec.target:null,value,solved})); } catch { /* Только текущий экран */ }
    };
    const target = numeric ? compute(spec.rule,spec.series[1]) : spec.records.find(row=>row[0]===spec.target);
    const showVoice = text => course==="english" ? speakBtn(text) : "";
    const hint = () => `<details class="north-tip"><summary>Подсказка</summary><p>${esc(spec.tip)}</p>
      ${numeric ? '<strong>'+esc(formulas[spec.rule][1])+'</strong>' : ""}</details>`;
    const success = () => `<section class="case-success" tabindex="-1" data-active>
      <h3>Верно. Задача решена</h3>
      <p>${numeric ? esc(workings(spec.rule,spec.series[1],spec.unit)) : esc(spec.answer)+" "+showVoice(spec.answer)}</p>
      <p>${esc(numeric ? spec.tip : spec.why)}</p>
      <div class="case-actions">
        <a class="north-button" href="#/quiz/lesson/${lesson.id}">Мини-тест · ${lesson.questions.length} вопросов</a>
        <a class="north-secondary" href="${next ? "#/lesson/"+next : "#/campus"}">${next ? "Следующая задача →" : "К проекту →"}</a>
        ${lesson.blocks.some(b=>b.supplement) ? '<button type="button" data-practice="lab">Практика в интерфейсе ↓</button>' : ""}
        <button type="button" data-practice="again">Решить заново</button>
      </div></section>`;

    function makeBoard(values) {
      return `<div class="north-paper${example||solved ? " reveal" : ""}">
        <div class="north-caption"><span>Схема без масштаба</span><b>${example ? "Пример" : "Задача"}</b></div>
        ${diagram(spec,values,example||solved,example?experiment:0)}
        <div class="north-dimensions">${spec.fields.map((name,index)=>`<div>
          <b>${letter(index)}</b><span>${esc(name)}</span><strong>${format(values[index])}</strong></div>`).join("")}</div>
      </div>`;
    }

    function measurement() {
      const values = example ? spec.series[0].slice() : spec.series[1];
      const step = increment(spec,spec.series[0][0]);
      if (example) values[0]=Number((values[0]+experiment*step).toFixed(6));
      const answer = `<form class="north-answer" novalidate>
          <label for="campusNumber">${esc(lesson.goal)}</label>
          <div class="number-group"><input name="value" id="campusNumber" type="text" inputmode="decimal"
            autocomplete="off" maxlength="30" aria-describedby="caseError campusUnit" value="${esc(value)}" required>
            <span id="campusUnit">${esc(spec.unit)}</span></div>
          <button type="submit" class="north-button">Проверить ответ</button>
          <div role="status" id="caseError"></div>
          ${hint()}
        </form>`;
      const lessonExample = `<div class="north-example">
          <h3>${esc(lesson.goal)}</h3><p>${esc(spec.tip)}</p>
          <strong class="north-formula" data-formula aria-live="polite">${esc(workings(spec.rule,values,spec.unit))}</strong>
          <label for="caseRange">Измените A · ${esc(spec.fields[0])}</label>
          <input type="range" id="caseRange" min="0" max="10" step="1" value="${experiment}" aria-valuetext="${format(values[0])}">
          <button class="north-button" type="button" data-practice="task">К своей задаче →</button>
        </div>`;
      return `<div class="north-modes" role="group" aria-label="Режим расчёта">
        <button type="button" data-practice="task" aria-pressed="${!example}">Ваша задача</button>
        <button type="button" data-practice="example" aria-pressed="${example}">Пример с решением</button>
      </div>
      <div class="north-calc"><div data-board>${makeBoard(values)}</div>
        ${example ? lessonExample : solved ? success() : answer}</div>`;
    }

    function inspection() {
      const rows=spec.records.map(([code,text],i)=>`<div class="north-choice">
        <button type="button" data-record="${i}">
          <b>${esc(code)}</b><span>${esc(text)}</span><i aria-hidden="true">→</i>
        </button>${showVoice(text)}</div>`).join("");
      const selected=`<div class="north-picked">
        <div><strong>✓ ${esc(target[0])} · ${esc(target[1])}</strong>${showVoice(target[1])}</div>
        <p>${esc(target[2])}</p>
        ${solved ? "" : '<button type="button" data-practice="back">К списку записей</button>'}
      </div>`;
      const actions=spec.choices.map((item,i)=>`<div class="north-choice">
        <button type="button" data-action-index="${i}"><b>${letter(i)}</b><span>${esc(item)}</span><i aria-hidden="true">→</i></button>
        ${showVoice(item)}</div>`).join("");
      return `<div class="north-inspect">
        ${chosen || solved ? selected : ""}
        ${solved ? success() : `<div class="inspect-step"><span>Шаг ${chosen ? 2 : 1} из 2</span>
          <h3 data-active tabindex="-1">${esc(chosen ? spec.prompt : lesson.goal)}</h3></div>
          <div class="north-records" role="group" aria-label="${esc(chosen ? spec.prompt : spec.caption)}">
            ${chosen ? "" : '<div class="north-caption"><span>'+esc(spec.caption)+'</span></div>'}
            ${chosen ? actions : rows}
          </div>
          <div role="status" id="caseError"></div>
          ${chosen ? "" : hint()}`}
      </div>`;
    }

    function paint(focus) {
      root.innerHTML=`<section class="north-work" aria-label="Интерактивная практика">
        ${numeric ? measurement() : inspection()}</section>`;
      if (focus) {
        const active=root.querySelector(focus);
        if (active) {
          active.focus({preventScroll:true});
          const rect=active.getBoundingClientRect();
          if (rect.top<85 || rect.bottom>innerHeight-85) active.scrollIntoView({block:"center"});
        }
      }
    }
    function accept() {
      solved=true;
      finish();
      persist();
      paint("[data-active]");
    }
    function explain(message,element) {
      const feedback = root.querySelector("#caseError");
      feedback.textContent = message;
      if (element) element.setAttribute("aria-invalid","true");
      if (feedback.getBoundingClientRect().bottom>innerHeight-80) feedback.scrollIntoView({block:"nearest"});
    }
    root.addEventListener("input",event=>{
      if (event.target.id==="campusNumber") {
        value=event.target.value;
        event.target.removeAttribute("aria-invalid");
        root.querySelector("#caseError").textContent="";
        persist();
      }
      if (event.target.id==="caseRange") {
        experiment=Number(event.target.value);
        const values=spec.series[0].slice();
        values[0]=Number((values[0]+increment(spec,values[0])*experiment).toFixed(6));
        event.target.setAttribute("aria-valuetext",format(values[0]));
        root.querySelector("[data-board]").innerHTML=makeBoard(values);
        root.querySelector("[data-formula]").textContent=workings(spec.rule,values,spec.unit);
      }
    });
    root.addEventListener("submit",event=>{
      event.preventDefault();
      const number=event.target.querySelector("#campusNumber");
      if (!number || solved || example) return;
      value=number.value;
      if (window.BIM_LABS.matchesNumber(value,target)) return accept();
      number.focus({preventScroll:true});
      const n=Number(value.replace(/\s/g,"").replace(",","."));
      const valid=window.BIM_LABS.matchesNumber(value,n);
      const msg=valid ? (n<target?"Получилось меньше нужного. ":"Получилось больше нужного. ")+spec.tip
        : "Введите только число. Для дробной части подойдёт точка или запятая.";
      explain(msg,number);
      number.select();
    });
    root.addEventListener("click",event=>{
      const button=event.target.closest("button");
      if (!button) return;
      const action=button.dataset.practice;
      if (action==="lab") {
        const lab=root.closest(".campus-lesson").querySelector(".north-companion");
        lab.open=true;
        lab.querySelector("summary").focus({preventScroll:true});
        lab.scrollIntoView({block:"start"});
        return;
      }
      if (action==="task" || action==="example") {
        const fromMode=button.closest(".north-modes");
        example=action==="example";
        paint(fromMode ? '.north-modes [aria-pressed="true"]' : solved ? "[data-active]" : "#campusNumber");
      } else if (action==="again" || action==="back") {
        chosen=solved=example=false;
        experiment=0;
        value="";
        persist();
        paint(numeric ? "#campusNumber" : "[data-active]");
      } else if (!solved && button.hasAttribute("data-record")) {
        const row=spec.records[Number(button.dataset.record)];
        if (row[0]!==spec.target) return explain(row[2],button);
        chosen=true;
        persist();
        paint("[data-active]");
      } else if (chosen && !solved && button.hasAttribute("data-action-index")) {
        const choice=spec.choices[Number(button.dataset.actionIndex)];
        if (choice===spec.answer) accept();
        else explain("Проверьте решение. "+spec.why,button);
      }
    });
    paint();
  }
  window.BIM_CAMPUS_UI={mount, references};
})();
