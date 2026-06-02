import * as THREE from "three";

const sceneWrap = document.querySelector("#sceneWrap");
const inventory = document.querySelector("#inventory");
const progressPill = document.querySelector("#progressPill");
const hintButton = document.querySelector("#hintButton");
const resetButton = document.querySelector("#resetButton");
const taskList = document.querySelector("#taskList");
const riddleText = document.querySelector("#riddleText");
const codeInput = document.querySelector("#codeInput");
const codeButton = document.querySelector("#codeButton");
const logText = document.querySelector("#logText");
const activateButton = document.querySelector("#activateButton");
const finishOverlay = document.querySelector("#finishOverlay");
const canvas = document.querySelector("#relicCanvas");

const targets = [
  {
    id: "key",
    label: "Schlüssel",
    role: "Kiste",
    x: 9.2,
    y: 67.2,
    width: 8.4,
    height: 11.5,
    task: "find-key",
    text: "Der Messingschlüssel liegt schwer in der Hand."
  },
  {
    id: "gear",
    label: "Zahnrad",
    role: "Mechanik",
    x: 6.2,
    y: 5.8,
    width: 11.2,
    height: 14.5,
    task: "repair-relic",
    text: "Das Zahnrad passt zur Reliktmaschine."
  },
  {
    id: "lens",
    label: "Kristalllinse",
    role: "Fokus",
    x: 47.4,
    y: 40.2,
    width: 7.4,
    height: 10.6,
    task: "repair-relic",
    text: "Die Linse bündelt das cyanfarbene Licht."
  },
  {
    id: "map",
    label: "Karte",
    role: "Code",
    x: 39.2,
    y: 64.4,
    width: 20.4,
    height: 14.6,
    task: "solve-code",
    text: "Auf der Karte stehen drei Markierungen: Zahnrad, Linse, Schlüssel."
  },
  {
    id: "cell",
    label: "Energiezelle",
    role: "Power",
    x: 86.8,
    y: 29.8,
    width: 6.3,
    height: 13.4,
    task: "repair-relic",
    text: "Die Energiezelle summt leise."
  },
  {
    id: "chest",
    label: "Schatzkiste",
    role: "Interaktion",
    x: 71.2,
    y: 64.4,
    width: 20.8,
    height: 25.2,
    task: "open-chest",
    text: "Die Schatzkiste wartet auf den richtigen Schlüssel."
  }
];

const inventoryItems = targets.filter((target) => target.id !== "chest");
const state = {
  found: new Set(),
  tasks: new Set(),
  activeItem: null,
  chestOpen: false,
  codeSolved: false,
  complete: false,
  hintTimer: null
};

let renderer;
let relicScene;
let camera;
let chestGroup;
let lidPivot;
let crystal;
let sparkPoints;
let openAmount = 0;
let targetOpenAmount = 0;
let pointerX = 0;
let pointerY = 0;

function makeHotspots() {
  targets.forEach((target) => {
    const button = document.createElement("button");
    button.className = "hotspot";
    button.type = "button";
    button.dataset.target = target.id;
    button.style.left = `${target.x}%`;
    button.style.top = `${target.y}%`;
    button.style.width = `${target.width}%`;
    button.style.height = `${target.height}%`;
    button.setAttribute("aria-label", `${target.label} untersuchen`);
    sceneWrap.append(button);
  });
}

function makeInventory() {
  inventory.innerHTML = "";
  inventoryItems.forEach((item) => {
    const button = document.createElement("button");
    button.className = "inventory-item";
    button.type = "button";
    button.dataset.item = item.id;
    button.disabled = true;
    button.innerHTML = `<strong>${item.label}</strong><span>${item.role}</span>`;
    inventory.append(button);
  });
}

function setLog(message) {
  logText.textContent = message;
}

function markTask(taskId) {
  state.tasks.add(taskId);
  const task = taskList.querySelector(`[data-task="${taskId}"]`);
  if (task) {
    task.classList.add("is-done");
  }
}

function updateProgress() {
  const total = inventoryItems.length;
  progressPill.textContent = `${state.found.size}/${total} gefunden`;
  activateButton.disabled = !canActivate();

  inventory.querySelectorAll(".inventory-item").forEach((button) => {
    const id = button.dataset.item;
    button.disabled = !state.found.has(id) || state.complete;
    button.classList.toggle("is-active", state.activeItem === id);
  });

  sceneWrap.querySelectorAll(".hotspot").forEach((button) => {
    const id = button.dataset.target;
    button.classList.toggle("is-found", state.found.has(id) || (id === "chest" && state.chestOpen));
  });
}

