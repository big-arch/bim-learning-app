// Проверяем геометрию учебного корпуса без DOM и видеокарты.
import test from "node:test";
import assert from "node:assert/strict";
import { Raycaster, Vector3 } from "../vendor/three-r187.min.js";
import { building } from "../office-model.js";
import { makeBot } from "../office-bot.js";

function scene(t) {
  const model = building();
  t.after(() => model.dispose());
  model.root.updateMatrixWorld(true);
  return (floor, kind, origin, direction) => {
    const ray = new Raycaster(new Vector3(...origin), new Vector3(...direction), 0, 2);
    const parts = model.targets.filter(m => m.userData.floor === floor && m.userData.kind === kind);
    return ray.intersectObjects(parts, false).length > 0;
  };
}

test("Верхние плиты имеют лестничный проём, нижняя плита сплошная", t => {
  const hit = scene(t);
  for (let i=0; i<4; i++) {
    const slab = (x,z) => hit(i, "slab", [x,1,z], [0,-1,0]);
    assert.equal(slab(-3.5,-2), i === 0);
    for (const [x,z] of [[-5.01,-2],[-1.99,-2],[-3.5,-3.01],[-3.5,-.99]]) {
      assert.ok(slab(x,z));
    }
  }
});

test("На третьем этаже канал 600 × 300 смещён на 20 мм вверх в проёме 760 × 500", t => {
  const hit = scene(t);
  const wall = (y,z) => hit(2, "core", [1,y,z], [-1,0,0]);
  const duct = (y,z) => hit(2, "system", [0,y,z], [0,0,-1]);
  // Контрольные точки в 1 мм от каждой грани проёма.
  for (const delta of [-.001,.001]) {
    assert.equal(wall(2.08+delta,1.5),delta<0);
    assert.equal(wall(2.58+delta,1.5),delta>0);
    assert.equal(wall(2.35,1.12+delta),delta<0);
    assert.equal(wall(2.35,1.88+delta),delta>0);
    assert.equal(duct(2.2+delta,2),delta>0);
    assert.equal(duct(2.5+delta,2),delta<0);
    const rayZ = z => hit(2,"system",[0,3,z],[0,-1,0]);
    assert.equal(rayZ(1.2+delta),delta>0);
    assert.equal(rayZ(1.8+delta),delta<0);
  }
});

test("Анимация BIM-бота сохраняет точку привязки и масштаб", t => {
  const bot = makeBot();
  t.after(() => bot.dispose());
  bot.root.position.set(2,4,-18);
  bot.root.scale.setScalar(1.8);
  function poses(time,gesture,id) {
    bot.pose(time,gesture,id);
    bot.root.updateMatrixWorld(true);
    const transforms=[];
    bot.root.traverse(m => { if(m.isMesh) transforms.push(...m.matrixWorld.elements); });
    assert.ok(transforms.length && transforms.every(Number.isFinite));
    assert.deepEqual(bot.root.position.toArray(),[2,4,-18]);
    assert.deepEqual(bot.root.scale.toArray(),[1.8,1.8,1.8]);
    return transforms;
  }
  const still = poses(0,0,-1);
  assert.notDeepEqual(poses(.5,0,-1),still);
  assert.notDeepEqual(poses(0,1,2),still);
});
