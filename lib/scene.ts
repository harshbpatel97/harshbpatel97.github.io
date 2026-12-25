import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MAX, QUEUE, progress, working, type Sim } from './sim';
import type { Theme } from './theme';

const at = (x: number, z: number) => new THREE.Vector3(x, 0, z);
const POS = [at(-4.6, 2.3), at(-4.6, -2.3), at(0, -2.3), at(4.6, -2.3), at(4.6, 2.3), at(0, 2.3)] as const;
const pos = (i: number) => POS[i as 0];
const COLORS = {
  dark: {
    tile: 0x1d2a4a,
    side: 0x2d4583,
    body: 0x5b84f0,
    pale: 0xd5e0ff,
    road: 0x26345c,
    sky: 0xaec4ff,
    ground: 0x0b1020,
    sun: 2.6,
    hemi: 1.1,
  },
  light: {
    tile: 0xdfe6f7,
    side: 0x8fa9e6,
    body: 0x2f5bd0,
    pale: 0xffffff,
    road: 0xc3cfec,
    sky: 0xffffff,
    ground: 0xb9c6e6,
    sun: 2.2,
    hemi: 1.7,
  },
};

const SLOW = 60; // Milliseconds. A drawing that takes longer than this holds up the page.

/** Draws the example system. Throws when the browser cannot draw 3D. */
export function createScene(
  canvas: HTMLCanvasElement,
  { still, eventColor }: { still: boolean; eventColor: string },
) {
  const eventHex = new THREE.Color(eventColor);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-9, 9, 6, -6, 0.1, 80);
  const world = new THREE.Group();
  scene.add(world);
  const hemi = new THREE.HemisphereLight();
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff);
  sun.position.set(-5, 13, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 });
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  const solid = () => new THREE.MeshStandardMaterial({ roughness: 0.55 });
  const mat = { tile: solid(), side: solid(), body: solid(), pale: solid(), road: solid() };
  const eventMat = new THREE.MeshBasicMaterial({ color: eventHex });
  const glowing = POS.map(() => new THREE.MeshStandardMaterial({ roughness: 0.5 }));
  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const box = (w: number, h: number, d: number, r = 0.08) =>
    new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
  const cyl = (r: number, h: number, r2 = r) => new THREE.CylinderGeometry(r, r2, h, 48);

  for (let i = 0; i < 5; i++) {
    const a = pos(i),
      b = pos(i + 1),
      len = a.distanceTo(b),
      alongX = a.z === b.z;
    add(
      world,
      box(alongX ? len : 0.7, 0.16, alongX ? 0.7 : len),
      mat.road,
      (a.x + b.x) / 2,
      -0.12,
      (a.z + b.z) / 2,
    );
  }
  const st = POS.map((p) => {
    const g = new THREE.Group();
    g.position.copy(p);
    world.add(g);
    add(g, box(3.05, 0.5, 3.05, 0.22), mat.side, 0, -0.32, 0);
    add(g, box(3.05, 0.14, 3.05, 0.07), mat.tile, 0, -0.03, 0);
    return g;
  }) as unknown as Record<0 | 1 | 2 | 3 | 4 | 5, THREE.Group>;

  const monitor = new THREE.Group();
  monitor.position.set(-0.55, 0, -0.55);
  monitor.rotation.y = Math.PI / 4;
  st[0].add(monitor);
  add(monitor, box(0.22, 0.6, 0.18), mat.pale, 0, 0.3, 0);
  add(monitor, box(2.15, 1.45, 0.2, 0.12), mat.pale, 0, 1.25, 0);
  add(monitor, box(1.9, 1.2, 0.05, 0.05), mat.body, 0, 1.25, 0.1);
  add(monitor, box(1.3, 0.13, 0.04, 0.03), mat.pale, -0.15, 1.6, 0.14);
  add(monitor, box(0.9, 0.1, 0.04, 0.03), mat.pale, -0.35, 1.36, 0.14);
  add(monitor, box(0.62, 0.24, 0.04, 0.05), eventMat, -0.48, 1.0, 0.14);
  add(st[0], cyl(0.68, 0.24, 0.76), mat.pale, 0.6, 0.15, 0.6);
  const knob = add(st[0], cyl(0.5, 0.36), eventMat, 0.6, 0.4, 0.6);

  for (const x of [-0.85, 0.85]) add(st[1], box(0.38, 1.9, 0.5), mat.body, x, 0.98, 0);
  add(st[1], box(2.3, 0.44, 0.62, 0.1), mat.pale, 0, 2.05, 0);
  add(st[1], box(1.2, 0.12, 0.66, 0.04), glowing[1]!, 0, 2.05, 0);
  const arm = new THREE.Group();
  arm.position.set(-0.7, 0.75, 0.1);
  st[1].add(arm);
  add(arm, box(1.35, 0.13, 0.13, 0.05), eventMat, 0.7, 0, 0);

  for (const z of [-0.6, 0.6]) add(st[2], box(2.8, 0.6, 0.2), mat.body, 0, 0.32, z);
  add(st[2], box(2.8, 0.18, 1), glowing[2]!, 0, 0.13, 0);
  for (let i = 0; i < 6; i++) add(st[2], box(0.06, 0.05, 0.9, 0.02), mat.pale, -1.15 + i * 0.46, 0.24, 0);

  const pods = (
    [
      [-0.62, -0.62, 1.5],
      [0.62, -0.62, 1.05],
      [-0.62, 0.62, 0.95],
      [0.62, 0.62, 0.62],
    ] as const
  ).map(([x, z, h], i) => {
    const g = new THREE.Group();
    g.position.set(x, 0.04, z);
    st[3].add(g);
    add(g, box(1.02, h, 1.02, 0.12), i === 1 ? mat.pale : mat.body, 0, h / 2, 0);
    add(g, box(0.62, 0.08, 0.62, 0.03), glowing[3]!, 0, h + 0.03, 0);
    return g;
  });

  const disks = [0, 1, 2].map((i) => {
    const g = new THREE.Group();
    g.position.y = 0.36 + i * 0.66;
    st[4].add(g);
    add(g, cyl(1.08, 0.5), i === 1 ? mat.pale : mat.body);
    add(g, cyl(1.0, 0.16), glowing[4]!, 0, -0.32, 0);
    return g;
  });

  const board = new THREE.Group();
  board.rotation.y = Math.PI / 4;
  st[5].add(board);
  add(board, box(2.6, 0.16, 1), mat.pale, 0, 0.12, 0);
  const bars = [0.7, 1.15, 0.9, 1.6].map((h, i) => {
    const mesh = add(
      board,
      new THREE.BoxGeometry(0.42, 1, 0.42),
      i === 3 ? glowing[5]! : mat.body,
      -0.93 + i * 0.62,
      0.2,
      0,
    );
    return { mesh, height: h };
  });

  const glowCanvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }),
    ctx = glowCanvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  for (const [stop, alpha] of [
    [0, 'd9'],
    [0.35, '47'],
    [1, '00'],
  ] as const)
    grad.addColorStop(stop, eventColor + alpha);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const glowMat = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(glowCanvas),
    depthWrite: false,
    transparent: true,
  });
  const balls = Array.from({ length: MAX }, (_, i) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.27, 32, 24), eventMat);
    g.add(m);
    const s = new THREE.Sprite(glowMat);
    s.scale.setScalar(2.3);
    g.add(s);
    if (i < 3) {
      const l = new THREE.PointLight(eventHex, 9, 4.5);
      g.add(l);
    }
    g.visible = false;
    world.add(g);
    return g;
  });

  let press = 0,
    glow = [0, 0, 0, 0, 0, 0],
    mouse = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  const setTheme = (name: Theme) => {
    const colors = COLORS[name];
    for (const k of ['tile', 'side', 'body', 'pale', 'road'] as const) mat[k].color.setHex(colors[k]);
    hemi.color.setHex(colors.sky);
    hemi.groundColor.setHex(colors.ground);
    hemi.intensity = colors.hemi;
    sun.intensity = colors.sun;
    glowing.forEach((m) => m.color.setHex(colors.side));
  };
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      a = w / h;
    if (!w || !h) return;
    const half = Math.max(7.6, 5.5 * a);
    Object.assign(camera, { left: -half, right: half, top: half / a, bottom: -half / a });
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  const aim = () => {
    camera.position.set(12 + tilt.x * 1.6, 11.5 + tilt.y, 12 - tilt.x * 1.6);
    camera.lookAt(0, 0.35, 0);
  };
  // Without a graphics card, each drawing can take longer than a frame. Then the scene drops its
  // shadows and rests between drawings, so the page still answers clicks.
  let drawnAt = 0,
    seenAt = 0,
    slowest = 0,
    cost = 0,
    recent = [0, 0, 0];
  const simplify = () => {
    sun.castShadow = false;
    renderer.setPixelRatio(1);
    resize();
  };
  /** Call once a frame. Says whether to draw now. */
  const ready = (now: number) => {
    if (drawnAt) slowest = Math.max(slowest, now - seenAt);
    seenAt = now;
    if (cost > SLOW && now - drawnAt < cost * 4) return false;
    // Only three slow drawings in a row count. One alone may be the first drawing or a hidden tab.
    recent = [...recent.slice(1), slowest];
    cost = Math.min(...recent, 1000);
    if (cost > SLOW && sun.castShadow) simplify();
    drawnAt = now;
    slowest = 0;
    return true;
  };
  const v = new THREE.Vector3();
  const place = (i: number): [number, number] => {
    v.copy(pos(i))
      .add(i === QUEUE ? new THREE.Vector3(-0.3, 2, -0.3) : new THREE.Vector3(1.35, -0.6, 1.35))
      .project(camera);
    return [((v.x + 1) / 2) * canvas.clientWidth, ((1 - v.y) / 2) * canvas.clientHeight];
  };
  const ray = new THREE.Raycaster();
  const hitsButton = (e: { clientX: number; clientY: number }) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2),
      camera,
    );
    return ray.intersectObject(knob).length > 0;
  };

  function draw(sim: Sim, dt: number, time: number) {
    const busy = [0, 0, 0, 0, 0, 0];
    let waiting = 0;
    balls.forEach((b) => {
      b.visible = false;
    });
    sim.events.forEach((e, i) => {
      const b = balls[i]!;
      b.visible = true;
      let scale = 1,
        y = 0.42;
      const from = pos(e.at);
      b.position.copy(from);
      if (e.phase === 'move' && !still) {
        const p = progress(e),
          q = p * p * (3 - 2 * p);
        b.position.lerpVectors(from, pos(e.at + 1), q);
        if (e.at === QUEUE) b.position.x = 1.15 + (pos(3).x - 1.15) * q;
        if (e.at === 1) b.position.x = pos(1).x + (pos(2).x - 1.15 - pos(1).x) * q;
        y += Math.sin(p * Math.PI) * 0.28;
        if (e.at >= 2) scale = Math.min(1, (1 - q) * 5);
        if (e.at > 2) scale = Math.min(scale, q * 5);
      }
      if (e.phase === 'wait') {
        b.position.x = 1.15 - waiting * 0.58;
        waiting++;
        y = 0.52;
        busy[2] = 1;
      }
      if (e.phase === 'work') {
        busy[e.at] = 1;
        if (e.at >= 3) scale = still ? 1 : 0;
        if (e.at === 0) y = 0.6 + working(e) * 0.4;
        if (still && e.at >= 3) y = 2.2;
      }
      b.position.y = y;
      b.scale.setScalar(Math.max(scale, 0.0001));
    });
    glow = glow.map((g, i) => (still ? busy[i]! : g + (busy[i]! - g) * Math.min(1, dt * 9)));
    glowing.forEach((m, i) => {
      m.emissive.copy(eventHex);
      m.emissiveIntensity = glow[i]! * 0.95;
    });
    press = Math.max(0, press - dt * 4);
    knob.position.y = 0.4 - Math.sin(Math.min(press, 1) * Math.PI) * 0.17;
    arm.rotation.z = glow[1]! * 1.25;
    if (!still) {
      pods.forEach((g, i) => {
        g.position.y = 0.04 + glow[3]! * Math.abs(Math.sin(time * 7 + i * 1.1)) * 0.3;
      });
      disks.forEach((g, i) => {
        g.position.y = 0.36 + i * (0.66 + glow[4]! * 0.16);
        g.rotation.y = time * 0.4;
      });
      tilt.x += (mouse.x - tilt.x) * Math.min(1, dt * 3);
      tilt.y += (mouse.y - tilt.y) * Math.min(1, dt * 3);
    }
    bars.forEach(({ mesh, height }, i) => {
      const h =
        height *
        (1 + (still ? 0 : Math.sin(time * 1.6 + i * 1.4) * 0.06) + glow[5]! * (i === 3 ? 0.45 : 0.12));
      mesh.scale.y = h;
      mesh.position.y = 0.2 + h / 2;
    });
    aim();
    renderer.render(scene, camera);
  }
  function dispose() {
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    for (const m of [...Object.values(mat), ...glowing, eventMat, glowMat]) m.dispose();
    glowMat.map?.dispose();
    renderer.dispose();
  }
  aim();
  setTheme('dark');
  resize();
  return {
    ready,
    draw,
    resize,
    setTheme,
    place,
    hitsButton,
    press: () => {
      press = 1;
    },
    point: (x: number, y: number) => {
      mouse = { x, y };
    },
    dispose,
  };
}
export type Scene = ReturnType<typeof createScene>;
