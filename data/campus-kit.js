// Учебный корпус «Север». Все числа, проектные критерии и записи условны.
// Вопросы имеют постоянные ключи. Поля тренажёра хранятся как обычные данные,
// чтобы редактор мог копировать уроки и офлайн-версия не зависела от сервера.
(() => {
  "use strict";
  const courses = window.BIM_CONTENT.courses;
  const formulas = {
    sum:        [(a,b)=>a+b, "A + B", "rise"],
    difference: [(a,b)=>a-b, "A − B", "rise"],
    width:      [(a,b)=>a-2*b, "A − 2 × B", "clear"],
    margin:     [(a,b)=>(a-b)/2, "(A − B) / 2", "clear"],
    half:       [a=>a/2, "A / 2", "circle"],
    area:       [(a,b)=>a*b, "A × B", "rect"],
    perimeter:  [(a,b)=>2*(a+b), "2 × (A + B)", "rect"],
    lining:     [(a,b,c)=>a*b-c, "A × B − C", "wall"],
    opening:    [(a,b,c)=>a-b*c, "A − B × C", "wall"],
    volume:     [(a,b,c)=>a*b*c, "A × B × C", "volume"],
    series:     [(a,b)=>a*b, "A × B", "chain"],
    share:      [(a,b)=>a/b, "A / B", "chain"],
    steps:      [(a,b)=>a/(b-1), "A / (B − 1)", "chain"],
    stations:   [(a,b)=>a/b+1, "A / B + 1", "chain"],
    slope:      [(a,b)=>100*a/b, "100 × A / B", "slope"],
    descent:    [(a,b,c)=>a-b*c/100, "A − B × C / 100", "slope"],
    ascent:     [(a,b,c)=>a+b*c/100, "A + B × C / 100", "slope"],
    crossfall:  [(a,b)=>a*b/100,"A × B / 100", "slope"],
    pythagoras: [(a,b)=>Math.hypot(a,b), "√(A² + B²)", "triangle"],
    diagonal:   [(a,b)=>Math.sqrt(a*a-b*b), "√(A² − B²)", "triangle"],
    factor:     [(a,b)=>a/b, "A / B", "ratio"],
    paper:      [(a,b)=>a/b, "A / B", "ratio"],
    real:       [(a,b)=>a*b, "A × B", "ratio"],
    net:        [(a,b,c)=>a-b-c, "A − B − C", "stack"],
    envelope:   [(a,b,c)=>a+2*(b+c), "A + 2 × (B + C)", "clear"],
    space:      [(a,b,c)=>a-(b+c)/2, "A − (B + C) / 2", "pipes"],
    offset:     [(a,b,c)=>a-b/2-c, "A − B / 2 − C", "stack"],
    average:    [(a,b,c)=>(a+b)*c/2, "(A + B) × C / 2", "section"],
    percent:    [(a,b)=>a*(1+b/100), "A × (1 + B / 100)", "ratio"],
    packages:   [(a,b)=>Math.ceil(a/b), "A / B с округлением вверх", "chain"],
    batch:      [(a,b,c)=>a*b+c, "A × B + C", "chain"],
    total:      [(a,b,c)=>a+b+c, "A + B + C", "stack"],
    combined:   [(a,b,c)=>(a-b)*c, "(A − B) × C", "section"]
  };

  const format = x => String(x).replace(".",",");
  const letter = i => "ABC"[i];
  function compute(rule, values) {
    return Number(formulas[rule][0](...values).toFixed(6));
  }
  function describe(labels, values) {
    return labels.map((label,i)=>label+" = "+format(values[i])).join(", ");
  }
  function workings(rule,values,unit) {
    const formula = formulas[rule][1].replace(/[ABC]/g,c=>{
      const n=values["ABC".indexOf(c)];
      return n<0 ? "("+format(n)+")" : format(n);
    });
    return formula+" = "+format(compute(rule,values))+" "+unit;
  }

  function order(values, key) {
    const out=values.slice();
    let seed = 17;
    for (const char of key) seed = Math.imul(seed ^ char.charCodeAt(0),16777619)>>>0;
    for (let i=out.length-1;i>0;i--) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const j=Math.floor(seed / 4294967296 * (i+1));
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  function pick(key,question,choices,explain) {
    const options=order(choices,key+question);
    return {key,type:"single",q:question,options,answer:options.indexOf(choices[0]),explain};
  }
  function multi(key,q,good,bad,explain) {
    const options=order(good.concat(bad),key+q);
    return {key,type:"multi",q,options,answer:options.flatMap((x,i)=>good.includes(x)?[i]:[]),explain};
  }
  function decision(key,[question,...parts]) {
    return pick(key,question,parts.slice(0,-1),parts.at(-1));
  }
  function truth([q,answer,explain]) {
    return {key:"transfer",type:"bool",q,answer,explain};
  }
  // Тренажёры доступны и отдельно. Отмечаем завершение именно той практики,
  // которую выполнил учащийся, независимо от того, откуда она открыта.
  const labsByTopic = {
    bim: {
      zone:"bim-ids", classification:"sinfo", "model-origin":"navis-append",
      provenance:"lookup", revision:"docs-compare", decimal:"navis-units",
      enum:"solibri", spaces:"ifc-storey", bcf:"bim-bcf", quantities:"bim-ifc-view"
    },
    revit: {
      ceiling:"revit-level", sill:"revit-level", "ceiling-area":"pr-room", lintel:"revit-door",
      plinth:"pr-room", finishes:"revit-wall", stairs:"revit-level", curtain:"revit-grid", layer:"revit-floor", shaft:"revit-floor"
    },
    navisworks: {
      "pipe-gap":"navis-clearance", tray:"navis-section", sleeve:"navis-clearance",
      "duct-box":"navis-clash", service:"navis-clearance", tolerance:"navis-clearance",
      pairs:"navis-save-search", retest:"navis-report", time:"navis-find", grid:"navis-section"
    },
    autocad: {
      scan:"cad-dist", print:"cad-plot", circle:"cad-offset", polyline:"cad-contour",
      ramp:"cad-dist", array:"cad-dimension", linewidth:"cad-offset", height:"cad-dimension",
      coordinates:"cad-insert", section:"cad-vplock"
    },
    civil3d: {
      drive:"civil-profile", invert:"civil-profile", walkway:"civil-axis", station:"civil-axis",
      berm:"civil-break", fill:"civil-tin", surface:"civil-tin", pavement:"civil-corridor",
      retaining:"civil-profile", topsoil:"civil-tin"
    },
    practice: {
      row:"revit-schedule", box:"cad-contour", flooring:"pr-room", concrete:"practice-isolate",
      cable:"cad-dist", cut:"cad-dimension", panels:"pol", trims:"cad-dimension", pipe:"cad-dist", balance:"docs-compare"
    },
    manager: {
      release:"mn-handover", maturity:"signal", vor:"pol", automation:"revit-schedule",
      exceptions:"issue-owner", coverage:"mn-ids", priorities:"issue-owner", checklist:"mn-ids",
      responsibility:"docs-review", pilot:"mn-handover"
    },
    revitserver: {
      roles:"server-folder", branch:"rs-accelerator", elapsed:"server-history", ownership:"rs-release",
      changes:"rs-sync", latency:"rs-accelerator", clock:"server-history", evidence:"rs-local",
      maintenance:"server-lock", acceptance:"rs-reload"
    },
    english: {
      hold:"en-assign", above:"en-clearance", omit:"bim-ifc-view", asbuilt:"en-version", align:"en-sheet",
      reopen:"en-viewpoint", provided:"docs-review", superseded:"en-version",
      respectively:"en-clearance", "no-later":"en-assign"
    },
    software: {
      compare:"docs-compare", roundtrip:"bissue", "ifc-export":"bim-ifc-view", units:"navis-units",
      layer:"cad-layer", points:"civil-tin", font:"pr-pdf", schedule:"revit-schedule",
      offline:"navis-publish", benchmark:"solview"
    }
  };

  function register(course,slug,title,goal,story,action,practice,steps,solution,warning,questions,tags) {
    const target=courses.find(c=>c.id===course);
    const companion="lab-"+labsByTopic[course][slug];
    const id="north-"+course+"-"+slug;
    const number=1+target.lessons.filter(l=>l.campus).length;
    target.lessons.push({
      id,title,goal,minutes:number<4?6:number<8?8:10,level:number<4?"Базовый":number<8?"Средний":"Продвинутый",
      tags:["Кампус Север",target.title,...tags],
      campus:{...practice,number,action},
      blocks:[
        {type:"text",text:story},
        {type:"campus"},
        {type:"steps",title:"Как проверить в проекте",items:steps},
        {type:"solution",title:"Разбор задачи",text:solution},
        {type:"note",title:"Что легко упустить",kind:"warn",text:warning},
        {type:"labset",ids:[companion],supplement:true}
      ],questions
    });
  }

  // Три независимых набора. A — разобранный пример, B — практика, C — перенос в тесте.
  function calculation(course) {
    return (slug,title,goal,story,action,rule,labels,unit,series,tip,method,check,extra)=>{
      const fields=labels.split("|");
      const [a,b,c]=series;
      const [,,diagram]=formulas[rule];
      const sample=values=>workings(rule,values,unit);
      const numeric=(key,v)=>({key,type:"input",numeric:true,q:goal+" "+describe(fields,v)+". Введите число без единицы измерения ("+unit+").",
        answer:[String(compute(rule,v))],explain:sample(v)+". "+tip});
      const questions=[
        decision("method",method),
        numeric("variant",c),
        truth(check),
        multi("fields",title+". Какие данные нужны для этого расчёта?",fields,extra,tip),
        numeric("example",a),
        pick("result",goal+" "+describe(fields,b)+".",
          [b,a,c].map(v=>format(compute(rule,v))+" "+unit),sample(b)+". "+tip)
      ];
      register(course,slug,title,goal,story,action,
        {type:"measure",rule,diagram,fields,unit,series,tip},
        [action,tip,method.at(-1)],sample(b)+". "+tip,check[2],questions,fields);
    };
  }

  // Сначала выбрать запись по условию, затем решить, как поступить.
  // В исходных данных первой записана искомая строка. На экране порядок меняется.
  function inspection(course) {
    return (slug,title,goal,story,action,caption,records,remedy,transfer,check,principle)=>{
      const rowText=r=>r[0]+" · "+r[1];
      const options=records.map(rowText);
      const reason=records[0][2];
      const question=story+" "+goal;
      const questions=[
        decision("principle",principle),
        pick("record",question,options,reason),
        decision("action",remedy),
        truth(check),
        decision("transfer-case",transfer),
        multi("contrast",story+" "+goal+" Отметьте две другие записи, которые вы исключите из результата проверки.",
          options.slice(1),[options[0]],records.slice(1).map(r=>r[0]+". "+r[2]).join(" "))
      ];
      register(course,slug,title,goal,story,action,
        {type:"inspect",caption,records:order(records,slug),target:records[0][0],
         prompt:remedy[0],choices:order(remedy.slice(1,-1),slug+"-action"),answer:remedy[1],
         why:remedy.at(-1),tip:principle.at(-1)},
        [action,principle.at(-1),transfer.at(-1)],
        rowText(records[0])+". "+reason+" "+remedy[1]+". "+remedy.at(-1),check[2],questions,options);
    };
  }
  window.BIM_CAMPUS = {calculation,inspection,compute,format,letter,workings,formulas};
})();
