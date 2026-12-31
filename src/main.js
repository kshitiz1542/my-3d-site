
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import './style.css';

// =====================================
// SCENE
// =====================================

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

// =====================================
// POST PROCESSING
// =====================================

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

// =====================================
// LIGHTING
// =====================================

const ambient = new THREE.AmbientLight(0xfff8ed, 0.025);
scene.add(ambient);

const spotlight = new THREE.SpotLight(
  0xfff5e8, 48, 70, Math.PI / 16, 1, 1
);

spotlight.position.set(0, 2, 18);
spotlight.target.position.set(0, 0, 0);

scene.add(spotlight);
scene.add(spotlight.target);

// =====================================
// VOLUMETRIC BEAM
// =====================================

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

// =====================================
// WEBSITE LINKS
// =====================================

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

// =====================================
// RESPONSIVE VARIABLES
// =====================================

let portraitMode = false;
let originalFov = null;
let originalOrtho = null;
let modelLoaded = false;
let portraitDepth = 8;

const portraitItems = new Map();

// =====================================
// HOVER LABEL
// =====================================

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

// =====================================
// LOAD BLENDER SCENE
// =====================================

const loader = new GLTFLoader();

loader.load(import.meta.env.BASE_URL + 'model.glb', (gltf) => {

  const model = gltf.scene;

  // REMOVE BACKGROUND CUBE

  const backgroundCube = model.getObjectByName('Cube');

  if (backgroundCube) {
    backgroundCube.parent.remove(backgroundCube);
  }

  model.position.y -= 1;
  scene.add(model);

  // ORIGINAL BLENDER CAMERA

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

    // FREE ROTATION

    data.rotationSpeed = new THREE.Vector3(
      (Math.random() - 0.5) * 1.0,
      (Math.random() - 0.5) * 1.4,
      (Math.random() - 0.5) * 1.0
    );

    // RANDOM MOVEMENT

    data.moveSpeed = 0.2 + Math.random() * 0.4;
    data.nextMoveTime = 0;
    data.pauseUntil = 0;
    data.nextPauseTime = 5 + Math.random() * 10;

    interactiveObjects.push(object);
  }

  // ORIGINAL FLOATING TEXT

  floatingText = model.getObjectByName('Text');

  if (floatingText) {

    floatingText.userData.basePosition =
      floatingText.position.clone();

    floatingText.userData.baseRotation =
      floatingText.rotation.clone();

    floatingText.userData.phase = Math.random() * 6.28;

  } else {
    console.log('No object named Text found.');
  }

  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);

  originalFov = camera.isPerspectiveCamera
    ? camera.fov
    : null;

  if (camera.isOrthographicCamera) {
    originalOrtho = {
      left: camera.left,
      right: camera.right,
      top: camera.top,
      bottom: camera.bottom
    };
  }

  // MOBILE LOGO POSITIONS
  // Screen coordinates: -1 to +1

  const slots = [
    [-0.47, 0.65],
    [ 0.47, 0.63],
    [-0.47, 0.22],
    [ 0.47, 0.20],
    [-0.47, -0.21],
    [ 0.47, -0.23]
  ];

  interactiveObjects.forEach((object, index) => {
    registerPortraitItem(object, 'logo', slots[index]);
  });

  // CENTER ORIGINAL TEXT AT THE BOTTOM

  if (floatingText) {
    registerPortraitItem(floatingText, 'text', [0, -0.72]);
  }

  // PRESERVE PERSONAL LOGO IF PRESENT

  const personalLogo = model.getObjectByName('Cursor_Logo');

  if (
    personalLogo &&
    !interactiveObjects.some(object =>
      object === personalLogo ||
      object.getObjectById(personalLogo.id) ||
      personalLogo.getObjectById(object.id)
    ) &&
    personalLogo !== floatingText
  ) {

    if (registerPortraitItem(personalLogo, 'personal', [0, 0.86])) {

      interactiveObjects.forEach((object, index) => {

        const item = portraitItems.get(object);

        if (item) {
          item.slot.y = [
            0.49, 0.49,
            0.10, 0.10,
            -0.29, -0.29
          ][index];
        }

      });
    }
  }

  modelLoaded = true;

  resizeScene();

  console.log('Blender scene loaded!');
  console.log('Floating objects:', interactiveObjects);

}, undefined, (error) => {
  console.error('Model loading failed:', error);
});

