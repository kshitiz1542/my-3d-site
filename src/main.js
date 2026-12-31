
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import './style.css';

// SCENE
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
scene.fog = new THREE.FogExp2(0x020609, 0.018);

// CAMERA
let camera = new THREE.PerspectiveCamera(
  45, window.innerWidth / window.innerHeight, 0.1, 100
);
camera.position.set(0, 0, 5);

// RENDERER
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
document.body.appendChild(renderer.domElement);

// POST PROCESSING
const composer = new EffectComposer(renderer);
composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.5,
  0.4,
  0.85
);
composer.addPass(bloomPass);

const smaaPass = new SMAAPass(
  window.innerWidth * renderer.getPixelRatio(),
  window.innerHeight * renderer.getPixelRatio()
);
composer.addPass(smaaPass);

// LIGHTING
const ambient = new THREE.AmbientLight(0xfff8ed, 0.025);
scene.add(ambient);

const spotlight = new THREE.SpotLight(
  0xfff5e8, 48, 70, Math.PI / 16, 1, 1
);

spotlight.position.set(0, 2, 18);
spotlight.target.position.set(0, 0, 0);
scene.add(spotlight);
scene.add(spotlight.target);

// VOLUMETRIC BEAM
const beamLength = 30;
const beamRadius = beamLength * Math.tan(Math.PI / 18);

const beamMaterial = new THREE.MeshBasicMaterial({
  color: 0xfff2df,
  transparent: true,
  opacity: 0.022,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
  depthWrite: false
});

const beam = new THREE.Mesh(
  new THREE.ConeGeometry(beamRadius, beamLength, 64, 1, true),
  beamMaterial
);

beam.renderOrder = 1;
scene.add(beam);

const beamDirection = new THREE.Vector3();
const beamMidpoint = new THREE.Vector3();
const beamUp = new THREE.Vector3(0, 1, 0);

// LINKS
const links = {
  Link_Artstation: 'https://zing3d.artstation.com/',
  Link_BlenderArtists: 'https://blenderartists.org/u/zingxd/activity',
  Link_CGTrader: 'https://www.cgtrader.com/designers/kshitiz1542',
  Link_Gumroad: 'https://kshitizs.gumroad.com/',
  Link_Instagram: 'https://www.instagram.com/nod3dstudio/',
  Link_Medium: 'https://medium.com/@kshitiz1542'
};

const websiteNames = {
  Link_Artstation: 'ArtStation',
  Link_BlenderArtists: 'Blender Artists',
  Link_CGTrader: 'CGTrader',
  Link_Gumroad: 'Gumroad',
  Link_Instagram: 'Instagram',
  Link_Medium: 'Medium'
};

const interactiveObjects = [];
let floatingText = null;

// HOVER LABEL
const hoverLabel = document.createElement('div');

hoverLabel.style.cssText = `
  position: fixed;
  left: 50%;
  bottom: 9%;
  transform: translateX(-50%);
  color: #fff7e9;
  font-family: Arial, sans-serif;
  font-size: 15px;
  font-weight: 500;
  letter-spacing: 3px;
  text-transform: uppercase;
  padding: 12px 22px;
  background: rgba(12, 10, 8, 0.75);
  border: 1px solid rgba(255, 245, 225, 0.25);
  border-radius: 4px;
  backdrop-filter: blur(10px);
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.25s ease;
  z-index: 10;
`;

document.body.appendChild(hoverLabel);

// LOAD BLENDER SCENE
const loader = new GLTFLoader();

