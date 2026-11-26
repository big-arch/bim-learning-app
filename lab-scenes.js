/* Небольшие учебные модели. Все координаты экранных точек заданы в процентах от вида 480 × 268. */
(function () {
  "use strict";
  const esc = value => String(value ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  const line = (x,y,x2,y2,cls="ls-line") => '<line class="'+cls+'" x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'"/>';
  const path = (d,cls="ls-line") => '<path class="'+cls+'" d="'+d+'"/>';
  const rect = (x,y,w,h,cls="ls-fill",rx=0) => '<rect class="'+cls+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'"/>';
  const label = (x,y,t,cls="ls-label") => '<text class="'+cls+'" x="'+x+'" y="'+y+'">'+esc(t)+'</text>';
  const dot = (x,y,r=4) => '<circle class="ls-dot" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  function dimension(x1,x2,y,t) {
    return line(x1,y,x2,y,"ls-dim")+line(x1-3,y+5,x1+3,y-5)+line(x2-3,y+5,x2+3,y-5)+label((x1+x2)/2-12,y-5,t,"ls-small");
  }

  function plan(scene,finished) {
    if(scene==="isolate" && finished) return rect(112,121,24,26,"ls-heavy")+label(146,137,"К1");
    let art = rect(90,69,299,121,"ls-room")+path("M92 69H389V189H92Z M92 140H389 M242 69V140","ls-heavy") +
      path("M106 83h69v16h-69z M327 85h43v29h-43z M104 155h46v18h-46z","ls-furniture")+
      label(146,120,"101")+label(293,120,"102")+label(182,171,"КОРИДОР","ls-small")+
      rect(118,125,15,17,"ls-heavy")+dimension(92,389,222,"6 000");
    if(scene==="door" && finished) art+=path("M252 140h36","ls-cut")+path("M252 140v-32a32 32 0 0 1 32 32","ls-change");
    if(scene==="window" && finished) art+=path("M115 69h55","ls-cut")+path("M115 65h55v8h-55z M142 65v8","ls-change");
    if(scene==="wall" && finished) art+=path("M115 182h250","ls-newwall");
    if(scene==="properties" && finished) art+=path("M241 140h105","ls-change");
    if(scene==="issue" && finished) art+=dot(264,137,9)+label(282,132,"#17","ls-accent-text");
    return art;
  }

  function elevation(finished,value) {
    const z=finished ? value??3300 : 3000;
    const y=198-z/28;
    return rect(113,y,210,198-y,"ls-room")+path("M113 198V"+y+"H323V198 M186 198V"+y+" M256 198V"+y,"ls-heavy")+
      line(63,198,413,198,"ls-dim")+line(63,y,413,y,"ls-dim")+label(329,190,"Уровень 1")+
      label(329,y-8,"Уровень 2")+label(90,y-11,"+"+(z/1000).toFixed(3).replace(".",","),"ls-accent-text")+label(92,220,"±0,000");
  }

  function drawing(scene,finished,value) {
    if(scene==="contour")return path("M130 75H350V196H130","ls-cadline")+(finished ? line(130,196,130,75,"ls-change"):"")+dot(130,75)+dot(130,196)+label(148,217,finished?"Closed = Yes":"PLINE");
    if(scene==="distance")return path("M80 136H399 M110 88v92 M370 88v92","ls-cadline")+dot(110,136)+dot(370,136)+(finished?dimension(110,370,100,"6 000 мм"):"")+label(105,202,"А")+label(366,202,"Б");
    if(scene==="layers")return path("M97 77H378V174H97Z M98 124h280","ls-cadline")+(finished?path("M72 104h338 M190 57v143","ls-dim"):"")+label(128,219,finished?"A-AXIS  ·  CURRENT":"A-WALL  ·  CURRENT");
    const offset=finished?(value??200):0;
    return path("M63 132H417","ls-cadline")+path("M98 61v133","ls-dim")+label(287,122,"Исходная грань")+(finished?line(63,132+offset/7,417,132+offset/7,"ls-change")+label(189,153+offset/7,offset+" мм","ls-accent-text"):"")+label(120,218,"Помещение","ls-small");
  }

  const xyz=(x,y,z)=>[226+(x-y)*0.059,190+(x+y)*0.024-z*0.071];
  const poly=(points,cls)=>'<polygon class="'+cls+'" points="'+points.map(p=>p.join(",")).join(" ")+'"/>';
  function box(b,cls) {
    const [x,y,z,w,d,h]=b;
    const a=xyz(x,y,z+h),c=xyz(x+w,y,z+h),e=xyz(x+w,y+d,z+h),f=xyz(x,y+d,z+h);
    return poly([f,e,xyz(x+w,y+d,z),xyz(x,y+d,z)],cls+" ls-side")+poly([c,e,xyz(x+w,y+d,z),xyz(x+w,y,z)],cls+" ls-side2")+poly([a,c,e,f],cls);
  }
  const beam=[-1500,-120,870,3000,240,260];
  function ducts(clearance) {
    return [[60,-1250,clearance?1165:1000,200,2500,160],[-980,-1250,1440,160,2200,100]];
  }
  function gap(a,b) {
    const axis=[0,1,2].map(i=>Math.max(a[i]-(b[i]+b[i+3]),b[i]-(a[i]+a[i+3])));
    return axis.every(n=>n<0)?-Math.min(...axis.map(n=>-n)):Math.hypot(...axis.map(n=>Math.max(0,n)));
  }
  function navis(scene,finished,value,lab,count) {
    const clearance=scene==="clearance", ds=ducts(clearance);
    let art=box([-1600,-1150,-40,3200,2300,60],"ls-slab");
    const columns=[-1320,1190];
    const structure=scene!=="federation" || count>=3;
    if(structure&&(scene!=="timeline"||finished)) for(const x of columns)art+=box([x,-110,20,160,220,850],"ls-frame");
    if(structure&&scene!=="timeline")art+=box(beam,"ls-beam");
    if(!["federation","timeline"].includes(scene))ds.forEach(d=>{art+=box(d,scene==="selection"&&finished?"ls-hit":"ls-duct")});
    if(scene==="section"&&!finished)art+=box([-1450,-1050,1520,2900,2100,95],"ls-slab");
    if(scene==="section"&&finished)art+=path("M64 148l165-62 174 58-168 68Z","ls-plane");
    if((scene==="clash"||clearance)&&lab.steps.slice(0,count).some(s=>s.answer==="Run Test")) {
      const threshold=value??50;
      const found=ds.filter(d=>clearance?gap(beam,d)<threshold:gap(beam,d)<0);
      if(found.length){const [x,y]=xyz(160,0,1130);art+='<circle class="ls-conflict" cx="'+x+'" cy="'+y+'" r="13"/>'+label(x+18,y-5,clearance?"35 мм":"Б-17 / В-04","ls-accent-text");}
      art+=label(24,235,"Результатов: "+found.length,"ls-accent-text");
    }
    if(scene==="timeline")art+=label(22,237,finished?"День 3 · колонны К1, К2":"День 1 · основание");
    if(scene==="viewpoint"&&finished)art+=path("M95 90V64h27 M357 64h27v26 M95 179v27h27 M357 206h27v-27","ls-change");
    if(scene==="properties"&&finished)art+=label(26,231,"Beam B-17 · Id 4817","ls-accent-text");
    if(scene==="scale"&&finished)art+=dimension(118,362,220,"6 000 мм");
    if(scene==="duct"&&finished)art+=label(24,233,"0,24 м³/с   ·   400 × 200   ·   3 м/с","ls-accent-text");
    return art;
  }

  const survey=[[98,148],[159,70],[255,137],[331,64],[387,172]];
  function terrain(scene,finished) {
    if(scene==="profile" && finished)return path("M65 202h346 M65 83v119 M65 172l70-16 75-49 68 19 69-34 52 14","ls-change")+label(68,224,"0+00")+label(346,224,"1+00")+label(73,62,"EG · Съёмка");
    let art=path("M40 168Q118 100 165 112T325 72T450 90 M32 193Q142 119 192 139T345 96T450 116 M30 220Q138 148 203 164T354 121T454 141","ls-contour");
    if(finished && ["terrain","breakline","alignment","profile","corridor"].includes(scene))art+=path("M98 148L159 70L255 137Z M159 70L331 64L255 137Z M255 137L331 64L387 172Z M98 148L387 172L255 137Z","ls-mesh");
    survey.forEach(([x,y],i)=>{art+=dot(x,y)+label(x+7,y-5,["102.4","104.1","102.8","105.0","101.9"][i],"ls-small")});
    if(["alignment","breakline","profile","corridor"].includes(scene))art+=path("M62 183Q161 176 247 139T417 87",finished?"ls-change":"ls-cadline");
    if(scene==="corridor"&&finished)art+=path("M59 173Q159 166 245 129T414 77 M65 193Q164 186 250 149T420 97 M104 166l6 23 M153 156l8 23 M204 140l11 20 M258 122l10 20 M313 102l10 20","ls-cadline");
    return art;
  }

  function steel(scene,finished) {
    if(scene==="support")return path("M130 180V75H350V180","ls-heavy")+(finished?path("M107 181h45m-43 9 9-9m3 9 9-9m3 9 9-9","ls-change"):"")+label(101,214,"Узел 1")+label(324,214,"Узел 2");
    return poly([[75,189],[308,89],[406,145],[175,241]],"ls-room")+path("M128 206v-30 M350 136v-31","ls-heavy")+dot(129,177)+dot(350,105)+(finished?poly([[126,169],[348,98],[360,105],[138,179]],"ls-beam")+poly([[138,179],[360,105],[360,120],[138,194]],"ls-frame"):"")+label(98,219,"А")+label(368,113,"Б");
  }
  function graph(finished,lab) {
    const grass=lab.product==="Grasshopper", k=grass?"N":"x";
    return rect(53,76,124,50,"ls-node",6)+label(66,98,"Number Slider")+label(66,117,finished?(grass?"8":"6"):"0","ls-accent-text")+
      rect(273,111,144,76,"ls-node",6)+label(285,139,grass?"Divide Curve":"Point.ByCoordinates")+label(286,165,k,"ls-accent-text")+
      path("M177 100C234 100 207 161 274 161",finished?"ls-change":"ls-dim")+dot(177,100)+dot(274,161);
  }
  function sheet(finished) {
    return rect(81,34,315,200,"ls-paper")+rect(91,44,295,180,"ls-line")+rect(288,188,97,35,"ls-line")+label(300,209,"А101")+
      (finished?path("M139 83h115v67H139Z M139 122h115 M198 83v38","ls-heavy")+label(146,172,"План 1 этажа"):"");
  }
  function table(lab,count,finished) {
    const rows=lab.steps.filter(s=>["tree","field","dialog"].includes(s.zone));
    const accepted=lab.steps.slice(0,count);
    const activeRow=lab.steps[count];
    const current=activeRow && rows.includes(activeRow)?activeRow:rows.filter(s=>accepted.includes(s)).at(-1)||rows[0];
    let tableRows=current?window.BIM_LABS.orderedOptions(current.answer,current.alternatives,lab.id+current.prompt).map(item=>[item,accepted.includes(current)&&item===current.answer?"✓":"·"]):[];
    let heading=lab.file;
    if(lab.id==="lab-revit-schedule"){
      heading=count>=4?"Марка":"Спецификации / Двери";
      tableRows=count>=4?[["Д-01",""],["Д-02",finished?"":"× 2"],...(finished?[["Д-02",""]]:[])]:[["Двери","3"]];
    } else if(lab.scene==="folder"){
      const destination=lab.id==="lab-server-folder"?"Корпус Б":"Проверка / АР.rvt";
      tableRows=[["Проекты / АР.rvt","RVT"],["Проекты / КР.rvt","RVT"]];
      if(finished)tableRows.push([destination,"✓"]);
    } else if(["lock","unlock"].includes(lab.scene)){
      const locked=lab.scene==="lock"?finished:!finished;
      tableRows=[["АР.rvt",locked?"Locked":"Open"],["КР.rvt",lab.scene==="lock"?"Open":"Locked"]];
    } else if(lab.scene==="history"&&lab.id==="lab-server-history"){
      heading="История / Корпус А.rvt";tableRows=[["Анна · 09:10",""],["Анна · 12:24",finished?"✓":""],["Игорь · 12:32",""]];
    }
    let art=rect(42,41,396,188,"ls-paper",5)+rect(42,41,396,33,"ls-header",5)+label(56,62,heading,"ls-white");
    tableRows.forEach(([a,b],i)=>{const y=96+i*30; art+=line(52,y+7,420,y+7,"ls-gridline")+label(57,y,String(a).slice(0,34))+label(367,y,b,"ls-accent-text")});
    if(finished&&!tableRows.length)art+=label(64,126,"✓  "+lab.steps.at(-1).answer,"ls-accent-text");
    return art;
  }
  function solid(finished) {
    return box([-1030,-650,0,2080,1300,finished?1120:22],finished?"ls-beam":"ls-slab")+label(60,225,finished?"3D":"XY","ls-small");
  }
  function camera(finished) {
    return path("M0 150Q101 83 161 134T308 114T480 111V268H0Z","ls-land")+box([-1280,-490,-20,2340,1150,850],"ls-beam")+
      box([-1450,-560,830,2660,1320,135],"ls-slab")+path("M107 187l217-68","ls-dim")+
      (finished?path("M61 73V45h35 M383 45h35v28 M61 198v25h35 M383 223h35v-25","ls-change"):"");
  }
  function revision(finished) {
    return sheet(false)+path("M117 82h230v66H117Z M118 118h229","ls-heavy")+
      path("M170 118v-23a23 23 0 0 1 23 23","ls-original")+
      (finished?path("M227 118v-23a23 23 0 0 1 23 23","ls-change")+label(206,175,"V2 → V3","ls-accent-text"):"");
  }

  function sketch(scene,finished,lab) {
    if(scene==="grid")return plan("base",false)+line(206,55,206,212,finished?"ls-change":"ls-dim")+dot(206,67)+dot(206,204)+(finished?label(215,57,"①","ls-accent-text"):"");
    if(scene==="floor") {
      if(lab.id==="lab-pr-room")return plan("base",false)+path("M243 140h52",finished?"ls-change":"ls-cut")+(finished?label(275,107,"24,0 м²","ls-accent-text"):"");
      return (finished?rect(130,75,220,121,"ls-room"):"")+drawing("contour",finished);
    }
    if(scene==="roof")return rect(102,69,273,130,"ls-room")+(finished?path("M102 134h273 M134 124l-12 10 12 10 M344 124l12 10-12 10","ls-change"):"")+label(133,220,finished?"Два ската":"Контур эскиза");
    if(scene==="phase"||scene==="parameters")return plan("door",true)+(finished?(scene==="phase"?path("M245 117l44 32m0-32l-44 32","ls-original"):dimension(227,303,91,"1 000 мм")):"");
    if(scene==="component"){
      let art=plan("base",false);
      if(finished){const p=lab.steps.find(s=>s.zone==="point").places[0];art+=rect(p[0]*4.8-11,p[1]*2.68-9,22,18,"ls-hit",2)+line(p[0]*4.8-9,p[1]*2.68-7,p[0]*4.8+9,p[1]*2.68+7,"ls-change");}
      return art;
    }
    if(scene==="inspector"&&lab.steps.some(s=>s.zone==="point"))return plan("properties",finished)+(finished?label(69,241,lab.steps.at(-1).answer,"ls-accent-text"):"");
    return "";
  }

  function svg(lab,count,value) {
    const finished=count>=lab.steps.length;
    const s=lab.scene;
    let art;
    const sketchArt=sketch(s,finished,lab);
    if(sketchArt)art=sketchArt;
    else if(["door","window","wall","isolate","issue","properties"].includes(s) && lab.family!=="navis")art=plan(s,finished);
    else if(s==="level")art=elevation(finished,value);
    else if(s==="sheet")art=sheet(finished);
    else if(s==="revision"&&lab.source==="docs")art=lab.id==="lab-en-version"?sheet(finished):revision(finished);
    else if(["offset","distance","contour","layers"].includes(s))art=drawing(s,finished,value);
    else if(["clash","clearance","federation","selection","section","timeline","viewpoint","duct","scale"].includes(s)||lab.family==="navis"&&s==="properties")art=navis(s,finished,value,lab,count);
    else if(["terrain","breakline","alignment","profile","corridor"].includes(s))art=terrain(s,finished);
    else if(["beam","support"].includes(s))art=steel(s,finished);
    else if(s==="graph")art=graph(finished,lab);
    else if(s==="extrusion")art=solid(finished);
    else if(s==="camera")art=camera(finished);
    else art=table(lab,count,finished);
    return '<svg class="ls-svg" viewBox="0 0 480 268" aria-hidden="true"><g>'+art+'</g></svg>';
  }
  window.BIM_LAB_SCENE = { svg };
})();
