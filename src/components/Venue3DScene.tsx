import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw, Sun, Sunset, Moon, Users, Eye } from 'lucide-react';
import type { DestinationProfile, GuestEntry } from '../types/wedding';

interface Venue3DSceneProps {
  destination: DestinationProfile;
  guests: GuestEntry[];
  onAssignGuestTable: (guestId: string, tableNumber: number | null) => void;
}

type LightingMood = 'golden' | 'twilight' | 'morning';
type LinenPalette = 'ivory' | 'sage' | 'champagne' | 'slate';
type CameraPreset = 'overview' | 'ceremony' | 'aerial' | 'table';

const LINEN_COLORS: Record<LinenPalette, { label: string; hex: number; swatch: string }> = {
  ivory: { label: 'Alabaster Ivory', hex: 0xf4f1ea, swatch: '#F4F1EA' },
  sage: { label: 'Botanical Sage', hex: 0xb7c4b5, swatch: '#B7C4B5' },
  champagne: { label: 'Warm Champagne', hex: 0xe3d2b9, swatch: '#E3D2B9' },
  slate: { label: 'Obsidian Linen', hex: 0x383d3a, swatch: '#383D3A' },
};

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number]; label: string }> = {
  overview: { pos: [11.5, 7.5, 13.5], target: [0, 1.1, -1.5], label: 'Estate Overview' },
  ceremony: { pos: [0.4, 2.3, -1.6], target: [0, 2.0, -7.2], label: 'Ceremony Arch' },
  table: { pos: [-5.8, 2.5, 5.2], target: [-3.3, 0.85, 1.6], label: 'Banquet Detail' },
  aerial: { pos: [0.1, 17.5, 2.5], target: [0, 0, -1.0], label: 'Aerial Floorplan' },
};

// Reusable scratch objects to prevent GC churn in render loop
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _scratchMatrix = new THREE.Matrix4();
const _scratchDummy = new THREE.Object3D();

function createTravertineTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e5dfd3';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle natural stone tiles and organic veining
  const tileSize = 128;
  for (let y = 0; y < 512; y += tileSize) {
    for (let x = 0; x < 512; x += tileSize) {
      const shade = 222 + Math.floor((Math.sin(x * 0.13 + y * 0.07) * 0.5 + 0.5) * 14);
      ctx.fillStyle = `rgb(${shade}, ${shade - 5}, ${shade - 13})`;
      ctx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
      ctx.strokeStyle = 'rgba(130, 122, 108, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, tileSize - 2, tileSize - 2);
    }
  }
  for (let i = 0; i < 450; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(180,170,154,0.16)' : 'rgba(255,252,245,0.22)';
    ctx.fillRect((i * 73) % 512, (i * 137) % 512, 10, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAniso;
  return tex;
}

function createParquetTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#9c7853';
  ctx.fillRect(0, 0, 512, 512);

  const plankW = 64;
  const plankH = 16;
  for (let row = 0; row < 512 / plankH; row++) {
    for (let col = 0; col < 512 / plankW; col++) {
      const offset = (row % 2) * (plankW / 2);
      const tone = ((row * 7 + col * 13) % 24) - 12;
      ctx.fillStyle = `rgb(${156 + tone}, ${120 + Math.floor(tone * 0.7)}, ${82 + Math.floor(tone * 0.5)})`;
      ctx.fillRect((col * plankW + offset) % 512, row * plankH, plankW - 1, plankH - 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, 'rgba(20, 24, 20, 0.42)');
  grad.addColorStop(0.55, 'rgba(20, 24, 20, 0.16)');
  grad.addColorStop(1, 'rgba(20, 24, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Composite 9-part Ceremony Arch pivoted at bottom-center (y = 0)
function buildCeremonyArch(enableShadows: boolean): THREE.Group {
  const archGroup = new THREE.Group();
  archGroup.name = 'CeremonyArch';

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.78, metalness: 0.04 });
  const brassMat = new THREE.MeshPhysicalMaterial({ color: 0xc5a059, roughness: 0.24, metalness: 0.92, anisotropy: 0.7 });
  const linenMat = new THREE.MeshStandardMaterial({ color: 0xf9f7f2, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x3f5e45, roughness: 0.68, metalness: 0.02 });
  const blossomMat = new THREE.MeshStandardMaterial({ color: 0xfaf5ee, roughness: 0.55, metalness: 0.02 });
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xff9f40, emissiveIntensity: 1.8, roughness: 0.2 });

  // 1-2. Beveled stone plinth bases
  const plinthShape = new THREE.Shape();
  plinthShape.moveTo(-0.36, -0.36);
  plinthShape.lineTo(0.36, -0.36);
  plinthShape.lineTo(0.36, 0.36);
  plinthShape.lineTo(-0.36, 0.36);
  plinthShape.closePath();
  const plinthGeo = new THREE.ExtrudeGeometry(plinthShape, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  plinthGeo.rotateX(-Math.PI / 2);

  [-1.65, 1.65].forEach((xPos) => {
    const plinth = new THREE.Mesh(plinthGeo, stoneMat);
    plinth.position.set(xPos, 0.04, 0);
    plinth.castShadow = enableShadows;
    plinth.receiveShadow = enableShadows;
    archGroup.add(plinth);
  });

  // 3-4. Twin fluted columns + brass collars
  const colGeo = new THREE.CylinderGeometry(0.14, 0.16, 2.55, 20);
  const collarGeo = new THREE.TorusGeometry(0.16, 0.028, 12, 24);
  [-1.65, 1.65].forEach((xPos) => {
    const col = new THREE.Mesh(colGeo, stoneMat);
    col.position.set(xPos, 0.38 + 1.275, 0);
    col.castShadow = enableShadows;
    archGroup.add(col);

    const collar = new THREE.Mesh(collarGeo, brassMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(xPos, 2.88, 0);
    archGroup.add(collar);
  });

  // 5. Curved architectural brass-trimmed arch ring (TubeGeometry)
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.65, 2.9, 0),
    new THREE.Vector3(-1.35, 3.85, 0),
    new THREE.Vector3(0, 4.35, 0),
    new THREE.Vector3(1.35, 3.85, 0),
    new THREE.Vector3(1.65, 2.9, 0),
  ]);
  const archTube = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 44, 0.075, 14, false), brassMat);
  archTube.castShadow = enableShadows;
  archGroup.add(archTube);

  // 6. Draped sheer linen valance
  const drapeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.55, 2.92, 0.09),
    new THREE.Vector3(-0.9, 2.55, 0.14),
    new THREE.Vector3(0, 3.05, 0.12),
    new THREE.Vector3(0.95, 2.65, 0.14),
    new THREE.Vector3(1.55, 2.92, 0.09),
  ]);
  const drapeMesh = new THREE.Mesh(new THREE.TubeGeometry(drapeCurve, 36, 0.055, 10, false), linenMat);
  archGroup.add(drapeMesh);

  // 7-8. Asymmetrical floral garlands (multi-part foliage + garden roses)
  const leafGeo = new THREE.DodecahedronGeometry(0.18, 1);
  const roseGeo = new THREE.SphereGeometry(0.085, 12, 10);
  const garlandPts = [
    [-1.62, 3.0, 0.08], [-1.45, 3.45, 0.1], [-1.15, 3.82, 0.08],
    [-0.65, 4.18, 0.08], [0.05, 4.34, 0.08], [1.45, 3.38, 0.08],
  ];
  garlandPts.forEach(([gx, gy, gz], idx) => {
    const foliage = new THREE.Mesh(leafGeo, foliageMat);
    foliage.position.set(gx, gy, gz);
    foliage.scale.set(1.2, 0.85, 1.0);
    foliage.rotation.z = idx * 0.4;
    foliage.castShadow = enableShadows;
    archGroup.add(foliage);

    for (let r = 0; r < 2; r++) {
      const rose = new THREE.Mesh(roseGeo, blossomMat);
      rose.position.set(gx + (r === 0 ? 0.1 : -0.09), gy + (r === 0 ? 0.07 : -0.06), gz + 0.11);
      archGroup.add(rose);
    }
  });

  // 9. Suspended brass lantern (LatheGeometry + glowing core)
  const lanternPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.13, 0.02),
    new THREE.Vector2(0.11, 0.24),
    new THREE.Vector2(0.15, 0.28),
    new THREE.Vector2(0.02, 0.36),
  ];
  const lanternBody = new THREE.Mesh(new THREE.LatheGeometry(lanternPts, 12), brassMat);
  lanternBody.position.set(0, 3.62, 0);
  archGroup.add(lanternBody);

  const lanternGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 10), flameMat);
  lanternGlow.position.set(0, 3.74, 0);
  archGroup.add(lanternGlow);

  return archGroup;
}

