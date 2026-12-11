import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const laptop = document.querySelector('.laptop');
const art = document.querySelector('.hero-art');
const status = laptop.querySelector('.laptop-status');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
// Compressed with gltf-transform (meshopt geometry, WebP textures); needs MeshoptDecoder.
const modelUrl = new URL('macbook-pro-opt.glb', document.currentScript.src).href;
const clamp = THREE.MathUtils.clamp;
// Lid angle (radians) at which the supplied model is fully closed.
const LID_CLOSED = 1.8;
const INTRO_MS = 2800;
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
// Fallback: show the CSS laptop if the model takes too long.
const fallbackTimer = setTimeout(() => laptop.classList.add('show-fallback'), 6000);

function showError(message, error) {
  console.error('3D-Laptop:', message, error);
  status.textContent = message;
  status.hidden = false;
  clearTimeout(fallbackTimer);
  laptop.classList.remove('model-ready');
  laptop.classList.add('show-fallback');
  laptop.removeAttribute('tabindex');
}

function createAdvertisement() {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 750;
  const ctx = canvas.getContext('2d');
  const background = ctx.createLinearGradient(0, 0, 1200, 750);
  background.addColorStop(0, '#120c1b');
  background.addColorStop(.55, '#261337');
  background.addColorStop(1, '#08070c');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1200, 750);
  const glow = ctx.createRadialGradient(960, 310, 0, 960, 310, 570);
  glow.addColorStop(0, '#9a57dc88');
  glow.addColorStop(1, '#9a57dc00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1200, 750);
  ctx.fillStyle = '#f6f4f9';
  ctx.font = '800 35px Arial, sans-serif';
  ctx.fillText('SPOW', 76, 80);
  ctx.fillStyle = '#bd90ff';
  ctx.fillText('BUIZ', 193, 80);
  ctx.fillStyle = '#c9aedf';
  ctx.font = '600 19px Arial, sans-serif';
  ctx.fillText('MARKE  /  WEBSITE  /  CONTENT', 76, 180);
  ctx.fillStyle = '#f7f3fa';
  ctx.font = '700 88px Arial, sans-serif';
  ctx.fillText('Ihre Marke.', 76, 308);
  ctx.fillStyle = '#c79eff';
  ctx.fillText('Ihr Auftritt.', 76, 414);
  ctx.fillStyle = '#d5cadb';
  ctx.font = '28px Arial, sans-serif';
  ctx.fillText('Strategie und Design, die zusammenpassen.', 79, 483);
  ctx.fillStyle = '#c8a4ff';
  ctx.fillRect(78, 550, 265, 58);
  ctx.fillStyle = '#1b1028';
  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillText('SPOW BUIZ  ↗', 103, 587);
  ctx.strokeStyle = '#d4b8ff88';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(1000, 345, 160, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(1000, 345, 210, 0, Math.PI * 2);
  ctx.strokeStyle = '#d4b8ff44';
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  return texture;
}

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  showError('Die 3D-Ansicht wird von diesem Browser nicht unterstützt.', error);
}

