// Учебный корпус в метрах. Начало координат совпадает с уровнем первого этажа.
// Геометрия построена здесь, отдельный сервер моделей не требуется.
import * as THREE from "./vendor/three-r187.min.js";
import { makeBot } from "./office-bot.js";

const storeys = [
  ["Этаж 1", "±0,000 м", "Высота этажа составляет 3,3 м. Отсчитайте два этажа от нулевой отметки и сверьте результат с уровнем третьего этажа.", "eng-revit-monitor", "Мониторинг уровней в Revit"],
  ["Этаж 2", "+3,300 м", "В перекрытии есть лестничный проём. Проследите его внутренний контур и сравните с внешней границей плиты.", "lab-revit-floor", "Контур перекрытия в Revit"],
  ["Этаж 3", "+6,600 м", "Снимите остекление и рассмотрите оранжевый воздуховод. Какой запас нужен для изоляции в проёме перегородки?", "duct-opening", "Подобрать проём для воздуховода"],
  ["Кровля", "+9,900 м", "Посмотрите на верхнюю плиту и выход на кровлю. Здесь кровля плоская. В упражнении постройте скатную и проверьте направление стока воды.", "lab-revit-roof", "Настроить скаты в Revit"]
];

export function building() {
  const root = new THREE.Group();
  const unit = new THREE.BoxGeometry();
  // Постоянный свет сверху и сбоку, без пересчёта освещения при вращении камеры.
  const normal = unit.attributes.normal, shades = [];
  for(let i=0;i<normal.count;i++) {
    const k = normal.getY(i)>.5 ? 1 : Math.abs(normal.getX(i))>.5 ? .55 : .78;
    shades.push(k,k,k);
  }
  unit.setAttribute("color", new THREE.Float32BufferAttribute(shades,3));
  const boxEdges = new THREE.EdgesGeometry(unit);
  const vertices = boxEdges.attributes.position;
  const matrix = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const palette = {
    slab:   [0x218fd9, 0xd6e8ff, 0x90fcff, .49],
    frame:  [0x69e5ff, 0x96c2ee, 0xc3fcff, .7],
    bars:   [0x69e5ff, 0x96c2ee, 0xc3fcff, .7],
    core:   [0x229dc1, 0x4986c8, 0x72dfee, .5],
    glass:  [0x2588db, 0x237bb3, 0x59c8fa, .22],
    system: [0xffaf59, 0xff913a, 0xffe0a6, .9]
  };
  const levels = [], groups = [], targets = [];
  for (let index=0; index<4; index++) {
    const level = new THREE.Group();
    const boxes = {};
    const add = (kind,x,y,z,w,h,d) => (boxes[kind] ||= []).push([x,y,z,w,h,d]);
    levels.push(level);
    root.add(level);
    if (index === 0) add("slab",0,0,0,12,.26,8);
    else {
      // Проём x = −5…−2, z = −3…−1. Ни одна из четырёх плит не перекрывает проём.
      add("slab",0,0,-3.5,12,.26,1);
      add("slab",0,0,1.5,12,.26,5);
      add("slab",-5.5,0,-2,1,.26,2);
      add("slab",2,0,-2,8,.26,2);
    }
    if (index < 3) {
      for (const x of [-5.65,-1.9,1.9,5.65]) {
        for (const z of [-3.65,0,3.65]) add("frame",x,1.65,z,.26,3.04,.26);
        add("frame",x,3.04,0,.27,.26,7.55);
      }
      for (const z of [-3.8,3.8]) {
        add("glass",0,1.65,z,11.6,2.98,.05);
        for(let j=-4;j<=4;j++) add("bars",j*1.28,1.65,z,.045,3,.08);
      }
      for (const x of [-5.8,5.8]) {
        add("glass",x,1.65,0,.05,2.98,7.6);
        for (let j=-2; j<=2; j++) add("bars",x,1.65,j*1.26,.08,3,.045);
      }
      // Два марша с промежуточной площадкой.
      for(let i=0;i<8;i++) {
        add("core",-2.16-i*.29,.235+i*.205,-1.53,.29,.21,.91);
        add("core",-4.2+i*.29,1.86+i*.205,-2.48,.29,.21,.91);
      }
      add("core",-4.67,1.64,-2,.66,.17,1.9);
      add("core",3.65,1.65,-1.85,1.6,3.04,1.7);
      if (index===2) {
        // Перегородка с отверстием 760 × 500 мм, канал 600 × 300 мм. Оси как в третьем задании тренажёра.
        add("core",0,1.65,.31,.18,3.04,1.62);
        add("core",0,1.65,2.69,.18,3.04,1.62);
        add("core",0,1.105,1.5,.18,1.95,.76);
        add("core",0,2.875,1.5,.18,.59,.76);
        add("system",.5,2.35,1.5,9.6,.3,.6);
        add("system",3.1,2.35,-.49,.45,.3,3.38);
        add("system",-3.4,2.35,.1,.3,.3,2.8);
      }
    } else {
      for(const z of [-3.93,3.93]) add("frame",0,.31,z,12,.36,.13);
      for(const x of [-5.93,5.93]) add("frame",x,.31,0,.13,.36,7.74);
      add("core",-3.5,1.2,-2,3.28,2.2,2.4);
      add("slab",-3.5,2.36,-2,3.6,.15,2.7);
      for(const x of [2.35,4.05]) {
        add("core",x,.61,-1.86,1.34,1,1.68);
        add("frame",x,1.14,-1.86,.94,.08,1.19);
      }
      add("system",3.2,.38,.15,1.9,.39,.52);
    }

    // Одинаковые элементы одного слоя рисуются за один вызов.
    for (const [kind, parts] of Object.entries(boxes)) {
      const faces = new THREE.InstancedMesh(unit, new THREE.MeshBasicMaterial({
        transparent:true, vertexColors:true, depthWrite:false
      }), parts.length);
      const coords = [];
      parts.forEach(([x,y,z,w,h,d],i)=>{
        matrix.makeScale(w,h,d).setPosition(x,y,z);
        faces.setMatrixAt(i,matrix);
        // Тонкие импосты видны без дублирования линий.
        if (kind === "bars") return;
        for (let k=0;k<vertices.count;k++) {
          point.fromBufferAttribute(vertices,k).applyMatrix4(matrix);
          coords.push(point.x,point.y,point.z);
        }
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(coords,3));
      const edges = new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({transparent:true,depthWrite:false}));
      edges.renderOrder = 5;
      faces.userData.floor = index;
      faces.userData.kind = kind;
      level.add(faces,edges);
      targets.push(faces);
      groups.push({kind, index, faces, edges});
    }
  }
  boxEdges.dispose();
  const cut = new THREE.Mesh(new THREE.BoxGeometry(12.35,.052,8.28), new THREE.MeshBasicMaterial({
    color:0x98ffff,transparent:true,opacity:.45,depthWrite:false
  }));
  cut.renderOrder=6;
  root.add(cut);
  function style(large, selected, glass) {
    for(const {kind,index,faces,edges} of groups) {
      const [small,full,outline,alpha]=palette[kind];
      const focus = index === selected;
      const dim = selected !== -1 && !focus;
      edges.visible = faces.visible = glass || (kind !== "glass" && kind !== "bars");
      faces.material.color.set(large ? full : small);
      faces.material.opacity = dim ? .075 : kind === "glass" ? (large ? .16 : .11) : large ? .89 : alpha;
      faces.material.depthWrite = large && kind !== "glass" && !dim;
      edges.material.color.set(focus && kind !== "system" ? 0x79fff5 : outline);
      edges.material.opacity = dim ? .16 : kind === "glass" ? .5 : kind === "frame" && !large ? .54 : .92;
    }
  }
  function dispose() {
    for (const {faces,edges} of groups) {
      edges.geometry.dispose();
      edges.material.dispose();
      faces.material.dispose();
      faces.dispose();
    }
    unit.dispose();
    cut.geometry.dispose();
    cut.material.dispose();
  }
  return {root, levels, cut, targets, style, dispose};
}


