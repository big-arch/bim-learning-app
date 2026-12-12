// Сценарий офиса. Время идёт, только пока сцена видна.
// Положение героя хранится как доля ширины, шаг рассчитывается в координатах рисунка.
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const cast = window.BIM_HEROES.chars;
  const waiting = { cat: "read", bot: "work", owl: "read", beaver: "work", engineer: "work" };
  const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const pause = icon("M8 5v14M16 5v14");
  const play = icon("M7 4l12 8-12 8z");
  const cube = icon("M12 2 22 7v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10");
  const shuffle = icon("M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3.5-2 5-4m2-4c1.5-2 3-4 5-4h3m-3-3 3 3-3 3");
  let paused = false;
  let roster = 0;

  function mount(scene, options) {
    const el = scene.querySelector(".hero-stage");
    const controls = scene.closest(".studio-dashboard").querySelector(".crew-controls");
    const count = Math.max(1, Math.min(3, options.count || 3));
    const lead = cast.find(hero => hero.id === options.id) || cast[0];
    const guests = ["cat","owl","bot","beaver","engineer"].map(id => cast.find(hero => hero.id === id)).filter(hero => hero !== lead);
    const order = [...options.talks];
    let crew, raf, last, elapsed = 0, step = 0, exchange = 0;
    let visible = false, running = false, mode, sequenceTime, dialog;
    let span = 0, speaker = null, greet = true;
    let model = null, pending = false, disposed = false, inspecting = false;
    controls.innerHTML = '<button type="button" class="crew-model-open" aria-haspopup="dialog" hidden>' +
      cube + '3D-модель</button>' +
      (count > 1 ? `<button type="button" class="crew-next" title="Сменить команду" aria-label="Сменить команду">${shuffle}<span>Сменить команду</span></button>` : "") +
      '<button type="button" class="crew-pause"></button>';
    const pauseBtn = controls.querySelector(".crew-pause");
    const nextBtn = controls.querySelector(".crew-next");
    el.innerHTML = '<button class="crew-scan" type="button" aria-label="Подсветить модель здания" title="Подсветить модель здания"></button>' +
      '<div class="crew-speech" aria-live="polite" aria-atomic="true"></div>';
    const speech = el.querySelector(".crew-speech");
    const scanButton = el.querySelector(".crew-scan");
    const expand = controls.querySelector(".crew-model-open");

    function pose(actor, state) {
      if (state === actor.state) return;
      if (!actor.art.firstChild || options.pixel) {
        actor.art.innerHTML = options.draw(actor.id, state, actor.level);
      } else {
        const svg = actor.art.firstChild;
        svg.classList.replace("st-" + actor.state, "st-" + state);
        svg.setAttribute("aria-label", actor.name + ", " + window.BIM_HEROES.states.find(s => s.id === state).title.toLowerCase());
      }
      actor.state = state;
    }

    function createActor(info, i) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "actor" + (i === 0 ? " at-desk" : "");
      button.dataset.i = i;
      button.dataset.character = info.id;
      button.setAttribute("aria-label", info.name + ". Поговорить");
      button.innerHTML = '<span class="actor-art" aria-hidden="true"></span>';
      el.append(button);
      const x = i === 0 ? .727 : i === 2 ? .367 : count === 2 ? .272 : .136;
      const actor = {
        ...info, i, button, art: button.firstChild, x, home: x, level: i ? 0 : options.level,
        state: null, walk: null, clicks: 0
      };
      pose(actor, i === 0 ? "work" : "idle");
      actor.limbs = options.pixel ? [] : [".step-l", ".step-r", ".limb-l", ".limb-r", ".posture"].map(s => button.querySelector(s));
      button.addEventListener("click", () => react(actor));
      return actor;
    }

    function position(actor) {
      actor.button.style.transform = `translate3d(${(actor.x*span).toFixed(2)}px,0,0) translateX(-50%)`;
    }

    function layout() {
      span = el.clientWidth;
      el.style.setProperty("--office-height",el.clientHeight + "px");
      for (const actor of crew) {
        position(actor);
        actor.scale = 152 / Math.max(1,actor.button.offsetWidth);
      }
      // Рот находится на 47 единиц выше клавиатуры, переводим в координаты стола.
      const ratio = 320 / (Math.max(1,span) * .57 * crew[0].scale);
      scene.querySelector(".desk-svg").style.setProperty("--lift-y", (22 - 47*ratio) + "px");
      if (speaker) placeSpeech();
    }

    function stopWalk(actor) {
      actor.walk = null;
      actor.button.classList.remove("walking");
      for (const part of actor.limbs) part.style.removeProperty("transform");
    }

    function walkTo(actor, destination) {
      if (!actor || !running || Math.abs(destination - actor.x) < .01) return;
      pose(actor,"idle");
      const length = Math.abs(destination - actor.x) * span * actor.scale;
      actor.walk = { from: actor.x, destination, duration: Math.max(.85, length/106), t: 0, length };
      actor.button.classList.add("walking");
    }

    function walkFrame(actor, dt) {
      const path = actor.walk;
      path.t += dt;
      const t = Math.min(1,path.t/path.duration);
      // Плавный разгон и торможение. Опорная стопа движется против корпуса.
      const progress = t*t*(3 - 2*t);
      actor.x = path.from + (path.destination-path.from)*progress;
      position(actor);
      if (t === 1) return stopWalk(actor);
      if (options.pixel) return;
      const direction = Math.sign(path.destination-path.from);
      const stride = path.length * progress / 54;
      const blend = Math.min(1, t*8, (1-t)*8);
      const [legL,legR,armL,armR,body] = actor.limbs;
      for (const [index,leg] of [legL,legR].entries()) {
        const f = (stride + index*.5) % 1;
        const lift = f < .5 ? 0 : Math.sin((f-.5)*Math.PI*2);
        const dx = f < .5 ? 13.5-54*f : -13.5*Math.cos((f-.5)*Math.PI*2);
        const side = index === 0 ? -1 : 1;
        leg.style.transform = `translate(${side*direction*dx*blend}px,${-lift*8*blend}px) rotate(${lift*side*direction*12}deg)`;
      }
      const swing = direction*Math.cos(stride*Math.PI*2)*27*blend;
      armL.style.transform = armR.style.transform = `rotate(${swing}deg)`;
      body.style.transform = `translateY(${-Math.abs(Math.sin(stride*Math.PI*2))*3*blend}px) rotate(${direction*3*blend}deg)`;
    }

    function placeSpeech() {
      const half = speech.offsetWidth/2;
      const anchor = speaker.x*span;
      const x = Math.max(half+8, Math.min(span-half-8, anchor));
      speech.style.left = x+"px";
      speech.style.setProperty("--pointer", (anchor-x)+"px");
      const lead = crew[0];
      const overDesk = x + half > lead.x * span - lead.button.offsetWidth * .37;
      const top = overDesk ? Math.min(lead.button.offsetTop,speaker.button.offsetTop) : speaker.button.offsetTop;
      speech.style.bottom = Math.min(el.clientHeight-speech.offsetHeight-9, el.clientHeight - top + 9) + "px";
    }

    function silence() {
      if (speaker) speaker.button.classList.remove("speaking");
      speaker = null;
      speech.classList.remove("show");
      speech.removeAttribute("data-speaker");
    }

    function say(actor,text,manual=false) {
      silence();
      speaker = actor;
      actor.button.classList.add("speaking");
      speech.setAttribute("aria-live",manual ? "polite" : "off");
      speech.textContent = text;
      speech.dataset.speaker = actor.id;
      speech.dataset.lead = String(actor.i === 0);
      placeSpeech();
      speech.classList.add("show");
    }

    function resetActions() {
      silence();
      scene.classList.remove("coffee-break");
      for (const a of crew) {
        if (a.walk) stopWalk(a);
        a.button.classList.remove("reacting","looking-up","listening","watch-left","watch-right");
      }
    }

    function setMode(id, duration, lighting) {
      resetActions();
      mode = id;
      sequenceTime = duration;
      elapsed = 0;
      scene.dataset.office = lighting;
    }

    function react(actor) {
      setMode("response",4,"idea");
      const lines = actor.i === 0 ? options.lines() : actor.phrases;
      const n = actor.clicks++;
      const action = ["cheer", waiting[actor.id], "celebrate"][n % 3];
      pose(actor,action);
      if (action === "cheer") actor.button.classList.add("reacting");
      for (const a of crew) {
        if (a === actor) continue;
        pose(a,"idle");
        a.button.classList.add("listening", a.x < actor.x ? "watch-right" : "watch-left");
      }
      say(actor,lines[n % lines.length],true);
    }

    function scan(line) {
      setMode("scan",3.8,"scan");
      for (const actor of crew) {
        pose(actor,"idle");
        actor.button.classList.add("looking-up");
      }
      say(crew[0],line || "Сверяем этажи. Видишь подсвеченный уровень?",true);
    }

    function startWorking() {
      setMode("work",4.8,"work");
      pose(crew[0],"work");
      for (const actor of crew.slice(1)) {
        const retreat = Math.abs(actor.x - actor.home) > .012;
        if (retreat) walkTo(actor,actor.home);
        else pose(actor,waiting[actor.id]);
      }
    }

    // Одна временная шкала управляет репликами, шагами и реакциями.
    // Смена страницы и пауза не оставляют запланированных ответов.
    function advance() {
      const [main, first, second] = crew;
      if (mode === "welcome") return startWorking();
      if (mode === "response" || mode === "scan" || mode === "answer" || mode === "break") return startWorking();
      if (mode === "approach") {
        setMode("question",3.3,"idea");
        const visitor = second || first;
        pose(main,"idle");
        main.button.classList.add("listening","watch-left");
        visitor.button.classList.add("watch-right");
        say(visitor,dialog[0]);
      } else if (mode === "question") {
        setMode("answer",3.6,"scan");
        say(main,dialog[1]);
        (second || first).button.classList.add("listening","watch-right");
        main.button.classList.add("looking-up");
      } else if (mode === "work") {
        if (count > 1 && step%2 === 0) {
          setMode("approach",2.1,"work");
          dialog = order[exchange++ % order.length];
          walkTo(second || first,.497);
          if (second) walkTo(first,.233);
        } else {
          setMode("break",4.3,"rest");
          pose(main,["coffee","read","game","cheer"][Math.floor(step/2)%4]);
          scene.classList.toggle("coffee-break",main.state === "coffee" && !options.pixel);
          if (first) pose(first, step%4 === 1 ? "work" : "read");
          if (second) pose(second, step%4 === 1 ? "read" : "game");
        }
        step++;
      }
    }

    function frame(now) {
      if (!running) return;
      const dt = Math.min(.08, (now-last)/1000);
      last = now;
      model?.tick(dt);
      if (inspecting) {
        raf = requestAnimationFrame(frame);
        return;
      }
      elapsed += dt;
      for (const actor of crew) if (actor.walk) walkFrame(actor,dt);
      if (mode === "work" && elapsed > 2.1) {
        for (const guest of crew.slice(1)) if (!guest.walk && guest.state === "idle") pose(guest,waiting[guest.id]);
      }
      if (elapsed >= sequenceTime && !crew.some(a => a.walk)) advance();
      raf = requestAnimationFrame(frame);
    }

    // Не загружаем рендерер до появления бюро на экране.
    function loadModel() {
      if (pending || disposed) return;
      pending = true;
      import("./office-model.js?v=33").then(api => {
        if (disposed || !scene.isConnected) return;
        model = api.mount(scene,scanButton,expand,{
          scan,
          inspect(open) {
            inspecting = open;
            if (!disposed) updatePlayback();
          }
        });
        model?.pause(!running);
      }).catch(error => console.warn("Бюро использует векторную модель",error));
    }

    function updatePlayback() {
      cancelAnimationFrame(raf);
      running = (visible || inspecting) && !paused && !document.hidden && !reduced.matches;
      if (visible && !document.hidden) loadModel();
      model?.pause(!running);
      scene.classList.toggle("is-paused", !running || inspecting);
      pauseBtn.hidden = reduced.matches;
      pauseBtn.title = paused ? "Продолжить" : "Пауза";
      pauseBtn.setAttribute("aria-label",pauseBtn.title);
      pauseBtn.innerHTML = (paused ? play : pause) + "<span>" + pauseBtn.title + "</span>";
      if (!running) return;
      last = performance.now();
      if (greet && !inspecting) {
        greet = false;
        say(crew[0],options.lines()[0]);
      }
      raf = requestAnimationFrame(frame);
    }

    function setup() {
      el.querySelectorAll(".actor").forEach(node => node.remove());
      crew = [lead, ...guests.slice(roster), ...guests.slice(0,roster)].slice(0,count).map(createActor);
      layout();
      setMode("welcome",4.2,"idea");
      const asleep = options.base === "sleep";
      crew.forEach(actor => pose(actor,asleep || options.base === "celebrate" ? options.base :
        actor.i === 0 ? "cheer" : actor.i === 1 ? "idle" : "read"));
      step = 0;
      greet = true;
      updatePlayback();
    }

    pauseBtn.onclick = () => { paused = !paused; updatePlayback(); };
    if (nextBtn) nextBtn.onclick = () => { roster = (roster + count-1) % guests.length; setup(); };
    scanButton.onclick = event => model ? model.click(event) : scan();
    setup();
    const bounds = new ResizeObserver(layout);
    bounds.observe(el);
    const visibility = new IntersectionObserver(entries => {
      const entry = entries[entries.length-1];
      visible = entry.isIntersecting && entry.intersectionRatio >= .15;
      updatePlayback();
    },{threshold: .15});
    visibility.observe(scene);
    reduced.addEventListener("change",updatePlayback);
    document.addEventListener("visibilitychange",updatePlayback);
    return () => {
      disposed = true;
      running = false;
      model?.dispose();
      cancelAnimationFrame(raf);
      bounds.disconnect();
      visibility.disconnect();
      reduced.removeEventListener("change",updatePlayback);
      document.removeEventListener("visibilitychange",updatePlayback);
    };
  }

  window.BIM_STAGE = { mount };
})();
