import * as THREE from "./vendor/three-r187.min.js";

// Нормали на стыках граней совпадают, поэтому блик проходит через скругления.
function shellGeometry() {
  const geometry = new THREE.BoxGeometry(2, 2, 2, 7, 7, 7);
  const { position, normal } = geometry.attributes;
  const n = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    n.fromBufferAttribute(position, i);
    const sx = Math.sign(n.x), sy = Math.sign(n.y), sz = Math.sign(n.z);
    n.set(n.x - sx / 7, n.y - sy / 7, n.z - sz / 7).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
    position.setXYZ(i, sx * .55 + n.x * .45, sy * .48 + n.y * .52, sz * .35 + n.z * .65);
  }
  return geometry;
}

export function makeBot() {
  const root = new THREE.Group();
  root.name = "BIM-bot";
  const shell = shellGeometry();
  const orb = new THREE.SphereGeometry(1, 16, 12);
  const shaft = new THREE.CylinderGeometry(1, 1, 2, 10);
  const arc = new THREE.TorusGeometry(.11, .021, 6, 16, Math.PI * .62);
  const enamel = new THREE.MeshStandardMaterial({ color: 0xeaf4ff, roughness: .28, metalness: .08 });
  const blue = new THREE.MeshStandardMaterial({ color: 0x2855db, roughness: .34, metalness: .18 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x101f48, roughness: .19, metalness: .35 });
  const mint = new THREE.MeshBasicMaterial({ color: 0x43fff1 });
  const shine = new THREE.MeshBasicMaterial({ color: 0xeaffff });
  const blush = new THREE.MeshBasicMaterial({ color: 0xfa8bba });
  const reflection = new THREE.MeshBasicMaterial({ color: 0x607fc6 });

  function part(parent, shape, material, x, y, z, w, h, d) {
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  function joint(parent, x, y, z) {
    const node = new THREE.Group();
    node.position.set(x, y, z);
    parent.add(node);
    return node;
  }

  // Оси локальны для камеры. Положение и общий масштаб задаёт просмотрщик.
  const body = joint(root, 0, 0, 0);
  const head = joint(body, 0, .285, 0);
  part(head, shell, enamel, 0, 0, 0, .566, .426, .372);
  part(head, shell, glass, 0, -.002, .329, .474, .304, .117);
  part(head, shaft, glass, 0, .494, -.015, .03, .113, .03);
  part(head, orb, mint, 0, .598, -.015, .085, .085, .085);
  part(head, orb, shine, -.023, .623, .051, .031, .031, .023);
  const smile = part(head, arc, mint, 0, -.036, .449, 1, 1, 1);
  smile.rotation.z = Math.PI * 1.19;

  part(body, shell, glass, 0, -.173, 0, .197, .114, .174);
  part(body, shell, enamel, 0, -.438, -.028, .32, .279, .252);
  part(body, shell, glass, 0, -.410, .209, .208, .132, .046);
  const lights = [];
  for (let i = 0; i < 4; i++) {
    lights.push(part(body, shell, mint, (i - 1.5) * .085, -.41, .257, .023, .066, .013));
  }
  const eyes = [], arms = [], feet = [];
  for (const side of [-1, 1]) {
    part(head, shell, blue, side * .56, -.003, -.009, .115, .182, .163);
    part(head, orb, mint, side * .614, 0, .143, .019, .077, .017);
    const eye = joint(head, side * .19, .029, .447);
    part(eye, orb, mint, 0, 0, 0, .068, .114, .034);
    part(eye, orb, shine, -.016, .042, .027, .029, .041, .012);
    eyes.push(eye);
    part(head, orb, blush, side * .303, -.145, .432, .052, .018, .017);
    const glint = part(head, orb, reflection, side * .319, .188, .426, .062, .013, .012);
    glint.rotation.z = -side * .48;

    const arm = joint(body, side * .298, -.318, -.018);
    part(arm, shaft, glass, 0, -.12, 0, .062, .128, .062);
    part(arm, orb, enamel, 0, -.194, 0, .097, .171, .107);
    part(arm, orb, blue, 0, -.347, .018, .117, .133, .122);
    part(arm, orb, mint, 0, -.356, .13, .046, .034, .014);
    arms.push(arm);

    const foot = joint(body, side * .168, -.665, 0);
    part(foot, shaft, blue, 0, -.082, 0, .075, .113, .075);
    part(foot, shell, enamel, 0, -.177, .045, .132, .114, .182);
    feet.push(foot);
  }

  const key = new THREE.DirectionalLight(0xfffbf4, 2.45);
  key.position.set(-2, 4, 5);
  const rim = new THREE.DirectionalLight(0x72cfff, 2.8);
  rim.position.set(3, 1, -3);
  root.add(new THREE.AmbientLight(0xd3dfff, 1.42), key, key.target, rim, rim.target);

  function pose(t, gesture = 0, selected = -1) {
    const hover = Math.sin(t * 2.55);
    const point = Math.max(0, Math.min(1, gesture));
    const blink = Math.min(1, Math.abs((t + .8) % 3.93 - 2) / .11);
    body.position.y = .029 * hover;
    head.rotation.set(.037 * hover, .057 * Math.sin(t * 1.3) + .215 * point,
      .046 * Math.sin(t * 1.83) - .1 * point);
    for (const eye of eyes) eye.scale.y = .12 + .88 * blink;
    arms[0].rotation.z = -.36 - .09 * hover;
    arms[1].rotation.z = .36 + .08 * hover + point * 1.35;
    feet[0].rotation.x = .08 * Math.sin(t * 2.55);
    feet[1].rotation.x = -.08 * Math.sin(t * 2.55);
    lights.forEach((light, i) => {
      light.material = selected === -1 || selected === i ? mint : reflection;
      light.scale.y = selected === i ? .083 : .052 + .013 * Math.sin(4 * t - i);
    });
  }

  function dispose() {
    root.removeFromParent();
    for (const asset of [shell, orb, shaft, arc, enamel, blue, glass, mint, shine, blush, reflection]) {
      asset.dispose();
    }
  }

  pose(0);
  return { root, pose, dispose };
}
