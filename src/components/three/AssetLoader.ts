import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath("/draco/");
dracoLoader.preload();

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

const rgbeLoader = new RGBELoader();
const gltfCache = new Map<string, THREE.Group>();

export async function loadHDRIEnvironment(
  renderer: THREE.WebGLRenderer,
  url: string
): Promise<THREE.Texture | null> {
  try {
    const tex = await rgbeLoader.loadAsync(url);
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envRT = pmrem.fromEquirectangular(tex);
    tex.dispose();
    pmrem.dispose();
    return envRT.texture;
  } catch (err) {
    console.warn("HDRI load failed, using fallback lighting:", err);
    return null;
  }
}

export async function loadGLB(url: string): Promise<THREE.Group> {
  const cached = gltfCache.get(url);
  if (cached) {
    return cached.clone(true);
  }
  const gltf = await gltfLoader.loadAsync(url);
  gltfCache.set(url, gltf.scene);
  return gltf.scene.clone(true);
}

/**
 * Scales a loaded GLB scene so its largest dimension equals `targetSize`,
 * centers X/Z around origin, aligns Y, and enables HDRI PBR + soft shadows.
 */
export function fitModel(
  root: THREE.Object3D,
  targetSize: number,
  options?: {
    yAlign?: "bottom" | "center" | "top";
    emissiveBoost?: number;
    emissiveTint?: string;
    castShadow?: boolean;
    receiveShadow?: boolean;
    roughnessScale?: number;
    metalnessBoost?: number;
    darkenFactor?: number;
  }
): THREE.Group {
  const wrapper = new THREE.Group();
  wrapper.add(root);

  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetSize / maxDim;
  root.scale.multiplyScalar(scale);

  root.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(root);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  const align = options?.yAlign ?? "bottom";
  let offsetY = -scaledBox.min.y;
  if (align === "center") offsetY = -scaledCenter.y;
  if (align === "top") offsetY = -scaledBox.max.y;

  root.position.set(-scaledCenter.x, offsetY, -scaledCenter.z);

  const cast = options?.castShadow ?? true;
  const receive = options?.receiveShadow ?? true;
  const darken = options?.darkenFactor ?? 0.8;

  wrapper.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;

      const mat = mesh.material;
      if (mat && (mat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
        const std = (mat as THREE.MeshStandardMaterial).clone();
        std.envMapIntensity = 1.35;
        if (darken < 1) {
          std.color.multiplyScalar(darken);
        }
        std.roughness = Math.min(1, Math.max(0.14, std.roughness * (options?.roughnessScale ?? 0.72)));
        if (typeof options?.metalnessBoost === "number") {
          std.metalness = Math.min(0.95, Math.max(0, std.metalness + options.metalnessBoost));
        }
        if (options?.emissiveTint && (options?.emissiveBoost ?? 0) > 0) {
          std.emissive = new THREE.Color(options.emissiveTint);
          std.emissiveIntensity = options.emissiveBoost!;
        } else {
          std.emissiveIntensity = Math.min(std.emissiveIntensity, 0.55);
        }
        mesh.material = std;
      }
    }
  });

  return wrapper;
}

/**
 * Generates an organic multi-octave FBM noise cloud/nebula CanvasTexture
 * so volumetric clouds and nebula wisps have genuine organic density.
 */
export function createFbmCloudTexture(
  coreRgba: string,
  midRgba: string,
  seedOffset = 1.37
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  grad.addColorStop(0, coreRgba);
  grad.addColorStop(0.45, midRgba);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Modulate alpha with deterministic 2D multi-octave pseudo-noise for realistic wispy density
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  const hash = (x: number, y: number) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + seedOffset * 57.3) * 43758.5453;
    return n - Math.floor(n);
  };
  const smoothNoise = (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy);
    const b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1);
    const d0 = hash(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d0) * ux * uy;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = (x / size) * 5.0;
      const ny = (y / size) * 5.0;
      const fbm =
        smoothNoise(nx, ny) * 0.55 +
        smoothNoise(nx * 2.1, ny * 2.1) * 0.3 +
        smoothNoise(nx * 4.3, ny * 4.3) * 0.15;
      const factor = 0.55 + fbm * 0.75;
      d[idx + 3] = Math.min(255, Math.round(d[idx + 3] * factor));
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an animated holographic DevOps telemetry texture.
 */
export function createHoloScreenTexture(): {
  texture: THREE.CanvasTexture;
  update: (t: number) => void;
} {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);

  const update = (t: number) => {
    ctx.fillStyle = "rgba(4, 14, 34, 0.92)";
    ctx.fillRect(0, 0, 256, 160);

    ctx.strokeStyle = "#00D4FF";
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 248, 152);

    // Animated waveform / deployment telemetry bars
    for (let i = 0; i < 12; i++) {
      const val = 0.3 + 0.65 * Math.abs(Math.sin(t * 2.2 + i * 0.65));
      ctx.fillStyle = i % 3 === 0 ? "#FF9900" : "#38BDF8";
      ctx.fillRect(18 + i * 19, 130 - val * 80, 11, val * 80);
    }

    // Scanning horizon line
    const scanY = 18 + ((t * 42) % 120);
    ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
    ctx.fillRect(8, scanY, 240, 3);

    texture.needsUpdate = true;
  };

  update(0);
  return { texture, update };
}