// =====================================
// MOUSE AND TOUCH
// =====================================

const mouse = new THREE.Vector2();

const raycaster = new THREE.Raycaster();
const lightRay = new THREE.Raycaster();

const lightPlane = new THREE.Plane();
const cameraDirection = new THREE.Vector3();
const cameraPosition = new THREE.Vector3();
const lightTarget = new THREE.Vector3();

let hoveredObject = null;

const clock = new THREE.Clock();

function updatePointer(event) {

  const rect = renderer.domElement.getBoundingClientRect();

  mouse.x =
    ((event.clientX - rect.left) / rect.width) * 2 - 1;

  mouse.y =
    -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

window.addEventListener('pointermove', updatePointer);
renderer.domElement.addEventListener('pointerdown', updatePointer);

// =====================================
// SPOTLIGHT AND VOLUME ANIMATION
// =====================================

function updateLightTarget(time) {

  camera.getWorldDirection(cameraDirection);
  camera.getWorldPosition(cameraPosition);

  lightPlane.setFromNormalAndCoplanarPoint(
    cameraDirection,
    cameraPosition.clone().add(
      cameraDirection.clone().multiplyScalar(
        portraitMode ? portraitDepth : 8
      )
    )
  );

  lightRay.setFromCamera(mouse, camera);

  const hitPoint = lightRay.ray.intersectPlane(
    lightPlane,
    lightTarget
  );

  if (hitPoint) {

    if (portraitMode) {

      const hits = lightRay.intersectObjects(
        interactiveObjects, true
      );

      spotlight.target.position.lerp(
        hits[0]?.point || hitPoint,
        0.12
      );

    } else {

      spotlight.target.position.lerp(hitPoint, 0.12);

    }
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

  beam.quaternion.setFromUnitVectors(
    beamUp,
    beamDirection
  );

  const distance = spotlight.position.distanceTo(
    spotlight.target.position
  );

  const pulse = Math.sin(time * 0.8) * 0.5 + 0.5;

  const widthPulse =
    1 + Math.sin(time * 0.55) * 0.045;

  beam.scale.set(
    widthPulse,
    distance / beamLength,
    widthPulse
  );

  beamMaterial.opacity = 0.016 + pulse * 0.015;

  spotlight.intensity = 45 + pulse * 5;
}

// =====================================
// ORIGINAL DESKTOP MOVEMENT
// =====================================

function chooseRandomDestination(object, time) {

  const data = object.userData;
  const base = data.basePosition;

  let targetX = base.x + (Math.random() - 0.5) * 2.8;
  let targetY = base.y + (Math.random() - 0.5) * 1.8;
  let targetZ = base.z + (Math.random() - 0.5) * 1.0;

  if (Math.random() < 0.4 && interactiveObjects.length > 1) {

    const others = interactiveObjects.filter(
      other => other !== object
    );

    const friend = others[
      Math.floor(Math.random() * others.length)
    ];

    const friendPosition = friend.userData.basePosition;

    targetX = THREE.MathUtils.lerp(
      targetX, friendPosition.x, 0.3
    );

    targetY = THREE.MathUtils.lerp(
      targetY, friendPosition.y, 0.3
    );

    targetZ = THREE.MathUtils.lerp(
      targetZ, friendPosition.z, 0.2
    );
  }

  data.targetPosition.set(targetX, targetY, targetZ);

  data.moveSpeed = 0.2 + Math.random() * 0.4;

  data.nextMoveTime = time + 3 + Math.random() * 6;
}

// =====================================
// CLICKABLE LINKS
// =====================================

renderer.domElement.addEventListener('click', (event) => {

  updatePointer(event);

  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);

  raycaster.setFromCamera(mouse, camera);

  const hit = raycaster.intersectObjects(
    interactiveObjects, true
  )[0];

  const selected = hit && interactiveObjects.find(
    root => root === hit.object ||
    root.getObjectById(hit.object.id)
  );

  if (!selected) return;

  const url = links[selected.name];

  if (url) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
});

const smooth = (current, target, speed) =>
  current + (target - current) * speed;

// =====================================
// MAIN ANIMATION
// =====================================

function animate() {

  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);

  updateLightTarget(time);

  // HOVER DETECTION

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

  // WEBSITE NAME

  if (hoveredObject) {

    hoverLabel.textContent =
      websiteNames[hoveredObject.name] ||
      hoveredObject.name;

    hoverLabel.style.opacity = '1';

  } else {

    hoverLabel.style.opacity = '0';

  }

  // PLATFORM ANIMATIONS

  for (const object of interactiveObjects) {

    const data = object.userData;
    const isHovered = object === hoveredObject;

    const portrait =
      portraitMode && portraitItems.get(object);

    // MOVEMENT

    if (portrait) {

      animatePortraitDrift(
        portrait, isHovered, delta, time
      );

    } else if (!isHovered) {

      if (time > data.nextPauseTime && time > data.pauseUntil) {

        data.pauseUntil =
          time + 0.5 + Math.random() * 2;

        data.nextPauseTime =
          time + 6 + Math.random() * 10;

      }

      if (time > data.pauseUntil) {

        if (time > data.nextMoveTime) {
          chooseRandomDestination(object, time);
        }

        const movementSpeed =
          1 - Math.exp(-data.moveSpeed * delta);

        object.position.lerp(
          data.targetPosition,
          movementSpeed
        );

        object.position.y +=
          Math.sin(time * 0.7 + data.phase) * delta * 0.1;

      }
    }

    // ROTATION RESET WHEN HOVERED

    if (isHovered) {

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

      // FREE ROTATION

      object.rotation.x += data.rotationSpeed.x * delta;
      object.rotation.y += data.rotationSpeed.y * delta;
      object.rotation.z += data.rotationSpeed.z * delta;

    }

    // HOVER SCALING

    data.hoverAmount = smooth(
      data.hoverAmount,
      isHovered ? 1 : 0,
      0.12
    );

    const hoverScale = 1 + data.hoverAmount * 0.12;

    const scale = portrait
      ? portrait.scale
      : data.baseScale;

    object.scale.set(
      scale.x * hoverScale,
      scale.y * hoverScale,
      scale.z * hoverScale
    );

    if (portrait) {
      positionPortraitItem(portrait);
    }
  }

  // FLOATING ORIGINAL 3D TEXT

  if (floatingText) {

    const data = floatingText.userData;

    floatingText.position.y =
      data.basePosition.y +
      Math.sin(time * 0.65 + data.phase) * 0.12;

    floatingText.position.x =
      data.basePosition.x +
      Math.sin(time * 0.35 + data.phase) * 0.045;

    floatingText.rotation.x =
      data.baseRotation.x + Math.sin(time * 0.4) * 0.025;

    floatingText.rotation.y =
      data.baseRotation.y + Math.sin(time * 0.3) * 0.045;

    floatingText.rotation.z =
      data.baseRotation.z + Math.sin(time * 0.5) * 0.015;

    const portrait =
      portraitMode && portraitItems.get(floatingText);

    if (portrait) {

      portrait.offset.set(
        Math.sin(time * 0.35 + data.phase) * 0.025,
        Math.sin(time * 0.65 + data.phase) * 0.012
      );

      positionPortraitItem(portrait);

    }
  }

  composer.render();
}

