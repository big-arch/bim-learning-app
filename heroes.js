// Пять компаньонов BIM Academy. У каждого свой силуэт и характерные жесты.
(function () {
  "use strict";

  const CHARS = [
    {
      id: "engineer",
      name: "Инженер",
      role: "Трудяга в каске",
      desc: "Чертит, сверяет оси, пьёт кофе и всегда знает, что делать дальше.",
      phrases: [
        "Сначала оси и уровни — потом всё остальное.",
        "Синхронизировался? Тогда можно и за кофе.",
        "Ошибка в тесте дешевле ошибки на стройке.",
        "Ещё пара вопросов — и цель дня закрыта!"
      ]
    },
    {
      id: "cat",
      name: "Кот-архитектор",
      role: "Ленивый и милый",
      desc: "Спит на клавиатуре, сидит в коробке-кубе и иногда даже помогает.",
      phrases: [
        "Мур. Можно я полежу на твоей модели?",
        "Purge unused — это я про свою миску.",
        "Коллизия: я и твоя клавиатура.",
        "Ещё один урок — и спим. Вместе."
      ]
    },
    {
      id: "bot",
      name: "BIM-бот",
      role: "Технарь",
      desc: "Сканирует модель лучом, ищет коллизии, мигает антенной и подзаряжается.",
      phrases: [
        "Сканирую… прогресс дня: в норме.",
        "Коллизий не обнаружено. Продолжаем.",
        "Рекомендация: 10 вопросов в день.",
        "Заряд 100%. А у тебя?"
      ]
    },
    {
      id: "owl",
      name: "Сова-наставник",
      role: "Мудрая",
      desc: "Читает чертежи, расправляет крылья и отвечает на вопросы.",
      phrases: [
        "Повторение — мать учения. И LOD 300.",
        "Мудрый инженер сначала читает EIR.",
        "Ночью лучше спать, а не синхронизироваться.",
        "Хороший вопрос — половина ответа."
      ]
    },
    {
      id: "beaver",
      name: "Бобр-строитель",
      role: "Весёлый",
      desc: "Сверяет размеры на чертеже и подбадривает команду.",
      phrases: [
        "Бревно к бревну — урок к уроку!",
        "Стену строю. Многослойную, как учили.",
        "Плотину тоже не за день строят. Не сдавайся!",
        "Проём в стене? Сейчас прогрызу."
      ]
    }
  ];

  const STATES = [
    { id: "idle", title: "Ждёт", eyes: "open", mouth: "smile" },
    { id: "coffee", title: "Пьёт кофе", eyes: "open", mouth: "small" },
    { id: "work", title: "Работает", eyes: "down", mouth: "small" },
    { id: "read", title: "Читает", eyes: "down", mouth: "small" },
    { id: "game", title: "Играет в комп", eyes: "open", mouth: "open" },
    { id: "sleep", title: "Спит", eyes: "closed", mouth: "small" },
    { id: "cheer", title: "Подбадривает", eyes: "happy", mouth: "smile" },
    { id: "celebrate", title: "Празднует", eyes: "happy", mouth: "open" }
  ];

  const RANKS = [
    { level: 0, title: "Стажёр" },
    { level: 2, title: "Моделлер" },
    { level: 4, title: "BIM-координатор" },
    { level: 6, title: "BIM-эксперт" }
  ];

  // Локальные координаты 152 × 174. Глаза, суставы, хвост и реквизит
  // имеют свои опорные точки. Поза меняется без пересборки фигуры.
  const colors = {
    amber: ["#fff59b","#ffbd26","#f0790e"],
    coat: ["#74c9ff","#296ce6","#243696"],
    skin: ["#ffebce","#ffc293","#ed886b"],
    ginger: ["#ffda85","#ff9642","#cc4b22"],
    cream: ["#fffef2","#fff0d0","#efb38c"],
    plum: ["#a397e0","#6358a7","#382f6b"],
    wood: ["#e4a165","#b8643e","#743329"],
    shell: ["#ffffff","#d4ecff","#6e8bd2"],
    glass: ["#335194","#162353","#10142d"],
    mint: ["#7fffff","#2ac5cf","#11669b"],
    boot: ["#495681","#27345a","#121934"]
  };
  const ink = "#191d3a";
  const hue = c => colors[c] ? "url(#" + c + ")" : c;
  const oval = (x,y,rx,ry,c,line=0) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${hue(c)}" stroke="${line ? ink : "none"}" stroke-width="${line}"/>`;
  const path = (d,color,width=0,stroke=ink) =>
    `<path d="${d}" fill="${hue(color)}" stroke="${width ? stroke : "none"}" stroke-width="${width}"/>`;
  const line = (d,c=ink,w=2.4) => path(d,"none",w,c);
  const pair = g => g + '<g transform="translate(152 0) scale(-1 1)">' + g + '</g>';
  const group = (cl,art) => `<g class="${cl}">${art}</g>`;
  const shine = d => line(d,"#ffffffad",2.5);
  let serial = 0;
  const defs = Object.entries(colors).map(([key, [a,b,c]]) =>
    `<linearGradient id="${key}" x1=".25" y1="0" x2=".65" y2="1">
      <stop stop-color="${a}"/><stop offset=".52" stop-color="${b}"/><stop offset="1" stop-color="${c}"/>
    </linearGradient>`).join("");

  function eyes(y, space, r, iris) {
    return [-1,1].map(side => {
      const x = 76 + side*space;
      return `<g transform="translate(${x} ${y})">
        <g class="eye-lid">
          ${oval(0,0,r+2,r+3,"#fffefa",2.1)}
          <g class="pupil">
            ${oval(0,0,r,r+1,iris)}${oval(0,-1,r*.78,r*.9,"#171832")}
            ${oval(-r*.35,-r*.48,r*.34,r*.34,"#fff")}${oval(r*.36,r*.28,1.3,1.3,"#fff")}
          </g>
        </g>
        <g class="shut-eye">${line(`M-${r} 0 Q0 7 ${r} 0`,ink,3.5)}</g>
      </g>`;
    }).join("");
  }

  function smile(y, color=ink) {
    return `<g transform="translate(76 ${y})">
      ${line("M-7 0Q0 7 7 0",color,2.8)}
      <g class="voice">
        ${path("M-7 0Q0 2 7 0Q5 10 0 10Q-5 10-7 0","#591f38",1.5)}
        ${oval(0,6,4,2.6,"#ff8395")}
      </g>
    </g>`;
  }

  function engineer() {
    const face = pair(oval(35,73,8,10,"skin",3) + oval(34,74,3,5,"#dd8067")) +
      path("M34 52Q36 21 76 22Q117 21 118 51L114 79Q112 99 76 103Q40 100 38 79Z","skin",3) +
      path("M37 54Q72 68 116 54L116 39H37Z","#be54364b") +
      pair(path("M34 48L37 68Q39 72 42 67L44 57L54 51L55 44Z","#493047",2) +
        line("M50 60Q56 56 63 59","#5e3540",3.3) + oval(50,82,6,3.6,"#f48b78")) +
      eyes(72,18,6.7,"#9f6043") + line("M75 76l-2 4 5 1","#df835e",2.1) + smile(87);
    const helmet = path("M30 46Q30 10 76 9Q122 10 122 46Z","amber",3.2) +
      pair(path("M41 39Q42 22 59 18L51 36Z","#fff9bb9c") + line("M37 39L37 34","#dc670b",3)) +
      path("M65 36L67 12Q68 6 76 6Q84 6 85 12L87 36","#ffda42",2.5,"#b66313") +
      shine("M72 13L71 29") +
      path("M27 44Q76 34 125 44Q132 53 120 55Q76 49 32 55Q20 52 27 44Z","amber",3) +
      shine("M32 46Q72 39 113 45") +
      path("M76 18L84 23V32L76 36L68 32V23Z","#fffce9",1.4,"#b76b13") +
      path("M70 24l6-3 6 3-6 3zM70 26l5 3v5l-5-3zM82 26l-5 3v5l5-3z","#285bd2");
    return face + helmet;
  }

  function cat() {
    const ear = path("M31 60Q20 9 28 11Q43 11 62 35Z","ginger",3.3) +
      path("M32 42Q28 29 31 21Q43 25 48 34Z","#ff9b94") +
      path("M30 40L34 30L36 37L42 33L44 48Z","cream");
    return pair(group("twitch",ear)) +
      path("M31 45Q46 26 76 28Q111 26 122 50L129 68L124 69L130 76Q123 101 76 104Q29 101 22 76L28 69L23 67Z","ginger",3.2) +
      path("M26 77Q41 87 60 77Q76 66 92 77Q113 87 126 77Q118 101 76 102Q34 99 26 77","cream") +
      path("M57 32L66 44L66 30M71 30L77 48L82 30M88 31L88 44L96 33","#bd5129") +
      pair(path("M29 53L43 57L27 60M26 62L40 65L27 69","#b84624") +
        line("M46 50Q52 46 59 49","#993921",2.8) + oval(43,78,7,4,"#ff7c66") +
        line("M41 82L16 78M43 86L19 91","#612e2d",2)) +
      eyes(65,20,10,"mint") +
      oval(67,85,11,8,"#fff6e6") + oval(85,85,11,8,"#fff6e6") +
      group("voice",oval(76,90,5,5,"#8d374b")) +
      line("M76 82Q72 92 65 85M76 82Q80 92 87 85") +
      path("M70 78Q76 75 82 78Q82 81 76 84Q70 81 70 78","#d85457",2);
  }

  function owl() {
    return path("M34 47L24 19Q45 20 53 30Q76 20 99 30Q110 21 128 19L118 46Q143 99 76 105Q9 99 34 47Z","plum",3) +
      pair(path("M33 28Q48 30 61 45L41 41Z","#ddd4ff") +
        path("M75 51Q37 18 30 66Q29 93 76 102L77 59","cream")) +
      pair(path("M43 36Q58 30 73 48Q57 38 43 36","#342950")) +
      eyes(66,23,12,"amber") +
      group("specs",pair(oval(53,66,22,22,"none",4.6) + line("M32 63A21 21 0 0 1 74 63","#ffca63",2.8) +
        shine("M37 60Q39 53 46 51") + line("M26 60l5 2",ink,4)) + line("M74 62h4",ink,4)) +
      group("voice",path("M69 83L76 98L83 83Z","#823a3e",1.5)) +
      path("M67 81Q76 73 85 81L76 92Z","amber",2.4);
  }

  function beaver() {
    return pair(oval(38,37,15,16,"wood",3) + oval(38,37,9,10,"#6c342f")) +
      path("M35 54Q40 22 76 25Q112 21 117 54L125 72Q132 104 76 106Q20 104 27 72Z","wood",3.3) +
      path("M61 31L57 17L73 25L86 13L85 29","#cf7345",2.5) +
      pair(line("M48 48Q57 44 60 47","#632e29",3.5) + oval(50,82,19,16,"#ffd2a2")) +
      eyes(61,19,8.3,"#a4c1fa") +
      group("voice",oval(76,93,12,9,"#70243a")) +
      path("M65 88h22v11Q86 105 76 102Q66 105 65 99Z","#fff",2.3) + line("M76 94v8",ink,1.5) +
      pair(oval(65,81,14,12,"cream",1.7) + oval(58,79,1.3,1.3,"#a55a35") + oval(63,83,1.3,1.3,"#a55a35")) +
      oval(76,73,13,8,"boot",2) + shine("M69 71q3-3 8-2");
  }

  function bot() {
    return group("aerial",line("M76 29V16",ink,5) + oval(76,12,7,7,"mint",3) + group("lamp",oval(76,11,4,4,"white"))) +
      pair(path("M29 50Q14 48 15 69Q15 85 32 81","coat",3) + line("M19 60v12","#89fcff",3)) +
      path("M25 50Q25 26 55 26H97Q127 26 127 50V79Q127 104 96 105H56Q25 104 25 79Z","shell",3) +
      shine("M31 45Q34 31 58 31H98") +
      path("M34 57Q34 39 53 39H99Q118 39 118 57V75Q118 92 99 92H53Q34 92 34 75Z","glass",3) +
      pair(line("M41 58Q42 47 52 47","#658de6",2) + line("M47 81h7","#e686d0",3)) +
      pair('<g transform="translate(58 63)">' + group("eye-lid",group("pupil",oval(0,0,6,10,"mint") + oval(-1,-4,3,4,"#bfffff"))) +
        group("shut-eye",line("M-6 0h12","#7cf8ff",3)) + "</g>") + smile(76,"#66f4ff") +
      line("M68 99h16","#52699e",2);
  }

  const rigs = {
    engineer: {head: engineer, coat: "coat", paw: "skin", shoes: "boot"},
    cat: {head: cat, coat: "ginger", paw: "cream", shoes: "cream"},
    bot: {head: bot, coat: "shell", paw: "coat", shoes: "shell"},
    owl: {head: owl, coat: "plum", paw: "plum", shoes: "amber"},
    beaver: {head: beaver, coat: "coat", paw: "wood", shoes: "wood"}
  };

  function tail(id) {
    if (id === "beaver") return group("paddle",path("M96 133Q117 75 139 95Q164 123 103 149Z","#733e3a",3) +
      line("M116 110l20 19M111 122l14 14M129 98l14 11M112 135l29-28M115 120l18-21","#482b32",2));
    if (id !== "cat") return "";
    const d = "M99 139C139 151 141 127 138 111Q135 99 142 94";
    return group("swish",line(d,ink,19) + line(d,"#ff9a3a",13.5) +
      line("M122 142l5-2M138 127v-4","#b74927",13) + line("M138 107q-1-8 4-13","#fff0d5",13));
  }
  function outfit(id,level) {
    let art = path("M45 120Q42 94 76 93Q110 94 107 120L105 138Q100 154 76 153Q52 154 47 138Z",rigs[id].coat,3);
    if (id === "engineer" || id === "beaver") {
      const hi = id === "engineer" ? "amber" : "wood";
      art += pair(path("M48 106L60 101L66 117L65 143H48Z",hi,1.8) + path("M47 124H66V130H47Z","#f7fff5") +
        line("M51 136h10","#784431",2)) +
        path("M64 102L76 115L88 102","#eff9ff",2) + line("M76 115v29","#193767",2) +
        path("M47 142H105V149H47Z","boot",1.8) + path("M68 141H84V150H68Z","shell",1.6);
    } else if (id === "bot") {
      art += path("M56 112H96L93 136H59Z","glass",2) +
        group("lamp",line("M65 122v6M73 122v6M81 122v6M89 122v6","#5ff7ec",4));
    } else {
      art += oval(76,130,21,21,"cream");
      if (id === "owl") art += line("M62 128l5 4 5-4M80 128l5 4 5-4M71 137l5 4 5-4","#ce956a",2.4);
      art += group("scarf",path("M50 109L46 132L63 125L61 106",id === "cat" ? "mint" : "coat",2)) +
        path("M47 99Q76 108 105 99L104 109Q85 116 76 120Q56 116 48 109Z",id === "cat" ? "mint" : "coat",2.4) +
        oval(76,115,5,5,"amber",1.5);
    }
    if (level >= 2) art += path("M86 112l4 5 6 1-4 5 1 6-7-3-6 3 1-6-4-5 6-1Z",level >= 4 ? "amber" : "shell",1.3);
    return art;
  }

  function leg(id, left) {
    return `<g transform="translate(${left ? 61 : 91} 142) scale(${left ? -1 : 1} 1)">
      <g class="step step-${left ? "l" : "r"}">
        ${line("M0 0L1 16",ink,18)}${line("M0 0L1 16",hue(rigs[id].coat),12)}
        ${path("M-10 14Q-7 7 5 10Q18 10 18 20Q17 26-8 24Q-12 23-10 14",rigs[id].shoes,2.8)}
        ${id === "engineer" || id === "bot" ? line("M-8 21h22","#8ba4d6",2.4) : line("M6 23v-4M12 22v-4","#ac673f",1.8)}
      </g>
    </g>`;
  }
  function arm(id, left) {
    const c = rigs[id];
    const wing = id === "owl";
    const limb = wing ? path("M-5-3Q17-7 16 24Q16 39 8 34L3 32Q-4 13-5-3","plum",2.6) +
      line("M6 17l5 12M10 11l4 11","#bdb4e8",1.8) :
      line("M0 0Q10 8 7 24",ink,20) + line("M0 0Q10 8 7 24",hue(c.coat),14.5) +
      line("M1 18l13-1",id === "cat" ? "#bb4c23" : "#182e6c",4) +
      oval(7,29,9,9,c.paw,2.6) + line("M3 33l-.4 3M9 33l-.2 3","#29244785",1.5);
    return `<g transform="translate(${left ? 46 : 106} 111) scale(${left ? -1 : 1} 1)">
      <g class="limb limb-${left ? "l" : "r"}">${limb}
        ${!left ? group("pencil",path("M10 26L29-4L33 0L14 30L7 34Z","amber",1.8) + line("M28 1l3 3","#fe8c88",4)) : ""}
      </g></g>`;
  }

  function props() {
    const board = group("plan", path("M43 111H109V144H43Z","coat",2.4) +
      line("M51 117h49v20H51ZM70 117v9h14v11M58 131h7M92 121v8","#d7f8ff",2) +
      group("trace",line("M76 123H89V134","#ffe566",2.4)));
    const book = group("book", pair(path("M76 117Q61 109 42 112V142Q63 141 76 149Z","cream",2.5) +
      line("M48 120l19 3M48 126l19 3M48 132l13 2","#c4906a",2)) +
      line("M42 141Q61 140 76 148Q91 140 110 141","#ff6b4a",4.2) +
      group("turn-page",path("M76 118L105 106V133L76 146Z","cream",1.5)));
    const pad = group("pad",path("M52 121Q57 112 66 119H86Q95 112 100 121L104 136Q102 146 93 139L85 132H67L59 139Q49 145 48 136Z","glass",2.8) +
      line("M58 127h9M62 123v9","#fefefe",3) + group("lamp",oval(93,125,3,3,"#ff6868") + oval(87,130,3,3,"#67f7e6")));
    return board + book + pad;
  }

  function effects(level) {
    const cup = group("sip",path("M97 114h12q12 9 0 17h-12","none",5,"#f5fbff") +
      path("M75 110H103L101 132Q100 137 89 137Q78 137 77 132Z","shell",2.3) +
      oval(89,111,14,4,"#80462f",2) + path("M89 117l7 4-7 4-7-4ZM82 123l6 4v6l-6-4M96 123l-6 4v6l6-4","#2956d1") +
      group("vapor",line("M86 105q-6-5 0-10M94 104q5-4 0-11","#ffffffb5",2.4)));
    const stars = pair(group("burst",path("M14 46l3 8 8 3-8 3-3 8-3-8-8-3 8-3ZM41 9l2 5 5 2-5 2-2 6-2-6-5-2 5-2Z","#ffed83")));
    return cup + stars + group("dream",'<path d="M115 29h13l-13 13h13M132 10h10l-10 10h10" fill="none" stroke="#eafaff" stroke-width="4"/>') +
      (level >= 6 ? path("M60 5l10 6 6-11 6 11 10-6-3 13H63Z","amber",2.4) : "");
  }

  function svg(id, state, level=0) {
    const ch = CHARS.find(c => c.id === id) || CHARS[0];
    const st = STATES.find(s => s.id === state) || STATES[0];
    const key = ch.id;
    const art = tail(key) + leg(key,true) + leg(key,false) +
      group("breathing",outfit(key,level) + group("head-joint",group("tilt",rigs[key].head())) +
        props() + arm(key,true) + arm(key,false) + effects(level));
    // Эскизы в профиле и несколько актёров могут быть в DOM одновременно.
    const prefix = "mascot-" + (++serial) + "-";
    return `<svg class="hero-svg hero-${key} st-${st.id}" viewBox="0 0 152 174" role="img"
      aria-label="${ch.name}, ${st.title.toLowerCase()}" stroke-linecap="round" stroke-linejoin="round">
      <defs>${defs.replaceAll('id="','id="' + prefix)}</defs>
      ${oval(76,166,42,6,"#0c102c55")}
      ${group("posture",art).replaceAll("url(#","url(#" + prefix)}
    </svg>`;
  }

  // Какое состояние показать сейчас: время суток, цель дня и последние ответы.
  function pickState(ctx) {
    const h = ctx.hour;
    if (ctx.justFinishedGoal) return "celebrate";
    if (ctx.lastWrong) return "cheer";
    if (h >= 23 || h < 6) return "sleep";
    if (h < 10) return "coffee";
    if (ctx.goalPct === 0) return Math.random() < 0.5 ? "idle" : "cheer";
    const pool = ["work", "work", "read", "game", "idle"];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  window.BIM_HEROES = { chars: CHARS, states: STATES, ranks: RANKS, svg: svg, pickState: pickState };
})();
