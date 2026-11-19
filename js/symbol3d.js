/* =====================================================================
   Símbolo Scalefy em 3D — vidro lilás, rotação livre (three.js, módulo ES)
   Geometria construída a partir do símbolo (núcleo + órbita + satélite).
   ===================================================================== */
import * as THREE from "three";

const host = document.getElementById("s3d");
const isMobile = window.matchMedia("(max-width: 900px)").matches;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

try {
  if (!host) throw new Error("sem host");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(isMobile ? Math.min(devicePixelRatio, 2) : Math.min(Math.max(devicePixelRatio, 2), 3));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  camera.position.set(0, 0, 58);

  // ambiente de estúdio: fundo escuro + faixas finas de luz (softboxes) refletidas no vidro
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0c0a12);
  const panel = (w, h, color, intensity, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); envScene.add(m);
  };
  panel(14, 0.5, 0xffffff, 9, [0, 6, 5]);
  panel(0.18, 12, 0xffffff, 5, [-7, 0, 5]);
  panel(0.18, 12, 0xf1eaff, 4, [7.5, 0, 3]);
  panel(10, 0.3, 0xffffff, 5, [0, -6, 4]);
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(2.2), side: THREE.DoubleSide }));
  streak.position.set(3, 2, 9); streak.lookAt(0, 0, 0); streak.rotateZ(-0.6); envScene.add(streak);
  panel(16, 16, 0xd9d2e8, 2.4, [0, 0, -9]);
  panel(14, 14, 0xd9d2e8, 1.6, [-9, 3, -2]);
  panel(14, 14, 0xd9d2e8, 1.6, [9, -2, -2]);
  panel(16, 8, 0xd9d2e8, 1.2, [0, -9, 0]);
  panel(16, 8, 0xd9d2e8, 1.2, [0, 9, -2]);
  panel(18, 18, 0x9a7cf0, 0.5, [0, 0, 11]);
  const envSize = isMobile ? 512 : 1024;
  const envRT = new THREE.WebGLCubeRenderTarget(envSize, { type: THREE.HalfFloatType, generateMipmaps: false });
  new THREE.CubeCamera(0.1, 100, envRT).update(renderer, envScene);
  scene.environment = pmrem.fromCubemap(envRT.texture).texture;
  envRT.dispose(); pmrem.dispose();

  scene.add(new THREE.AmbientLight(0x7c3aed, 0.35));
  const key = new THREE.PointLight(0xffffff, 140, 0, 1.6); key.position.set(18, 24, 30); scene.add(key);
  const fill = new THREE.DirectionalLight(0xd9ccff, 1.4); fill.position.set(-1, 1, 2); scene.add(fill);
  const rim = new THREE.PointLight(0x6000f4, 160, 0, 1.6); rim.position.set(-26, -12, 18); scene.add(rim);
  const back = new THREE.PointLight(0x8b5cf6, 120, 0, 1.6); back.position.set(0, 10, -30); scene.add(back);

  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0,
    transmission: 1, thickness: 5.5, ior: 1.5,
    attenuationColor: new THREE.Color(0x7c3aed), attenuationDistance: 4.7,
    clearcoat: 1, clearcoatRoughness: 0,
    specularIntensity: 0.9, specularColor: new THREE.Color(0xd9c6ff),
    iridescence: 0.12, iridescenceIOR: 1.3,
    envMapIntensity: 2.4, side: THREE.DoubleSide,
  });

  // símbolo (viewBox 64): núcleo r13, órbita r27 (espessura 2.4) e satélite r4.6 em (50.5, 51.5)
  const group = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 9, 96), material); core.rotation.x = Math.PI / 2;
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(27, 2.3, 32, 160), material);
  const sat = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 10, 64), material); sat.rotation.x = Math.PI / 2; sat.position.set(18.5, -19.5, 0);
  group.add(core, orbit, sat);
  group.scale.setScalar(0.46);
  scene.add(group);

  // interação: arrastar + giro automático + inércia; inclinação sutil seguindo o mouse
  let dragging = false, lastX = 0, lastY = 0, vx = 0, vy = 0;
  const el = renderer.domElement;
  el.style.cursor = "grab"; el.style.touchAction = "none";
  el.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; el.setPointerCapture(e.pointerId); el.style.cursor = "grabbing"; });
  el.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
    vy = dx * 0.006; vx = dy * 0.006;
    group.rotation.y += vy; group.rotation.x += vx;
  });
  const up = () => { dragging = false; el.style.cursor = "grab"; };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  const target = { x: 0, y: 0 };
  if (!isMobile) addEventListener("mousemove", (e) => { target.x = (e.clientY / innerHeight - 0.5) * 0.5; target.y = (e.clientX / innerWidth - 0.5) * 0.7; });

  function resize() { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  resize(); addEventListener("resize", resize);

  const clock = new THREE.Clock();
  let visible = true;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0 }).observe(host);

  group.rotation.x = -0.35; group.rotation.y = 0.4;
  function frame() {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.1);
    const t = clock.elapsedTime;
    if (!dragging && !reduced) {
      vy *= 0.94; vx *= 0.9;
      const SPIN = -0.36;
      group.rotation.y += vy + SPIN * dt;
      group.rotation.x += vx;
      const restX = Math.sin(t * 0.6) * 0.12 + target.x - 0.3;
      group.rotation.x += (restX - group.rotation.x) * 0.035;
      group.rotation.z += (Math.sin(t * 0.45) * 0.06 - group.rotation.z) * 0.04;
    }
    group.rotation.x = Math.max(-0.9, Math.min(0.9, group.rotation.x));
    group.position.y = reduced ? 0 : Math.sin(t * 0.9) * 0.8;
    renderer.render(scene, camera);
  }
  frame();
} catch (err) {
  console.warn("WebGL indisponível.", err);
  if (window.__s3dFallback) window.__s3dFallback();
}
