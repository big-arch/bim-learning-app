/* Встроенные рабочие места. Действия относятся только к учебным данным текущего урока. */
(function () {
  "use strict";
  const kit = window.BIM_LABS;
  const esc = v => String(v ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  const themes = {
    revit:["#266eaa","R","Диспетчер проекта","Свойства","Архитектура · Вид · Управление"],
    navis:["#158671","N","Selection Tree","Clash Detective","Home · Viewpoint · Review"],
    cad:["#b8404a","A","Модель","Свойства","Home · Insert · Annotate"],
    civil:["#a9532b","C","Область инструментов","Навигатор","Главная · Анализ · Вывод"],
    files:["#286c85","▤","Навигация","Карточка",""],
    viewer:["#456e99","◇","Дерево модели","Свойства",""],
    arch:["#3f739b","⌂","Навигатор","Параметры",""],
    steel:["#395b8b","⌗","Модель","Свойства детали",""],
    graph:["#59549b","⌘","Library","Порты узла",""],
    mech:["#47699b","M","Системы","Параметры",""],
    solid:["#516887","◈","Объекты сцены","Параметры",""],
    pdf:["#315c99","▧","Страницы","Измерения",""],
    render:["#31695e","▣","Сцена","Media",""]
  };
  const zoneLabels={tab:"Вкладки",tool:"Инструменты",tree:"Дерево",dialog:"Диалог",field:"Параметры",number:"Числовое поле",point:"Рабочая область"};
  const icons={
    draw:"M3 17l3 3 13-13-3-3zM12 8l3 3", item:"M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10",
    panel:"M3 4h18v16H3zM3 9h18M9 9v11", run:"M6 3l14 9-14 9z", clash:"M3 7l12 6-2 4L1 11zM9 14l10-9 3 3-10 9",
    data:"M4 5h16v14H4zM4 10h16M4 14h16M10 5v14", view:"M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12zM14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    folder:"M3 6h7l2 3h9v11H3z", adjust:"M4 6h16M4 12h16M4 18h16M9 3v6M15 9v6M10 15v6"
  };
  function glyph(type){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[type]+'"/></svg>';}
  function iconFor(s) {
    if(s==="Clash Detective")return "clash";
    if(/Run|Check Model|Simulat|Submit|Play|Create$|Расчёт/i.test(s))return "run";
    if(/View|изол|вид|Compare|Measure|DIST|Search|Find|калибр/i.test(s))return "view";
    if(/Door|Дверь|Окно|слой|wall|стена|Beam|box|Column|балка/i.test(s))return "item";
    if(/файл|File|Append|Folder|Открыть/i.test(s))return "folder";
    if(/спецификац|Properties|отчёт|таблиц|set|правил/i.test(s))return "data";
    return "draw";
  }
  const stepsIn = (lab,zone)=>lab.steps.filter(s=>s.zone===zone);
  const unique = data=>Array.from(new Set(data));
  const themeOf = lab=>themes[lab.family] || themes.viewer;
  function workspaceTools(lab,tab) {
    if(lab.product==="Revit") {
      if(lab.course==="english")return tab==="Manage"?["Manage Links","Manage Images","Project Units"]:["Place View","New Sheet"];
      if(tab==="Вид")return ["Спецификация/Количество","Разрез","Лист"];
      if(tab==="Управление")return ["Диспетчер связей","Предупреждения","Единицы проекта"];
      if(tab==="Совместная работа")return ["Рабочие наборы","Синхронизировать с центром"];
      return ["Стена","Дверь","Окно","Компонент","Перекрытие"];
    }
    if(lab.family==="navis")return tab==="Viewpoint"?["Save Viewpoint","Enable Sectioning","Render Style"]:["Clash Detective","Find Items","TimeLiner"];
    if(lab.product==="AutoCAD")return ["LINE","PLINE","OFFSET","DIST","Layer Properties"];
    if(lab.product==="Civil 3D")return ["Поверхности","Трасса","Профиль","Коридор"];
    return stepsIn(lab,"tool").map(s=>s.answer);
  }
  function workspaceNodes(lab) {
    if(lab.product==="Revit")return lab.course==="english"?["Views","Floor Plans","Sheets"]:["Виды (все)","Планы этажей","Спецификации","Листы"];
    if(lab.product==="Navisworks Manage"&&["clash","clearance","selection","section"].includes(lab.scene))return ["ОВ.nwc","КР.nwc"];
    if(lab.product==="Civil 3D")return ["Группы точек","Поверхности","Трассы","Коридоры"];
    if(lab.product==="AutoCAD")return ["Model","Layout1"];
    return [];
  }
  function choices(lab,s) {return kit.orderedOptions(s.answer,s.alternatives,lab.id+s.prompt);}
  function badge(lab) {
    const [ink,mark]=themeOf(lab);
    const short=["revit","navis","cad","civil"].includes(lab.family)?mark:lab.product.replace(/[^\p{L}\p{N}]/gu,"").slice(0,2);
    return '<span class="lab-brand" style="--ink:'+ink+'">'+esc(short)+'</span>';
  }
  function toolButtons(list,zone,active,lab,s,ui,selected) {
    return list.map(name=>{
      const hint=ui.hint && active && name===s.answer, current=selected===name;
      return '<button type="button" class="lu-'+zone+(hint?" lu-hint":"")+(current?" lu-selected":"")+'" data-zone="'+zone+'" data-answer="'+esc(name)+'">'+
        (zone==="tool"?glyph(iconFor(name)):zone==="tree"?glyph("folder"):"")+esc(name)+'</button>';
    }).join("");
  }
  function experiment(lab) {
    if(lab.scene==="clearance")return {min:10,max:80,step:5,start:50,label:"Порог проверки",unit:"мм"};
    if(lab.scene==="level")return {min:2700,max:3900,step:50,start:3300,label:"Отметка уровня 2",unit:"мм"};
    if(lab.scene==="offset")return {min:50,max:450,step:25,start:200,label:"Расстояние смещения",unit:"мм"};
    return null;
  }
  // Старые черновики соответствуют профилю до первого сброса.
  const stepKey=(lab,resetAt)=>"bim-lab.step.v1."+lab.id+(resetAt ? "."+resetAt : "");
  function readStep(lab,resetAt) {
    let n=0;
    try {n=Number(sessionStorage.getItem(stepKey(lab,resetAt)));}catch{}
    return Number.isInteger(n)&&n>=0&&n<=lab.steps.length?n:0;
  }
  function writeStep(lab,n,resetAt) {
    try {sessionStorage.setItem(stepKey(lab,resetAt),n);}catch{}
  }
  function mount(root,id,onFinish,resetAt) {
    const lab=kit.byId[id];
    if(!lab)return;
    const theme=themeOf(lab);
    const ui={n:readStep(lab,resetAt), hint:false, before:false, message:"", error:false, param:null};
    const experimentSpec=experiment(lab);
    function paint(focus=false) {
      const finished=ui.n===lab.steps.length, s=lab.steps[ui.n] || {}, history=lab.steps.slice(0,ui.n);
      const selectedTab=history.filter(a=>a.zone==="tab").at(-1)?.answer;
      const selectedTool=history.filter(a=>a.zone==="tool").at(-1)?.answer;
      const active=name=>s.zone===name;
      const items=finished?[]:choices(lab,s);
      const tabs=active("tab")?items:unique([selectedTab,...stepsIn(lab,"tab").map(x=>x.answer),...(theme[4]?theme[4].split(" · "):[])]).filter(Boolean).slice(0,5);
      const dockCommands=["Run Test","Add Test","Find All","Attach Current Selection","Write Report","Save Search"];
      const docked=lab.family==="navis"&&active("tool")&&dockCommands.includes(s.answer);
      const availableTools=workspaceTools(lab,selectedTab);
      const ribbon=active("tool")&&!docked?[...items,...availableTools]:[selectedTool,...availableTools];
      const toolList=unique(ribbon).filter(name=>name&&!(lab.family==="navis"&&dockCommands.includes(name))).slice(0,7);
      const nodes=active("tree")?items:unique([lab.file,...history.filter(x=>x.zone==="tree").map(x=>x.answer).slice(-2),...workspaceNodes(lab)]).slice(0,5);
      const options=items.map(name=>'<option value="'+esc(name)+'">'+esc(name)+'</option>').join("");
      let dock="";
      if(active("field")){
        dock='<label class="lu-field">'+esc(s.label)+'<select data-lab-field class="'+(ui.hint?"lu-hint":"")+'"><option value="">Выбрать…</option>'+options+'</select></label>';
      } else if(active("number")){
        dock='<form class="lu-number"><label class="lu-field">'+esc(s.label)+'<span class="lu-inputrow"><input type="text" inputmode="decimal" autocomplete="off" aria-label="'+esc(s.label)+'" class="'+(ui.hint?"lu-hint":"")+'"><span>'+esc(s.unit)+'</span></span></label><button class="lu-primary" type="submit">Ввести ↵</button></form>';
      } else if(active("dialog")||docked){
        dock='<div class="lu-options">'+toolButtons(items,s.zone,true,lab,s,ui)+'</div>';
      } else {
        const params=history.filter(a=>["field","number","dialog"].includes(a.zone)).slice(-2);
        dock=params.length?params.map(a=>'<div class="lu-pair"><small>'+esc(a.label||"Выбор")+'</small><b>'+esc(a.answer+(a.unit?" "+a.unit:""))+'</b></div>').join(""):
          '<div class="lu-pair"><small>Документ</small><b>'+esc(lab.file)+'</b></div>';
      }
      const stageCount=finished&&ui.before?0:ui.n;
      const svg=window.BIM_LAB_SCENE.svg(lab,stageCount,ui.param);
      let pick="";
      if(active("point")){
        pick=items.map((name,i)=>{
          const coords=s.places[name===s.answer?0:1];
          return '<button type="button" data-zone="point" data-answer="'+esc(name)+'" aria-label="'+esc(name)+'" title="'+esc(name)+'" class="lu-pin'+(ui.hint&&name===s.answer?" lu-hint":"")+'" style="left:'+coords[0]+'%;top:'+coords[1]+'%">'+(i+1)+'</button>';
        }).join("");
      }
      const caption=active("point")?'<div class="lu-key">'+items.map((name,i)=>'<button type="button" data-zone="point" data-answer="'+esc(name)+'"><b>'+(i+1)+'</b>'+esc(name)+'</button>').join("")+'</div>':"";
      const completed=finished?'<div class="lu-result"><strong>Практика пройдена</strong><p>'+esc(lab.result)+'</p></div>':"";
      const prompt=finished?"Сравните исходную модель с результатом":s.prompt;
      const embedded=root.hasAttribute("data-embedded");
      const source=window.BIM_LAB_SOURCES[lab.source];
      const intro=embedded?'<div class="lu-brief"><h3>'+esc(lab.title)+'</h3><p>'+esc(lab.brief)+'</p><a href="'+esc(source.url)+'" target="_blank" rel="noopener">'+esc(source.title)+' ↗</a></div>':"";
      const commandLine=lab.family==="cad"&&active("tool")&&/^[A-Z_-]{2,}$/.test(s.answer);
      const cadConsole=commandLine?'<form class="lu-command"><label>Команда: <input aria-label="Команда AutoCAD" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><button type="submit">↵ Ввод</button></form>':"";
      const dockTitle=docked?(s.answer==="Find All"?"Find Items":s.answer==="Attach Current Selection"?"TimeLiner":s.answer==="Save Search"?"Sets":"Clash Detective"):theme[3];
      const clashPanel=lab.family==="navis"&&["clash","clearance"].includes(lab.scene)&&(history.some(a=>a.answer==="Clash Detective")||lab.id==="lab-navis-clearance");
      const dockTabs=clashPanel?'<div class="lu-inspector-tabs">'+["Rules","Select","Results","Report"].map(k=>'<span class="'+((s.zone==="tree"&&ui.n>3||finished?k==="Results":k==="Select")?"lu-current":"")+'">'+k+'</span>').join("")+'</div>':"";
      root.innerHTML=intro+'<section class="lab-run" data-family="'+esc(lab.family)+'" style="--ink:'+theme[0]+'">'+
        '<div class="lu-task"><div><small>Практика в интерфейсе</small><h3 data-lab-prompt tabindex="-1">'+esc(prompt)+'</h3></div><b class="lu-count">'+(finished?"✓":(ui.n+1)+" / "+lab.steps.length)+'</b></div>'+
        '<div class="lu-meter" aria-hidden="true"><i style="width:'+Math.round(100*ui.n/lab.steps.length)+'%"></i></div>'+
        '<div class="lu-shell"><header class="lu-title">'+badge(lab)+'<b>'+esc(lab.product)+'</b><span>'+esc(lab.file)+'</span></header>'+
        (tabs.length?'<div class="lu-tabs">'+toolButtons(tabs,"tab",active("tab"),lab,s,ui,selectedTab)+'</div>':"")+
        (toolList.length?'<div class="lu-ribbon">'+toolButtons(toolList,"tool",active("tool")&&!docked,lab,s,ui,selectedTool)+'</div>':"")+
        '<div class="lu-work"><aside class="lu-browser"><div class="lu-pane-name">'+glyph("panel")+esc(theme[2])+'</div>'+toolButtons(nodes,"tree",active("tree"),lab,s,ui,history.filter(a=>a.zone==="tree").at(-1)?.answer)+'</aside>'+
        '<div class="lu-viewport"><div class="lu-drawing">'+svg+pick+'</div>'+caption+'</div></div>'+
        dockTabs+'<div class="lu-dock"><div class="lu-pane-name">'+glyph("adjust")+esc(active("dialog")?"Диалог":active("number")&&lab.family==="cad"?"Командная строка":dockTitle)+'</div>'+dock+'</div>'+cadConsole+
        '</div>'+completed+'<div class="lu-feedback'+(ui.error?" lu-error":"")+'" role="status" aria-live="polite">'+esc(ui.message || (finished?"":s.zone==="point"?"Выберите точку на чертеже или её название под ним.":""))+'</div>'+
        '<div class="lu-actions">'+(finished?'<button type="button" data-lab-action="compare">'+(ui.before?"Показать результат":"Показать до")+'</button>':
          '<button type="button" data-lab-action="hint" aria-pressed="'+ui.hint+'">'+(ui.hint?"Скрыть подсказку":"Показать, куда нажать")+'</button>')+
        (ui.n?'<button type="button" data-lab-action="reset">Сначала</button>':"")+
        (finished?'<a class="lu-primary" href="#/quiz/lesson/'+esc(lab.id)+'">Мини-тест →</a>':"")+'</div>'+
        (finished&&experimentSpec?'<label class="lu-experiment">'+esc(experimentSpec.label)+' <output>'+(ui.param??experimentSpec.start)+' '+esc(experimentSpec.unit)+'</output><input type="range" min="'+experimentSpec.min+'" max="'+experimentSpec.max+'" step="'+experimentSpec.step+'" value="'+(ui.param??experimentSpec.start)+'" aria-label="'+esc(experimentSpec.label)+'"></label>':"")+
        (history.length?'<details class="lu-log"><summary>Разбор выполненных действий · '+history.length+'</summary><ol>'+history.map(a=>'<li><b>'+esc(a.answer+(a.unit?" "+a.unit:""))+'</b><span>'+esc(a.why)+'</span></li>').join("")+'</ol></details>':"")+'</section>';
      if(focus)root.querySelector("[data-lab-prompt]").focus({preventScroll:true});
    }
    function feedback(message,error) {
      ui.message=message;ui.error=error;
      const el=root.querySelector(".lu-feedback");
      el.classList.toggle("lu-error",error);
      el.textContent=message;
    }
    function answer(zone,value){
      const s=lab.steps[ui.n];
      if(!s)return;
      const correct=s.zone==="number"?kit.matchesNumber(value,s.answer):value===s.answer;
      if(s.zone!==zone) {feedback("Для этого шага нужна другая область: "+zoneLabels[s.zone]+". "+s.prompt,true);return;}
      if(!correct){
        const clues={point:"Сверьте объект с условием и отметками на чертеже.",number:"Сверьте единицу и введите конечное значение.",tab:"Нужная команда находится на другой вкладке.",tool:"Этот инструмент выполняет другую операцию.",tree:"Проверьте раздел, версию или имя выбранного объекта.",field:"Сверьте параметр с исходными данными.",dialog:"Этот вариант не даёт требуемого результата."};
        feedback((zone==="number"?"Введено «"+value+"». ":"Выбрано «"+value+"». ")+clues[zone],true);
        return;
      }
      ui.n++;ui.hint=false;ui.error=false;ui.message=s.why;
      writeStep(lab,ui.n,resetAt);paint(true);
      if(ui.n===lab.steps.length&&onFinish)onFinish(lab.id);
    }
    root.onclick=e=>{
      const b=e.target.closest("button");
      if(!b||!root.contains(b))return;
      if(b.dataset.zone){answer(b.dataset.zone,b.dataset.answer);return;}
      switch(b.dataset.labAction){
        case "hint": {
          ui.hint=!ui.hint; const current=lab.steps[ui.n];
          ui.message=ui.hint?zoneLabels[current.zone]+" → "+(current.zone==="number"?current.label+" ("+current.unit+")":current.answer):"";ui.error=false;paint();
          root.querySelector('[data-lab-action="hint"]').focus({preventScroll:true});break;
        }
        case "reset": ui.n=0;ui.hint=false;ui.before=false;ui.error=false;ui.message="";ui.param=null;writeStep(lab,0,resetAt);paint(true);break;
        case "compare": ui.before=!ui.before;ui.message=ui.before?"Исходное состояние.":"Результат упражнения.";paint();root.querySelector('[data-lab-action="compare"]').focus({preventScroll:true});break;
      }
    };
    root.onchange=e=>{if(e.target.matches("[data-lab-field]") && e.target.value){const value=e.target.value;e.target.value="";answer("field",value)}};
    root.onsubmit=e=>{
      if(e.target.matches(".lu-number")){e.preventDefault();answer("number",e.target.querySelector("input").value)}
      if(e.target.matches(".lu-command")){
        e.preventDefault();
        answer("tool",e.target.querySelector("input").value.trim().replace(/^_/,"").toUpperCase());
      }
    };
    root.oninput=e=>{
      if(!e.target.matches('input[type="range"]')||!experimentSpec)return;
      ui.param=Number(e.target.value);ui.before=false;
      root.querySelector("output").textContent=ui.param+" "+experimentSpec.unit;
      root.querySelector(".lu-drawing").innerHTML=window.BIM_LAB_SCENE.svg(lab,lab.steps.length,ui.param);
      root.querySelector('[data-lab-action="compare"]').textContent="Показать до";
      feedback("Пробное значение: "+ui.param+" "+experimentSpec.unit+".",false);
    };
    paint();
  }

  function groupHtml(ids) {
    const labs=ids.map(id=>kit.byId[id]);
    return '<div class="lu-related"><h4>Попробовать в интерфейсе</h4>'+
      (labs.length>1?'<label>Упражнение <select data-lab-switch>'+labs.map(l=>'<option value="'+esc(l.id)+'">'+esc(l.product+" · "+l.title)+'</option>').join("")+'</select></label>':"")+
      '<div data-embedded data-lab="'+esc(labs[0].id)+'"></div></div>';
  }
  function mountAll(view,onFinish,resetAt) {
    view.querySelectorAll("[data-lab]").forEach(host=>mount(host,host.dataset.lab,onFinish,resetAt));
    view.querySelectorAll("[data-lab-switch]").forEach(select=>{select.onchange=()=>{
      const host=select.closest(".lu-related").querySelector("[data-lab]");host.dataset.lab=select.value;mount(host,select.value,onFinish,resetAt);
    }});
  }
  function actionWord(n) {
    if (n % 100 >= 11 && n % 100 <= 14) return "действий";
    if (n % 10 === 1) return "действие";
    return n % 10 >= 2 && n % 10 <= 4 ? "действия" : "действий";
  }
  function exercises() {
    const opening = window.BIM_CONTENT.courses.find(c => c.id === "practice").lessons.find(l => l.id === "duct-opening");
    return [{
      id: opening.id, title: opening.title, brief: opening.goal, product: "ОВ и КР",
      course: "practice", family: "viewer", steps: [], stageCount: 3
    }, ...kit.labs];
  }
  function catalog(view,courseId) {
    const all=exercises();
    const priority=["revit","navisworks","autocad","civil3d","practice"];
    const order=c=>priority.includes(c.id)?priority.indexOf(c.id):priority.length;
    const courses=[...window.BIM_CONTENT.courses].sort((a,b)=>order(a)-order(b));
    view.innerHTML='<section class="lab-library"><h1>Практика в программах</h1><div class="lab-filters"><label>Курс<select data-lab-course><option value="">Все курсы</option>'+courses.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.title)+'</option>').join("")+'</select></label>'+
      '<label>Найти упражнение<input type="search" data-lab-search placeholder="Программа, команда или задача"></label></div><div data-lab-cards></div></section>';
    const filter=view.querySelector("[data-lab-course]"),search=view.querySelector("[data-lab-search]"),cards=view.querySelector("[data-lab-cards]");
    if(courses.some(c=>c.id===courseId))filter.value=courseId;
    function update(){
      const query=search.value.toLocaleLowerCase("ru").trim();
      const list=all.filter(l=>(!filter.value||l.course===filter.value)&&[l.product,l.title,l.brief,...l.steps.map(s=>s.answer)].join(" ").toLocaleLowerCase("ru").includes(query));
      cards.innerHTML='<p class="lab-total" role="status">Упражнений: '+list.length+'</p>'+courses.map(c=>{
        const inCourse=list.filter(l=>l.course===c.id);
        if(!inCourse.length)return "";
        return '<section class="lab-shelf"><h2>'+esc(c.title)+'</h2><div>'+inCourse.map(l=>'<a class="lab-tile" href="#/lesson/'+esc(l.id)+'">'+badge(l)+'<span><small>'+esc(l.product)+'</small><b>'+esc(l.title)+'</b><small>'+(l.stageCount ? l.stageCount+' этапа' : l.steps.length + ' ' + actionWord(l.steps.length))+'</small></span><i aria-hidden="true">›</i></a>').join("")+'</div></section>';
      }).join("")+(list.length?"":'<p>Попробуйте название программы или выберите другой курс.</p>');
    }
    filter.onchange=update;search.oninput=update;update();
  }
  window.BIM_LAB_UI={mountAll,groupHtml,catalog,exercises};
})();
