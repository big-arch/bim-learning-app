// Векторные обложки курсов и сцена для баннера главной.
// Всё рисуется кодом: работает офлайн и ничего не весит.
(function () {
  "use strict";

  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = (c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
    const r = f(n >> 16);
    const g = f((n >> 8) & 255);
    const b = f(n & 255);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  let uid = 0;

  // Изометрический блок здания с окнами: x, y — нижний ближний угол.
  function block(x, y, w, d, h, c, lit) {
    const top = shade(c, 0.35);
    const left = shade(c, -0.05);
    const right = shade(c, -0.35);
    const wx = w * 0.866;
    const dx = d * 0.866;
    let s =
      '<path d="M' + x + " " + y + " l" + -wx + " " + -w / 2 + " v" + -h + " l" + wx + " " + w / 2 + ' z" fill="' + left + '"/>' +
      '<path d="M' + x + " " + y + " l" + dx + " " + -d / 2 + " v" + -h + " l" + -dx + " " + d / 2 + ' z" fill="' + right + '"/>' +
      '<path d="M' + x + " " + (y - h) + " l" + -wx + " " + -w / 2 + " l" + dx + " " + -d / 2 + " l" + wx + " " + w / 2 + ' z" fill="' + top + '"/>';
    // окна на левой грани
    const cols = Math.max(2, Math.round(w / 9));
    const rows = Math.max(2, Math.round(h / 10));
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const t = (i + 0.5) / cols;
        const px = x - wx * t;
        const py = y - (w / 2) * t - h * ((j + 0.35) / rows);
        const on = lit && (i * 7 + j * 3) % 5 === 0;
        s += '<path d="M' + px.toFixed(1) + " " + py.toFixed(1) + " l-2.6 -1.5 v-4 l2.6 1.5z" + '" fill="' + (on ? "#ffd166" : "rgba(255,255,255,.32)") + '"/>';
      }
    }
    for (let i = 0; i < Math.max(2, Math.round(d / 9)); i++) {
      for (let j = 0; j < rows; j++) {
        const t = (i + 0.5) / Math.max(2, Math.round(d / 9));
        const px = x + dx * t;
        const py = y - (d / 2) * t - h * ((j + 0.35) / rows);
        s += '<path d="M' + px.toFixed(1) + " " + py.toFixed(1) + " l2.6 -1.5 v-4 l-2.6 1.5z" + '" fill="rgba(255,255,255,.18)"/>';
      }
    }
    return s;
  }

  const MOTIF = {
    bim: (c) => block(58, 96, 22, 22, 62, c, true) + block(86, 102, 16, 16, 30, shade(c, -0.15), true),
    revit: (c) => block(52, 100, 30, 22, 34, c, true) + block(82, 92, 14, 14, 54, shade(c, 0.1), true),
    navisworks: (c) =>
      block(52, 98, 22, 22, 26, c, false) + block(72, 92, 20, 20, 26, shade(c, 0.15), false) +
      '<circle cx="64" cy="58" r="6" fill="#ff6b8b" opacity=".9"/><circle cx="64" cy="58" r="11" fill="none" stroke="#ff6b8b" stroke-width="1.5" opacity=".5"/>',
    autocad: (c) =>
      '<path d="M22 86 l46 -26 l40 23 l-46 26z" fill="' + shade(c, 0.75) + '"/>' +
      '<path d="M34 86 l34 -19 M42 91 l34 -19 M50 96 l34 -19 M40 76 l26 15" stroke="' + shade(c, -0.2) + '" stroke-width="1.3" opacity=".8"/>' +
      block(88, 70, 12, 12, 30, c, true) +
      '<path d="M70 34 l-12 30 M70 34 l10 30" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="70" cy="34" r="3" fill="#fff"/>',
    civil3d: (c) =>
      '<path d="M8 96 Q30 64 52 80 T96 70 T120 76 V110 H8z" fill="' + shade(c, -0.25) + '"/>' +
      '<path d="M8 104 Q36 80 60 90 T120 84 V110 H8z" fill="' + c + '"/>' +
      '<path d="M14 108 C44 92 70 100 116 86" stroke="#ffd166" stroke-width="3" fill="none" stroke-dasharray="6 5"/>' +
      block(86, 74, 10, 10, 18, shade(c, 0.25), true),
    practice: (c) =>
      block(50, 100, 26, 20, 30, c, true) +
      '<path d="M66 44 q0 -16 18 -16 q18 0 18 16z" fill="#ffd166"/><rect x="62" y="42" width="44" height="6" rx="3" fill="#f5a524"/>',
    manager: (c) =>
      block(56, 100, 22, 22, 50, c, true) +
      '<path d="M86 30 v26" stroke="#fff" stroke-width="2"/><path d="M86 30 h18 l-5 6 l5 6 h-18z" fill="#ffd166"/>' +
      '<circle cx="96" cy="78" r="5" fill="#fff" opacity=".85"/><circle cx="110" cy="88" r="5" fill="#fff" opacity=".6"/><path d="M96 78 L110 88" stroke="#fff" stroke-width="1.5" opacity=".6"/>',
    revitserver: (c) => {
      let s = "";
      for (let i = 0; i < 3; i++) s += block(46 + i * 22, 102 - i * 4, 14, 14, 44, shade(c, i * 0.08), false);
      for (let i = 0; i < 6; i++) s += '<circle cx="' + (38 + (i % 3) * 22) + '" cy="' + (66 + Math.floor(i / 3) * 12) + '" r="1.8" fill="' + (i % 2 ? "#7ee08a" : "#5fe1ff") + '"/>';
      return s;
    },
    english: (c) =>
      '<rect x="18" y="34" width="62" height="38" rx="10" fill="' + shade(c, 0.2) + '"/><path d="M30 72 l-4 12 l14 -12z" fill="' + shade(c, 0.2) + '"/>' +
      '<text x="49" y="60" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="18" fill="#fff">EN</text>' +
      '<rect x="56" y="62" width="54" height="34" rx="10" fill="#fff" opacity=".92"/><path d="M98 96 l6 10 l-14 -10z" fill="#fff" opacity=".92"/>' +
      '<text x="83" y="85" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="15" fill="' + shade(c, -0.3) + '">RU</text>',
    software: (c) =>
      '<rect x="22" y="32" width="84" height="56" rx="7" fill="' + shade(c, -0.35) + '" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>' +
      '<rect x="30" y="40" width="30" height="20" rx="3" fill="' + c + '"/><rect x="64" y="40" width="34" height="8" rx="3" fill="#fff" opacity=".7"/>' +
      '<rect x="64" y="52" width="24" height="8" rx="3" fill="#fff" opacity=".45"/><rect x="30" y="64" width="68" height="16" rx="3" fill="#fff" opacity=".25"/>' +
      '<path d="M52 88 h24 l4 12 h-32z" fill="' + shade(c, -0.2) + '"/>'
  };

  function cover(course) {
    const c = course.accent || "#4f7cf7";
    const id = "cv" + ++uid;
    const motif = (MOTIF[course.id] || MOTIF.bim)(c);
    return (
      '<svg class="cover-svg" viewBox="0 0 128 112" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + String(course.title).replace(/"/g, "") + '">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + shade(c, -0.55) + '"/><stop offset="1" stop-color="' + shade(c, -0.2) + '"/></linearGradient>' +
      '<radialGradient id="' + id + 'g" cx=".5" cy=".9" r=".6"><stop offset="0" stop-color="' + shade(c, 0.4) + '" stop-opacity=".55"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient></defs>' +
      '<rect x="-40" y="-20" width="208" height="152" fill="url(#' + id + ')"/>' +
      '<rect x="-40" y="-20" width="208" height="152" fill="url(#' + id + 'g)"/>' +
      '<g opacity=".35" fill="#fff"><circle cx="14" cy="16" r="1"/><circle cx="104" cy="12" r="1.2"/><circle cx="118" cy="40" r=".9"/><circle cx="30" cy="30" r=".8"/></g>' +
      motif +
      "</svg>"
    );
  }

  // Сцена баннера: ночной город за окном, голограмма здания, стол с ноутбуком.
  function scene() {
    // Фасады за стеклом собираются без случайных чисел, чтобы при возврате на главную свет оставался на месте.
    function skyline(towers, baseline, near) {
      return towers.map(([x, width, height], index) => {
        const top = baseline - height;
        const side = near ? 9 : 5;
        const step = near ? 10 : 8;
        const lights = [];
        for (let row = 0; row < Math.floor((height - 4) / step); row++) {
          for (let col = 0; col < Math.floor((width - side - 3) / step); col++) {
            const seed = (index * 31 + row * 17 + col * 13 + row * col) % 11;
            if (seed < 5) continue;
            const color = seed === 10 ? "#ffcb91" : seed === 8 ? "#83dcff" : "#99aaff";
            lights.push(`<rect x="${x + 5 + col * step}" y="${top + 6 + row * step}" width="${step - 4}" height="3" fill="${color}" opacity="${seed > 7 ? .82 : .29}"/>`);
          }
        }
        const roof = index % 3 === 1
          ? `<path d="M${x + 8} ${top}v-7h12v7m-4-7v-12" stroke="#25366a" fill="#233061"/><circle cx="${x + 16}" cy="${top - 19}" r="1.5" fill="#ff9d93"/>`
          : "";
        return `<g>${roof}<path d="M${x} ${baseline}v-${height}h${width}v${height}Z" fill="${near ? "url(#of-front)" : "#3f529d"}"/>
          <path d="M${x + width - side} ${top}h${side}v${height}h-${side}Z" fill="#181d50" opacity=".52"/>
          <path d="M${x} ${top}h${width - side}" stroke="#a2a5fb" opacity=".5"/>${lights.join("")}</g>`;
      }).join("");
    }
    const distant = skyline([
      [0, 49, 104], [48, 38, 68], [86, 50, 105], [136, 52, 74], [196, 54, 88],
      [248, 47, 57], [295, 55, 111], [350, 35, 78], [387, 41, 128], [432, 61, 86],
      [490, 39, 106], [528, 46, 69], [570, 42, 125], [613, 42, 99]
    ], 220, false);
    const foreground = skyline([
      [6, 43, 76], [55, 56, 64], [114, 50, 55], [162, 52, 91], [217, 66, 74],
      [283, 46, 105], [323, 51, 81], [377, 71, 65], [446, 43, 127], [492, 58, 94],
      [548, 40, 116], [587, 64, 66]
    ], 223, true);

    // Единая аксонометрическая сетка задаёт геометрию перекрытий, колонн и фасадов.
    function project(u, v, floor) {
      return (133 + 12 * (u - v)) + "," + (82 + 4.45 * (u + v) - 15 * floor);
    }
    function floorPlan(u, v, w, d, z) {
      return [project(u, v, z), project(u + w, v, z), project(u + w, v + d, z), project(u, v + d, z)].join(" ");
    }
    function frame(u, v, w, d, bottom, top) {
      const structure = [];
      for (let z = bottom; z <= top; z++) {
        const rim = floorPlan(u, v, w, d, z);
        structure.push(`<polygon points="${rim}" fill="${z === top ? "#66eaff" : "#268adf"}" fill-opacity="${z === top ? ".20" : ".13"}" stroke="#89f9ff" stroke-width="1.25"/>`);
        if (z === bottom) continue;
        const a = project(u, v + d, z);
        const b = project(u + w, v + d, z);
        const c = project(u + w, v, z);
        const lower = project(u + w, v + d, z - 1);
        structure.push(`<path d="M${a}L${b}L${lower}L${project(u, v + d, z - 1)}Z" fill="#16dcea" opacity=".16"/>
          <path d="M${b}L${c}L${project(u + w, v, z - 1)}L${lower}Z" fill="#2f67ff" opacity=".35"/>
          <path d="M${a}L${b}L${c}" stroke="#b9fcff" stroke-width="1.5" fill="none"/>`);
      }
      const grid = [];
      for (let j = 0; j <= w; j++) {
        grid.push(`M${project(u + j, v, top)}L${project(u + j, v + d, top)}L${project(u + j, v + d, bottom)}`);
      }
      for (let j = 0; j <= d; j++) {
        grid.push(`M${project(u, v + j, top)}L${project(u + w, v + j, top)}L${project(u + w, v + j, bottom)}`);
      }
      return structure.join("") + `<path d="${grid.join("")}" fill="none" stroke="#76ecff" opacity=".8" stroke-width=".85"/>`;
    }
    const building = frame(0, 0, 9, 7, 0, 1) + frame(6, 1, 3, 4, 1, 3) +
      frame(1, 1, 5, 5, 1, 5) + frame(2, 2, 2, 2, 5, 6);
    const plant = `<g transform="translate(563 123)">
      <path d="M26 103Q28 53 8 25M27 98Q45 54 44 13M27 105Q22 72 -5 53M25 92Q33 77 56 68M26 87Q15 67 25 37" stroke="#5ea8bb" stroke-width="2.4" fill="none"/>
      <path d="M19 46Q-4 42 0 12Q16 18 19 46M37 55Q27 24 47 -2Q59 20 37 55M14 73Q-7 76 -17 43Q8 46 14 73M33 90Q42 61 70 60Q64 85 33 90" fill="url(#of-leaf)"/>
      <path d="M26 70Q12 53 26 26Q40 45 26 70M40 65Q39 42 65 30Q65 52 40 65M20 93Q-1 91 -10 79Q7 75 20 93" fill="#37a9af"/>
      <path d="M1 102H51L46 145H7Z" fill="url(#of-pot)"/><rect x="-2" y="97" width="56" height="8" rx="3" fill="#969fdf"/>
      <path d="M7 107L11 140M15 107L17 140M23 107L24 140" stroke="#c9ceff" opacity=".4"/>
    </g>`;
    return `<svg class="scene-svg" width="100%" height="100%" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="of-sky" x2="0" y2="1"><stop stop-color="#111f57"/><stop offset=".42" stop-color="#4953a8"/><stop offset=".68" stop-color="#9473ca"/><stop offset="1" stop-color="#ec91a6"/></linearGradient>
        <linearGradient id="of-front" x2=".12" y2="1"><stop stop-color="#303c80"/><stop offset="1" stop-color="#141f4e"/></linearGradient>
        <linearGradient id="of-floor" x2="0" y2="1"><stop stop-color="#253270"/><stop offset="1" stop-color="#111e48"/></linearGradient>
        <linearGradient id="of-leaf" x2=".8" y2="1"><stop stop-color="#79e0da"/><stop offset=".6" stop-color="#24959c"/><stop offset="1" stop-color="#17607e"/></linearGradient>
        <linearGradient id="of-pot"><stop stop-color="#98a8e1"/><stop offset=".65" stop-color="#5368ab"/><stop offset="1" stop-color="#2f3a81"/></linearGradient>
        <linearGradient id="of-metal" x2="0" y2="1"><stop stop-color="#889fd8"/><stop offset=".22" stop-color="#343d85"/><stop offset="1" stop-color="#151e49"/></linearGradient>
        <linearGradient id="of-rays" x2="0" y2="1"><stop stop-color="#39d8ff" stop-opacity="0"/><stop offset="1" stop-color="#49f6ff" stop-opacity=".6"/></linearGradient>
        <radialGradient id="of-light"><stop stop-color="#40ecff" stop-opacity=".7"/><stop offset=".52" stop-color="#1185ff" stop-opacity=".34"/><stop offset="1" stop-color="#0b57e8" stop-opacity="0"/></radialGradient>
        <radialGradient id="of-halo"><stop stop-color="#fff6e0" stop-opacity=".7"/><stop offset="1" stop-color="#accaff" stop-opacity="0"/></radialGradient>
      </defs>
      <svg width="100%" height="100%" viewBox="0 0 640 338" preserveAspectRatio="none">
        <rect width="640" height="338" fill="url(#of-floor)"/>
        <rect width="640" height="225" fill="url(#of-sky)"/>
      </svg>
      <circle cx="80.3%" cy="18.64%" r="14%" fill="url(#of-halo)"/>
      <circle cx="80.3%" cy="18.64%" r="3.15%" fill="#fbf2ec"/>
      <svg width="100%" height="100%" viewBox="0 0 640 338" preserveAspectRatio="none">
        <path d="M453 74H535L513 78H432ZM360 102L462 97L498 104H348M538 85H620L590 89H523" fill="#c2b8f3" opacity=".37"/>
        <path d="M94 48h3m61-9h3m61 24h3m39-34h2m56 38h3m43-31h2m14 32h3m42-39h2m17 13h2m111 19h2m46-27h3" stroke="#e4f6ff" stroke-width="2" stroke-linecap="round" opacity=".65"/>
        <g opacity=".65">${distant}</g>${foreground}
        <path d="M0 0H102L27 219H0ZM348 0H413L321 220H292ZM425 0H437L349 220H337ZM621 0H640V49L586 220H538Z" fill="#bee5ff" opacity=".065"/>
        <path d="M0 0H640V11H0ZM0 213H640V233H0ZM62 0H73V218H62ZM322 0H335V218H322ZM460 0H470V218H460ZM604 0H617V218H604Z" fill="#141e4d"/>
        <path d="M0 11H640M0 214H640M73 11V213M335 11V213M470 11V213M617 11V213" stroke="#8c9ef0" stroke-width="2" opacity=".55"/>
        <path d="M0 218H640V223H0Z" fill="#636eb7"/><path d="M0 224H640V257H0Z" fill="#1b265c"/>
        <path d="M0 251H640M0 257H640M0 273H640M0 298H640M0 329H640M23 257L-80 338M109 257L39 338M193 257L155 338M280 257L265 338M368 257L375 338M462 257L501 338M548 257L624 338" stroke="#a7bdff" stroke-opacity=".13" fill="none"/>
        <ellipse cx="178" cy="229" rx="222" ry="123" fill="url(#of-light)" opacity=".42"/>
        <ellipse cx="589" cy="268" rx="61" ry="9" fill="#091038" opacity=".6"/>${plant}
      </svg>
      <svg x="5%" y="0%" width="46%" height="62%" viewBox="0 0 288 204" preserveAspectRatio="xMidYMid meet">
        <ellipse class="office-radiance" cx="145" cy="104" rx="143" ry="103" fill="url(#of-light)"/>
        <ellipse cx="145" cy="190" rx="81" ry="11" fill="#070f37" opacity=".48"/>
        <path d="M82 180H208V190Q204 199 145 200Q86 199 82 190Z" fill="url(#of-metal)"/>
        <ellipse cx="145" cy="180" rx="63" ry="10" fill="#353d88" stroke="#88a7ef"/>
        <ellipse cx="145" cy="180" rx="48" ry="7" fill="#1b65be" stroke="#34d9f9" stroke-width="2"/>
        <ellipse cx="145" cy="180" rx="33" ry="4" fill="#beffff"/>
        <path d="M100 194l8 1m4 0 8 1" stroke="#57faff" stroke-width="2"/>
        <path class="office-rays" d="M118 181L24 86H267L172 181Z" fill="url(#of-rays)"/>
        <path d="M118 180L46 112M172 180L242 121M134 180L99 123M159 180L199 122" fill="none" stroke="#84fbff" opacity=".45"/>
        <g class="office-model">
          <path d="M37 114L157 159L263 119M25 99L48 90M231 88L262 100M66 114V29H103M199 41H231V71" stroke="#64dfff" stroke-dasharray="3 4" opacity=".85" fill="none"/>
          ${building}
          <path d="M73 113L97 92L121 131L145 110M97 92L73 68M73 68L97 56L121 95L145 75" stroke="#83edff" stroke-width=".8" opacity=".62" fill="none"/>
          <path d="M42 49V34H58M234 43H249V58M42 123V138H58M235 138H250V123" fill="none" stroke="#affbff" stroke-width="1.6"/>
          <g class="office-wave"><path d="M55 92L146 126L238 92L146 59Z" fill="#5dfcff" fill-opacity=".19" stroke="#aaffff" stroke-width="1.25"/></g>
          <path d="M77 60H52L41 69H23M224 80H258L269 69H280" stroke="#95f7ff" fill="none"/>
          <g fill="#baffff"><circle cx="77" cy="60" r="2.4"/><circle cx="224" cy="80" r="2.4"/><circle cx="23" cy="69" r="2"/><circle cx="280" cy="69" r="2"/></g>
        </g>
      </svg>
    </svg>`;
  }

  // Передняя часть стола: перекрывает нижнюю половину героя за столом.
  function desk() {
    return `<svg class="desk-svg" viewBox="0 0 320 150" preserveAspectRatio="xMidYMax meet" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="of-drawer" x2=".4" y2="1"><stop stop-color="#465690"/><stop offset="1" stop-color="#232c60"/></linearGradient>
        <linearGradient id="of-top"><stop stop-color="#568cc4"/><stop offset=".35" stop-color="#96baff"/><stop offset=".72" stop-color="#acaef6"/><stop offset="1" stop-color="#eeab94"/></linearGradient>
        <linearGradient id="of-lid" x2=".85" y2=".6"><stop stop-color="#91c3f3"/><stop offset=".32" stop-color="#7094d4"/><stop offset="1" stop-color="#49588e"/></linearGradient>
        <linearGradient id="of-mug"><stop stop-color="#9c486e"/><stop offset=".4" stop-color="#ec796e"/><stop offset="1" stop-color="#ffbf86"/></linearGradient>
        <linearGradient id="of-cone" x2=".2" y2="1"><stop stop-color="#ffdc94" stop-opacity=".68"/><stop offset="1" stop-color="#ffbf79" stop-opacity=".06"/></linearGradient>
        <radialGradient id="of-bulb"><stop stop-color="#ffedb7" stop-opacity=".85"/><stop offset="1" stop-color="#ffb978" stop-opacity="0"/></radialGradient>
      </defs>
      <path d="M13 88H307V140H296V106H27V148H13Z" fill="#192046"/>
      <path d="M26 93H275V141H26Z" fill="#141e49"/>
      <path d="M13 94H21V148H13ZM235 96H304V147H235Z" fill="url(#of-drawer)"/>
      <path d="M236 120H304M236 143H304M239 99V145" fill="none" stroke="#131e49" stroke-width="2"/>
      <path d="M257 105H279M257 127H279" stroke="#8e9bd9" stroke-linecap="round" stroke-width="3"/>
      <path d="M5 84H315V95Q315 97 312 97H8Q5 97 5 95Z" fill="#454f90"/>
      <path d="M5 84H315L319 89H1Z" fill="url(#of-top)"/>
      <rect x="1" y="89" width="318" height="3" rx="1.4" fill="#b0c1ff"/>
      <path d="M5 83H315" stroke="#d5defc" stroke-width="1"/>
      <g class="office-lamp-glow">
        <path d="M261 30L281 34L295 86H215Z" fill="url(#of-cone)"/>
        <ellipse cx="267" cy="34" rx="47" ry="33" fill="url(#of-bulb)"/>
        <ellipse cx="249" cy="86" rx="66" ry="5" fill="url(#of-bulb)"/>
      </g>
      <path d="M290 80L307 35L277 13M297 80L312 34L281 9" stroke="#151f49" fill="none" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M289 79L306 35L278 15" stroke="#8497cb" stroke-width="1.5" fill="none"/>
      <path d="M279 84Q280 77 289 77H297Q306 77 307 84Z" fill="#283963" stroke="#93a2c7"/>
      <circle cx="309" cy="35" r="5.2" fill="#293966" stroke="#99a6df"/><circle cx="309" cy="35" r="2" fill="#feb276"/>
      <path d="M273 15L277 6Q282 3 286 10L282 19Z" fill="#1e295e"/>
      <path d="M254 25Q263 8 280 14Q289 17 286 37Z" fill="url(#of-mug)"/>
      <path d="M258 23Q268 11 276 15" stroke="#ffc888" stroke-width="2" fill="none"/>
      <ellipse cx="270" cy="31" rx="17.5" ry="4.5" transform="rotate(20 270 31)" fill="#fff6be" stroke="#ffc270" stroke-width="1.6"/>
      <g class="office-mug">
      <g class="office-steam" fill="none" stroke="#fee2d1" stroke-width="1.5" stroke-linecap="round">
        <path d="M242 55C246 48 236 49 241 41M249 54C254 49 244 44 251 38"/>
      </g>
      <path d="M255 65Q269 61 265 72Q262 78 255 76" stroke="#ffb180" stroke-width="3.4" fill="none"/>
      <path d="M236 61H257L256 79Q255 84 246 84Q237 84 237 79Z" fill="url(#of-mug)"/>
      <ellipse cx="246.5" cy="61" rx="10.5" ry="2.4" fill="#582a4a" stroke="#ffd5a6" stroke-width="1.6"/>
      <path d="M241 70L246 67L251 70V76L246 79L241 76Z" stroke="#ffe7bb" stroke-width="1.4" fill="none"/>
      </g>
      <path d="M9 77H62V83H9ZM16 64H53V71H16Z" fill="#465cb1"/>
      <path d="M12 71H64V78H12Z" fill="#eb846e"/>
      <path d="M12 80H38M15 74H38M18 67H37" stroke="#cadaff" stroke-width="3"/>
      <path d="M28 85H74L80 89V113L34 109L33 89Z" fill="#c1ddf4"/>
      <path d="M37 93L74 95V109L37 106ZM40 96H50V104H40ZM53 97H66V105L53 104ZM68 97H72M68 100H72" fill="none" stroke="#537ec2" stroke-width=".9"/>
      <path d="M32 90L80 91" stroke="#f3fbff" stroke-width="2"/>
      <path d="M41 82H140L146 85H45Q42 85 41 82" fill="#253763"/>
      <path d="M44 35Q43 31 48 31H126Q130 31 131 35L137 82H51Z" fill="url(#of-lid)" stroke="#afdaff" stroke-width="1.5"/>
      <path d="M45 34H128L49 64Z" fill="#b2e2ff" opacity=".15"/>
      <path d="M51 81H137" stroke="#364470" stroke-width="2"/>
      <g class="office-logo" fill="none" stroke="#adfcff" stroke-linejoin="round" stroke-width="1.5">
        <path d="M83 54L91 49L99 54V63L91 68L83 63ZM83 54L91 59L99 54M91 59V68"/>
      </g>
      <path d="M140 79H210L215 84H136Z" fill="#212b51" stroke="#778bca" stroke-width=".8"/>
      <path d="M141 81H210M138 83H214" stroke="#a5beff" stroke-dasharray="4 1.7" stroke-width="1.1"/>
      <path d="M136 85H215" stroke="#4b6099" stroke-width="2"/>
      <path d="M218 84Q219 77 225 78Q229 78 231 84Z" fill="#abc4f9"/>
    </svg>`;
  }

  window.BIM_COVERS = { cover: cover, scene: scene, desk: desk, shade: shade };
})();