// Composite 8-part Reception Banquet Table + 8 Chairs pivoted at bottom-center (y = 0)
function buildBanquetTable(
  tableNum: number,
  linenHex: number,
  enableShadows: boolean,
  sharedMaterials: {
    linenMat: THREE.MeshStandardMaterial;
    woodMat: THREE.MeshStandardMaterial;
    brassMat: THREE.MeshPhysicalMaterial;
    foliageMat: THREE.MeshStandardMaterial;
    blossomMat: THREE.MeshStandardMaterial;
    plateMat: THREE.MeshStandardMaterial;
    flameMat: THREE.MeshStandardMaterial;
  }
): THREE.Group {
  const group = new THREE.Group();
  group.name = `Table-${tableNum}`;
  group.userData = { tableNumber: tableNum };

  const { linenMat, woodMat, brassMat, foliageMat, blossomMat, plateMat, flameMat } = sharedMaterials;
  linenMat.color.setHex(linenHex);

  // 1. Turned wooden pedestal base (LatheGeometry)
  const pedPoints = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.45, 0),
    new THREE.Vector2(0.38, 0.06),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.09, 0.72),
    new THREE.Vector2(0.32, 0.75),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedPoints, 18), woodMat);
  pedestal.castShadow = enableShadows;
  group.add(pedestal);

  // 2. Draped pleated linen tablecloth (LatheGeometry)
  const clothPts = [
    new THREE.Vector2(0, 0.79),
    new THREE.Vector2(1.06, 0.78),
    new THREE.Vector2(1.11, 0.71),
    new THREE.Vector2(1.15, 0.38),
    new THREE.Vector2(1.19, 0.04),
  ];
  const cloth = new THREE.Mesh(new THREE.LatheGeometry(clothPts, 32), linenMat);
  cloth.castShadow = enableShadows;
  cloth.receiveShadow = enableShadows;
  cloth.userData = { tableNumber: tableNum };
  group.add(cloth);

  // 3. Brass centerpiece footed bowl
  const bowlPts = [
    new THREE.Vector2(0, 0.79),
    new THREE.Vector2(0.11, 0.79),
    new THREE.Vector2(0.04, 0.85),
    new THREE.Vector2(0.18, 0.93),
    new THREE.Vector2(0.19, 0.95),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 16), brassMat);
  group.add(bowl);

  // 4. Floral centerpiece arrangement
  const foliageDome = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 1), foliageMat);
  foliageDome.position.set(0, 0.99, 0);
  foliageDome.scale.set(1.25, 0.75, 1.25);
  group.add(foliageDome);

  const roseOffsets = [
    [0.08, 1.06, 0.06],
    [-0.08, 1.05, -0.05],
    [0.0, 1.09, -0.08],
  ];
  const roseGeo = new THREE.SphereGeometry(0.055, 10, 8);
  roseOffsets.forEach(([rx, ry, rz]) => {
    const rose = new THREE.Mesh(roseGeo, blossomMat);
    rose.position.set(rx, ry, rz);
    group.add(rose);
  });

  // 5. Twin brass taper candlesticks + flame tips
  const stickGeo = new THREE.CylinderGeometry(0.015, 0.025, 0.24, 10);
  const flameGeo = new THREE.ConeGeometry(0.018, 0.045, 8);
  [-0.28, 0.28].forEach((cx) => {
    const stick = new THREE.Mesh(stickGeo, brassMat);
    stick.position.set(cx, 0.91, 0.14);
    group.add(stick);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(cx, 1.055, 0.14);
    group.add(flame);
  });

  // 6-8. 8 Place settings & 8 articulated cross-back chairs
  const plateGeo = new THREE.CylinderGeometry(0.13, 0.11, 0.018, 16);
  const legGeo = new THREE.CylinderGeometry(0.02, 0.016, 0.44, 8);
  const seatGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.045, 16);
  const backPostGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.46, 8);
  const crestGeo = new THREE.TorusGeometry(0.18, 0.02, 8, 16, Math.PI);

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // Charger plate
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.set(cos * 0.78, 0.805, sin * 0.78);
    group.add(plate);

    // Articulated chair group
    const chair = new THREE.Group();
    chair.position.set(cos * 1.48, 0, sin * 1.48);
    chair.rotation.y = -angle - Math.PI / 2;

    // 4 legs
    [
      [-0.14, -0.14],
      [0.14, -0.14],
      [-0.14, 0.14],
      [0.14, 0.14],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, woodMat);
      leg.position.set(lx, 0.22, lz);
      leg.castShadow = enableShadows;
      chair.add(leg);
    });

    // Upholstered seat
    const seat = new THREE.Mesh(seatGeo, linenMat);
    seat.position.set(0, 0.45, 0);
    seat.castShadow = enableShadows;
    chair.add(seat);

    // Back posts + curved crest rail
    [-0.15, 0.15].forEach((bx) => {
      const post = new THREE.Mesh(backPostGeo, woodMat);
      post.position.set(bx, 0.68, -0.16);
      chair.add(post);
    });

    const crest = new THREE.Mesh(crestGeo, woodMat);
    crest.position.set(0, 0.88, -0.16);
    chair.add(crest);

    group.add(chair);
  }

  // Subtle selection ring (toggled when selected)
  const ringGeo = new THREE.RingGeometry(1.78, 1.88, 48);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x2d4a3e,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const selectionRing = new THREE.Mesh(ringGeo, ringMat);
  selectionRing.position.y = 0.025;
  selectionRing.name = 'SelectionRing';
  group.add(selectionRing);

  return group;
}

