import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { cvData } from "./data.js";

const canvas = document.getElementById("scene");
const panel = document.getElementById("panel");
const panelTitle = document.getElementById("panel-title");
const panelBody = document.getElementById("panel-body");
const closeBtn = document.getElementById("close");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);
scene.fog = new THREE.Fog(0x05070d, 14, 36);

const camera = new THREE.PerspectiveCamera(
  55,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 2.5, 11);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 6;
controls.maxDistance = 20;
controls.maxPolarAngle = Math.PI * 0.55;
controls.minPolarAngle = Math.PI * 0.25;

const ambient = new THREE.AmbientLight(0x8fa6d6, 0.5);
scene.add(ambient);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
keyLight.position.set(5, 8, 6);
scene.add(keyLight);

const rimLight = new THREE.PointLight(0x6c8cff, 1.6, 30);
rimLight.position.set(-6, 4, -4);
scene.add(rimLight);

// Starfield
const starGeometry = new THREE.BufferGeometry();
const starCount = 1200;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const r = 30 + Math.random() * 20;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
  starPositions[i * 3 + 2] = r * Math.cos(phi);
}
starGeometry.setAttribute(
  "position",
  new THREE.BufferAttribute(starPositions, 3)
);
const stars = new THREE.Points(
  starGeometry,
  new THREE.PointsMaterial({ color: 0x9ab0e0, size: 0.06, sizeAttenuation: true })
);
scene.add(stars);

// Ground reflective disc
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(16, 64),
  new THREE.MeshStandardMaterial({
    color: 0x0a1024,
    metalness: 0.6,
    roughness: 0.4,
  })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -2;
scene.add(ground);

// Central pillar with name
const pillar = new THREE.Mesh(
  new THREE.CylinderGeometry(0.45, 0.45, 3.4, 32),
  new THREE.MeshStandardMaterial({
    color: 0x1b2545,
    metalness: 0.75,
    roughness: 0.25,
    emissive: 0x223066,
    emissiveIntensity: 0.4,
  })
);
pillar.position.y = -0.3;
scene.add(pillar);

const nameLabel = makeTextSprite(cvData.name, 64, "#ffffff");
nameLabel.position.set(0, 1.7, 0);
nameLabel.scale.set(4, 1, 1);
scene.add(nameLabel);

const titleLabel = makeTextSprite(cvData.title, 40, "#a9b6d4");
titleLabel.position.set(0, 1.0, 0);
titleLabel.scale.set(3, 0.75, 1);
scene.add(titleLabel);

// Section cards orbiting the pillar
const cards = [];
const radius = 4.5;
const sectionCount = cvData.sections.length;

cvData.sections.forEach((section, i) => {
  const angle = (i / sectionCount) * Math.PI * 2;
  const card = createCard(section);
  card.userData.section = section;
  card.userData.baseAngle = angle;
  card.userData.baseY = Math.sin(i * 1.3) * 0.4;
  card.position.set(
    Math.cos(angle) * radius,
    card.userData.baseY,
    Math.sin(angle) * radius
  );
  scene.add(card);
  cards.push(card);
});

function createCard(section) {
  const group = new THREE.Group();

  const geometry = new THREE.BoxGeometry(1.8, 1.1, 0.08);
  const material = new THREE.MeshStandardMaterial({
    color: section.color,
    metalness: 0.4,
    roughness: 0.3,
    emissive: section.color,
    emissiveIntensity: 0.25,
  });
  const mesh = new THREE.Mesh(geometry, material);
  group.add(mesh);

  const label = makeTextSprite(section.label, 56, "#ffffff");
  label.position.set(0, 0, 0.1);
  label.scale.set(1.7, 0.5, 1);
  group.add(label);

  group.userData.mesh = mesh;
  return group;
}

function makeTextSprite(text, fontSize, color) {
  const canvasEl = document.createElement("canvas");
  const ctx = canvasEl.getContext("2d");
  const padding = 20;
  ctx.font = `600 ${fontSize}px -apple-system, "Segoe UI", Roboto, sans-serif`;
  const textWidth = ctx.measureText(text).width;
  canvasEl.width = Math.ceil(textWidth + padding * 2);
  canvasEl.height = fontSize * 1.6;
  ctx.font = `600 ${fontSize}px -apple-system, "Segoe UI", Roboto, sans-serif`;
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillText(text, canvasEl.width / 2, canvasEl.height / 2);

  const texture = new THREE.CanvasTexture(canvasEl);
  texture.anisotropy = 4;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, transparent: true })
  );
  return sprite;
}

// Raycasting for clicks/hover
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let hovered = null;

function setPointer(event) {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
}

function intersectedCard() {
  raycaster.setFromCamera(pointer, camera);
  const meshes = cards.map((c) => c.userData.mesh);
  const hits = raycaster.intersectObjects(meshes, false);
  if (!hits.length) return null;
  return cards.find((c) => c.userData.mesh === hits[0].object);
}

canvas.addEventListener("pointermove", (e) => {
  setPointer(e);
  const card = intersectedCard();
  if (card !== hovered) {
    if (hovered) hovered.userData.mesh.material.emissiveIntensity = 0.25;
    hovered = card;
    if (hovered) hovered.userData.mesh.material.emissiveIntensity = 0.9;
    canvas.style.cursor = hovered ? "pointer" : "default";
  }
});

canvas.addEventListener("click", (e) => {
  setPointer(e);
  const card = intersectedCard();
  if (card) openPanel(card.userData.section);
});

closeBtn.addEventListener("click", closePanel);
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closePanel();
});

function openPanel(section) {
  panelTitle.textContent = section.label;
  panelBody.innerHTML = section.content;
  panel.classList.remove("hidden");
}

function closePanel() {
  panel.classList.add("hidden");
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();

function animate() {
  const t = clock.getElapsedTime();

  cards.forEach((card, i) => {
    const angle = card.userData.baseAngle + t * 0.12;
    card.position.x = Math.cos(angle) * radius;
    card.position.z = Math.sin(angle) * radius;
    card.position.y = card.userData.baseY + Math.sin(t * 0.8 + i) * 0.15;
    card.lookAt(camera.position);
  });

  stars.rotation.y = t * 0.01;
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();