function revealMapRiddle() {
  codeInput.disabled = false;
  codeButton.disabled = false;
  riddleText.textContent = "Die Karte nennt die Reihenfolge: Zahnrad, Linse, Schlüssel. Zähle ihre sichtbaren Ringe im Bild: 4 - 2 - 7.";
}

function collectTarget(target) {
  if (state.found.has(target.id) || state.complete) {
    return;
  }

  state.found.add(target.id);
  setLog(target.text);

  if (target.id === "key") {
    markTask("find-key");
  }

  if (target.id === "map") {
    revealMapRiddle();
  }

  if (["gear", "lens", "cell"].every((id) => state.found.has(id))) {
    markTask("repair-relic");
    setLog("Zahnrad, Linse und Energiezelle sind bereit. Die Reliktmaschine kann später starten.");
  }

  updateProgress();
}

function handleChest() {
  if (state.chestOpen || state.complete) {
    setLog("Die Schatzkiste ist bereits geöffnet.");
    return;
  }

  if (!state.found.has("key")) {
    setLog("Die Kiste ist verschlossen. Irgendwo liegt ein passender Schlüssel.");
    hintTarget("key");
    return;
  }

  if (state.activeItem !== "key") {
    setLog("Der Schlüssel ist im Inventar. Wähle ihn aus und öffne dann die Kiste.");
    return;
  }

  state.chestOpen = true;
  state.activeItem = null;
  markTask("open-chest");
  targetOpenAmount = 0.62;
  setLog("Die Kiste springt auf. Im Inneren leuchtet ein kleines Sternenmedaillon.");
  updateProgress();
}

function handleTargetClick(event) {
  const button = event.target.closest(".hotspot");
  if (!button) {
    return;
  }

  const target = targets.find((item) => item.id === button.dataset.target);
  if (!target) {
    return;
  }

  if (target.id === "chest") {
    handleChest();
    return;
  }

  collectTarget(target);
}

function handleInventoryClick(event) {
  const button = event.target.closest(".inventory-item");
  if (!button || button.disabled) {
    return;
  }

  const item = targets.find((target) => target.id === button.dataset.item);
  state.activeItem = state.activeItem === item.id ? null : item.id;
  setLog(state.activeItem ? `${item.label} ausgewählt.` : `${item.label} zurückgelegt.`);
  updateProgress();
}

function handleCode() {
  const value = codeInput.value.replace(/\D/g, "");
  codeInput.value = value;

  if (!state.found.has("map")) {
    setLog("Ohne Karte ist der Code nicht lesbar.");
    return;
  }

  if (value === "427") {
    state.codeSolved = true;
    codeInput.disabled = true;
    codeButton.disabled = true;
    markTask("solve-code");
    setLog("Der Code klickt ein. Die 3D-Schatzkiste nimmt Energie auf.");
    targetOpenAmount = Math.max(targetOpenAmount, 0.82);
    updateProgress();
    return;
  }

  setLog("Der Code passt noch nicht. Die Karte gibt die Reihenfolge vor.");
}

function canActivate() {
  return (
    state.chestOpen &&
    state.codeSolved &&
    ["gear", "lens", "cell"].every((id) => state.found.has(id)) &&
    !state.complete
  );
}

function activateRelic() {
  if (!canActivate()) {
    setLog("Noch fehlt ein Teil der Spur.");
    return;
  }

  state.complete = true;
  markTask("activate-chest");
  targetOpenAmount = 1;
  setLog("Das Relikt öffnet sich. Wimmel Lab ist gelöst.");
  updateProgress();
  window.setTimeout(() => {
    finishOverlay.hidden = false;
  }, 900);
}

function hintTarget(id = null) {
  window.clearTimeout(state.hintTimer);
  sceneWrap.querySelectorAll(".hotspot").forEach((spot) => spot.classList.remove("is-hinted"));

  const nextTarget =
    id ||
    targets.find((target) => target.id !== "chest" && !state.found.has(target.id))?.id ||
    (!state.chestOpen ? "chest" : null);

  if (!nextTarget) {
    setLog("Alle sichtbaren Gegenstände sind gefunden.");
    return;
  }

  const button = sceneWrap.querySelector(`[data-target="${nextTarget}"]`);
  if (button) {
    button.classList.add("is-hinted");
    button.focus({ preventScroll: true });
    state.hintTimer = window.setTimeout(() => button.classList.remove("is-hinted"), 2600);
  }
}

