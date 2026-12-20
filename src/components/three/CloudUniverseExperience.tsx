import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { SSAOPass } from "three/examples/jsm/postprocessing/SSAOPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import {
  createFbmCloudTexture,
  createHoloScreenTexture,
  fitModel,
  loadGLB,
  loadHDRIEnvironment,
} from "./AssetLoader";

export interface UniverseNodeInfo {
  id: string;
  name: string;
  category: string;
  description: string;
  highlights: string[];
  color: string;
}

const DEFAULT_NODE: UniverseNodeInfo = {
  id: "central-cloud",
  name: "Global AWS Data Center Hub",
  category: "AWS Student Builder Group • Ramdeobaba University",
  description:
    "Circular global cloud data center featuring radially arrayed server mainframes, cryo-cooling units, core database vaults, and a central transmission spire linking all 7 AWS service clusters.",
  highlights: ["Round Global Data Center", "7 Orbiting AWS Clusters", "HDRI + SSAO + Bloom"],
  color: "#00D4FF",
};

interface ProjectedTag {
  id: string;
  label: string;
  color: string;
  x: number;
  y: number;
  visible: boolean;
  selected: boolean;
}

function createStarSparkTexture(): THREE.CanvasTexture {
  const s = 64;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.28, "rgba(150,235,255,0.68)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const GODRAY_VERT = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const GODRAY_FRAG = `
  uniform float uTime;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float fadeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
    float edgeFade = pow(abs(dot(vNormal, vView)), 1.5);
    float streaks = 0.65 + 0.35 * sin(vUv.x * 26.0 + uTime * 0.85);
    float alpha = fadeY * edgeFade * streaks * 0.1;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

const PORTAL_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PORTAL_FRAG = `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float angle = atan(p.y, p.x);
    float swirl = angle + 4.5 / (r + 0.3) - uTime * 1.4;
    float bands = 0.5 + 0.5 * sin(swirl * 6.0);
    float ringA = smoothstep(0.07, 0.0, abs(r - 0.72));
    float ringB = smoothstep(0.05, 0.0, abs(r - 0.44));
    float core = exp(-r * 3.0);

    vec3 cCyan = vec3(0.05, 0.86, 1.0);
    vec3 cOrange = vec3(1.0, 0.58, 0.04);
    vec3 col = mix(vec3(0.28, 0.16, 0.72), cCyan * 0.72, bands * 0.8);
    col += cOrange * ringA * 0.35 + cCyan * ringB * 0.45 + vec3(0.65, 0.88, 1.0) * core * 0.55;

    float alpha = smoothstep(1.0, 0.18, r) * (0.16 + 0.45 * core + ringA * 0.3 + ringB * 0.28);
    gl_FragColor = vec4(col, alpha);
  }
`;

const SHIELD_VERT = `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  void main() {
    vPos = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const SHIELD_FRAG = `
  uniform float uTime;
  uniform vec3 uColor;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  void main() {
    float fresnel = pow(1.0 - abs(dot(vNormal, vView)), 2.2);
    float wave = 0.5 + 0.5 * sin(vPos.y * 10.0 - uTime * 3.0);
    float alpha = clamp(fresnel * 0.45 + wave * 0.08, 0.02, 0.35);
    gl_FragColor = vec4(uColor * (0.75 + wave * 0.2), alpha);
  }
`;

export function CloudUniverseExperience({
  scrollProgress = 0,
  interactiveOverlay = true,
  cinemaMode = false,
  onToggleCinemaMode,
}: {
  scrollProgress?: number;
  interactiveOverlay?: boolean;
  cinemaMode?: boolean;
  onToggleCinemaMode?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrollRef = useRef(scrollProgress);
  scrollRef.current = scrollProgress;

  const [activeNode, setActiveNode] = useState<UniverseNodeInfo>(DEFAULT_NODE);
  const [tags, setTags] = useState<ProjectedTag[]>([]);
  const [showLabels, setShowLabels] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [paused, setPaused] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [assetsReady, setAssetsReady] = useState(false);

  const apiRef = useRef<{
    setExploded: (v: boolean) => void;
    setPaused: (v: boolean) => void;
    focusById: (id: string) => void;
    cycleIsland: (dir: 1 | -1) => void;
    resetView: () => void;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let disposed = false;
    const isLowPower =
      window.innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: false,
        antialias: !isLowPower,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLowPower ? 1.25 : 1.75));
    renderer.setClearColor(0x02040d, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x02040d, 0.0155);

    const camera = new THREE.PerspectiveCamera(44, 1, 0.2, 280);
    const defaultCam = new THREE.Vector3(-2.8, 6.2, 24.8);
    camera.position.copy(defaultCam);

    // Postprocessing Pipeline: Render -> SSAO (Ambient Occlusion on desktop) -> UnrealBloom -> Output
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    let ssaoPass: SSAOPass | null = null;
    if (!isLowPower) {
      ssaoPass = new SSAOPass(
        scene,
        camera,
        Math.max(container.clientWidth, 1),
        Math.max(container.clientHeight, 1)
      );
      ssaoPass.kernelRadius = 0.65;
      ssaoPass.minDistance = 0.002;
      ssaoPass.maxDistance = 0.14;
      composer.addPass(ssaoPass);
    }

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      isLowPower ? 0.3 : 0.42,
      0.42,
      0.46
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    // Cinematic Lighting with Crisp Metallic Shine & Accent Glow
    const hemiLight = new THREE.HemisphereLight(0x60a5fa, 0x060b18, 0.58);
    const keyDirLight = new THREE.DirectionalLight(0xe0f2fe, 1.85);
    keyDirLight.position.set(14, 20, 13);
    keyDirLight.castShadow = true;
    keyDirLight.shadow.mapSize.set(isLowPower ? 1024 : 2048, isLowPower ? 1024 : 2048);
    keyDirLight.shadow.camera.near = 2;
    keyDirLight.shadow.camera.far = 70;
    keyDirLight.shadow.camera.left = -24;
    keyDirLight.shadow.camera.right = 24;
    keyDirLight.shadow.camera.top = 24;
    keyDirLight.shadow.camera.bottom = -24;
    keyDirLight.shadow.bias = -0.0004;

    const amberAccent = new THREE.PointLight(0xff9900, 8.5, 55, 1.35);
    amberAccent.position.set(11, 5, 7);
    const purpleAccent = new THREE.PointLight(0xa855f7, 7.5, 55, 1.35);
    purpleAccent.position.set(-11, -3, -7);
    const centralLight = new THREE.PointLight(0x00d4ff, 10.5, 42, 1.35);
    centralLight.position.set(1.8, 1.6, 0);

    scene.add(hemiLight, keyDirLight, amberAccent, purpleAccent, centralLight);

    // Sky Dome + Layered Purple/Magenta Cosmic Nebula Wisps
    const texLoader = new THREE.TextureLoader();
    const skyTex = texLoader.load("/assets/cosmic-nebula.jpg");
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(115, 48, 32),
      new THREE.MeshBasicMaterial({
        map: skyTex,
        side: THREE.BackSide,
        color: 0x3b4d6b,
        depthWrite: false,
      })
    );
    scene.add(skyDome);

    const nebulaPurpleTex = createFbmCloudTexture(
      "rgba(147, 51, 234, 0.22)",
      "rgba(76, 29, 149, 0.1)",
      2.1
    );
    const nebulaCyanTex = createFbmCloudTexture(
      "rgba(14, 165, 233, 0.2)",
      "rgba(12, 74, 110, 0.08)",
      5.4
    );

    const midNebulae: THREE.Sprite[] = [];
    [
      { tex: nebulaPurpleTex, pos: [-16, 7, -24], scale: 26 },
      { tex: nebulaCyanTex, pos: [17, -6, -22], scale: 24 },
      { tex: nebulaPurpleTex, pos: [8, 10, -28], scale: 30 },
    ].forEach((nb) => {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: nb.tex,
          transparent: true,
          opacity: 0.25,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      sp.position.set(nb.pos[0], nb.pos[1], nb.pos[2]);
      sp.scale.set(nb.scale, nb.scale * 0.65, 1);
      scene.add(sp);
      midNebulae.push(sp);
    });

    // InstancedMesh Cosmic Starfield & Dust
    const starSparkTex = createStarSparkTexture();
    const dustCount = isLowPower ? 950 : 2400;
    const dustGeo = new THREE.PlaneGeometry(0.18, 0.18);
    const dustMat = new THREE.MeshBasicMaterial({
      map: starSparkTex,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const dustInstances = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();
    const palette = ["#FFFFFF", "#38BDF8", "#FF9900", "#E879F9"];

    for (let i = 0; i < dustCount; i++) {
      dummy.position.set(
        (Math.random() - 0.5) * 125,
        (Math.random() - 0.5) * 78,
        (Math.random() - 0.5) * 95 - 12
      );
      const s = 0.55 + Math.random() * 1.95;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      dustInstances.setMatrixAt(i, dummy.matrix);
      tmpColor.set(palette[i % palette.length]);
      dustInstances.setColorAt(i, tmpColor);
    }
    dustInstances.instanceMatrix.needsUpdate = true;
    if (dustInstances.instanceColor) dustInstances.instanceColor.needsUpdate = true;
    scene.add(dustInstances);

    const universeRoot = new THREE.Group();
    universeRoot.position.set(1.8, 0, 0);
    scene.add(universeRoot);

    // =========================================================
    // CENTRAL VOLUMETRIC FBM HOLOGRAPHIC AWS CLOUD + ENERGY STREAMS + PORTAL
    // =========================================================
    const centralGroup = new THREE.Group();
    universeRoot.add(centralGroup);

    const fbmCloudA = createFbmCloudTexture(
      "rgba(140, 215, 255, 0.42)",
      "rgba(14, 116, 184, 0.24)",
      1.1
    );
    const fbmCloudB = createFbmCloudTexture(
      "rgba(245, 158, 66, 0.28)",
      "rgba(2, 132, 199, 0.18)",
      3.7
    );

    const cloudSprites: Array<{ sprite: THREE.Sprite; basePos: THREE.Vector3; phase: number }> = [];
    const puffSpecs: Array<[number, number, number, number, number, boolean]> = [
      [0, 3.85, 0, 5.4, 0.24, false],
      [-1.5, 3.55, 0.55, 4.2, 0.2, false],
      [1.55, 3.6, -0.45, 4.3, 0.2, false],
      [-2.4, 3.2, 0.1, 3.4, 0.18, false],
      [2.45, 3.25, 0.2, 3.5, 0.18, false],
      [0.3, 4.2, 0.45, 3.8, 0.2, true],
      [-0.75, 4.0, -0.55, 3.6, 0.18, false],
    ];
    for (let i = 0; i < 8; i++) {
      puffSpecs.push([
        (Math.random() - 0.5) * 4.2,
        3.2 + Math.random() * 1.4,
        (Math.random() - 0.5) * 2.4,
        2.2 + Math.random() * 1.4,
        0.12 + Math.random() * 0.08,
        i % 3 === 0,
      ]);
    }

    puffSpecs.forEach(([x, y, z, sc, op, warm], idx) => {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: warm ? fbmCloudB : fbmCloudA,
          transparent: true,
          opacity: op,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const bp = new THREE.Vector3(x, y, z);
      sp.position.copy(bp);
      sp.scale.set(sc, sc * 0.76, 1);
      centralGroup.add(sp);
      cloudSprites.push({ sprite: sp, basePos: bp, phase: idx * 0.5 });
    });

    // Blue-White Internal Cloud Energy Filaments Flowing Through the Cloud
    const internalArcs: Array<{ curve: THREE.CatmullRomCurve3; orb: THREE.Mesh; speed: number }> = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 2.1, 0.3, Math.sin(a) * 1.2),
        new THREE.Vector3(Math.cos(a + 0.8) * 1.1, 1.35, Math.sin(a + 0.8) * 0.8),
        new THREE.Vector3(-Math.cos(a) * 1.8, 1.85, -Math.sin(a) * 1.1),
      ]);
      const arc = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 28, 0.025, 8, false),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xe0f2fe : 0x38bdf8,
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
        })
      );
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
      );
      centralGroup.add(arc, orb);
      internalArcs.push({ curve, orb, speed: 0.35 + i * 0.07 });
    }

    // Volumetric God-Ray Shaft
    const godRayUniforms = {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0x38bdf8) },
    };
    const godRayMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 3.9, 16, 32, 1, true),
      new THREE.ShaderMaterial({
        uniforms: godRayUniforms,
        vertexShader: GODRAY_VERT,
        fragmentShader: GODRAY_FRAG,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    godRayMesh.position.set(0, 6.2, 0);
    centralGroup.add(godRayMesh);

    // Circular Energy Portal Beneath the Data Center Hub
    const portalUniforms = { uTime: { value: 0 } };
    const portalDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 9.6),
      new THREE.ShaderMaterial({
        uniforms: portalUniforms,
        vertexShader: PORTAL_VERT,
        fragmentShader: PORTAL_FRAG,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    portalDisc.rotation.x = -Math.PI / 2;
    portalDisc.position.set(0, -1.85, 0);
    centralGroup.add(portalDisc);

    const cloudHitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 16, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    cloudHitMesh.position.set(0, 1.0, 0);
    cloudHitMesh.userData = { nodeInfo: DEFAULT_NODE };
    centralGroup.add(cloudHitMesh);

    // Instanced Rising Data Motes inside Cloud
    const moteCount = 130;
    const moteMesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.08, 0.36),
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      moteCount
    );
    const moteData: Array<{ x: number; y: number; z: number; speed: number }> = [];
    for (let i = 0; i < moteCount; i++) {
      moteData.push({
        x: (Math.random() - 0.5) * 4.5,
        y: -1.8 + Math.random() * 4.6,
        z: (Math.random() - 0.5) * 2.5,
        speed: 0.015 + Math.random() * 0.025,
      });
    }
    centralGroup.add(moteMesh);

    // Interactive State & Collections
    const interactiveMeshes: THREE.Object3D[] = [cloudHitMesh];
    const trackedNodes: Array<{
      id: string;
      label: string;
      color: string;
      anchor: THREE.Object3D;
      info: UniverseNodeInfo;
    }> = [
      {
        id: DEFAULT_NODE.id,
        label: "GLOBAL DATA CENTER",
        color: DEFAULT_NODE.color,
        anchor: cloudHitMesh,
        info: DEFAULT_NODE,
      },
    ];

    const islandAnimators: Array<{
      lod: THREE.LOD;
      basePos: THREE.Vector3;
      phase: number;
      pulse: THREE.Mesh;
      curve: THREE.CatmullRomCurve3;
      extraUpdate?: (t: number) => void;
    }> = [];

    const spacecraftAnimators: Array<{
      ship: THREE.Object3D;
      curve: THREE.CatmullRomCurve3;
      speed: number;
      offset: number;
    }> = [];

    const distantPlanets: THREE.Object3D[] = [];
    let dcHubRef: THREE.Group | null = null;
    const holoScreen = createHoloScreenTexture();

    const shieldUniforms = {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xff9900) },
    };

    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(2.45, 2.62, 48),
      new THREE.MeshBasicMaterial({
        color: 0x00d4ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      })
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.visible = false;
    universeRoot.add(selectionRing);

    // =========================================================
    // 7 DETAILED FLOATING AWS ISLANDS WITH CLUSTERED ROCKS, GLASS, SHIELDS & GLB PROPS
    // =========================================================
    const ISLAND_SPECS: Array<{
      info: UniverseNodeInfo;
      label: string;
      yHeight: number;
      deckFile: string;
      props: Array<{
        file: string;
        size: number;
        pos: [number, number, number];
        rotY?: number;
        tint?: string;
        boost?: number;
        spin?: boolean;
      }>;
      special?: "compute-glass" | "ai-neural" | "security-shield" | "devops-screens" | "network-beams";
    }> = [
      {
        info: {
          id: "island-compute",
          name: "Compute Cluster (EC2 • Containers)",
          category: "AWS Service 01 • Compute",
          description:
            "Futuristic data center hub with glass-walled server buildings, dual mainframe racks, HVAC cooling units, and sustainable energy arrays.",
          highlights: ["Amazon EC2", "ECS & Lambda", "Glass Data Center"],
          color: "#00D4FF",
        },
        label: "01 COMPUTE",
        yHeight: 1.5,
        deckFile: "/models/platform-deck.glb",
        special: "compute-glass",
        props: [
          { file: "/models/building-l.glb", size: 2.05, pos: [-0.55, 0.32, -0.35], rotY: 0.4, tint: "#0284c7", boost: 0.14 },
          { file: "/models/server-mainframe.glb", size: 1.18, pos: [0.8, 0.32, 0.3], rotY: -0.6, tint: "#00d4ff", boost: 0.28 },
          { file: "/models/cooling-unit.glb", size: 0.92, pos: [0.65, 0.32, -0.72], rotY: 0.2 },
          { file: "/models/server-mainframe.glb", size: 1.05, pos: [-1.0, 0.32, 0.7], rotY: 0.5, tint: "#00d4ff", boost: 0.22 },
        ],
      },
      {
        info: {
          id: "island-storage",
          name: "Storage Vault (Amazon S3)",
          category: "AWS Service 02 • Digital Archive",
          description:
            "Luminous cloud archive with interconnected storage containers, cylindrical data vaults, solar energy collectors, and greenery.",
          highlights: ["Amazon S3", "EBS & EFS", "Glacier Vaults"],
          color: "#34D399",
        },
        label: "02 STORAGE",
        yHeight: 2.0,
        deckFile: "/models/platform-deck.glb",
        props: [
          { file: "/models/house-cylinder.glb", size: 1.55, pos: [-0.4, 0.32, -0.2], tint: "#10b981", boost: 0.12 },
          { file: "/models/storage-container.glb", size: 1.38, pos: [0.75, 0.32, 0.35], rotY: 0.7, tint: "#34d399", boost: 0.2 },
          { file: "/models/solar.glb", size: 0.98, pos: [-1.02, 0.32, 0.78], rotY: -0.3 },
          { file: "/models/storage-container.glb", size: 1.1, pos: [0.85, 0.32, -0.78], rotY: -0.5, tint: "#34d399", boost: 0.16 },
        ],
      },
      {
        info: {
          id: "island-database",
          name: "Database Engine (DynamoDB • RDS)",
          category: "AWS Service 03 • Databases",
          description:
            "Digital data laboratory featuring glowing database containment capsules, server mainframes, and high-availability clusters.",
          highlights: ["Amazon DynamoDB", "Amazon RDS", "Aurora"],
          color: "#38BDF8",
        },
        label: "03 DATABASE",
        yHeight: -0.35,
        deckFile: "/models/base-large.glb",
        props: [
          { file: "/models/db-capsule.glb", size: 1.38, pos: [-0.55, 0.32, 0.15], tint: "#38bdf8", boost: 0.24 },
          { file: "/models/db-capsule.glb", size: 1.22, pos: [0.55, 0.32, -0.35], tint: "#0ea5e9", boost: 0.24 },
          { file: "/models/server-mainframe.glb", size: 1.05, pos: [0.35, 0.32, 0.75], rotY: -0.8, tint: "#38bdf8", boost: 0.16 },
          { file: "/models/solar.glb", size: 0.85, pos: [-0.95, 0.32, -0.75] },
        ],
      },
      {
        info: {
          id: "island-ai",
          name: "AI & ML Studio (Amazon Bedrock)",
          category: "AWS Service 04 • AI & Robotics",
          description:
            "AI research campus with a geodesic research dome, autonomous robotic mech, neural pod, and glowing neural fiber streams.",
          highlights: ["Amazon Bedrock", "SageMaker", "Neural Networks"],
          color: "#A855F7",
        },
        label: "04 AI CAMPUS",
        yHeight: -1.75,
        deckFile: "/models/platform-deck.glb",
        special: "ai-neural",
        props: [
          { file: "/models/geodesic-dome.glb", size: 1.78, pos: [-0.45, 0.32, -0.25], tint: "#9333ea", boost: 0.14 },
          { file: "/models/ai-mech.glb", size: 1.28, pos: [0.85, 0.32, 0.45], rotY: -0.6 },
          { file: "/models/ai-pod.glb", size: 1.02, pos: [-0.95, 0.32, 0.75], tint: "#e879f9", boost: 0.28 },
          { file: "/models/devops-terminal.glb", size: 0.9, pos: [0.85, 0.32, -0.85], rotY: -0.4, tint: "#c084fc", boost: 0.22 },
        ],
      },
      {
        info: {
          id: "island-networking",
          name: "Global Network (VPC • CloudFront)",
          category: "AWS Service 05 • Global Networking",
          description:
            "Communications facility outfitted with satellite radar dishes, transmission towers, and global routing beams.",
          highlights: ["Amazon VPC", "Route 53", "CloudFront Edge"],
          color: "#60A5FA",
        },
        label: "05 NETWORKING",
        yHeight: -1.5,
        deckFile: "/models/base-large.glb",
        special: "network-beams",
        props: [
          { file: "/models/comms-tower.glb", size: 2.1, pos: [0, 0.32, -0.2], tint: "#38bdf8", boost: 0.28 },
          { file: "/models/radar.glb", size: 1.08, pos: [-0.85, 0.32, 0.45], spin: true, tint: "#60a5fa", boost: 0.18 },
          { file: "/models/antenna.glb", size: 1.15, pos: [0.9, 0.32, 0.35] },
          { file: "/models/solar.glb", size: 0.9, pos: [-0.65, 0.32, -0.8] },
        ],
      },
      {
        info: {
          id: "island-security",
          name: "Zero-Trust Fortress (IAM • KMS)",
          category: "AWS Service 06 • Cloud Security",
          description:
            "Armored zero-trust fortress with metallic perimeter columns, laser gateways, KMS key vault, and a glowing energy shield dome.",
          highlights: ["AWS IAM", "AWS KMS", "Energy Shield Gate"],
          color: "#F59E0B",
        },
        label: "06 SECURITY",
        yHeight: 0.3,
        deckFile: "/models/platform-deck.glb",
        special: "security-shield",
        props: [
          { file: "/models/security-gate.glb", size: 1.48, pos: [0, 0.32, 0.75], tint: "#ff9900", boost: 0.32 },
          { file: "/models/ai-pod.glb", size: 1.25, pos: [0, 0.32, -0.2], tint: "#f59e0b", boost: 0.22 },
          { file: "/models/fortress-column.glb", size: 1.38, pos: [-0.95, 0.32, -0.65] },
          { file: "/models/fortress-column.glb", size: 1.38, pos: [0.95, 0.32, -0.65] },
        ],
      },
      {
        info: {
          id: "island-devops",
          name: "Serverless & DevOps (Lambda • CI/CD)",
          category: "AWS Service 07 • DevOps Lab",
          description:
            "Software engineering lab featuring developer terminals, animated holographic deployment displays, and sustainable campus trees.",
          highlights: ["AWS Lambda", "AWS CDK & SAM", "Holo Pipelines"],
          color: "#FF9900",
        },
        label: "07 DEVOPS",
        yHeight: 1.65,
        deckFile: "/models/platform-deck.glb",
        special: "devops-screens",
        props: [
          { file: "/models/house-long.glb", size: 1.88, pos: [-0.35, 0.32, -0.35], rotY: 0.3, tint: "#d97706", boost: 0.12 },
          { file: "/models/devops-terminal.glb", size: 0.96, pos: [0.8, 0.32, 0.45], rotY: -0.6, tint: "#00d4ff", boost: 0.28 },
          { file: "/models/devops-terminal.glb", size: 0.96, pos: [-0.9, 0.32, 0.65], rotY: 0.6, tint: "#ff9900", boost: 0.28 },
          { file: "/models/solar.glb", size: 0.95, pos: [0.95, 0.32, -0.8] },
        ],
      },
    ];

    async function loadAllAssets() {
      const totalTasks = 28;
      let done = 0;
      const bump = () => {
        done += 1;
        if (!disposed) setLoadProgress(Math.min(100, Math.round((done / totalTasks) * 100)));
      };

      const envTex = await loadHDRIEnvironment(renderer, "/hdr/night-space.hdr");
      if (disposed) return;
      if (envTex) scene.environment = envTex;
      bump();

      const [
        platformDeckRaw,
        baseLargeRaw,
        mainframeRaw,
        coolingRaw,
        dbCapRaw,
        buildingLRaw,
        towerRaw,
      ] = await Promise.all([
        loadGLB("/models/platform-deck.glb"),
        loadGLB("/models/base-large.glb"),
        loadGLB("/models/server-mainframe.glb"),
        loadGLB("/models/cooling-unit.glb"),
        loadGLB("/models/db-capsule.glb"),
        loadGLB("/models/building-l.glb"),
        loadGLB("/models/comms-tower.glb"),
      ]);

      // Build Open, Unobstructed 2-Tier Round Global AWS Data Center Hub at (0, -1.65, 0)
      if (!disposed) {
        const dcHub = new THREE.Group();
        dcHub.position.set(0, -1.65, 0);

        // Tier 1: Wide Circular/Octagonal Data Center Campus Deck (7.8 diameter)
        const tier1Deck = fitModel(platformDeckRaw.clone(true), 7.8, {
          yAlign: "bottom",
          darkenFactor: 0.62,
          roughnessScale: 0.62,
          metalnessBoost: 0.25,
          emissiveTint: "#0284c7",
          emissiveBoost: 0.06,
        });
        tier1Deck.traverse((o) => {
          o.userData = { nodeInfo: DEFAULT_NODE };
          if ((o as THREE.Mesh).isMesh) interactiveMeshes.push(o);
        });
        dcHub.add(tier1Deck);

        // 4 Glass-Enclosed Server Hall Wings around the perimeter with visible glowing Server Mainframes inside
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.26,
          roughness: 0.08,
          metalness: 0.15,
          clearcoat: 1.0,
          envMapIntensity: 1.6,
        });

        for (let w = 0; w < 4; w++) {
          const wingAngle = (w / 4) * Math.PI * 2;
          const wingGroup = new THREE.Group();
          wingGroup.position.set(Math.cos(wingAngle) * 2.55, 0.52, Math.sin(wingAngle) * 2.55);
          wingGroup.rotation.y = -wingAngle + Math.PI / 2;

          // Glass enclosure box around each 3-rack server bay
          const glassBay = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 1.05), glassMat);
          glassBay.position.y = 0.68;
          wingGroup.add(glassBay);

          // 3 Server Mainframes inside each bay
          [-0.62, 0, 0.62].forEach((rx, rIdx) => {
            const rack = fitModel(mainframeRaw.clone(true), 1.28, {
              yAlign: "bottom",
              darkenFactor: 0.82,
              emissiveTint: (w + rIdx) % 2 === 0 ? "#00d4ff" : "#ff9900",
              emissiveBoost: 0.3,
            });
            rack.position.set(rx, 0, 0);
            rack.traverse((o) => {
              o.userData = { nodeInfo: DEFAULT_NODE };
              if ((o as THREE.Mesh).isMesh) interactiveMeshes.push(o);
            });
            wingGroup.add(rack);
          });

          dcHub.add(wingGroup);
        }

        // 4 Industrial Cooling Towers & 4 Core Database Capsules between the 4 Server Wings
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          const cooler = fitModel(coolingRaw.clone(true), 1.18, {
            yAlign: "bottom",
            darkenFactor: 0.78,
          });
          cooler.position.set(Math.cos(a) * 2.75, 0.52, Math.sin(a) * 2.75);
          cooler.rotation.y = -a;
          dcHub.add(cooler);

          const cap = fitModel(dbCapRaw.clone(true), 1.25, {
            yAlign: "bottom",
            darkenFactor: 0.82,
            emissiveTint: "#38bdf8",
            emissiveBoost: 0.25,
          });
          cap.position.set(Math.cos(a) * 1.75, 0.52, Math.sin(a) * 1.75);
          dcHub.add(cap);
        }

        // Tier 2: Raised Central Command Core Platform + Control Building + Global Comms Spire
        const tier2Deck = fitModel(baseLargeRaw.clone(true), 3.6, {
          yAlign: "bottom",
          darkenFactor: 0.68,
          metalnessBoost: 0.25,
          emissiveTint: "#0ea5e9",
          emissiveBoost: 0.1,
        });
        tier2Deck.position.y = 0.55;
        dcHub.add(tier2Deck);

        const coreBuilding = fitModel(buildingLRaw.clone(true), 2.35, {
          yAlign: "bottom",
          darkenFactor: 0.8,
          emissiveTint: "#00d4ff",
          emissiveBoost: 0.18,
        });
        coreBuilding.position.set(0, 1.05, 0);
        coreBuilding.traverse((o) => {
          o.userData = { nodeInfo: DEFAULT_NODE };
          if ((o as THREE.Mesh).isMesh) interactiveMeshes.push(o);
        });
        dcHub.add(coreBuilding);

        const dcSpire = fitModel(towerRaw.clone(true), 2.8, {
          yAlign: "bottom",
          darkenFactor: 0.82,
          emissiveTint: "#38bdf8",
          emissiveBoost: 0.3,
        });
        dcSpire.position.set(0, 2.35, 0);
        dcHub.add(dcSpire);

        centralGroup.add(dcHub);
        dcHubRef = dcHub;
      }

      const islandOrbitR = 10.8;
      await Promise.all(
        ISLAND_SPECS.map(async (spec, idx) => {
          const angle = (idx / ISLAND_SPECS.length) * Math.PI * 2 - Math.PI / 2.5;
          const basePos = new THREE.Vector3(
            Math.cos(angle) * islandOrbitR,
            spec.yHeight,
            Math.sin(angle) * islandOrbitR * 0.82
          );

          const [deckRaw, ...propRaws] = await Promise.all([
            loadGLB(spec.deckFile).finally(bump),
            ...spec.props.map((p) => loadGLB(p.file).finally(bump)),
          ]);
          if (disposed) return;

          const highDetail = new THREE.Group();
          const lowDetail = new THREE.Group();

          // Sleek Floating Metallic AWS Tech Platform (no rocky/roots island base)
          const deck = fitModel(deckRaw, 3.45, {
            yAlign: "bottom",
            darkenFactor: 0.68,
            roughnessScale: 0.65,
            metalnessBoost: 0.25,
            emissiveTint: spec.info.color,
            emissiveBoost: 0.06,
          });
          deck.position.y = -0.04;
          deck.traverse((o) => {
            o.userData = { nodeInfo: spec.info };
            if ((o as THREE.Mesh).isMesh) interactiveMeshes.push(o);
          });
          highDetail.add(deck);

          const deckLow = fitModel(deckRaw.clone(true), 3.45, {
            yAlign: "bottom",
            darkenFactor: 0.68,
            castShadow: false,
            receiveShadow: false,
          });
          lowDetail.add(deckLow);

          // Local AWS Cluster Illumination
          const islandLight = new THREE.PointLight(spec.info.color, 3.4, 9.5, 1.5);
          islandLight.position.set(0, 2.0, 0);
          highDetail.add(islandLight);

          // Architectural GLB Props
          const spinners: THREE.Object3D[] = [];
          spec.props.forEach((p, pIdx) => {
            const fitted = fitModel(propRaws[pIdx], p.size, {
              yAlign: "bottom",
              emissiveTint: p.tint,
              emissiveBoost: p.boost,
            });
            fitted.position.set(...p.pos);
            if (p.rotY) fitted.rotation.y = p.rotY;
            fitted.traverse((o) => {
              o.userData = { nodeInfo: spec.info };
              if ((o as THREE.Mesh).isMesh) interactiveMeshes.push(o);
            });
            highDetail.add(fitted);
            if (p.spin) spinners.push(fitted);
          });

          // Special Island-Specific High-Detail Effects
          if (spec.special === "compute-glass") {
            const glassAtrium = new THREE.Mesh(
              new THREE.BoxGeometry(0.95, 1.25, 0.72),
              new THREE.MeshPhysicalMaterial({
                color: 0x38bdf8,
                transparent: true,
                opacity: 0.42,
                roughness: 0.08,
                metalness: 0.15,
                clearcoat: 1.0,
                envMapIntensity: 2.0,
              })
            );
            glassAtrium.position.set(0.1, 0.94, 0.65);
            highDetail.add(glassAtrium);
          } else if (spec.special === "ai-neural") {
            // Curved glowing neural streams connecting dome, pod & mech
            const nCurve = new THREE.CatmullRomCurve3([
              new THREE.Vector3(-0.95, 1.05, 0.75),
              new THREE.Vector3(-0.45, 1.65, -0.25),
              new THREE.Vector3(0.85, 1.2, 0.45),
            ]);
            const neuralLine = new THREE.Mesh(
              new THREE.TubeGeometry(nCurve, 24, 0.024, 8, false),
              new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.72 })
            );
            highDetail.add(neuralLine);
          } else if (spec.special === "security-shield") {
            const shield = new THREE.Mesh(
              new THREE.SphereGeometry(1.75, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.55),
              new THREE.ShaderMaterial({
                uniforms: shieldUniforms,
                vertexShader: SHIELD_VERT,
                fragmentShader: SHIELD_FRAG,
                transparent: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                side: THREE.DoubleSide,
              })
            );
            shield.position.y = 0.25;
            highDetail.add(shield);
          } else if (spec.special === "devops-screens") {
            const screenMesh = new THREE.Mesh(
              new THREE.PlaneGeometry(1.15, 0.72),
              new THREE.MeshBasicMaterial({
                map: holoScreen.texture,
                transparent: true,
                opacity: 0.9,
                side: THREE.DoubleSide,
              })
            );
            screenMesh.position.set(0.05, 1.55, 0.5);
            screenMesh.rotation.y = -0.25;
            highDetail.add(screenMesh);
          }

          const lod = new THREE.LOD();
          lod.addLevel(highDetail, 0);
          lod.addLevel(lowDetail, 36);
          lod.position.copy(basePos);
          universeRoot.add(lod);

          trackedNodes.push({
            id: spec.info.id,
            label: spec.label,
            color: spec.info.color,
            anchor: lod,
            info: spec.info,
          });

          // Interconnected Energy Pathway to Central Portal
          const mid = basePos.clone().multiplyScalar(0.5);
          mid.y -= 1.25;
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, -1.75, 0),
            mid,
            basePos,
          ]);
          const tube = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 36, 0.022, 8, false),
            new THREE.MeshBasicMaterial({
              color: spec.info.color,
              transparent: true,
              opacity: 0.36,
            })
          );
          universeRoot.add(tube);

          const pulse = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 10, 10),
            new THREE.MeshBasicMaterial({ color: spec.info.color })
          );
          universeRoot.add(pulse);

          islandAnimators.push({
            lod,
            basePos,
            phase: idx * 0.9,
            pulse,
            curve,
            extraUpdate: spinners.length
              ? (t) => {
                  spinners.forEach((sp) => {
                    sp.rotation.y = t * 0.9;
                  });
                }
              : undefined,
          });
        })
      );

      // Load GLB Spacecraft & Planets
      const [ship1Raw, ship2Raw, p1Raw, p2Raw, p3Raw] = await Promise.all([
        loadGLB("/models/ship-1.glb"),
        loadGLB("/models/ship-2.glb"),
        loadGLB("/models/planet-1.glb"),
        loadGLB("/models/planet-2.glb"),
        loadGLB("/models/planet-3.glb"),
      ]);
      if (disposed) return;

      for (let i = 0; i < 4; i++) {
        const ship = fitModel(i % 2 === 0 ? ship1Raw.clone(true) : ship2Raw.clone(true), 0.76, {
          yAlign: "center",
          darkenFactor: 0.65,
          emissiveTint: i % 2 === 0 ? "#00d4ff" : "#ff9900",
          emissiveBoost: 0.1,
        });
        universeRoot.add(ship);

        const pts: THREE.Vector3[] = [];
        for (let k = 0; k < ISLAND_SPECS.length; k++) {
          const target = islandAnimators[(k + i * 2) % islandAnimators.length];
          if (target) {
            const p = target.basePos.clone();
            p.y += 1.7 + (i % 2 === 0 ? 0.5 : -0.2);
            pts.push(p);
          }
        }
        if (pts.length >= 3) {
          spacecraftAnimators.push({
            ship,
            curve: new THREE.CatmullRomCurve3(pts, true),
            speed: 0.04 + i * 0.008,
            offset: i * 0.25,
          });
        }
      }

      [
        { raw: p1Raw, pos: [-19, 8.5, -17], size: 3.6 },
        { raw: p2Raw, pos: [21, 7.0, -19], size: 4.1 },
        { raw: p3Raw, pos: [18, -7.5, -16], size: 3.1 },
      ].forEach((pl) => {
        const planet = fitModel(pl.raw, pl.size, {
          yAlign: "center",
          castShadow: false,
          receiveShadow: false,
        });
        planet.position.set(pl.pos[0], pl.pos[1], pl.pos[2]);
        scene.add(planet);
        distantPlanets.push(planet);
      });

      if (!disposed) {
        setLoadProgress(100);
        setAssetsReady(true);
      }
    }

    void loadAllAssets();

    // Camera, Mouse Parallax, Wheel Zoom, & Keyboard Controls
    let isExploded = false;
    let isPaused = prefersReducedMotion;
    let isDragging = false;
    let dragMoved = false;
    let prevX = 0;
    let prevY = 0;
    let hoverOffsetX = 0;
    let hoverOffsetY = 0;
    let rotY = 0.08;
    let rotX = 0.08;
    let targetRotY = 0.08;
    let targetRotX = 0.08;
    let zoomOffset = 0;
    let selectedId = DEFAULT_NODE.id;
    let selectedAnchor: THREE.Object3D | null = null;
    const targetCamPos = defaultCam.clone();
    const targetLookAt = new THREE.Vector3(1.1, 0.2, 0);
    const currentLookAt = targetLookAt.clone();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const updatePointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const focusNode = (id: string) => {
      const found = trackedNodes.find((n) => n.id === id);
      if (!found) return;
      selectedId = found.id;
      setActiveNode(found.info);

      if (found.id === DEFAULT_NODE.id) {
        selectedAnchor = null;
        selectionRing.visible = false;
        targetCamPos.copy(defaultCam);
        targetLookAt.set(1.1, 0.2, 0);
      } else {
        selectedAnchor = found.anchor;
        selectionRing.visible = true;
        selectionRing.material.color.set(found.info.color);
        const wp = new THREE.Vector3();
        found.anchor.getWorldPosition(wp);
        targetLookAt.copy(wp);
        targetCamPos.set(wp.x * 0.52, wp.y + 3.0, wp.z + 8.0);
      }
    };

    const onDown = (e: PointerEvent) => {
      isDragging = true;
      dragMoved = false;
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onMove = (e: PointerEvent) => {
      updatePointer(e);
      hoverOffsetX = pointer.x * 0.95;
      hoverOffsetY = pointer.y * 0.55;

      if (isDragging) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragMoved = true;
        targetRotY += dx * 0.006;
        targetRotX = Math.max(-0.45, Math.min(0.55, targetRotX + dy * 0.0045));
        prevX = e.clientX;
        prevY = e.clientY;
        return;
      }

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      canvas.style.cursor = hits.length > 0 ? "pointer" : "grab";
    };

    const onUp = (e: PointerEvent) => {
      if (isDragging && !dragMoved) {
        updatePointer(e);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        if (hits.length > 0) {
          const info = hits[0].object.userData?.nodeInfo as UniverseNodeInfo | undefined;
          if (info) focusNode(info.id);
        }
      }
      isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault();
        zoomOffset = Math.max(-6, Math.min(7, zoomOffset + e.deltaY * 0.01));
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight") {
        apiRef.current?.cycleIsland(1);
      } else if (e.key === "ArrowLeft") {
        apiRef.current?.cycleIsland(-1);
      } else if (e.key === "0") {
        apiRef.current?.resetView();
      }
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("keydown", onKeyDown);

    apiRef.current = {
      setExploded: (v) => {
        isExploded = v;
      },
      setPaused: (v) => {
        isPaused = v;
      },
      focusById: (id) => focusNode(id),
      cycleIsland: (dir) => {
        if (trackedNodes.length === 0) return;
        const curIdx = trackedNodes.findIndex((n) => n.id === selectedId);
        const nextIdx = (curIdx + dir + trackedNodes.length) % trackedNodes.length;
        focusNode(trackedNodes[nextIdx].id);
      },
      resetView: () => {
        targetRotX = 0.08;
        targetRotY = 0.08;
        zoomOffset = 0;
        isExploded = false;
        setExploded(false);
        focusNode(DEFAULT_NODE.id);
      },
    };

    const onResize = () => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      ssaoPass?.setSize(w, h);
      bloomPass.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    onResize();
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    const projVec = new THREE.Vector3();
    const tangentVec = new THREE.Vector3();
    let frame = 0;
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      frame += 1;

      portalUniforms.uTime.value = t;
      godRayUniforms.uTime.value = t;
      shieldUniforms.uTime.value = t;
      if (frame % 4 === 0) holoScreen.update(t);

      if (!isPaused && !isDragging) {
        targetRotY += 0.001;
      }

      const s = scrollRef.current;
      rotX += (targetRotX - rotX) * 0.07;
      rotY += (targetRotY - rotY) * 0.07;
      universeRoot.rotation.x = rotX;
      universeRoot.rotation.y = rotY;

      skyDome.rotation.y = t * 0.004;
      dustInstances.rotation.y = t * 0.008;
      midNebulae.forEach((sp, i) => {
        sp.position.y += Math.sin(t * 0.25 + i) * 0.003;
      });

      cloudSprites.forEach((cs) => {
        cs.sprite.position.x = cs.basePos.x + Math.sin(t * 0.35 + cs.phase) * 0.16;
        cs.sprite.position.y = cs.basePos.y + Math.cos(t * 0.45 + cs.phase) * 0.1;
      });

      internalArcs.forEach((ia, idx) => {
        const u = (t * ia.speed + idx * 0.25) % 1;
        ia.curve.getPointAt(u, ia.orb.position);
      });

      for (let i = 0; i < moteCount; i++) {
        const md = moteData[i];
        md.y += md.speed;
        if (md.y > 2.7) md.y = -1.8;
        dummy.position.set(md.x, md.y, md.z);
        dummy.rotation.set(0, camera.rotation.y, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        moteMesh.setMatrixAt(i, dummy.matrix);
      }
      moteMesh.instanceMatrix.needsUpdate = true;

      islandAnimators.forEach((ia) => {
        const exp = isExploded ? 1.2 : 1.0;
        ia.lod.position.x += (ia.basePos.x * exp - ia.lod.position.x) * 0.07;
        ia.lod.position.z += (ia.basePos.z * exp - ia.lod.position.z) * 0.07;
        ia.lod.position.y = ia.basePos.y + Math.sin(t * 1.0 + ia.phase) * 0.22;
        ia.lod.update(camera);
        ia.extraUpdate?.(t);

        const u = (t * 0.28 + ia.phase * 0.16) % 1;
        ia.curve.getPointAt(u, ia.pulse.position);
      });

      spacecraftAnimators.forEach((sc) => {
        const u = (t * sc.speed + sc.offset) % 1;
        sc.curve.getPointAt(u, sc.ship.position);
        sc.curve.getTangentAt(u, tangentVec);
        sc.ship.lookAt(sc.ship.position.clone().add(tangentVec));
      });

      distantPlanets.forEach((pl, idx) => {
        pl.rotation.y = t * (0.04 + idx * 0.015);
      });

      if (dcHubRef && !isPaused) {
        dcHubRef.rotation.y = t * 0.04;
      }

      const desiredCam = new THREE.Vector3(
        targetCamPos.x + hoverOffsetX,
        targetCamPos.y + hoverOffsetY - s * 4.5,
        targetCamPos.z + zoomOffset + s * 4.2
      );
      camera.position.lerp(desiredCam, 0.06);
      currentLookAt.lerp(targetLookAt, 0.07);
      camera.lookAt(currentLookAt);

      if (selectedAnchor && selectionRing.visible) {
        const wp = new THREE.Vector3();
        selectedAnchor.getWorldPosition(wp);
        universeRoot.worldToLocal(wp);
        selectionRing.position.set(wp.x, wp.y - 0.15, wp.z);
      }

      composer.render();

      if (interactiveOverlay && frame % 3 === 0) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const nextTags: ProjectedTag[] = trackedNodes.map((tn) => {
          tn.anchor.getWorldPosition(projVec);
          projVec.project(camera);
          const visible =
            projVec.z < 1 &&
            projVec.x > -0.92 &&
            projVec.x < 0.92 &&
            projVec.y > -0.84 &&
            projVec.y < 0.84;
          return {
            id: tn.id,
            label: tn.label,
            color: tn.color,
            x: (projVec.x * 0.5 + 0.5) * w,
            y: (-projVec.y * 0.5 + 0.5) * h,
            visible,
            selected: selectedId === tn.id,
          };
        });
        setTags(nextTags);
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      skyTex.dispose();
      fbmCloudA.dispose();
      fbmCloudB.dispose();
      nebulaPurpleTex.dispose();
      nebulaCyanTex.dispose();
      holoScreen.texture.dispose();
      starSparkTex.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      composer.dispose();
      renderer.dispose();
    };
  }, [interactiveOverlay]);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        aria-label="Interactive 3D AWS Cloud Architecture featuring 3D AWS service hubs, volumetric FBM cloud, HDRI PBR reflections, SSAO, and data shuttles"
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      {!assetsReady && (
        <div className="pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2 rounded-full border border-aws-blue/40 bg-navy-950/85 px-4 py-1.5 font-mono text-xs text-aws-blue backdrop-blur-md">
          Streaming 3D AWS Services &amp; HDRI ({loadProgress}%)...
        </div>
      )}

      {interactiveOverlay && showLabels && (
        <div className="pointer-events-none absolute inset-0 z-10 hidden md:block">
          {tags.map(
            (tag) =>
              tag.visible && (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => apiRef.current?.focusById(tag.id)}
                  style={{
                    transform: `translate3d(${tag.x}px, ${tag.y}px, 0) translate(-50%, -180%)`,
                    borderColor: tag.selected ? tag.color : "rgba(255,255,255,0.22)",
                  }}
                  className="pointer-events-auto absolute left-0 top-0 flex items-center gap-1.5 rounded-full border bg-navy-950/80 px-2.5 py-1 font-mono text-[10px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-navy-900"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: tag.color, boxShadow: `0 0 8px ${tag.color}` }}
                  />
                  {tag.label}
                </button>
              )
          )}
        </div>
      )}

      {interactiveOverlay && (
        <div className="absolute left-3 right-3 top-3 z-20 flex flex-wrap justify-end gap-1.5 sm:left-auto sm:right-4 sm:top-4 sm:gap-2">
          {onToggleCinemaMode && (
            <button
              type="button"
              onClick={onToggleCinemaMode}
              className={`rounded-xl border px-3 py-1.5 font-mono text-xs backdrop-blur-md transition ${
                cinemaMode
                  ? "border-aws-blue bg-aws-blue/25 text-white"
                  : "border-white/20 bg-navy-950/70 text-slate-200 hover:border-aws-blue"
              }`}
            >
              {cinemaMode ? "Show UI" : "Pure 3D View"}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`rounded-xl border px-3 py-1.5 font-mono text-xs backdrop-blur-md transition ${
              showLabels
                ? "border-aws-blue bg-aws-blue/25 text-white"
                : "border-white/20 bg-navy-950/70 text-slate-200 hover:border-aws-blue"
            }`}
          >
            {showLabels ? "Hide Tags" : "Service Tags"}
          </button>
          <button
            type="button"
            onClick={() => apiRef.current?.cycleIsland(1)}
            className="rounded-xl border border-white/20 bg-navy-950/70 px-3 py-1.5 font-mono text-xs text-slate-200 backdrop-blur-md transition hover:border-aws-blue"
            title="Cycle through AWS Cloud Services (or press Left/Right arrow keys)"
          >
            Next Service →
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !exploded;
              setExploded(next);
              apiRef.current?.setExploded(next);
            }}
            className={`rounded-xl border px-3 py-1.5 font-mono text-xs backdrop-blur-md transition ${
              exploded
                ? "border-aws-orange bg-aws-orange/25 text-white"
                : "border-white/20 bg-navy-950/70 text-slate-200 hover:border-aws-blue"
            }`}
          >
            {exploded ? "Assemble" : "Explode"}
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !paused;
              setPaused(next);
              apiRef.current?.setPaused(next);
            }}
            className={`rounded-xl border px-3 py-1.5 font-mono text-xs backdrop-blur-md transition ${
              paused
                ? "border-aws-purple bg-aws-purple/25 text-white"
                : "border-white/20 bg-navy-950/70 text-slate-200 hover:border-aws-blue"
            }`}
          >
            {paused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            onClick={() => apiRef.current?.resetView()}
            className="rounded-xl border border-white/20 bg-navy-950/70 px-3 py-1.5 font-mono text-xs text-slate-200 backdrop-blur-md transition hover:border-aws-orange"
          >
            Reset
          </button>
        </div>
      )}

      {interactiveOverlay && (!cinemaMode || activeNode.id !== DEFAULT_NODE.id) && (
        <div
          aria-live="polite"
          className="absolute bottom-3 left-3 right-3 z-20 hidden rounded-2xl border border-white/15 bg-navy-950/80 p-3.5 backdrop-blur-xl sm:block sm:left-auto sm:bottom-4 sm:right-4 sm:w-[390px] sm:p-4"
        >
          <div className="flex items-center gap-2.5">
            <span
              className="h-3 w-3 shrink-0 rounded-full"
              style={{
                backgroundColor: activeNode.color,
                boxShadow: `0 0 14px ${activeNode.color}`,
              }}
            />
            <span className="font-mono text-[11px] uppercase tracking-wider text-aws-cyan">
              {activeNode.category}
            </span>
          </div>
          <h3 className="mt-1 font-display text-base font-bold text-white">{activeNode.name}</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">{activeNode.description}</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {activeNode.highlights.map((h) => (
              <span
                key={h}
                className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] text-slate-200"
              >
                {h}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
