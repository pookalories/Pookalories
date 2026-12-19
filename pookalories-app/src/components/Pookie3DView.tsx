import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { RefreshCw, RotateCw } from 'lucide-react';
import * as THREE from 'three';

type WearableSlot = 'head' | 'face' | 'outfit' | 'effect' | 'aura';
type EquippedItems = Partial<Record<WearableSlot, string[]>>;
type Props = {
  equippedItems: EquippedItems;
  characterModel?: string;
  bodyColor?: string;
  compact?: boolean;
  onTap?: () => void;
};

function material(color: string, roughness = 0.48, metalness = 0.02, emissive?: string) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...(emissive ? { emissive, emissiveIntensity: 0.28 } : {}) });
}
function addMesh(parent: THREE.Group, geometry: THREE.BufferGeometry, color: string, position: [number, number, number], scale: [number, number, number] = [1, 1, 1], rotation: [number, number, number] = [0, 0, 0], roughness = 0.48, metalness = 0.02, emissive?: string) {
  const mesh = new THREE.Mesh(geometry, material(color, roughness, metalness, emissive));
  mesh.position.set(...position); mesh.scale.set(...scale); mesh.rotation.set(...rotation); parent.add(mesh); return mesh;
}
function sphere(parent: THREE.Group, color: string, position: [number, number, number], scale: [number, number, number], segments = 28, emissive?: string) {
  return addMesh(parent, new THREE.SphereGeometry(1, segments, Math.max(12, Math.floor(segments * 0.7))), color, position, scale, [0, 0, 0], 0.48, 0.02, emissive);
}
function torus(parent: THREE.Group, color: string, position: [number, number, number], radius: number, tube: number, rotation: [number, number, number] = [0, 0, 0], emissive?: string) {
  return addMesh(parent, new THREE.TorusGeometry(radius, tube, 10, 48), color, position, [1, 1, 1], rotation, 0.42, 0.14, emissive);
}
function eyes(parent: THREE.Group, y = 0.16, z = 0.7, color = '#302342') {
  for (const x of [-0.29, 0.29]) {
    sphere(parent, color, [x, y, z], [0.075, 0.12, 0.055], 20);
    sphere(parent, '#FFFFFF', [x - 0.018, y + 0.045, z + 0.045], [0.021, 0.028, 0.018], 12);
  }
  const smile = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.12, y - 0.22, z), new THREE.Vector3(0, y - 0.27, z + 0.035), new THREE.Vector3(0.12, y - 0.22, z)]);
  parent.add(new THREE.Mesh(new THREE.TubeGeometry(smile, 16, 0.018, 7, false), material(color)));
}
function createPookie(color: string) {
  const root = new THREE.Group();
  const body = material(color, 0.58);
  const earMat = material(new THREE.Color(color).multiplyScalar(0.88).getStyle());
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 36), body);
  core.scale.set(1.02, 1.16, 0.78); core.position.y = -0.02; root.add(core);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), earMat);
    ear.position.set(side * 0.77, 0.87, -0.02); ear.scale.set(0.28, 0.54, 0.24); ear.rotation.z = side * -0.42; root.add(ear);
    sphere(root, '#F1DFFF', [side * 0.78, 0.88, 0.19], [0.115, 0.31, 0.045], 18);
    sphere(root, '#F2D8EA', [side * 0.38, -0.92, 0.22], [0.29, 0.16, 0.3], 20);
    sphere(root, color, [side * 0.9, -0.46, 0.02], [0.22, 0.29, 0.25], 20);
  }
  eyes(root);
  sphere(root, '#F4B6D2', [-0.59, -0.12, 0.57], [0.16, 0.09, 0.045], 20);
  sphere(root, '#F4B6D2', [0.59, -0.12, 0.57], [0.16, 0.09, 0.045], 20);
  sphere(root, '#E9D5FF', [0, -0.62, 0.67], [0.34, 0.13, 0.035], 22);
  return root;
}
function createSahur() {
  const root = new THREE.Group();
  addMesh(root, new THREE.BoxGeometry(1, 1, 1), '#A96B37', [0, 0, 0], [0.83, 1.5, 0.55], [0, 0, 0], 0.9);
  for (let y = -0.48; y <= 0.5; y += 0.22) addMesh(root, new THREE.BoxGeometry(0.9, 0.025, 0.57), '#70401F', [0, y, 0.285]);
  eyes(root, 0.22, 0.31, '#21170F');
  for (const side of [-1, 1]) {
    addMesh(root, new THREE.CapsuleGeometry(0.09, 0.48, 4, 8), '#9B5B2C', [side * 0.58, -0.02, 0], [1, 1, 1], [0, 0, side * 0.42]);
    addMesh(root, new THREE.CapsuleGeometry(0.12, 0.5, 4, 8), '#54301D', [side * 0.34, -1.05, 0.03], [1, 1, 1], [0, 0, side * 0.05]);
  }
  addMesh(root, new THREE.CylinderGeometry(0.07, 0.09, 1.15, 10), '#75421F', [0.9, 0.2, 0.1], [1, 1, 1], [0, 0, -0.7]);
  return root;
}
function createCappuccina() {
  const root = new THREE.Group();
  addMesh(root, new THREE.CylinderGeometry(0.48, 0.62, 1.05, 40), '#C98B59', [0, -0.05, 0], [1, 1, 0.82]);
  addMesh(root, new THREE.CylinderGeometry(0.43, 0.43, 0.06, 40), '#F5E7D5', [0, 0.51, 0], [1, 1, 0.82]);
  addMesh(root, new THREE.TorusGeometry(0.18, 0.07, 12, 28), '#F5E7D5', [0.57, 0.12, 0], [1, 1, 0.8], [Math.PI / 2, 0, 0]);
  sphere(root, '#F4D6B6', [0, 0.61, 0], [0.35, 0.12, 0.28]);
  eyes(root, 0.05, 0.42, '#3C261C');
  torus(root, '#F3A9D0', [0, -0.5, 0], 0.68, 0.17, [0, 0, 0]);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    sphere(root, '#F3A9D0', [Math.cos(a) * 0.68, -0.5, Math.sin(a) * 0.3], [0.2, 0.13, 0.13], 18);
  }
  return root;
}
function createTralalero() {
  const root = new THREE.Group();
  sphere(root, '#4D9BD8', [0, 0.08, 0], [0.9, 0.68, 0.55], 36);
  sphere(root, '#A9DDF0', [0, -0.24, 0.28], [0.72, 0.34, 0.34], 28);
  addMesh(root, new THREE.ConeGeometry(0.34, 0.72, 4), '#367EBE', [0, 0.78, -0.05], [1, 1, 0.65], [0, 0, 0]);
  addMesh(root, new THREE.ConeGeometry(0.2, 0.44, 4), '#367EBE', [0, -0.53, -0.1], [1, 1, 0.7], [Math.PI, 0, 0]);
  eyes(root, 0.2, 0.48, '#17283D');
  for (const side of [-1, 1]) {
    addMesh(root, new THREE.CapsuleGeometry(0.07, 0.5, 4, 8), '#3476B2', [side * 0.48, -0.74, 0.05], [1, 1, 1], [0, 0, side * 0.12]);
    sphere(root, '#E8F4FF', [side * 0.48, -1.03, 0.14], [0.22, 0.12, 0.34], 18);
    addMesh(root, new THREE.BoxGeometry(0.23, 0.06, 0.06), '#F5D34F', [side * 0.48, -1.08, 0.14]);
  }
  return root;
}
function createPatapim() {
  const root = new THREE.Group();
  addMesh(root, new THREE.CylinderGeometry(0.25, 0.42, 1.35, 18), '#91613F', [0, -0.22, 0]);
  sphere(root, '#4D9A5E', [0, 0.68, 0], [0.78, 0.7, 0.72], 30);
  sphere(root, '#6DBD72', [-0.38, 0.55, 0.18], [0.4, 0.43, 0.42], 24);
  sphere(root, '#6DBD72', [0.38, 0.55, 0.18], [0.4, 0.43, 0.42], 24);
  eyes(root, 0.68, 0.62, '#203524');
  for (const side of [-1, 1]) sphere(root, '#B7794B', [side * 0.38, -0.95, 0.05], [0.2, 0.24, 0.22], 18);
  return root;
}
function createChimpanzini() {
  const root = new THREE.Group();
  sphere(root, '#E9B735', [0, -0.05, 0], [0.62, 0.95, 0.55], 32);
  sphere(root, '#8C5A35', [0, 0.52, 0.15], [0.62, 0.58, 0.52], 28);
  sphere(root, '#D7A36A', [0, 0.32, 0.56], [0.4, 0.28, 0.12], 20);
  eyes(root, 0.58, 0.62, '#25170F');
  sphere(root, '#8C5A35', [-0.62, 0.62, 0], [0.22, 0.26, 0.14], 18);
  sphere(root, '#8C5A35', [0.62, 0.62, 0], [0.22, 0.26, 0.14], 18);
  for (const side of [-1, 1]) addMesh(root, new THREE.CapsuleGeometry(0.08, 0.58, 4, 8), '#8C5A35', [side * 0.5, -0.54, 0.05], [1, 1, 1], [0, 0, side * 0.12]);
  addMesh(root, new THREE.ConeGeometry(0.16, 0.48, 16), '#F4D34F', [0.3, 1.02, 0], [1, 1, 0.7], [0, 0, -0.5]);
  return root;
}
function addCrown(parent: THREE.Group, color: string) {
  const gold = material(color, 0.28, 0.58);
  parent.add(new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 10, 40), gold)).position.y = 1.1;
  for (let index = 0; index < 5; index++) {
    const x = (index - 2) * 0.22;
    addMesh(parent, new THREE.ConeGeometry(0.13, 0.36, 4), color, [x, 1.29 + (index % 2) * 0.04, 0.01], [1, 1, 1], [0, Math.PI / 4, 0], 0.28, 0.58);
    sphere(parent, '#FFF3B0', [x, 1.43 + (index % 2) * 0.04, 0.06], [0.055, 0.055, 0.055], 14);
  }
}
function attachWearables(root: THREE.Group, equipped: EquippedItems) {
  const has = (slot: WearableSlot, id: string) => (equipped[slot] ?? []).includes(id);
  if (has('head', 'star-crown') || has('head', 'cosmic-crown')) addCrown(root, has('head', 'cosmic-crown') ? '#F5C45E' : '#E8C56A');
  if (has('head', 'mint-bow')) {
    sphere(root, '#80DCCB', [-0.56, 0.98, 0.41], [0.22, 0.15, 0.12], 22);
    const bow = sphere(root, '#80DCCB', [-0.3, 0.98, 0.43], [0.22, 0.15, 0.12], 22); bow.rotation.z = -0.3;
    sphere(root, '#F8E8B8', [-0.43, 0.98, 0.54], [0.09, 0.09, 0.07], 18);
  }
  if (has('head', 'flower-crown')) {
    torus(root, '#6DBD8A', [0, 0.91, 0.02], 0.61, 0.055, [0.2, 0, 0]);
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.12 + i * 0.76 / 6); const x = Math.cos(a) * 0.64; const y = 0.91 + Math.sin(a) * 0.33; sphere(root, i % 2 ? '#FFE08A' : '#F6AFCB', [x, y, 0.32], [0.12, 0.12, 0.08], 16); }
  }
  if (has('head', 'little-cap')) { sphere(root, '#5F74C9', [0, 1.08, 0.02], [0.69, 0.28, 0.52], 24); sphere(root, '#4357AB', [0, 0.98, 0.43], [0.56, 0.065, 0.24], 20); }
  if (has('face', 'moon-glasses')) {
    torus(root, '#E8C56A', [-0.32, 0.16, 0.77], 0.19, 0.035); torus(root, '#E8C56A', [0.32, 0.16, 0.77], 0.19, 0.035);
    addMesh(root, new THREE.BoxGeometry(0.16, 0.035, 0.035), '#E8C56A', [0, 0.16, 0.78]);
  }
  if (has('face', 'pixel-headphones')) {
    torus(root, '#5D5BD6', [0, 0.21, 0.04], 0.91, 0.085);
    for (const side of [-1, 1]) { sphere(root, '#4D4ACB', [side * 0.91, 0.14, 0.17], [0.2, 0.27, 0.18], 20); sphere(root, '#A5A0FF', [side * 0.94, 0.14, 0.3], [0.09, 0.14, 0.06], 16); }
  }
  if (has('outfit', 'rainbow-scarf')) { torus(root, '#F5A5CC', [0, -0.36, 0], 0.7, 0.13, [0.08, 0, 0]); const tail = sphere(root, '#F5A5CC', [0.43, -0.73, 0.57], [0.16, 0.37, 0.07], 18); tail.rotation.z = -0.22; }
  if (has('outfit', 'berry-hoodie') || has('outfit', 'cloud-sweater')) {
    const outfitColor = has('outfit', 'berry-hoodie') ? '#B86FBA' : '#DDE8F8';
    torus(root, outfitColor, [0, -0.63, 0.01], 0.68, 0.15); sphere(root, outfitColor, [0, -0.78, 0.53], [0.44, 0.22, 0.1], 20);
  }
  const effectIds = equipped.effect ?? [];
  if (effectIds.includes('rainbow-wings') || effectIds.includes('galaxy-wings')) for (const side of [-1, 1]) {
    const color = effectIds.includes('galaxy-wings') ? '#5966C9' : '#F29CCB';
    const wing = sphere(root, color, [side * 0.95, 0.15, -0.36], [0.48, 0.32, 0.13], 24); wing.rotation.z = side * -0.42;
    sphere(root, effectIds.includes('galaxy-wings') ? '#D8C3FF' : '#FFD77F', [side * 1.12, 0.22, -0.23], [0.2, 0.16, 0.1], 16);
  }
}
function addAuras(root: THREE.Group, ids: string[]) {
  const palette: Record<string, string> = { 'sparkle-aura': '#C7B5FF', 'starlight-aura': '#F4CF78', 'aurora-aura': '#6FE7D2', 'flame-aura': '#FF805B', 'bubble-aura': '#72B9FF', 'electric-aura': '#B58BFF', 'void-aura': '#5D4A91' };
  return ids.filter(id => palette[id]).map((id, auraIndex) => {
    const color = palette[id];
    const group = new THREE.Group(); group.rotation.y = auraIndex * 0.8; root.add(group);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.13 + auraIndex * 0.1, 0.035, 10, 64), material(color, 0.28, 0.25, color));
    ring.rotation.x = Math.PI / 2.55; group.add(ring);
    const particles: THREE.Mesh[] = [];
    for (let i = 0; i < 18; i++) {
      const geometry = id === 'bubble-aura'
        ? new THREE.SphereGeometry(i % 3 === 0 ? 0.075 : 0.045, 10, 8)
        : id === 'flame-aura'
          ? new THREE.ConeGeometry(0.055, 0.18, 7)
          : id === 'electric-aura'
            ? new THREE.TetrahedronGeometry(0.075)
            : new THREE.OctahedronGeometry(i % 3 === 0 ? 0.075 : 0.045);
      const particle = new THREE.Mesh(geometry, material(color, 0.25, 0.3, color));
      const angle = i * Math.PI * 2 / 18;
      particle.position.set(Math.cos(angle) * (1.05 + (i % 3) * 0.08), Math.sin(angle * 2) * 0.82, Math.sin(angle) * 0.55);
      if (id === 'flame-aura') particle.rotation.x = Math.PI;
      group.add(particle); particles.push(particle);
    }
    return { group, particles };
  });
}

