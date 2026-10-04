import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { FLEET_CAPACITY, NAMED_BEINGS, WING_LABEL } from "@/lib/fleet/roster";
import { buildCampus, type Cell } from "./campus.ts";

export type FacilityHandle = {
  dispose: () => void;
  select: (beingId: string | null) => void;
};

const COLORS = {
  ground: 0x10161d,
  floor: 0x161e27,
  wall: 0x354353,
  unwired: 0x2a3644,
  wired: 0xd8c7a6,
  selected: 0xe8eef5,
  label: "#c5ccd6",
} as const;

function textSprite(text: string, color: string, size: number, scale: number): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.font = `500 ${size}px "IBM Plex Mono", ui-monospace, monospace`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 64, 500);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale * 4, scale, 1);
  return sprite;
}

export function mount(
  host: HTMLElement,
  onSelect: (beingId: string | null) => void,
): FacilityHandle {
  const campus = buildCampus(NAMED_BEINGS, FLEET_CAPACITY);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0f14);
  scene.fog = new THREE.Fog(0x0b0f14, 90, 220);

  const camera = new THREE.PerspectiveCamera(46, 1, 0.2, 400);
  const { bounds } = campus;
  const cx = (bounds.x0 + bounds.x1) / 2;
  const cz = (bounds.z0 + bounds.z1) / 2;
  const span = Math.max(bounds.x1 - bounds.x0, bounds.z1 - bounds.z0);
  camera.position.set(cx, span * 0.62, bounds.z1 + span * 0.5);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:none";

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(cx, 0, cz);
  controls.maxPolarAngle = Math.PI / 2 - 0.05;
  controls.minDistance = 8;
  controls.maxDistance = span * 1.8;

  scene.add(new THREE.HemisphereLight(0xdfe7f0, 0x10161d, 0.9));
  const sun = new THREE.DirectionalLight(0xf2efe6, 0.8);
  sun.position.set(cx + 30, 60, cz - 20);
  scene.add(sun);

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const ground = new THREE.Mesh(
    track(new THREE.PlaneGeometry(bounds.x1 - bounds.x0, bounds.z1 - bounds.z0)),
    track(new THREE.MeshStandardMaterial({ color: COLORS.ground, roughness: 1 })),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(cx, -0.02, cz);
  scene.add(ground);

  const wallMat = track(new THREE.MeshStandardMaterial({ color: COLORS.wall, roughness: 0.9 }));
  const floorMat = track(new THREE.MeshStandardMaterial({ color: COLORS.floor, roughness: 1 }));
  const cellGeo = track(new THREE.BoxGeometry(1, 1, 1));
  const cellMeshes = new Map<string, THREE.Mesh>();
  const pickables: THREE.Object3D[] = [];

  const wall = (x0: number, z0: number, x1: number, z1: number) => {
    const w = Math.max(0.25, x1 - x0);
    const d = Math.max(0.25, z1 - z0);
    const m = new THREE.Mesh(cellGeo, wallMat);
    m.scale.set(w, 1.4, d);
    m.position.set((x0 + x1) / 2, 0.7, (z0 + z1) / 2);
    scene.add(m);
  };

  for (const b of campus.buildings) {
    const floor = new THREE.Mesh(cellGeo, floorMat);
    floor.scale.set(b.x1 - b.x0, 0.06, b.z1 - b.z0);
    floor.position.set((b.x0 + b.x1) / 2, 0.03, (b.z0 + b.z1) / 2);
    scene.add(floor);
    const t = 0.25;
    wall(b.x0, b.z0, b.x1, b.z0 + t);
    wall(b.x0, b.z1 - t, b.x1, b.z1);
    wall(b.x0, b.z0, b.x0 + t, b.z1);
    wall(b.x1 - t, b.z0, b.x1, b.z1);
    const sign = textSprite(WING_LABEL[b.wing].toUpperCase(), "#d8c7a6", 52, 3.2);
    sign.position.set((b.x0 + b.x1) / 2, 3.2, b.z0 - 1.5);
    scene.add(sign);
  }

  const cellMat = (c: Cell, selected: boolean) =>
    new THREE.MeshStandardMaterial({
      color: selected ? COLORS.selected : c.state === "wired" ? COLORS.wired : COLORS.unwired,
      roughness: 0.8,
    });

  for (const c of campus.cells) {
    const m = new THREE.Mesh(cellGeo, cellMat(c, false));
    m.scale.set(c.size, 0.18, c.size);
    m.position.set(c.x, 0.15, c.z);
    m.userData.beingId = c.beingId;
    scene.add(m);
    cellMeshes.set(c.beingId, m);
    pickables.push(m);
    const label = textSprite(c.name, COLORS.label, 44, 0.8);
    label.position.set(c.x, 0.55, c.z);
    scene.add(label);
  }

  let selected: string | null = null;
  const apply = (id: string | null) => {
    selected = id;
    for (const c of campus.cells) {
      const mesh = cellMeshes.get(c.beingId)!;
      (mesh.material as THREE.Material).dispose();
      mesh.material = cellMat(c, c.beingId === id);
      mesh.position.y = c.beingId === id ? 0.3 : 0.15;
    }
  };

  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0;
  let downY = 0;
  const onDown = (e: PointerEvent) => {
    downX = e.clientX;
    downY = e.clientY;
  };
  const onUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    const id = (hit?.object.userData.beingId as string | undefined) ?? null;
    apply(id === selected ? null : id);
    onSelect(selected);
  };
  renderer.domElement.addEventListener("pointerdown", onDown);
  renderer.domElement.addEventListener("pointerup", onUp);

  const onResize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (w < 2 || h < 2) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(host);
  onResize();

  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });

  return {
    select: (id) => {
      apply(id);
      const c = id ? campus.cells.find((x) => x.beingId === id) : null;
      if (c) controls.target.set(c.x, 0, c.z);
    },
    dispose: () => {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      controls.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Sprite) {
          o.material.map?.dispose();
          o.material.dispose();
        } else if (o instanceof THREE.Mesh && o.material !== wallMat && o.material !== floorMat) {
          (o.material as THREE.Material).dispose();
        }
      });
      for (const d of disposables) d.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
