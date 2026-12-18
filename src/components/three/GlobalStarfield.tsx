import { useEffect, useRef } from "react";
import * as THREE from "three";

function createSoftStarTexture(): THREE.CanvasTexture {
  const s = 64;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.28, "rgba(148,225,255,0.55)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Realistic, non-distracting deep-space cosmic nebula + instanced starfield backdrop
 * shared behind inner pages for crisp readability and atmospheric continuity.
 */
export function GlobalStarfield() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 180);
    camera.position.set(0, 0, 26);

    const starTex = createSoftStarTexture();
    const count = 900;
    const starGeo = new THREE.PlaneGeometry(0.18, 0.18);
    const starMat = new THREE.MeshBasicMaterial({
      map: starTex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const stars = new THREE.InstancedMesh(starGeo, starMat, count);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const palette = ["#E2E8F0", "#38BDF8", "#A855F7", "#FF9900"];

    for (let i = 0; i < count; i++) {
      dummy.position.set(
        (Math.random() - 0.5) * 76,
        (Math.random() - 0.5) * 48,
        (Math.random() - 0.5) * 45 - 8
      );
      const s = 0.5 + Math.random() * 1.4;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      stars.setMatrixAt(i, dummy.matrix);
      col.set(palette[i % palette.length]);
      stars.setColorAt(i, col);
    }
    stars.instanceMatrix.needsUpdate = true;
    if (stars.instanceColor) stars.instanceColor.needsUpdate = true;
    scene.add(stars);

    let mx = 0;
    let my = 0;
    const onMove = (e: PointerEvent) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const onResize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
      camera.updateProjectionMatrix();
    };
    onResize();
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!prefersReducedMotion) {
        stars.rotation.y = t * 0.012;
        stars.rotation.x = Math.sin(t * 0.06) * 0.03;
      }

      const scrollMax = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const scrollRatio = window.scrollY / scrollMax;

      camera.position.x += (mx * 1.1 - camera.position.x) * 0.035;
      camera.position.y += (-scrollRatio * 3.5 - my * 0.7 - camera.position.y) * 0.035;
      camera.lookAt(0, -scrollRatio * 2.0, -6);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      starTex.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Realistic Deep-Space Cosmic Nebula Backdrop */}
      <div
        className="absolute inset-0 scale-105 bg-cover bg-center opacity-30"
        style={{ backgroundImage: "url('/assets/cosmic-nebula.jpg')" }}
      />
      {/* Deep Midnight Navy Vignette preserving readability & exact theme */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,212,255,0.08),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(139,92,246,0.08),transparent_55%),linear-gradient(to_bottom,rgba(3,6,18,0.65),rgba(3,6,18,0.9))]" />
      <canvas ref={canvasRef} className="relative h-full w-full" />
    </div>
  );
}