function resetGame() {
  state.found.clear();
  state.tasks.clear();
  state.activeItem = null;
  state.chestOpen = false;
  state.codeSolved = false;
  state.complete = false;
  targetOpenAmount = 0;
  codeInput.value = "";
  codeInput.disabled = true;
  codeButton.disabled = true;
  finishOverlay.hidden = true;
  riddleText.textContent = "Die Karte fehlt noch. Ohne sie bleibt der Code nur ein Flimmern.";
  taskList.querySelectorAll("li").forEach((task) => task.classList.remove("is-done"));
  setLog("Das Labor wartet. Die Schatzkiste ist verschlossen.");
  updateProgress();
}

function createThreeScene() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  relicScene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 1.2, 7);

  const ambient = new THREE.AmbientLight(0x87d7ff, 1.2);
  const cyanLight = new THREE.PointLight(0x42e8d4, 3.2, 18);
  cyanLight.position.set(-2.8, 3.2, 4.4);
  const goldLight = new THREE.PointLight(0xf5c84b, 2.2, 13);
  goldLight.position.set(3.4, -1.2, 3.2);
  relicScene.add(ambient, cyanLight, goldLight);

  chestGroup = new THREE.Group();
  chestGroup.position.set(4.2, -1.7, -2.2);
  chestGroup.rotation.set(-0.12, -0.54, 0.08);
  relicScene.add(chestGroup);

  const wood = new THREE.MeshStandardMaterial({ color: 0x5a2f16, metalness: 0.24, roughness: 0.44 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xf5c84b, metalness: 0.9, roughness: 0.24 });
  const glow = new THREE.MeshStandardMaterial({
    color: 0x42e8d4,
    emissive: 0x1faeff,
    emissiveIntensity: 1.4,
    metalness: 0.2,
    roughness: 0.18
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.82, 1.08), wood);
  base.position.y = -0.3;
  const baseBand = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.16, 1.18), metal);
  baseBand.position.set(0, -0.04, 0);
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.12), metal);
  lock.position.set(0, -0.25, 0.62);

  lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.18, -0.5);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.42, 1.08), wood);
  lid.position.set(0, 0.18, 0.5);
  const lidBand = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.12, 1.18), metal);
  lidBand.position.set(0, 0.4, 0.5);
  lidPivot.add(lid, lidBand);

  crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), glow);
  crystal.position.set(0, 0.22, 0.04);

  chestGroup.add(base, baseBand, lock, lidPivot, crystal);

  const particleGeometry = new THREE.BufferGeometry();
  const particleCount = 90;
  const positions = new Float32Array(particleCount * 3);
  for (let index = 0; index < particleCount; index += 1) {
    positions[index * 3] = (Math.random() - 0.5) * 12;
    positions[index * 3 + 1] = (Math.random() - 0.5) * 6;
    positions[index * 3 + 2] = (Math.random() - 0.5) * 8;
  }
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  sparkPoints = new THREE.Points(
    particleGeometry,
    new THREE.PointsMaterial({ color: 0x42e8d4, size: 0.035, transparent: true, opacity: 0.56 })
  );
  relicScene.add(sparkPoints);

  resizeThree();
  animateThree();
}

function resizeThree() {
  if (!renderer || !camera) {
    return;
  }

  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.updateProjectionMatrix();
}

function animateThree(time = 0) {
  openAmount += (targetOpenAmount - openAmount) * 0.055;
  lidPivot.rotation.x = -openAmount * 1.38;
  crystal.rotation.y += 0.018 + openAmount * 0.02;
  crystal.position.y = 0.2 + Math.sin(time * 0.002) * 0.08 + openAmount * 0.38;
  chestGroup.rotation.y = -0.54 + Math.sin(time * 0.0007) * 0.08 + pointerX * 0.12;
  chestGroup.rotation.x = -0.12 + pointerY * 0.08;
  sparkPoints.rotation.y += 0.0008;
  sparkPoints.material.opacity = 0.42 + openAmount * 0.34;
  renderer.render(relicScene, camera);
  requestAnimationFrame(animateThree);
}

makeHotspots();
makeInventory();
createThreeScene();
updateProgress();

sceneWrap.addEventListener("click", handleTargetClick);
inventory.addEventListener("click", handleInventoryClick);
hintButton.addEventListener("click", () => hintTarget());
resetButton.addEventListener("click", resetGame);
codeButton.addEventListener("click", handleCode);
codeInput.addEventListener("input", () => {
  codeInput.value = codeInput.value.replace(/\D/g, "").slice(0, 3);
});
codeInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    handleCode();
  }
});
activateButton.addEventListener("click", activateRelic);
window.addEventListener("resize", resizeThree);
window.addEventListener("pointermove", (event) => {
  pointerX = event.clientX / Math.max(1, window.innerWidth) - 0.5;
  pointerY = event.clientY / Math.max(1, window.innerHeight) - 0.5;
});