loader.load(import.meta.env.BASE_URL + 'model.glb', (gltf) => {
  const model = gltf.scene;

  const backgroundCube = model.getObjectByName('Cube');
  if (backgroundCube) backgroundCube.parent.remove(backgroundCube);

  model.position.y -= 1;
  scene.add(model);

  // BLENDER CAMERA
  if (gltf.cameras.length > 0) {
    camera = gltf.cameras[0];
    camera.position.y += 10;

    if (camera.isPerspectiveCamera) {
      camera.aspect = window.innerWidth / window.innerHeight;
    }

    camera.updateProjectionMatrix();
    renderPass.camera = camera;
  }

  // PLATFORM OBJECTS
  for (const name of Object.keys(links)) {
    const object = model.getObjectByName(name);

    if (!object) {
      console.warn(name + ' not found!');
      continue;
    }

    const data = object.userData;

    data.baseScale = object.scale.clone();
    data.basePosition = object.position.clone();
    data.baseRotation = object.rotation.clone();
    data.targetPosition = object.position.clone();

    data.hoverAmount = 0;
    data.phase = Math.random() * Math.PI * 2;

    // INDEPENDENT FREE ROTATION
    data.rotationSpeed = new THREE.Vector3(
      (Math.random() - 0.5) * 1.0,
      (Math.random() - 0.5) * 1.4,
      (Math.random() - 0.5) * 1.0
    );

    // MOVEMENT
    data.moveSpeed = 0.2 + Math.random() * 0.4;
    data.nextMoveTime = 0;
    data.pauseUntil = 0;
    data.nextPauseTime = 5 + Math.random() * 10;

    interactiveObjects.push(object);
  }

  // FLOATING TEXT
  floatingText = model.getObjectByName('Text');

  if (floatingText) {
    floatingText.userData.basePosition = floatingText.position.clone();
    floatingText.userData.baseRotation = floatingText.rotation.clone();
    floatingText.userData.phase = Math.random() * 6.28;
  } else {
    console.log('No object named Text found.');
  }

  console.log('Blender scene loaded!');
  resizeScene();
  console.log('Blender scene loaded!');
  console.log('Floating objects:', interactiveObjects);

}, undefined, (error) => {
  console.error('Model loading failed:', error);
});

// MOUSE
const mouse = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const lightRay = new THREE.Raycaster();

const lightPlane = new THREE.Plane();
const cameraDirection = new THREE.Vector3();
const cameraPosition = new THREE.Vector3();
const lightTarget = new THREE.Vector3();

let hoveredObject = null;

// CLOCK
const clock = new THREE.Clock();

// POINTER
window.addEventListener('pointermove', (event) => {
  const rect = renderer.domElement.getBoundingClientRect();

  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
});

// SPOTLIGHT AND BEAM
function updateLightTarget(time) {
  camera.getWorldDirection(cameraDirection);
  camera.getWorldPosition(cameraPosition);

  lightPlane.setFromNormalAndCoplanarPoint(
    cameraDirection,
    cameraPosition.clone().add(cameraDirection.clone().multiplyScalar(8))
  );

  lightRay.setFromCamera(mouse, camera);

  const hitPoint = lightRay.ray.intersectPlane(lightPlane, lightTarget);

  if (hitPoint) {
    spotlight.target.position.lerp(hitPoint, 0.12);
  }

  beamDirection.subVectors(
    spotlight.position,
    spotlight.target.position
  ).normalize();

  beamMidpoint.addVectors(
    spotlight.position,
    spotlight.target.position
  ).multiplyScalar(0.5);

  beam.position.copy(beamMidpoint);
  beam.quaternion.setFromUnitVectors(beamUp, beamDirection);

  const distance = spotlight.position.distanceTo(
    spotlight.target.position
  );

  // BEAM PULSING
  const pulse = Math.sin(time * 0.8) * 0.5 + 0.5;
  const widthPulse = 1 + Math.sin(time * 0.55) * 0.045;

  beam.scale.set(widthPulse, distance / beamLength, widthPulse);
  beamMaterial.opacity = 0.016 + pulse * 0.015;
  spotlight.intensity = 45 + pulse * 5;
}

// RANDOM MOVEMENT
function chooseRandomDestination(object, time) {
  const data = object.userData;
  const base = data.basePosition;

  let targetX = base.x + (Math.random() - 0.5) * 2.8;
  let targetY = base.y + (Math.random() - 0.5) * 1.8;
  let targetZ = base.z + (Math.random() - 0.5) * 1.0;

  if (Math.random() < 0.4 && interactiveObjects.length > 1) {
    const others = interactiveObjects.filter(other => other !== object);
    const friend = others[Math.floor(Math.random() * others.length)];
    const friendPosition = friend.userData.basePosition;

    targetX = THREE.MathUtils.lerp(targetX, friendPosition.x, 0.3);
    targetY = THREE.MathUtils.lerp(targetY, friendPosition.y, 0.3);
    targetZ = THREE.MathUtils.lerp(targetZ, friendPosition.z, 0.2);
  }

  data.targetPosition.set(targetX, targetY, targetZ);
  data.moveSpeed = 0.2 + Math.random() * 0.4;
  data.nextMoveTime = time + 3 + Math.random() * 6;
}

// CLICK LINKS
renderer.domElement.addEventListener('click', () => {
  if (!hoveredObject) return;

  const url = links[hoveredObject.name];

  if (url) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
});