animate();

// =====================================
// PORTRAIT GEOMETRY BOUNDING BOX
// =====================================

function localGeometryBounds(object) {

  object.updateWorldMatrix(true, true);

  const inverse = object.matrixWorld.clone().invert();

  const bounds = new THREE.Box3();

  object.traverse(child => {

    if (!child.isMesh || !child.geometry) return;

    if (!child.geometry.boundingBox) {
      child.geometry.computeBoundingBox();
    }

    if (!child.geometry.boundingBox) return;

    const transform = inverse.clone().multiply(
      child.matrixWorld
    );

    bounds.union(
      child.geometry.boundingBox.clone().applyMatrix4(transform)
    );

  });

  return bounds;
}

// =====================================
// STORE ORIGINAL OBJECT DIMENSIONS
// =====================================

function registerPortraitItem(object, kind, slot) {

  const bounds = localGeometryBounds(object);

  if (bounds.isEmpty() || !slot) return false;

  const center = bounds.getCenter(new THREE.Vector3());

  const worldCenter = object.localToWorld(center.clone());

  const cameraCenter = worldCenter.clone().applyMatrix4(
    camera.matrixWorldInverse
  );

  const half = bounds.getSize(
    new THREE.Vector3()
  ).multiplyScalar(0.5);

  const radius = half.multiply(
    new THREE.Vector3(
      Math.abs(object.scale.x),
      Math.abs(object.scale.y),
      Math.abs(object.scale.z)
    )
  ).length() * (
    object.parent
      ? object.parent.matrixWorld.getMaxScaleOnAxis()
      : 1
  );

  const cameraMatrix =
    camera.matrixWorldInverse.clone().multiply(
      object.matrixWorld
    );

  const cameraBounds = bounds.clone().applyMatrix4(
    cameraMatrix
  );

  const cameraSize = cameraBounds.getSize(
    new THREE.Vector3()
  );

  const maxDepth = Number.isFinite(camera.far)
    ? camera.far * 0.8
    : 100000;

  const depth = THREE.MathUtils.clamp(
    -cameraCenter.z,
    camera.near * 4,
    maxDepth
  );

  portraitItems.set(object, {

    object,
    kind,
    center,
    radius: Math.max(radius, 0.00001),
    cameraSize,
    depth,

    originalScale: object.scale.clone(),
    scale: object.scale.clone(),

    slot: new THREE.Vector2(...slot),
    offset: new THREE.Vector2(),
    targetOffset: new THREE.Vector2(),

    nextMove: 0,
    speed: 0.35,
    snapshot: null

  });

  return true;
}

