import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { FLEET_CAPACITY, NAMED_BEINGS, WING_LABEL } from "@/lib/fleet/roster";
import { buildCampus, type Cell } from "./campus.ts";

export type FacilityHandle = {
  dispose: () => void;
  select: (beingId: string | null) => void;
};

/**
 * Look only. Geometry still comes from buildCampus and nothing else.
 * The furnace reads warm (wired, lit), the yard reads cool (unwired, waiting).
 * Glow is emissive plus bloom: a light means a test client exists, never a pass.
 */
const COLORS = {
  sky: 0x06080c,
  ground: 0x0a0e13,
  grid: 0x16343a,
  slab: 0x0f151d,
  glass: 0x9fc4d6,
  edge: 0x4fd1c5,
  unwired: 0x17202a,
  unwiredGlow: 0x0e3a40,
  wired: 0x2b1806,
  wiredGlow: 0xffa53a,
  selected: 0x1a2430,
  selectedGlow: 0xdff4ff,
  sign: "#e8c27a",
  label: "#d6dde6",
} as const;

function textSprite(text: string, color: string, size: number, scale: number, glow = false): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.font = `600 ${size * 2}px "IBM Plex Mono", ui-monospace, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 28;
  }
  ctx.fillStyle = color;
  ctx.fillText(text, 512, 128, 1000);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale * 4, scale, 1);
  return sprite;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function mount(
  host: HTMLElement,
  onSelect: (beingId: string | null) => void,
): FacilityHandle {
  const campus = buildCampus(NAMED_BEINGS, FLEET_CAPACITY);
  const { bounds } = campus;
  const cx = (bounds.x0 + bounds.x1) / 2;
  const cz = (bounds.z0 + bounds.z1) / 2;
  const span = Math.max(bounds.x1 - bounds.x0, bounds.z1 - bounds.z0);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.sky);
  scene.fog = new THREE.FogExp2(COLORS.sky, 0.55 / span);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.2, 600);
  const restPos = new THREE.Vector3(cx + span * 0.06, span * 0.34, bounds.z1 + span * 0.36);
  const startPos = new THREE.Vector3(cx, span * 1.25, cz + span * 0.05);
  camera.position.copy(startPos);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:none;cursor:grab";
  renderer.domElement.setAttribute("aria-label", "Test Facility 3D view. Drag to orbit, scroll to zoom, click a cell.");

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.35;

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.set(cx, 0, cz);
  controls.maxPolarAngle = Math.PI / 2 - 0.06;
  controls.minDistance = 6;
  controls.maxDistance = span * 1.8;
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.35;
  let userTookOver = false;
  controls.addEventListener("start", () => {
    userTookOver = true;
    controls.autoRotate = false;
  });

  scene.add(new THREE.HemisphereLight(0x8fb2cc, 0x05070a, 0.45));
  const key = new THREE.DirectionalLight(0xffe0b5, 1.6);
  key.position.set(cx - span * 0.4, span * 0.9, cz + span * 0.5);
  key.target.position.set(cx, 0, cz);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const sc = key.shadow.camera;
  sc.left = -span * 0.75;
  sc.right = span * 0.75;
  sc.top = span * 0.75;
  sc.bottom = -span * 0.75;
  sc.near = 1;
  sc.far = span * 3;
  key.shadow.bias = -0.0004;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x5fd4ff, 0.7);
  rim.position.set(cx + span * 0.5, span * 0.35, cz - span * 0.6);
  scene.add(rim);

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const ground = new THREE.Mesh(
    track(new THREE.PlaneGeometry(span * 4, span * 4)),
    track(new THREE.MeshStandardMaterial({ color: COLORS.ground, roughness: 0.32, metalness: 0.65 })),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(cx, -0.02, cz);
  ground.receiveShadow = true;
  scene.add(ground);

  const grid = new THREE.GridHelper(span * 2.4, Math.round(span * 2.4 / 3.8), COLORS.grid, COLORS.grid);
  grid.position.set(cx, 0.001, cz);
  const gridMat = grid.material as THREE.LineBasicMaterial;
  gridMat.transparent = true;
  gridMat.opacity = 0.35;
  gridMat.depthWrite = false;
  track(grid.geometry);
  track(gridMat);
  scene.add(grid);

  const box = track(new THREE.BoxGeometry(1, 1, 1));
  const boxEdges = track(new THREE.EdgesGeometry(box));
  const slabMat = track(new THREE.MeshStandardMaterial({ color: COLORS.slab, roughness: 0.45, metalness: 0.5 }));
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: COLORS.glass,
      transparent: true,
      opacity: 0.1,
      roughness: 0.05,
      metalness: 0,
      clearcoat: 1,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const wallEdgeMat = track(new THREE.LineBasicMaterial({ color: COLORS.edge, transparent: true, opacity: 0.75 }));
  const cellEdgeMat = track(new THREE.LineBasicMaterial({ color: COLORS.edge, transparent: true, opacity: 0.28 }));
  const hotEdgeMat = track(new THREE.LineBasicMaterial({ color: COLORS.wiredGlow, transparent: true, opacity: 0.9 }));
  const cellMats = {
    unwired: track(
      new THREE.MeshStandardMaterial({
        color: COLORS.unwired,
        emissive: COLORS.unwiredGlow,
        emissiveIntensity: 0.9,
        roughness: 0.4,
        metalness: 0.55,
      }),
    ),
    wired: track(
      new THREE.MeshStandardMaterial({
        color: COLORS.wired,
        emissive: COLORS.wiredGlow,
        emissiveIntensity: 2.2,
        roughness: 0.3,
        metalness: 0.3,
      }),
    ),
    selected: track(
      new THREE.MeshStandardMaterial({
        color: COLORS.selected,
        emissive: COLORS.selectedGlow,
        emissiveIntensity: 1.4,
        roughness: 0.3,
        metalness: 0.4,
      }),
    ),
  };

  const outline = (sx: number, sy: number, sz: number, x: number, y: number, z: number, mat: THREE.LineBasicMaterial) => {
    const l = new THREE.LineSegments(boxEdges, mat);
    l.scale.set(sx, sy, sz);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  };

  const WALL_H = 1.6;
  for (const b of campus.buildings) {
    const w = b.x1 - b.x0;
    const d = b.z1 - b.z0;
    const mx = (b.x0 + b.x1) / 2;
    const mz = (b.z0 + b.z1) / 2;
    const slab = new THREE.Mesh(box, slabMat);
    slab.scale.set(w, 0.12, d);
    slab.position.set(mx, 0.06, mz);
    slab.receiveShadow = true;
    scene.add(slab);
    // Four open glass panels, no lid and no floor face, so nothing sits coplanar with the slab.
    const wy = 0.12 + WALL_H / 2;
    const panels: [number, number, number, number][] = [
      [w, 0.04, mx, b.z0],
      [w, 0.04, mx, b.z1],
      [0.04, d, b.x0, mz],
      [0.04, d, b.x1, mz],
    ];
    for (const [pw, pd, px, pz] of panels) {
      const p = new THREE.Mesh(box, glassMat);
      p.scale.set(pw, WALL_H, pd);
      p.position.set(px, wy, pz);
      p.renderOrder = 2;
      scene.add(p);
    }
    outline(w, WALL_H, d, mx, 0.12 + WALL_H / 2, mz, wallEdgeMat);
    const sign = textSprite(WING_LABEL[b.wing].toUpperCase(), COLORS.sign, 56, 3.4, true);
    sign.position.set(mx, WALL_H + 2.6, b.z0 - 0.6);
    scene.add(sign);
  }

  const cellMeshes = new Map<string, THREE.Mesh>();
  const cellLines = new Map<string, THREE.LineSegments>();
  const pickables: THREE.Object3D[] = [];
  const restMat = (c: Cell) => (c.state === "wired" ? cellMats.wired : cellMats.unwired);

  for (const c of campus.cells) {
    const m = new THREE.Mesh(box, restMat(c));
    m.scale.set(c.size * 0.92, 0.22, c.size * 0.92);
    m.position.set(c.x, 0.23, c.z);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.beingId = c.beingId;
    scene.add(m);
    cellMeshes.set(c.beingId, m);
    pickables.push(m);
    cellLines.set(
      c.beingId,
      outline(c.size * 0.92, 0.22, c.size * 0.92, c.x, 0.23, c.z, c.state === "wired" ? hotEdgeMat : cellEdgeMat),
    );
    const label = textSprite(c.name, COLORS.label, 46, 1.05, true);
    label.position.set(c.x, 0.95, c.z);
    scene.add(label);
    if (c.state === "wired") {
      const flame = new THREE.PointLight(COLORS.wiredGlow, 6, c.size * 3.2, 2);
      flame.position.set(c.x, 1.4, c.z);
      scene.add(flame);
    }
  }

  let selected: string | null = null;
  const apply = (id: string | null) => {
    selected = id;
    for (const c of campus.cells) {
      const mesh = cellMeshes.get(c.beingId)!;
      const line = cellLines.get(c.beingId)!;
      const on = c.beingId === id;
      mesh.material = on ? cellMats.selected : restMat(c);
      const y = on ? 0.55 : 0.23;
      mesh.position.y = y;
      line.position.y = y;
    }
  };

  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0;
  let downY = 0;
  const onDown = (e: PointerEvent) => {
    downX = e.clientX;
    downY = e.clientY;
    renderer.domElement.style.cursor = "grabbing";
  };
  const onUp = (e: PointerEvent) => {
    renderer.domElement.style.cursor = "grab";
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

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(host.clientWidth, host.clientHeight), 0.85, 0.55, 0.62);
  composer.addPass(bloom);
  const output = new OutputPass();
  composer.addPass(output);

  const onResize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (w < 2 || h < 2) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloom.setSize(w, h);
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(host);
  onResize();

  // Arrival: drop in from above and settle on the yard, then drift until touched.
  const INTRO_MS = 2600;
  const t0 = performance.now();
  let introDone = false;
  renderer.setAnimationLoop(() => {
    if (!introDone) {
      const t = Math.min(1, (performance.now() - t0) / INTRO_MS);
      if (userTookOver) {
        introDone = true;
      } else {
        camera.position.lerpVectors(startPos, restPos, easeInOut(t));
        camera.lookAt(controls.target);
        if (t >= 1) {
          introDone = true;
          controls.autoRotate = true;
        }
      }
    }
    if (introDone) controls.update();
    composer.render();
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
        }
      });
      for (const d of disposables) d.dispose();
      bloom.dispose();
      output.dispose();
      composer.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