function makeInspector() {
  const dialog = document.createElement("dialog");
  dialog.className = "model-inspector";
  dialog.setAttribute("aria-labelledby","building-title");
  dialog.innerHTML = `<header><h2 id="building-title">Учебный корпус</h2>
      <button type="button" data-close aria-label="Закрыть модель">×</button></header>
    <div class="inspect-grid">
      <div class="inspect-area" tabindex="0" aria-label="Вращайте модель мышью, пальцем или стрелками">
        <button type="button" class="inspect-bot" aria-label="BIM-бот покажет следующий уровень" title="Показать следующий уровень"></button>
        <div class="inspect-hint">Вращайте модель и выбирайте этаж</div>
        <div class="inspect-actions">
          <button class="inspect-isolate" type="button" hidden>Уровень крупно</button>
          <button class="inspect-reset" type="button">Исходный вид</button>
        </div>
      </div>
      <div class="inspect-tools">
        <div class="level-picker" role="group" aria-label="Выбор уровня">
          ${storeys.map(([label,height],i)=>`<button data-level="${i}" type="button" aria-pressed="false">${label}<small>${height}</small></button>`).join("")}
        </div>
        <label class="inspect-spacing">Раздвинуть этажи<input type="range" min="0" max="100" value="0"></label>
        <label><input type="checkbox" checked>Показать остекление</label>
        <div class="inspect-notes" aria-live="polite"></div>
      </div>
    </div>`;
  return dialog;
}