// =====================================
// SCREEN TO WORLD COORDINATES
// =====================================

function worldAtScreen(x, y, depth) {

  const point = new THREE.Vector3(
    x, y, 0
  ).unproject(camera);

  point.applyMatrix4(camera.matrixWorldInverse);

  if (camera.isPerspectiveCamera) {

    point.multiplyScalar(depth / -point.z);

  } else {

    point.z = -depth;

  }

  return point.applyMatrix4(camera.matrixWorld);
}

function positionPortraitItem(item) {

  const object = item.object;

  const worldCenter = worldAtScreen(
    item.slot.x + item.offset.x,
    item.slot.y + item.offset.y,
    item.depth
  );

  const localCenter = object.parent
    ? object.parent.worldToLocal(worldCenter)
    : worldCenter;

  const pivotOffset = item.center.clone()
    .multiply(object.scale)
    .applyQuaternion(object.quaternion);

  object.position.copy(
    localCenter.sub(pivotOffset)
  );
}

// =====================================
// MOBILE RANDOM FLOATING MOVEMENT
// =====================================

function animatePortraitDrift(item, isHovered, delta, time) {

  if (isHovered) return;

  if (time >= item.nextMove) {

    item.targetOffset.set(
      (Math.random() - 0.5) * 0.18,
      (Math.random() - 0.5) * 0.075
    );

    const friends = [...portraitItems.values()].filter(
      other => other.kind === 'logo' && other !== item
    );

    if (friends.length && Math.random() < 0.4) {

      const friend = friends[
        Math.floor(Math.random() * friends.length)
      ];

      item.targetOffset.x +=
        Math.sign(friend.slot.x - item.slot.x) * 0.035;

      item.targetOffset.y +=
        Math.sign(friend.slot.y - item.slot.y) * 0.015;
    }

    item.targetOffset.x = THREE.MathUtils.clamp(
      item.targetOffset.x, -0.11, 0.11
    );

    item.targetOffset.y = THREE.MathUtils.clamp(
      item.targetOffset.y, -0.045, 0.045
    );

    item.speed = 0.25 + Math.random() * 0.4;

    item.nextMove = time + 3 + Math.random() * 6;
  }

  item.offset.lerp(
    item.targetOffset,
    1 - Math.exp(-item.speed * delta)
  );
}

// =====================================
// PORTRAIT LAYOUT
// =====================================