// SMOOTHING
const smooth = (current, target, speed) =>
  current + (target - current) * speed;

// ANIMATION
function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  updateLightTarget(time);

  // FIND HOVERED OBJECT
  raycaster.setFromCamera(mouse, camera);

  const intersections = raycaster.intersectObjects(
    interactiveObjects, true
  );

  let newHoveredObject = null;

  if (intersections.length > 0) {
    const hit = intersections[0].object;

    newHoveredObject = interactiveObjects.find(
      root => root === hit || root.getObjectById(hit.id)
    ) || null;
  }

  hoveredObject = newHoveredObject;

  renderer.domElement.style.cursor =
    hoveredObject ? 'pointer' : 'default';

  if (hoveredObject) {
    hoverLabel.textContent =
      websiteNames[hoveredObject.name] || hoveredObject.name;
    hoverLabel.style.opacity = '1';
  } else {
    hoverLabel.style.opacity = '0';
  }

  // PLATFORM ANIMATION
  for (const object of interactiveObjects) {
    const data = object.userData;
    const isHovered = object === hoveredObject;

    // POSITION MOVEMENT
    if (!isHovered) {
      if (time > data.nextPauseTime && time > data.pauseUntil) {
        data.pauseUntil = time + 0.5 + Math.random() * 2;
        data.nextPauseTime = time + 6 + Math.random() * 10;
      }

      if (time > data.pauseUntil) {
        if (time > data.nextMoveTime) {
          chooseRandomDestination(object, time);
        }

        const movementSpeed = 1 - Math.exp(-data.moveSpeed * delta);

        object.position.lerp(data.targetPosition, movementSpeed);

        object.position.y +=
          Math.sin(time * 0.7 + data.phase) * delta * 0.1;
      }
    }

    // ROTATION BEHAVIOR
    if (isHovered) {
      // RETURN TO ORIGINAL BLENDER ROTATION
      const resetSpeed = 1 - Math.exp(-3.5 * delta);

      object.rotation.x = THREE.MathUtils.lerp(
        object.rotation.x,
        data.baseRotation.x,
        resetSpeed
      );

      object.rotation.y = THREE.MathUtils.lerp(
        object.rotation.y,
        data.baseRotation.y,
        resetSpeed
      );

      object.rotation.z = THREE.MathUtils.lerp(
        object.rotation.z,
        data.baseRotation.z,
        resetSpeed
      );
    } else {
      // COMPLETELY FREE ROTATION
      object.rotation.x += data.rotationSpeed.x * delta;
      object.rotation.y += data.rotationSpeed.y * delta;
      object.rotation.z += data.rotationSpeed.z * delta;
    }

    // HOVER SCALE
    data.hoverAmount = smooth(
      data.hoverAmount,
      isHovered ? 1 : 0,
      0.12
    );

    const hoverScale = 1 + data.hoverAmount * 0.12;
    const scale = data.baseScale;

    object.scale.set(
      scale.x * hoverScale,
      scale.y * hoverScale,
      scale.z * hoverScale
    );
  }

  // FLOATING TEXT
  if (floatingText) {
    const data = floatingText.userData;

    floatingText.position.y =
      data.basePosition.y + Math.sin(time * 0.65 + data.phase) * 0.12;

    floatingText.position.x =
      data.basePosition.x + Math.sin(time * 0.35 + data.phase) * 0.045;

    floatingText.rotation.x =
      data.baseRotation.x + Math.sin(time * 0.4) * 0.025;

    floatingText.rotation.y =
      data.baseRotation.y + Math.sin(time * 0.3) * 0.045;

    floatingText.rotation.z =
      data.baseRotation.z + Math.sin(time * 0.5) * 0.015;
  }

  composer.render();
}

animate();

// RESIZE
window.addEventListener('resize', () => {
  if (camera.isPerspectiveCamera) {
    camera.aspect = window.innerWidth / window.innerHeight;
  }

  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});


// RESIZE
let originalFov = null;

function resizeScene() {
  const aspect = window.innerWidth / window.innerHeight;

  if (camera.isPerspectiveCamera) {
    if (originalFov === null) originalFov = camera.fov;

    camera.aspect = aspect;
    camera.fov = THREE.MathUtils.radToDeg(
      2 * Math.atan(
        Math.tan(THREE.MathUtils.degToRad(originalFov / 2)) *
        Math.max(1, 1 / aspect)
      )
    );

    camera.updateProjectionMatrix();
  }

  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
}

window.addEventListener('resize', resizeScene);