export function mount(scene, scan, expand, hooks) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2",{alpha:true,antialias:true,powerPreference:"low-power"});
  if (!gl) return null;
  const renderer = new THREE.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.setClearColor(0x000000,0);
  const world = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-10,10,10,-10,.1,120);
  const model = building();
  world.add(model.root);
  const bot = makeBot();
  camera.add(bot.root);
  const ray = new THREE.Raycaster();
  const dialog = makeInspector();
  const area = dialog.querySelector(".inspect-area");
  const notes = dialog.querySelector(".inspect-notes");
  const guide = dialog.querySelector(".inspect-bot");
  const isolate = dialog.querySelector(".inspect-isolate");
  const spacing = dialog.querySelector("input[type=range]");
  const glass = dialog.querySelector("input[type=checkbox]");
  const levelButtons = dialog.querySelectorAll("[data-level]");
  const controller = new AbortController();
  const signal = controller.signal;
  const on = (node,type,fn) => node.addEventListener(type,fn,{signal});
  const view = document.createElement("div");
  view.className = "office-projection";
  view.append(canvas);
  scene.querySelector(".nh-scene-bg").append(view);
  document.body.append(dialog);
  canvas.setAttribute("aria-hidden","true");

  let yaw=.68, pitch=.39, spread=0, goal=0, selected=-1, elapsed=0;
  let drag=null, renderDue=0, resumeAt=0, dead=false, paused=true;
  let large=false, skipClick=false, aspect=1, solo=false;
  let botTime=0, botY=0, targetY=0, gesture=0, animating=false;

  function render() {
    if(dead || gl.isContextLost()) return;
    const height = solo ? (selected === 3 ? 2.6 : 3.45) : 12.6+spread*5.7;
    const radius = Math.hypot(6.2,4.15);
    const projected = height*Math.cos(pitch)+2*radius*Math.sin(pitch);
    const size = large ? Math.max(2*radius/(aspect*.76),projected*(area.clientHeight < 340 ? 1.39 : 1.3))
                       : Math.max(2*radius/aspect,projected)*1.07;
    const width = size*aspect, offset = large ? width*.065 : 0;
    camera.left = -width/2-offset;
    camera.right = width/2-offset;
    camera.top = size/2;
    camera.bottom = -size/2;
    camera.updateProjectionMatrix();
    const dist = Math.cos(pitch)*40;
    camera.position.set(dist*Math.sin(yaw),Math.sin(pitch)*40,dist*Math.cos(yaw));
    camera.lookAt(0,0,0);
    model.root.position.y = .13-height/2;
    model.levels.forEach((level,i)=>{
      level.visible = !solo || selected===i;
      level.position.y = solo ? 0 : i*(3.3+spread*1.9);
    });
    if (large) {
      // Бот слева от модели указывает на отметку выбранного уровня.
      const y = selected < 0 ? 0 : model.root.position.y+model.levels[selected].position.y+1.5;
      targetY = selected < 0 ? .2 : Math.max(-.26, Math.min(.26,y*Math.cos(pitch)/size));
      if (!animating) botY = targetY;
      bot.root.position.set(-width*.37-offset,botY*size,-18);
      guide.style.transform = "translate(-50%,-50%) translateY(" + (-botY*area.clientHeight).toFixed(1) + "px)";
      bot.root.scale.setScalar(Math.min(size*.106,width*.104));
      bot.pose(botTime,animating ? gesture : (selected<0 ? 0 : 1),selected);
    }
    model.cut.visible = !large;
    model.cut.position.y = (.5+.49*Math.sin(elapsed*1.52)) * (height-2.38);
    model.cut.material.opacity = scene.dataset.office==="scan" ? .78 : .27;
    renderer.render(world,camera);
  }

  function resize() {
    const host = large ? area : view;
    const w=host.clientWidth, h=host.clientHeight;
    if (!w || !h || dead) return;
    aspect=w/h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1,2));
    renderer.setSize(w,h,false);
    render();
  }
  const bounds = new ResizeObserver(resize);
  bounds.observe(view);
  bounds.observe(area);

  function updateSelection(id) {
    if (id !== selected) gesture=1;
    if (solo && id !== selected && id>=0) focusLevel(id);
    selected=id;
    if (id<0) solo=false;
    isolate.hidden=id<0;
    isolate.textContent=solo ? "Всё здание" : "Уровень крупно";
    for(const btn of levelButtons) btn.setAttribute("aria-pressed",String(+btn.dataset.level===id));
    const item = storeys[id];
    notes.innerHTML = item ? `<b>${item[0]} · ${item[1]}</b><p>${item[2]}</p><a href="#/lesson/${item[3]}">${item[4]} →</a>` :
      "<b>Три этажа и кровля</b><p>Нажимайте на BIM-бота, чтобы пройти по этажам. Можно также выбрать уровень на модели или в списке.</p>";
    model.style(large,id,glass.checked);
    render();
  }

  function open() {
    if(dead || large) return;
    large=true;
    world.add(camera);
    gesture=1;
    hooks.inspect(true);
    area.prepend(canvas);
    spread=goal;
    spacing.value=String(Math.round(goal*100));
    glass.checked=true;
    updateSelection(-1);
    dialog.showModal();
    resize();
    area.focus({preventScroll:true});
  }
  function close() {
    if (dead || !large) return;
    large=false;
    world.remove(camera);
    solo=false;
    drag=null;
    view.append(canvas);
    pitch=.39;
    scan.setAttribute("aria-pressed",String(goal>0));
    selected=-1;
    model.style(false,-1,true);
    resize();
    hooks.inspect(false);
    expand.focus({preventScroll:true});
  }

  function toggle() {
    if(large || dead) return;
    goal=goal > 0 ? 0 : 1;
    if(paused) spread=goal;
    resumeAt=elapsed+3;
    scan.setAttribute("aria-pressed",String(goal>0));
    hooks.scan(goal ? "Раздвинули этажи. Видишь трассу воздуховода?" : "Этажи собраны. Проверь, как совпали колонны.");
    render();
  }

  function rotate(dx,dy) {
    yaw+=dx;
    if(large) pitch=Math.min(1.35,Math.max(.05,pitch+dy));
    resumeAt=elapsed+4;
    render();
  }

  function bindOrbit(host) {
    on(host,"pointerdown",e=>{
      if(drag || !e.isPrimary || e.button!==0 || (host===area && e.target.closest("button"))) return;
      skipClick=false;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
      host.setPointerCapture(e.pointerId);
    });
    on(host,"pointermove",e=>{
      if(!drag || drag.id!==e.pointerId || !host.clientWidth) return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.moved && Math.hypot(dx,dy)<5) return;
      drag.moved=true;
      drag.x=e.clientX;
      drag.y=e.clientY;
      rotate(-dx*4.5/host.clientWidth,dy*3/host.clientHeight);
    });
    on(host,"pointerup",e=>{
      if(!drag || drag.id!==e.pointerId) return;
      skipClick=drag.moved;
      drag=null;
      if(!large || skipClick || !canvas.clientWidth) return;
      const rect=canvas.getBoundingClientRect();
      const point = new THREE.Vector2((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height);
      ray.setFromCamera(point,camera);
      const hit=ray.intersectObjects(model.targets.filter(m=>m.visible && m.parent.visible),false)[0];
      updateSelection(hit ? hit.object.userData.floor : -1);
    });
    on(host,"lostpointercapture",()=>{drag=null;});
    on(host,"keydown",e=>{
      const keys={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]};
      if(!Object.hasOwn(keys,e.key) || e.target!==host) return;
      e.preventDefault();
      rotate(...keys[e.key]);
    });
  }

  function focusLevel(id) {
    pitch=id===2 ? .3 : .66;
    yaw=id===2 ? .87 : .45;
  }

  function reset() {
    yaw=.68; pitch=.39; spread=goal=0;
    spacing.value="0";
    glass.checked=true;
    updateSelection(-1);
  }

  function dispose() {
    if(dead) return;
    dead=true;
    controller.abort();
    bounds.disconnect();
    if(dialog.open) {
      dialog.close();
      hooks.inspect(false);
    }
    dialog.remove();
    view.remove();
    scene.classList.remove("has-model");
    expand.hidden=true;
    scan.removeAttribute("aria-pressed");
    scan.setAttribute("aria-label","Подсветить модель здания");
    scan.title="Подсветить модель здания";
    bot.dispose();
    model.dispose();
    renderer.dispose();
    if(!gl.isContextLost())renderer.forceContextLoss();
  }

  bindOrbit(area);
  bindOrbit(scan);
  on(canvas,"webglcontextlost",dispose);
  on(expand,"click",open);
  on(dialog.querySelector("[data-close]"),"click",()=>dialog.close());
  on(dialog,"close",close);
  on(dialog,"click",e=>{
    if (e.target.closest("a")) dialog.close();
    if (e.target===dialog) {
      const rect=dialog.getBoundingClientRect();
      if(e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom)dialog.close();
    }
  });
  on(dialog.querySelector(".inspect-reset"),"click",reset);
  on(guide,"click",()=>updateSelection((selected+1)%storeys.length));
  on(isolate,"click",()=>{
    solo=!solo;
    if(solo) focusLevel(selected);
    updateSelection(selected);
  });
  on(spacing,"input",()=>{
    solo=false;
    spread=goal=Number(spacing.value)/100;
    updateSelection(selected);
  });
  on(glass,"change",()=>updateSelection(selected));
  for(const btn of levelButtons)on(btn,"click",()=>{
    const id=Number(btn.dataset.level);
    updateSelection(selected===id ? -1 : id);
  });

  model.style(false,-1,true);
  resize();
  scene.classList.add("has-model");
  expand.hidden=false;
  scan.setAttribute("aria-pressed","false");
  scan.setAttribute("aria-label","Раздвинуть этажи. Стрелки влево и вправо вращают корпус");
  scan.title="Тяните, чтобы вращать. Нажмите, чтобы раздвинуть этажи";
  return {
    click(e) {
      if(dead) return hooks.scan();
      if(e.detail && skipClick) {skipClick=false;return;}
      toggle();
    },
    pause(value) {
      paused=value;
      animating=large && !paused;
      if(paused && !large && spread!==goal){ spread=goal; render(); }
    },
    tick(dt) {
      if(paused || dead) return;
      renderDue-=dt;
      if(renderDue>.0001) return;
      const step=1/30-renderDue;
      renderDue=1/30;
      if(large) {
        botTime+=step;
        gesture=Math.max(0,gesture-step*.88);
        botY+=(targetY-botY)*(1-Math.exp(-9*step));
        render();
        return;
      }
      elapsed+=step;
      if(!drag && elapsed>resumeAt) yaw+=step*.084;
      spread+=(1-Math.exp(-6*step))*(goal-spread);
      if(Math.abs(goal-spread)<.001) spread=goal;
      render();
    },
    dispose
  };
}