function arrangePortrait() {

  const depths = [];

  for (const item of portraitItems.values()) {

    const object = item.object;

    if (!item.snapshot) {

      item.snapshot = {

        position: object.position.clone(),
        scale: object.scale.clone(),
        quaternion: object.quaternion.clone()

      };

      item.offset.set(0, 0);
      item.targetOffset.set(0, 0);
      item.nextMove = 0;

    }

    const middle = worldAtScreen(0, 0, item.depth);

    const halfWidth = middle.distanceTo(
      worldAtScreen(1, 0, item.depth)
    );

    const halfHeight = middle.distanceTo(
      worldAtScreen(0, 1, item.depth)
    );

    let factor;

    if (item.kind === 'text') {

      // TEXT WIDTH AND HEIGHT IN PORTRAIT

      factor = Math.min(

        halfWidth * 1.58 /
          Math.max(item.cameraSize.x, 0.00001),

        halfHeight * 0.32 /
          Math.max(item.cameraSize.y, 0.00001)

      );

    } else {

      // AUTOMATIC MOBILE LOGO SIZING

      const personal = item.kind === 'personal';

      const allowedRadius = Math.min(

        halfWidth * (personal ? 0.23 : 0.32),

        halfHeight * (personal ? 0.09 : 0.145)

      );

      const safeRadius = camera.isPerspectiveCamera
        ? allowedRadius * item.depth /
          (allowedRadius + item.depth)
        : allowedRadius;

      factor = safeRadius /
        (item.radius * (personal ? 1 : 1.12));

      if (!personal) {
        depths.push(item.depth);
      }
    }

    item.scale.copy(
      item.originalScale
    ).multiplyScalar(factor);

    const hover = item.kind === 'logo'
      ? 1 + object.userData.hoverAmount * 0.12
      : 1;

    object.scale.copy(item.scale).multiplyScalar(hover);

    positionPortraitItem(item);
  }

  if (depths.length) {

    portraitDepth = depths.reduce(
      (sum, depth) => sum + depth, 0
    ) / depths.length;

  }

  // KEEP WEBSITE LABEL ABOVE ORIGINAL NAME

  hoverLabel.style.bottom = '26%';
  hoverLabel.style.maxWidth = '90vw';
  hoverLabel.style.whiteSpace = 'nowrap';
  hoverLabel.style.fontSize = '12px';
}

// =====================================
// RESTORE ORIGINAL DESKTOP LAYOUT
// =====================================

function restoreDesktop() {

  for (const item of portraitItems.values()) {

    if (!item.snapshot) continue;

    const object = item.object;

    object.position.copy(item.snapshot.position);
    object.scale.copy(item.snapshot.scale);
    object.quaternion.copy(item.snapshot.quaternion);

    item.snapshot = null;
  }

  hoverLabel.style.bottom = '9%';
  hoverLabel.style.maxWidth = '';
  hoverLabel.style.whiteSpace = '';
  hoverLabel.style.fontSize = '15px';
}

// =====================================
// RESPONSIVE RESIZE
// =====================================

function resizeScene() {

  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);

  const aspect = width / height;

  const nextPortrait = aspect < 1;

  if (portraitMode && !nextPortrait) {
    restoreDesktop();
  }

  portraitMode = nextPortrait;

  if (camera.isPerspectiveCamera) {

    camera.aspect = aspect;

    if (originalFov !== null) {
      camera.fov = originalFov;
    }

  } else if (camera.isOrthographicCamera && originalOrtho) {

    Object.assign(camera, originalOrtho);

    if (portraitMode) {

      const centerX = (camera.left + camera.right) / 2;

      const halfWidth =
        (camera.top - camera.bottom) * aspect / 2;

      camera.left = centerX - halfWidth;
      camera.right = centerX + halfWidth;
    }
  }

  camera.updateProjectionMatrix();

  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);

  if (modelLoaded && portraitMode) {
    arrangePortrait();
  }

  const pixelRatio = Math.min(window.devicePixelRatio, 2);

  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height);

  composer.setPixelRatio(pixelRatio);
  composer.setSize(width, height);
}

window.addEventListener('resize', resizeScene);