if (renderer) {
  renderer.domElement.className = 'laptop-canvas';
  renderer.setPixelRatio(clamp(window.devicePixelRatio || 1, 1.5, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  laptop.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const environmentGenerator = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = environmentGenerator.fromScene(room).texture;
  room.dispose();
  environmentGenerator.dispose();
  const camera = new THREE.PerspectiveCamera(29, 1, .01, 10);
  camera.position.set(0, .28, .72);
  camera.lookAt(0, .09, -.03);
  scene.add(new THREE.HemisphereLight(0xece4ff, 0x29212f, 2.2));
  const key = new THREE.DirectionalLight(0xffffff, 3.2);
  key.position.set(-.35, .7, .65);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb78cff, 2.5);
  rim.position.set(.5, .45, -.5);
  scene.add(rim);

  const rig = new THREE.Group();
  scene.add(rig);
  let lid;
  let frame = 0;
  let isVisible = true;
  let contextLost = false;
  let drag = null;
  let rotationX = 0;
  let rotationY = 0;
  let mouseX = 0;
  let mouseY = 0;
  let introStart = null;
  let screenMaterial;

  function resize() {
    const bounds = renderer.domElement.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    renderer.setSize(bounds.width, bounds.height, false);
    camera.aspect = bounds.width / bounds.height;
    camera.updateProjectionMatrix();
    requestRender();
  }

  function requestRender() {
    if (lid && !frame && !contextLost && isVisible && !document.hidden) frame = requestAnimationFrame(render);
  }

  function render(time) {
    frame = 0;
    const seconds = time / 1000;
    const animate = !motion.matches;
    const rect = art.getBoundingClientRect();
    const scroll = animate ? clamp(-rect.top / Math.max(rect.height, 1), 0, 1) : 0;
    const sway = animate ? Math.sin(seconds * .45) : 0;
    if (introStart === null) introStart = time;
    const intro = animate ? clamp((time - introStart) / INTRO_MS, 0, 1) : 1;
    // Lid opens during the first 65 %, the screen powers on in the last half.
    const open = easeInOutCubic(clamp(intro / .65, 0, 1));
    const power = easeInOutCubic(clamp((intro - .5) / .5, 0, 1));
    const swing = (1 - easeOutCubic(intro)) * -.55;
    rig.rotation.y = clamp(rotationY + mouseX * .1 + sway * .18 * intro + scroll * .2 + swing, -1.15, 1.15);
    rig.rotation.x = clamp(rotationX - mouseY * .06, -.35, .35);
    camera.fov = 29 + 7 * clamp((Math.abs(rig.rotation.y) - .25) / .9, 0, 1)
      + 4 * clamp(Math.abs(rig.rotation.x) / .35, 0, 1);
    camera.updateProjectionMatrix();
    rig.position.y = animate ? Math.sin(seconds * .7) * .006 * intro - (1 - open) * .02 : 0;
    lid.rotation.x = LID_CLOSED * (1 - open) + (animate ? Math.sin(seconds * .4) * .025 * intro : 0);
    screenMaterial.color.setScalar(.04 + .96 * power);
    renderer.render(scene, camera);
    if (animate) requestRender();
  }

  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(modelUrl, gltf => {
    // The node names and hinge coordinates are specific to the supplied model.
    const screen = gltf.scene.getObjectByName('tfTbkkzhxqpKRgC');
    const lidGroup = gltf.scene.getObjectByName('RcexTyyhpuJYATQ');
    if (!screen || !screen.isMesh || !lidGroup || !lidGroup.parent) {
      showError('Die Bildschirmfläche im 3D-Modell wurde nicht gefunden.', new Error('Modellstruktur stimmt nicht überein.'));
      return;
    }
    const advertisement = createAdvertisement();
    const anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    advertisement.anisotropy = anisotropy;
    gltf.scene.traverse(object => {
      if (!object.isMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(material => {
        ['map', 'normalMap', 'roughnessMap', 'metalnessMap'].forEach(key => {
          if (material[key]) material[key].anisotropy = anisotropy;
        });
      });
    });
    screenMaterial = new THREE.MeshBasicMaterial({ map: advertisement, side: THREE.DoubleSide });
    screen.material = screenMaterial;
    lid = new THREE.Group();
    lid.position.set(0, -11.1, 0);
    lidGroup.parent.add(lid);
    lid.add(lidGroup);
    lidGroup.position.set(0, 11.1, 0);
    rig.add(gltf.scene);
    clearTimeout(fallbackTimer);
    laptop.classList.remove('show-fallback');
    laptop.classList.add('model-ready');
    laptop.tabIndex = 0;
    laptop.setAttribute('aria-label', '3D-Laptop drehen: Ziehen oder Pfeiltasten verwenden');
    status.hidden = true;
    new ResizeObserver(resize).observe(laptop);
    new IntersectionObserver(entries => {
      isVisible = entries[0].isIntersecting;
      if (isVisible) requestRender();
    }).observe(art);
    resize();
  }, undefined, error => {
    showError(location.protocol === 'file:' ? 'Für die 3D-Ansicht ist eine lokale HTTP-Vorschau nötig.' : 'Das 3D-Modell konnte nicht geladen werden.', error);
  });

  laptop.addEventListener('pointerdown', event => {
    if (!lid || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, rotationX, rotationY };
    mouseX = mouseY = 0;
    laptop.classList.add('is-dragging');
    laptop.setPointerCapture(event.pointerId);
  });
  laptop.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    rotationY = clamp(drag.rotationY + (event.clientX - drag.x) * .008, -1.15, 1.15);
    rotationX = clamp(drag.rotationX + (event.clientY - drag.y) * .005, -.35, .35);
    requestRender();
  });
  // Touch: when the browser takes over the gesture (vertical page scroll), end the drag.
  laptop.addEventListener('pointercancel', () => {
    drag = null;
    laptop.classList.remove('is-dragging');
  });
  laptop.addEventListener('lostpointercapture', () => {
    drag = null;
    laptop.classList.remove('is-dragging');
  });
  laptop.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') rotationY = clamp(rotationY - .15, -1.15, 1.15);
    else if (event.key === 'ArrowRight') rotationY = clamp(rotationY + .15, -1.15, 1.15);
    else if (event.key === 'ArrowUp') rotationX = clamp(rotationX - .08, -.35, .35);
    else if (event.key === 'ArrowDown') rotationX = clamp(rotationX + .08, -.35, .35);
    else if (event.key === 'Escape') rotationX = rotationY = 0;
    else return;
    event.preventDefault();
    requestRender();
  });
  art.addEventListener('pointermove', event => {
    if (drag || event.pointerType === 'touch' || motion.matches) return;
    const rect = art.getBoundingClientRect();
    mouseX = clamp((event.clientX - rect.left) / rect.width * 2 - 1, -1, 1);
    mouseY = clamp((event.clientY - rect.top) / rect.height * 2 - 1, -1, 1);
    requestRender();
  });
  art.addEventListener('pointerleave', () => {
    if (drag) return;
    mouseX = mouseY = 0;
    requestRender();
  });
  window.addEventListener('scroll', requestRender, { passive: true });
  motion.addEventListener('change', () => {
    if (motion.matches) mouseX = mouseY = 0;
    requestRender();
  });
  document.addEventListener('visibilitychange', requestRender);
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    showError('Die 3D-Ansicht wurde unterbrochen. Bitte lade die Seite neu.', event);
  });
}