export const Venue3DScene: React.FC<Venue3DSceneProps> = ({
  destination,
  guests,
  onAssignGuestTable,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [mood, setMood] = useState<LightingMood>('golden');
  const [linen, setLinen] = useState<LinenPalette>('ivory');
  const [tableCount, setTableCount] = useState<4 | 6>(6);
  const [activePreset, setActivePreset] = useState<CameraPreset>('overview');
  const [selectedTable, setSelectedTable] = useState<number | null>(1);
  const [webglError, setWebglError] = useState<string | null>(null);

  const sceneControllerRef = useRef<{
    setMood: (m: LightingMood) => void;
    setLinen: (l: LinenPalette) => void;
    setTableCount: (c: 4 | 6) => void;
    setCameraPreset: (p: CameraPreset) => void;
    setSelectedTable: (t: number | null) => void;
  } | null>(null);

  const tableGuests = useMemo(() => {
    if (!selectedTable) return [];
    return guests.filter((g) => g.tableNumber === selectedTable && g.rsvp !== 'Declined');
  }, [guests, selectedTable]);

  const unassignedGuests = useMemo(
    () => guests.filter((g) => g.tableNumber === null && g.rsvp !== 'Declined'),
    [guests]
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL probe
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('3D viewport unavailable on this browser context.');
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 560;

    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL context paused. Reload to resume 3D preview.');
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    // 2. Scene, Environment & Atmospheric Fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xefe6d8);
    scene.fog = new THREE.FogExp2(0xefe6d8, 0.016);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 160);
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 3.2;
    controls.maxDistance = 30;

    // 3. Studio 3-Point + Hemisphere Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xd9e8f5, 0x8f8372, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe1b5, 2.2);
    keyLight.position.set(12, 16, 10);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 48;
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd6e6ff, 0.65);
    rimLight.position.set(-12, 8, -14);
    scene.add(rimLight);

    // 4. Ground Estate Terrace + Dance Floor + Perimeter Garden
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const travertineTex = createTravertineTexture(maxAniso);
    const parquetTex = createParquetTexture(maxAniso);
    const shadowTex = createContactShadowTexture();

    const lawnGeo = new THREE.CircleGeometry(65, 64);
    lawnGeo.rotateX(-Math.PI / 2);
    const lawnMat = new THREE.MeshStandardMaterial({ color: 0x6f7f67, roughness: 0.92, metalness: 0.0 });
    const lawn = new THREE.Mesh(lawnGeo, lawnMat);
    lawn.position.y = -0.04;
    lawn.receiveShadow = !isSoftwareGl;
    scene.add(lawn);

    const terraceGeo = new THREE.BoxGeometry(20, 0.08, 22);
    const terraceMat = new THREE.MeshStandardMaterial({
      map: travertineTex,
      roughness: 0.72,
      metalness: 0.04,
    });
    const terrace = new THREE.Mesh(terraceGeo, terraceMat);
    terrace.position.set(0, -0.04, -1.0);
    terrace.receiveShadow = !isSoftwareGl;
    scene.add(terrace);

    // Dance floor slightly raised (0.025m) to prevent Z-fighting
    const danceFloorGeo = new THREE.BoxGeometry(5.6, 0.03, 5.2);
    const danceFloorMat = new THREE.MeshStandardMaterial({
      map: parquetTex,
      roughness: 0.35,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const danceFloor = new THREE.Mesh(danceFloorGeo, danceFloorMat);
    danceFloor.position.set(0, 0.015, -3.2);
    danceFloor.receiveShadow = !isSoftwareGl;
    scene.add(danceFloor);

    // Aisle runner leading to Ceremony Arch
    const runnerGeo = new THREE.PlaneGeometry(1.5, 4.4);
    runnerGeo.rotateX(-Math.PI / 2);
    const runnerMat = new THREE.MeshStandardMaterial({
      color: 0xf7f4ed,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const runner = new THREE.Mesh(runnerGeo, runnerMat);
    runner.position.set(0, 0.022, -4.6);
    scene.add(runner);

    // 5. Ceremony Arch + Contact Shadow
    const ceremonyArch = buildCeremonyArch(!isSoftwareGl);
    ceremonyArch.position.set(0, 0, -7.4);
    scene.add(ceremonyArch);

    const archShadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.0, 2.6),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 })
    );
    archShadowPlane.rotation.x = -Math.PI / 2;
    archShadowPlane.position.set(0, 0.02, -7.4);
    scene.add(archShadowPlane);

    // 6. Reception Tables (6 positions, 4 or 6 visible)
    const sharedTableMaterials = {
      linenMat: new THREE.MeshStandardMaterial({ color: LINEN_COLORS.ivory.hex, roughness: 0.88, metalness: 0.02 }),
      woodMat: new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.56, metalness: 0.05 }),
      brassMat: new THREE.MeshPhysicalMaterial({ color: 0xc5a059, roughness: 0.25, metalness: 0.92, anisotropy: 0.6 }),
      foliageMat: new THREE.MeshStandardMaterial({ color: 0x45664b, roughness: 0.72, metalness: 0.02 }),
      blossomMat: new THREE.MeshStandardMaterial({ color: 0xfcf6ee, roughness: 0.52, metalness: 0.02 }),
      plateMat: new THREE.MeshStandardMaterial({ color: 0xf8f6f2, roughness: 0.25, metalness: 0.1 }),
      flameMat: new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffa042, emissiveIntensity: 1.9, roughness: 0.2 }),
    };

    const tablePositions: Array<[number, number]> = [
      [-3.3, 1.6],
      [3.3, 1.6],
      [-3.3, 5.4],
      [3.3, 5.4],
      [-6.5, -2.2],
      [6.5, -2.2],
    ];

    const tableGroups: THREE.Group[] = [];
    const tableShadowPlanes: THREE.Mesh[] = [];
    const clickables: THREE.Object3D[] = [];

    tablePositions.forEach(([tx, tz], idx) => {
      const tableNum = idx + 1;
      const tbl = buildBanquetTable(tableNum, LINEN_COLORS.ivory.hex, !isSoftwareGl, sharedTableMaterials);
      tbl.position.set(tx, 0, tz);
      scene.add(tbl);
      tableGroups.push(tbl);

      // Simplified invisible cylinder proxy for crisp raycasting
      const proxy = new THREE.Mesh(
        new THREE.CylinderGeometry(1.7, 1.7, 1.2, 16),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      proxy.position.set(tx, 0.6, tz);
      proxy.userData = { tableNumber: tableNum };
      scene.add(proxy);
      clickables.push(proxy);

      const tShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(3.7, 3.7),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 })
      );
      tShadow.rotation.x = -Math.PI / 2;
      tShadow.position.set(tx, 0.018, tz);
      scene.add(tShadow);
      tableShadowPlanes.push(tShadow);
    });

    // 7. Overhead Bistro String Light Canopy (Poles + Tube Cables + InstancedMesh Bulbs)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b352f, roughness: 0.48, metalness: 0.45 });
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 4.6, 10);
    const poleCoords: Array<[number, number]> = [
      [-8.8, -8.5],
      [8.8, -8.5],
      [-8.8, 8.2],
      [8.8, 8.2],
    ];
    poleCoords.forEach(([px, pz]) => {
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(px, 2.3, pz);
      pole.castShadow = !isSoftwareGl;
      scene.add(pole);
    });

    const bulbGeo = new THREE.SphereGeometry(0.065, 10, 8);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff0cc,
      emissive: 0xffb347,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.8 });

    const strands: Array<[THREE.Vector3, THREE.Vector3]> = [
      [new THREE.Vector3(-8.8, 4.45, -8.5), new THREE.Vector3(8.8, 4.45, 8.2)],
      [new THREE.Vector3(8.8, 4.45, -8.5), new THREE.Vector3(-8.8, 4.45, 8.2)],
      [new THREE.Vector3(-8.8, 4.45, -1.0), new THREE.Vector3(8.8, 4.45, -1.0)],
    ];

    const bulbPositions: THREE.Vector3[] = [];
    strands.forEach(([start, end]) => {
      const mid = start.clone().lerp(end, 0.5);
      mid.y -= 0.75;
      const curve = new THREE.CatmullRomCurve3([start, mid, end]);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.015, 6, false), cableMat);
      scene.add(cable);
      for (let i = 1; i <= 11; i++) {
        bulbPositions.push(curve.getPoint(i / 12));
      }
    });

    const bulbInstances = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbPositions.length);
    bulbPositions.forEach((bp, idx) => {
      _scratchDummy.position.copy(bp);
      _scratchDummy.rotation.set(0, 0, 0);
      _scratchDummy.scale.setScalar(1);
      _scratchDummy.updateMatrix();
      bulbInstances.setMatrixAt(idx, _scratchMatrix.copy(_scratchDummy.matrix));
    });
    bulbInstances.instanceMatrix.needsUpdate = true;
    bulbInstances.computeBoundingSphere();
    scene.add(bulbInstances);

    // 8. Perimeter Cypress / Olive Trees (InstancedMesh > 20 items)
    const treeCount = 26;
    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 2.2, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4a3a, roughness: 0.9 });
    const canopyGeo = new THREE.ConeGeometry(0.95, 3.8, 10);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x455a44, roughness: 0.85 });

    const trunksMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const canopiesMesh = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
    const tintColor = new THREE.Color();

    for (let i = 0; i < treeCount; i++) {
      const ang = (i / treeCount) * Math.PI * 2;
      const rad = 16.5 + (i % 3) * 3.2;
      const tx = Math.cos(ang) * rad;
      const tz = Math.sin(ang) * rad - 1.0;
      const scl = 0.85 + (i % 5) * 0.1;

      _scratchDummy.position.set(tx, 1.1 * scl, tz);
      _scratchDummy.scale.setScalar(scl);
      _scratchDummy.rotation.set(0, ang, 0);
      _scratchDummy.updateMatrix();
      trunksMesh.setMatrixAt(i, _scratchDummy.matrix);

      _scratchDummy.position.set(tx, 3.3 * scl, tz);
      _scratchDummy.updateMatrix();
      canopiesMesh.setMatrixAt(i, _scratchDummy.matrix);

      tintColor.setHSL(0.31 + (i % 4) * 0.015, 0.22, 0.28 + (i % 3) * 0.04);
      canopiesMesh.setColorAt(i, tintColor);
    }
    trunksMesh.instanceMatrix.needsUpdate = true;
    canopiesMesh.instanceMatrix.needsUpdate = true;
    if (canopiesMesh.instanceColor) canopiesMesh.instanceColor.needsUpdate = true;
    trunksMesh.computeBoundingSphere();
    canopiesMesh.computeBoundingSphere();
    scene.add(trunksMesh);
    scene.add(canopiesMesh);

    // 9. On-demand coalesced rendering + smooth damped camera transitions
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let transitionActive = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        if (transitionActive) {
          if (isSoftwareGl) {
            camera.position.copy(_targetPos);
            controls.target.copy(_targetLook);
            transitionActive = false;
          } else {
            const alpha = 1 - Math.exp(-6.5 * dt);
            camera.position.lerp(_targetPos, alpha);
            controls.target.lerp(_targetLook, alpha);
            if (
              camera.position.distanceTo(_targetPos) < 0.04 &&
              controls.target.distanceTo(_targetLook) < 0.04
            ) {
              transitionActive = false;
            } else {
              renderDirty = true;
            }
          }
        }

        const controlsChanged = controls.update();
        if (controlsChanged && !isSoftwareGl) {
          renderDirty = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('change', () => requestRender());
    controls.addEventListener('start', () => {
      transitionActive = false;
    });

    // Raycast click to select table
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // Ignore drags
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables.filter((c) => c.visible), false);
      if (hits.length > 0) {
        const tblNum = hits[0].object.userData.tableNumber as number;
        setSelectedTable(tblNum);
        sceneControllerRef.current?.setSelectedTable(tblNum);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Expose live scene mutation methods
    sceneControllerRef.current = {
      setMood(nextMood: LightingMood) {
        if (nextMood === 'golden') {
          scene.background = new THREE.Color(0xefe6d8);
          (scene.fog as THREE.FogExp2).color.setHex(0xefe6d8);
          keyLight.color.setHex(0xffe1b5);
          keyLight.intensity = 2.2;
          hemiLight.intensity = 0.72;
          bulbMat.emissiveIntensity = 1.6;
          renderer.toneMappingExposure = 1.08;
        } else if (nextMood === 'twilight') {
          scene.background = new THREE.Color(0x1f2733);
          (scene.fog as THREE.FogExp2).color.setHex(0x1f2733);
          keyLight.color.setHex(0x9fb8e8);
          keyLight.intensity = 0.75;
          hemiLight.intensity = 0.42;
          bulbMat.emissiveIntensity = 3.6;
          renderer.toneMappingExposure = 1.15;
        } else {
          scene.background = new THREE.Color(0xeaf0f4);
          (scene.fog as THREE.FogExp2).color.setHex(0xeaf0f4);
          keyLight.color.setHex(0xfffaf0);
          keyLight.intensity = 2.0;
          hemiLight.intensity = 0.92;
          bulbMat.emissiveIntensity = 0.6;
          renderer.toneMappingExposure = 1.05;
        }
        requestRender();
      },
      setLinen(nextLinen: LinenPalette) {
        sharedTableMaterials.linenMat.color.setHex(LINEN_COLORS[nextLinen].hex);
        requestRender();
      },
      setTableCount(count: 4 | 6) {
        tableGroups.forEach((grp, idx) => {
          const show = idx < count;
          grp.visible = show;
          clickables[idx].visible = show;
          tableShadowPlanes[idx].visible = show;
        });
        requestRender();
      },
      setCameraPreset(preset: CameraPreset) {
        const cfg = CAMERA_PRESETS[preset];
        _targetPos.set(...cfg.pos);
        _targetLook.set(...cfg.target);
        transitionActive = true;
        requestRender();
      },
      setSelectedTable(tblNum: number | null) {
        tableGroups.forEach((grp, idx) => {
          const ring = grp.getObjectByName('SelectionRing') as THREE.Mesh | undefined;
          if (ring) {
            const mat = ring.material as THREE.MeshBasicMaterial;
            mat.opacity = idx + 1 === tblNum ? 0.85 : 0.0;
          }
        });
        requestRender();
      },
    };

    // Initial selection ring highlight + compile
    sceneControllerRef.current.setSelectedTable(1);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      travertineTex.dispose();
      parquetTex.dispose();
      shadowTex.dispose();
      renderer.dispose();
    };
  }, []);

  const handleMoodChange = (nextMood: LightingMood) => {
    setMood(nextMood);
    sceneControllerRef.current?.setMood(nextMood);
  };

  const handleLinenChange = (nextLinen: LinenPalette) => {
    setLinen(nextLinen);
    sceneControllerRef.current?.setLinen(nextLinen);
  };

  const handleTableCountChange = (count: 4 | 6) => {
    setTableCount(count);
    sceneControllerRef.current?.setTableCount(count);
    if (selectedTable && selectedTable > count) {
      setSelectedTable(1);
      sceneControllerRef.current?.setSelectedTable(1);
    }
  };

  const handlePresetChange = (preset: CameraPreset) => {
    setActivePreset(preset);
    sceneControllerRef.current?.setCameraPreset(preset);
  };

  const handleSelectTableNumber = (num: number) => {
    setSelectedTable(num);
    sceneControllerRef.current?.setSelectedTable(num);
  };

  return (
    <div className="relative w-full h-[76vh] min-h-[540px] max-h-[820px] rounded-2xl overflow-hidden border border-[#E4E6E1] bg-[#EFE6D8]">
      {/* Dedicated WebGL Mount outside React UI overlays */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#F4F5F3] p-6 text-center">
          <div className="max-w-md space-y-2">
            <p className="font-display text-2xl font-semibold text-[#171A17]">3D Preview Unavailable</p>
            <p className="text-sm text-[#5A605A]">{webglError}</p>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Scene Context Label (Solid/rgba surface, no backdrop-filter over WebGL) */}
      <div className="absolute top-4 left-4 z-10 pointer-events-auto bg-[#FFFFFF]/95 border border-[#E4E6E1] rounded-xl px-4 py-2.5 shadow-sm max-w-[85vw]">
        <div className="flex items-center gap-2 text-xs text-[#5A605A]">
          <span>3D Venue Studio</span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-[#171A17] truncate">{destination.city}</span>
        </div>
        <p className="text-xs text-[#5A605A] mt-0.5">
          Drag to orbit · Scroll to zoom · Click any table to assign guests
        </p>
      </div>

      {/* Collapsible Unified Bottom Control Dock (Zero backdrop-filter, solid rgba) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(920px,94%)] pointer-events-auto">
        <div className="flex justify-center mb-1.5">
          <button
            type="button"
            onClick={() => setControlsCollapsed((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-xl bg-[#171A17]/92 text-white text-xs font-medium shadow-sm hover:bg-[#171A17] transition-colors whitespace-nowrap shrink-0"
          >
            {controlsCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                Show Studio Controls
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                Hide Controls
              </>
            )}
          </button>
        </div>

        {!controlsCollapsed && (
          <div className="bg-[#FFFFFF]/96 border border-[#E4E6E1] rounded-2xl p-4 shadow-lg space-y-3">
            {/* Row 1: Camera Presets, Lighting Mood, Linen Palette, Tables */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Camera Presets */}
              <div className="flex items-center gap-1 bg-[#F4F5F3] p-1 rounded-xl overflow-x-auto">
                {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((presetKey) => (
                  <button
                    key={presetKey}
                    type="button"
                    onClick={() => handlePresetChange(presetKey)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      activePreset === presetKey
                        ? 'bg-[#2D4A3E] text-white'
                        : 'text-[#5A605A] hover:text-[#171A17]'
                    }`}
                  >
                    {CAMERA_PRESETS[presetKey].label}
                  </button>
                ))}
              </div>

              {/* Lighting Mood */}
              <div className="flex items-center gap-1 bg-[#F4F5F3] p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => handleMoodChange('golden')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                    mood === 'golden' ? 'bg-white text-[#171A17] shadow-xs' : 'text-[#5A605A]'
                  }`}
                >
                  <Sunset className="w-3.5 h-3.5" />
                  Golden Hour
                </button>
                <button
                  type="button"
                  onClick={() => handleMoodChange('twilight')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                    mood === 'twilight' ? 'bg-white text-[#171A17] shadow-xs' : 'text-[#5A605A]'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  Twilight
                </button>
                <button
                  type="button"
                  onClick={() => handleMoodChange('morning')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                    mood === 'morning' ? 'bg-white text-[#171A17] shadow-xs' : 'text-[#5A605A]'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  Morning
                </button>
              </div>

              {/* Linen Swatches & Table Count */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5" aria-label="Table linen colors">
                  {(Object.keys(LINEN_COLORS) as LinenPalette[]).map((lKey) => (
                    <button
                      key={lKey}
                      type="button"
                      title={LINEN_COLORS[lKey].label}
                      onClick={() => handleLinenChange(lKey)}
                      className={`w-6 h-6 rounded-full border transition-transform ${
                        linen === lKey ? 'border-[#2D4A3E] scale-110 ring-2 ring-[#2D4A3E]/30' : 'border-[#D2D5CE]'
                      }`}
                      style={{ backgroundColor: LINEN_COLORS[lKey].swatch }}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-1 bg-[#F4F5F3] p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => handleTableCountChange(4)}
                    className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${
                      tableCount === 4 ? 'bg-white text-[#171A17]' : 'text-[#5A605A]'
                    }`}
                  >
                    4 Tables
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTableCountChange(6)}
                    className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${
                      tableCount === 6 ? 'bg-white text-[#171A17]' : 'text-[#5A605A]'
                    }`}
                  >
                    6 Tables
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handlePresetChange('overview')}
                  title="Reset camera"
                  className="p-2 rounded-lg border border-[#E4E6E1] text-[#5A605A] hover:text-[#171A17] hover:bg-[#F4F5F3]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Row 2: Selected Table Guest Seating Strip */}
            <div className="pt-2.5 border-t border-[#E4E6E1] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 overflow-x-auto">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171A17] whitespace-nowrap">
                  <Users className="w-3.5 h-3.5 text-[#2D4A3E]" />
                  Table
                </span>
                {Array.from({ length: tableCount }, (_, i) => i + 1).map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleSelectTableNumber(num)}
                    className={`w-7 h-7 rounded-lg text-xs font-mono-num font-medium transition-colors shrink-0 ${
                      selectedTable === num
                        ? 'bg-[#2D4A3E] text-white'
                        : 'bg-[#F4F5F3] text-[#5A605A] hover:text-[#171A17]'
                    }`}
                  >
                    {num}
                  </button>
                ))}
                <span className="text-xs text-[#5A605A] ml-1 whitespace-nowrap">
                  {selectedTable
                    ? `${tableGuests.reduce((acc, g) => acc + g.partySize, 0)} / 8 seats filled`
                    : 'Select a table'}
                </span>
              </div>

              {selectedTable && (
                <div className="flex flex-wrap items-center gap-2">
                  {tableGuests.map((guest) => (
                    <button
                      key={guest.id}
                      type="button"
                      onClick={() => onAssignGuestTable(guest.id, null)}
                      title="Click to unassign from table"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F4F5F3] hover:bg-[#EAECE7] text-xs text-[#171A17] transition-colors"
                    >
                      <span>{guest.name}</span>
                      <span className="text-[#5A605A] font-mono-num">({guest.partySize})</span>
                    </button>
                  ))}

                  {unassignedGuests.length > 0 && (
                    <select
                      aria-label={`Assign guest to Table ${selectedTable}`}
                      value=""
                      onChange={(e) => {
                        if (e.target.value) {
                          onAssignGuestTable(e.target.value, selectedTable);
                        }
                      }}
                      className="text-xs bg-white border border-[#D4D7D0] rounded-lg px-2.5 py-1.5 text-[#171A17] focus:outline-none focus:ring-2 focus:ring-[#2D4A3E]"
                    >
                      <option value="">+ Seat guest at Table {selectedTable}…</option>
                      {unassignedGuests.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name} ({g.partySize} {g.dietary !== 'None' ? `· ${g.dietary}` : ''})
                        </option>
                      ))}
                    </select>
                  )}

                  {tableGuests.length === 0 && unassignedGuests.length === 0 && (
                    <span className="inline-flex items-center gap-1 text-xs text-[#5A605A]">
                      <Eye className="w-3.5 h-3.5" />
                      All confirmed guests seated
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