export default function Pookie3DView({ equippedItems, characterModel = 'pookie', bodyColor = '#A78BFA', compact = false, onTap }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<THREE.Group | null>(null);
  const dragRef = useRef<{ startX: number; startYaw: number; moved: boolean } | null>(null);
  const autoRotateRef = useRef(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [dragging, setDragging] = useState(false);
  const signature = JSON.stringify({ equippedItems, characterModel, bodyColor });

  useEffect(() => { autoRotateRef.current = autoRotate; }, [autoRotate]);
  useEffect(() => {
    const host = mountRef.current;
    if (!host) return undefined;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); }
    catch { setWebglError(true); return undefined; }
    setWebglError(false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.35 : 1.7));
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.display = 'block'; renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30); camera.position.set(0, 0.05, compact ? 4.65 : 5.1);
    scene.add(new THREE.HemisphereLight('#FFFFFF', '#8A75B5', 2));
    const keyLight = new THREE.DirectionalLight('#FFFFFF', 3); keyLight.position.set(-3, 4, 5); scene.add(keyLight);
    const rimLight = new THREE.PointLight('#B5D9FF', 18, 10); rimLight.position.set(3, 1, -3); scene.add(rimLight);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: '#8D76C3', transparent: true, opacity: 0.11 }));
    shadow.rotation.x = -Math.PI / 2; shadow.scale.set(1, 0.38, 1); shadow.position.y = -1.12; scene.add(shadow);

    const data = JSON.parse(signature) as { equippedItems: EquippedItems; characterModel: string; bodyColor: string };
    const builders: Record<string, () => THREE.Group> = {
      pookie: () => createPookie(data.bodyColor),
      sahur: createSahur,
      cappuccina: createCappuccina,
      tralalero: createTralalero,
      patapim: createPatapim,
      chimpanzini: createChimpanzini,
    };
    const root = (builders[data.characterModel] ?? builders.pookie)();
    attachWearables(root, data.equippedItems);
    rootRef.current = root; scene.add(root);
    const auras = addAuras(root, data.equippedItems.aura ?? []);
    const resize = () => { if (!host.isConnected) return; const w = Math.max(1, host.clientWidth); const h = Math.max(1, host.clientHeight); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    resize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null; observer?.observe(host);
    if (!observer) window.addEventListener('resize', resize);
    let frame = 0;
    const animate = (time: number) => {
      if (autoRotateRef.current && !dragRef.current) root.rotation.y += 0.006;
      root.position.y = Math.sin(time * 0.0017) * 0.045;
      root.rotation.z = Math.sin(time * 0.0009) * 0.018;
      root.scale.setScalar(1 + Math.sin(time * 0.002) * 0.008);
      auras.forEach((aura, auraIndex) => { aura.group.rotation.y += 0.004 + auraIndex * 0.0015; aura.group.rotation.z = Math.sin(time * 0.0012 + auraIndex) * 0.08; aura.particles.forEach((p, i) => { p.position.y = Math.sin(time * 0.0018 + i + auraIndex) * 0.82; }); });
      renderer.render(scene, camera); frame = window.requestAnimationFrame(animate);
    };
    frame = window.requestAnimationFrame(animate);
    return () => {
      window.cancelAnimationFrame(frame); observer?.disconnect(); if (!observer) window.removeEventListener('resize', resize);
      rootRef.current = null;
      scene.traverse(object => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; materials.forEach(m => m.dispose()); } });
      renderer.dispose(); if (renderer.domElement.parentElement === host) host.removeChild(renderer.domElement);
    };
  }, [signature, compact]);

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest('button')) return;
    if (event.button !== 0) return;
    dragRef.current = { startX: event.clientX, startYaw: rootRef.current?.rotation.y ?? 0, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current; if (!drag) return;
    const delta = event.clientX - drag.startX; if (Math.abs(delta) > 3) drag.moved = true;
    if (drag.moved && rootRef.current) rootRef.current.rotation.y = drag.startYaw + delta * 0.012;
  }
  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current; if (!drag) return;
    dragRef.current = null; setDragging(false); if (!drag.moved) onTap?.();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function resetView() { if (rootRef.current) rootRef.current.rotation.y = 0; setAutoRotate(false); }

  return <div className={'pookie-3d-shell' + (compact ? ' is-compact' : '')}>
    <div className={'pookie-3d-stage' + (dragging ? ' is-dragging' : '')} ref={mountRef}
      onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp}
      onPointerCancel={() => { dragRef.current = null; setDragging(false); }}
      onPointerLeave={() => { if (dragRef.current && !dragRef.current.moved) dragRef.current = null; }}
      onPointerMoveCapture={event => { if (dragRef.current && Math.abs(event.clientX - dragRef.current.startX) > 3) setDragging(true); }}
      aria-label="Dein 3D-Charakter. Ziehe nach links oder rechts, um ihn zu drehen.">
      {webglError && <div className="pookie-3d-fallback"><span>💜</span><b>Der 3D-Charakter lädt gerade nicht.</b><small>WebGL ist auf diesem Gerät nicht verfügbar.</small></div>}
    </div>
    {!compact && <div className="pookie-3d-controls"><span><RotateCw size={13}/> Ziehen zum Drehen</span>
      <button type="button" className={autoRotate ? 'active' : ''} onClick={() => setAutoRotate(value => !value)}><RefreshCw size={13}/>{autoRotate ? 'Drehung stoppen' : '360°-Modus'}</button>
      <button type="button" onClick={resetView}>Zurücksetzen</button></div>}
  </div>;
}
