// 3D version of the home page sample: one block per week, taller means a higher price.
// Built into ../../home3d.js (see README.md in this folder).
import { ACESFilmicToneMapping, DirectionalLight, Group, Mesh, MeshStandardMaterial, PCFSoftShadowMap,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, SRGBColorSpace, Vector3, WebGLRenderer } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const FLOOR = 75, SCALE = .34, GAP = 1;
const COLORS = { past: 0xaab8ff, up: 0x55d39a, down: 0xff9a8f, empty: 0x3447b8, mark: 0xdbe4ff };

function start() {
  const demo = window.VentureDemo, canvas = document.getElementById("demo3d");
  if (!demo || !canvas) return;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  // Studio lighting worked out in the browser, so there is no large image to download.
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .45;
  const key = new DirectionalLight(0xffffff, 2.4);
  key.position.set(-6, 11, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 });
  key.shadow.radius = 6;
  const rim = new DirectionalLight(0x7aa2ff, 1.6);
  rim.position.set(8, 4, -7);
  scene.add(key, rim);

  const slots = demo.past.length + demo.weeks + 1;
  const world = new Group();
  scene.add(world);
  const floor = new Mesh(new PlaneGeometry(60, 30), new ShadowMaterial({ opacity: .35 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  world.add(floor);

  const box = new RoundedBoxGeometry(.72, 1, .72, 3, .07);
  const material = color => new MeshStandardMaterial({ color, roughness: .28, metalness: .35 });
  const x = i => (i - (slots - 1) / 2) * GAP;
  const tall = price => Math.max(.15, (price - FLOOR) * SCALE);
  const columns = Array.from({ length: slots }, (_, i) => {
    const m = new Mesh(box, material(COLORS.empty));
    m.castShadow = true;
    m.position.x = x(i);
    m.userData = { from: .08, to: .08 };
    m.scale.y = .08;
    world.add(m);
    return m;
  });
  // A thin rail at the price you paid.
  const rail = new Mesh(new RoundedBoxGeometry(slots * GAP, .035, .035, 1, .01), new MeshStandardMaterial({ color: COLORS.mark, roughness: .4, transparent: true, opacity: .55 }));
  rail.position.set(0, tall(demo.start), -.5);
  world.add(rail);

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let grown = 0, pointer = 0, scroll = 0, queued = false;
  // The view glides after the pointer on a critically damped spring, so it never jumps.
  let lean = 0, speed = 0, last = 0;
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };

  function set() {
    const prices = [...demo.past, ...demo.prices()];
    columns.forEach((m, i) => {
      const price = prices[i], before = prices[i - 1];
      m.material.color.setHex(price === undefined ? COLORS.empty : i <= demo.past.length ? COLORS.past : price >= before ? COLORS.up : COLORS.down);
      m.userData.from = m.scale.y;
      m.userData.to = price === undefined ? .08 : tall(price);
    });
    grown = performance.now();
    ask();
  }

  const look = new Vector3(0, 2.6, 0);
  const camera = new PerspectiveCamera(30, 2, .1, 100);
  function frame(now) {
    queued = false;
    const t = still.matches ? 1 : Math.min(1, (now - grown) / 650);
    // A small overshoot, so a new week lands with some weight.
    const e = 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
    columns.forEach(m => {
      m.scale.y = Math.max(.02, m.userData.from + (m.userData.to - m.userData.from) * e);
      m.position.y = m.scale.y / 2;
    });
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60, w = 2 * Math.PI / .4;
    const gap = lean - pointer, push = speed + w * gap, fade = Math.exp(-w * dt);
    lean = pointer + (gap + push * dt) * fade;
    speed = (speed - w * push * dt) * fade;
    const gliding = !still.matches && (Math.abs(lean - pointer) > .001 || Math.abs(speed) > .01);
    last = gliding ? now : 0;
    const turn = still.matches ? -.3 : -.34 + lean * .12 + scroll * .5;
    // Far enough back for every block to fit, on narrow screens too.
    const half = Math.tan(camera.fov * Math.PI / 360);
    const far = Math.max((slots * GAP * .56) / (half * camera.aspect), 9);
    camera.position.set(Math.sin(turn) * far, look.y + far * (.24 + (still.matches ? 0 : scroll * .2)), Math.cos(turn) * far);
    camera.lookAt(look);
    renderer.render(scene, camera);
    if (t < 1 || gliding) ask();
  }

  function size() {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    ask();
  }

  document.querySelector(".demo").classList.add("has3d");
  new ResizeObserver(size).observe(canvas.parentElement);
  canvas.parentElement.addEventListener("pointermove", e => {
    const r = canvas.getBoundingClientRect();
    pointer = (e.clientX - r.left) / r.width - .5;
    ask();
  });
  canvas.parentElement.addEventListener("pointerleave", () => { pointer = 0; ask(); });
  addEventListener("scroll", () => { scroll = Math.min(1, scrollY / innerHeight); ask(); }, { passive: true });
  canvas.addEventListener("webglcontextlost", () => document.querySelector(".demo").classList.remove("has3d"));
  addEventListener("demo", set);
  size();
  set();
}
start();
