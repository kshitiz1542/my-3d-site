
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import './style.css';

// =====================================
// SETTINGS
// =====================================

const SETTINGS = {

  // COLLISION AND SELECTION
  hitboxSize: 1.10,
  collisionPadding: 1.02,
  collisionIterations: 12,

  // ANIMATION
  rotationResetSpeed: 3.5,
  hoverScale: 1.12,

  // LIGHTING
  ambientIntensity: 0.035,
  fillIntensity: 0.13,
  rimIntensity: 0.32,

  spotlightIntensity: 48,

  // ATMOSPHERE
  fogDensity: 0.018,
  beamOpacity: 0.022,

  // BLOOM
  bloomStrength: 0.5,
  bloomRadius: 0.4,
  bloomThreshold: 0.85,

  exposure: 0.9

};

// =====================================
// SCENE
// =====================================

const scene = new THREE.Scene();

scene.fog = new THREE.FogExp2(
  0x100c09,
  SETTINGS.fogDensity
);

// =====================================
// WARM MATTE BACKGROUND
// =====================================

const backgroundCanvas = document.createElement('canvas');

backgroundCanvas.width = 1024;
backgroundCanvas.height = 1024;

const ctx = backgroundCanvas.getContext('2d');

const gradient = ctx.createRadialGradient(
  420, 380, 0,
  512, 512, 760
);

gradient.addColorStop(0, '#40352b');
gradient.addColorStop(0.35, '#30271f');
gradient.addColorStop(0.7, '#1c1713');
gradient.addColorStop(1, '#0b0908');

ctx.fillStyle = gradient;

ctx.fillRect(
  0, 0,
  backgroundCanvas.width,
  backgroundCanvas.height
);

const backgroundTexture = new THREE.CanvasTexture(
  backgroundCanvas
);

backgroundTexture.colorSpace = THREE.SRGBColorSpace;

scene.background = backgroundTexture;

// =====================================
// CAMERA
// =====================================

let camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

camera.position.set(0, 0, 5);

// =====================================
// RENDERER
// =====================================

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false
});

renderer.setPixelRatio(
  Math.min(window.devicePixelRatio, 2)
);

renderer.setSize(
  window.innerWidth,
  window.innerHeight
);

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.toneMapping =
  THREE.ACESFilmicToneMapping;

renderer.toneMappingExposure =
  SETTINGS.exposure;

renderer.domElement.style.touchAction = 'none';

document.body.appendChild(renderer.domElement);

// =====================================
// POST PROCESSING
// =====================================

const composer = new EffectComposer(renderer);

composer.setPixelRatio(
  Math.min(window.devicePixelRatio, 2)
);

const renderPass = new RenderPass(scene, camera);

composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(

  new THREE.Vector2(
    window.innerWidth,
    window.innerHeight
  ),

  SETTINGS.bloomStrength,
  SETTINGS.bloomRadius,
  SETTINGS.bloomThreshold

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

// VERY SUBTLE WARM AMBIENT

const ambient = new THREE.AmbientLight(
  0xffdfba,
  SETTINGS.ambientIntensity
);

scene.add(ambient);

// SOFT FRONT FILL

const fillLight = new THREE.DirectionalLight(
  0xffdfc5,
  SETTINGS.fillIntensity
);

scene.add(fillLight);
scene.add(fillLight.target);

// WARM SILHOUETTE / RIM LIGHT

const rimLight = new THREE.DirectionalLight(
  0xffb476,
  SETTINGS.rimIntensity
);

scene.add(rimLight);
scene.add(rimLight.target);

// MAIN INTERACTIVE SPOTLIGHT

const spotlight = new THREE.SpotLight(

  0xfff5e8,
  SETTINGS.spotlightIntensity,
  70,
  Math.PI / 16,
  1,
  1

);

spotlight.position.set(0, 2, 18);

spotlight.target.position.set(0, 0, 0);

scene.add(spotlight);
scene.add(spotlight.target);

// =====================================
// VOLUMETRIC BEAM
// =====================================

const beamLength = 30;

const beamRadius =
  beamLength * Math.tan(Math.PI / 18);

const beamMaterial = new THREE.MeshBasicMaterial({

  color: 0xfff2df,
  transparent: true,

  opacity: SETTINGS.beamOpacity,

  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,

  depthWrite: false

});

const beam = new THREE.Mesh(

  new THREE.ConeGeometry(
    beamRadius,
    beamLength,
    64,
    1,
    true
  ),

  beamMaterial

);

beam.renderOrder = 1;

scene.add(beam);

const beamDirection = new THREE.Vector3();
const beamMidpoint = new THREE.Vector3();
const beamUp = new THREE.Vector3(0, 1, 0);

// =====================================
// LINKS
// =====================================

const links = {

  Link_Artstation:
    'https://zing3d.artstation.com/',

  Link_BlenderArtists:
    'https://blenderartists.org/u/zingxd/activity',

  Link_CGTrader:
    'https://www.cgtrader.com/designers/kshitiz1542',

  Link_Gumroad:
    'https://kshitizs.gumroad.com/',

  Link_Instagram:
    'https://www.instagram.com/nod3dstudio/',

  Link_Medium:
    'https://medium.com/@kshitiz1542'

};

const websiteNames = {

  Link_Artstation: 'ArtStation',
  Link_BlenderArtists: 'Blender Artists',
  Link_CGTrader: 'CGTrader',
  Link_Gumroad: 'Gumroad',
  Link_Instagram: 'Instagram',
  Link_Medium: 'Medium'

};

// =====================================
// GLOBAL VARIABLES
// =====================================

const interactiveObjects = [];

const portraitItems = new Map();

let floatingText = null;
let personalLogo = null;

let portraitMode = false;
let modelLoaded = false;

let originalFov = null;
let originalOrtho = null;

let portraitDepth = 8;

let hoveredObject = null;
let pressedObject = null;

let pressedPosition = new THREE.Vector2();
let pressedType = '';

const mouse = new THREE.Vector2();

const raycaster = new THREE.Raycaster();

const lightPlane = new THREE.Plane();

const cameraDirection = new THREE.Vector3();
const cameraPosition = new THREE.Vector3();
const lightTarget = new THREE.Vector3();

const clock = new THREE.Clock();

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
// GEOMETRY BOUNDING BOX
// =====================================

function localGeometryBounds(object) {

  object.updateWorldMatrix(true, true);

  const inverse =
    object.matrixWorld.clone().invert();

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

      child.geometry.boundingBox
        .clone()
        .applyMatrix4(transform)

    );

  });

  return bounds;
}

// =====================================
// REGISTER OBJECT
// =====================================

function registerPortraitItem(object, kind, slot) {

  const bounds = localGeometryBounds(object);

  if (bounds.isEmpty()) return false;

  const center = bounds.getCenter(
    new THREE.Vector3()
  );

  const halfSize = bounds.getSize(
    new THREE.Vector3()
  ).multiplyScalar(0.5);

  const worldCenter = object.localToWorld(
    center.clone()
  );

  const cameraCenter = worldCenter.clone()
    .applyMatrix4(camera.matrixWorldInverse);

  const parentScale = object.parent
    ? object.parent.matrixWorld.getMaxScaleOnAxis()
    : 1;

  const radius = halfSize.clone().multiply(

    new THREE.Vector3(

      Math.abs(object.scale.x),
      Math.abs(object.scale.y),
      Math.abs(object.scale.z)

    )

  ).length() * parentScale;

  const cameraMatrix =
    camera.matrixWorldInverse.clone()
      .multiply(object.matrixWorld);

  const cameraBounds = bounds.clone()
    .applyMatrix4(cameraMatrix);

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
    halfSize,
    referenceCenter: worldCenter.clone(),

    radius: Math.max(radius, 0.00001),

    cameraSize,

    depth,
    depthOffset: 0,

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
// WORLD BOUNDING SPHERE
// =====================================

function getObjectSphere(item) {

  const object = item.object;

  object.updateWorldMatrix(true, false);

  const center = object.localToWorld(
    item.center.clone()
  );

  const parentScale = object.parent

    ? object.parent.matrixWorld.getMaxScaleOnAxis()

    : 1;

  const radius = item.halfSize.clone().multiply(

    new THREE.Vector3(

      Math.abs(object.scale.x),
      Math.abs(object.scale.y),
      Math.abs(object.scale.z)

    )

  ).length() * parentScale;

  return new THREE.Sphere(

    center,
    Math.max(radius, 0.00001)

  );
}

// =====================================
// PLACE OBJECT BY ITS GEOMETRY CENTER
// =====================================

function setWorldCenter(item, worldCenter) {

  const object = item.object;

  const localCenter = object.parent

    ? object.parent.worldToLocal(
        worldCenter.clone()
      )

    : worldCenter.clone();

  const pivotOffset = item.center.clone()

    .multiply(object.scale)

    .applyQuaternion(object.quaternion);

  object.position.copy(
    localCenter.sub(pivotOffset)
  );
}

// =====================================
// INVISIBLE SPHERICAL HITBOXES
// =====================================

function findHoveredObject() {

  raycaster.setFromCamera(mouse, camera);

  let closestObject = null;
  let closestDistance = Infinity;

  for (const object of interactiveObjects) {

    const item = portraitItems.get(object);

    if (!item) continue;

    const sphere = getObjectSphere(item);

    sphere.radius *= SETTINGS.hitboxSize;

    const hitPoint = raycaster.ray.intersectSphere(

      sphere,
      new THREE.Vector3()

    );

    if (!hitPoint) continue;

    const distance = raycaster.ray.origin.distanceTo(
      hitPoint
    );

    if (distance < closestDistance) {

      closestDistance = distance;
      closestObject = object;

    }
  }

  return closestObject;
}

// =====================================
// WARM LIGHT PLACEMENT
// =====================================

function updateAtmosphericLights() {

  const quaternion = camera.getWorldQuaternion(
    new THREE.Quaternion()
  );

  const direction = camera.getWorldDirection(
    new THREE.Vector3()
  );

  const center = camera.getWorldPosition(
    new THREE.Vector3()
  ).addScaledVector(

    direction,
    portraitMode ? portraitDepth : 8

  );

  // FRONT FILL FROM UPPER RIGHT

  fillLight.position.copy(

    center.clone().add(

      new THREE.Vector3(4, 3, 7)
        .applyQuaternion(quaternion)

    )

  );

  fillLight.target.position.copy(center);

  // RIM LIGHT FROM BEHIND THE LOGOS

  rimLight.position.copy(

    center.clone().add(

      new THREE.Vector3(-5, 4, -6)
        .applyQuaternion(quaternion)

    )

  );

  rimLight.target.position.copy(center);
}

// =====================================
// LOAD BLENDER MODEL
// =====================================

const loader = new GLTFLoader();

loader.load(

  import.meta.env.BASE_URL + 'model.glb',

  (gltf) => {

    const model = gltf.scene;

    const backgroundCube =
      model.getObjectByName('Cube');

    if (backgroundCube) {

      backgroundCube.parent.remove(
        backgroundCube
      );

    }

    model.position.y -= 1;

    scene.add(model);

    if (gltf.cameras.length > 0) {

      camera = gltf.cameras[0];

      camera.position.y += 10;

      if (camera.isPerspectiveCamera) {

        camera.aspect =
          window.innerWidth / window.innerHeight;

      }

      camera.updateProjectionMatrix();

      renderPass.camera = camera;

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

    // PREPARE INTERACTIVE LOGOS

    for (const name of Object.keys(links)) {

      const object = model.getObjectByName(name);

      if (!object) {

        console.warn(name + ' not found!');

        continue;

      }

      const data = object.userData;

      data.baseScale = object.scale.clone();

      data.basePosition = object.position.clone();

      // QUATERNION INSTEAD OF EULER ROTATION

      data.baseQuaternion =
        object.quaternion.clone();

      data.targetPosition =
        object.position.clone();

      data.hoverAmount = 0;

      data.phase = Math.random() * Math.PI * 2;

      data.rotationSpeed = new THREE.Vector3(

        (Math.random() - 0.5) * 1.0,
        (Math.random() - 0.5) * 1.4,
        (Math.random() - 0.5) * 1.0

      );

      data.moveSpeed = 0.2 + Math.random() * 0.4;

      data.nextMoveTime = 0;

      data.pauseUntil = 0;

      data.nextPauseTime =
        5 + Math.random() * 10;

      interactiveObjects.push(object);

    }

    // ORIGINAL 3D TEXT

    floatingText = model.getObjectByName('Text');

    if (floatingText) {

      floatingText.userData.basePosition =
        floatingText.position.clone();

      floatingText.userData.baseRotation =
        floatingText.rotation.clone();

      floatingText.userData.phase =
        Math.random() * Math.PI * 2;

    }

    // MOBILE POSITIONS

    const slots = [

      [-0.47, 0.65],
      [ 0.47, 0.63],

      [-0.47, 0.22],
      [ 0.47, 0.20],

      [-0.47, -0.21],
      [ 0.47, -0.23]

    ];

    interactiveObjects.forEach(

      (object, index) => {

        registerPortraitItem(
          object,
          'logo',
          slots[index]
        );

      }

    );

    if (floatingText) {

      registerPortraitItem(
        floatingText,
        'text',
        [0, -0.72]
      );

    }

    // PERSONAL LOGO

    const personal =
      model.getObjectByName('Cursor_Logo');

    if (

      personal &&

      !interactiveObjects.some(object =>

        object === personal ||

        object.getObjectById(personal.id) ||

        personal.getObjectById(object.id)

      ) &&

      personal !== floatingText

    ) {

      if (registerPortraitItem(

        personal,
        'personal',
        [0, 0.86]

      )) {

        personalLogo = personal;

        interactiveObjects.forEach(

          (object, index) => {

            const item = portraitItems.get(object);

            if (item) {

              item.slot.y = [

                0.49, 0.49,
                0.10, 0.10,
                -0.29, -0.29

              ][index];

            }

          }

        );

      }

    }

    modelLoaded = true;

    resizeScene();

    console.log('Blender scene loaded!');

  },

  undefined,

  error => {

    console.error('Model loading failed:', error);

  }

);

// =====================================
// MOUSE AND TOUCH INTERACTION
// =====================================

function updatePointer(event) {

  const rect =
    renderer.domElement.getBoundingClientRect();

  mouse.x =

    ((event.clientX - rect.left) / rect.width)
    * 2 - 1;

  mouse.y =

    -((event.clientY - rect.top) / rect.height)
    * 2 + 1;

}

window.addEventListener(
  'pointermove',
  updatePointer
);

renderer.domElement.addEventListener(

  'pointerdown',

  event => {

    updatePointer(event);

    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);

    pressedObject = findHoveredObject();

    pressedType = event.pointerType;

    pressedPosition.set(
      event.clientX,
      event.clientY
    );

  }

);

renderer.domElement.addEventListener(

  'pointercancel',

  () => {

    pressedObject = null;

  }

);

// =====================================
// CLICKABLE LINKS
// =====================================

renderer.domElement.addEventListener(

  'click',

  event => {

    updatePointer(event);

    const distance = pressedPosition.distanceTo(

      new THREE.Vector2(
        event.clientX,
        event.clientY
      )

    );

    // DIRECT TOUCH SELECTION

    const selected =

      pressedType === 'touch' && distance < 15

        ? pressedObject || findHoveredObject()

        : findHoveredObject();

    pressedObject = null;

    if (!selected) return;

    const url = links[selected.name];

    if (url) {

      window.open(
        url,
        '_blank',
        'noopener,noreferrer'
      );

    }

  }

);

// =====================================
// SPOTLIGHT ANIMATION
// =====================================

function updateLightTarget(time) {

  camera.getWorldDirection(cameraDirection);

  camera.getWorldPosition(cameraPosition);

  lightPlane.setFromNormalAndCoplanarPoint(

    cameraDirection,

    cameraPosition.clone().addScaledVector(

      cameraDirection,

      portraitMode ? portraitDepth : 8

    )

  );

  raycaster.setFromCamera(mouse, camera);

  const hitPoint = raycaster.ray.intersectPlane(

    lightPlane,
    lightTarget

  );

  if (hoveredObject) {

    // AIM AT THE CENTER OF THE SELECTED LOGO,
    // EVEN IF THE CURSOR IS OVER A HOLLOW AREA.

    const item = portraitItems.get(
      hoveredObject
    );

    if (item) {

      spotlight.target.position.lerp(

        getObjectSphere(item).center,

        0.12

      );

    }

  } else if (hitPoint) {

    spotlight.target.position.lerp(

      hitPoint,
      0.12

    );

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

  const pulse =

    Math.sin(time * 0.8) * 0.5 + 0.5;

  const widthPulse =

    1 + Math.sin(time * 0.55) * 0.045;

  beam.scale.set(

    widthPulse,

    distance / beamLength,

    widthPulse

  );

  beamMaterial.opacity =

    SETTINGS.beamOpacity * (0.75 + pulse * 0.5);

  spotlight.intensity =

    SETTINGS.spotlightIntensity * (0.95 + pulse * 0.1);

}

// =====================================
// RANDOM DESKTOP MOVEMENT
// =====================================

function chooseRandomDestination(object, time) {

  const data = object.userData;

  const base = data.basePosition;

  let x = base.x + (Math.random() - 0.5) * 2.8;

  let y = base.y + (Math.random() - 0.5) * 1.8;

  let z = base.z + (Math.random() - 0.5) * 1.0;

  if (

    Math.random() < 0.4 &&

    interactiveObjects.length > 1

  ) {

    const others = interactiveObjects.filter(

      other => other !== object

    );

    const friend = others[

      Math.floor(Math.random() * others.length)

    ];

    const friendPosition =

      friend.userData.basePosition;

    x = THREE.MathUtils.lerp(

      x, friendPosition.x, 0.3

    );

    y = THREE.MathUtils.lerp(

      y, friendPosition.y, 0.3

    );

    z = THREE.MathUtils.lerp(

      z, friendPosition.z, 0.2

    );

  }

  data.targetPosition.set(x, y, z);

  data.moveSpeed = 0.2 + Math.random() * 0.4;

  data.nextMoveTime =

    time + 3 + Math.random() * 6;

}

// =====================================
// COLLISION SYSTEM
// =====================================

function resolveCollisions() {

  const bodies = [];

  for (const item of portraitItems.values()) {

    if (

      item.kind !== 'logo' &&

      item.kind !== 'personal'

    ) continue;

    const sphere = getObjectSphere(item);

    bodies.push({

      item,

      center: sphere.center,

      initialCenter: sphere.center.clone(),

      radius: sphere.radius *
        SETTINGS.collisionPadding,

      fixed: item.kind === 'personal' ||

        item.object === hoveredObject

    });

  }

  // TEXT ACTS AS A STATIONARY OBSTACLE

  const textBox = floatingText

    ? new THREE.Box3().setFromObject(floatingText)

    : null;

  // MULTIPLE POSITION-BASED SOLVER PASSES

  for (

    let iteration = 0;

    iteration < SETTINGS.collisionIterations;

    iteration++

  ) {

    // SPHERE TO SPHERE COLLISION

    for (let i = 0; i < bodies.length; i++) {

      for (let j = i + 1; j < bodies.length; j++) {

        const a = bodies[i];

        const b = bodies[j];

        const direction = new THREE.Vector3()

          .subVectors(b.center, a.center);

        let distance = direction.length();

        const minimumDistance =

          a.radius + b.radius;

        if (distance >= minimumDistance) continue;

        if (distance < 0.000001) {

          direction.set(1, 0, 0);

          distance = 0;

        } else {

          direction.divideScalar(distance);

        }

        const penetration =

          minimumDistance - distance;

        let weightA = a.fixed ? 0 : 1;

        let weightB = b.fixed ? 0 : 1;

        // KEEP PERSONAL LOGO FIXED IF POSSIBLE

        if (weightA + weightB === 0) {

          if (a.item.kind === 'personal') {

            weightB = 1;

          } else {

            weightA = 1;

          }

        }

        const totalWeight = weightA + weightB;

        a.center.addScaledVector(

          direction,

          -penetration * weightA / totalWeight

        );

        b.center.addScaledVector(

          direction,

          penetration * weightB / totalWeight

        );

      }

    }

    // SPHERE TO TEXT COLLISION

    if (textBox && !textBox.isEmpty()) {

      for (const body of bodies) {

        if (body.item.kind !== 'logo') continue;

        const closestPoint = textBox.clampPoint(

          body.center,

          new THREE.Vector3()

        );

        const direction = body.center.clone()

          .sub(closestPoint);

        const distance = direction.length();

        if (distance >= body.radius) continue;

        if (distance > 0.000001) {

          direction.divideScalar(distance);

          body.center.addScaledVector(

            direction,

            body.radius - distance

          );

        } else {

          // CENTER IS INSIDE THE TEXT BOUNDS:
          // MOVE THROUGH THE CLOSEST FACE.

          const faces = [

            {
              distance: body.center.x - textBox.min.x,
              direction: new THREE.Vector3(-1, 0, 0)
            },

            {
              distance: textBox.max.x - body.center.x,
              direction: new THREE.Vector3(1, 0, 0)
            },

            {
              distance: body.center.y - textBox.min.y,
              direction: new THREE.Vector3(0, -1, 0)
            },

            {
              distance: textBox.max.y - body.center.y,
              direction: new THREE.Vector3(0, 1, 0)
            },

            {
              distance: body.center.z - textBox.min.z,
              direction: new THREE.Vector3(0, 0, -1)
            },

            {
              distance: textBox.max.z - body.center.z,
              direction: new THREE.Vector3(0, 0, 1)
            }

          ];

          faces.sort((a, b) => a.distance - b.distance);

          body.center.addScaledVector(

            faces[0].direction,

            faces[0].distance + body.radius

          );

        }

      }

    }

  }

  // APPLY COLLISION CORRECTIONS

  for (const body of bodies) {

    if (

      body.center.distanceToSquared(

        body.initialCenter

      ) < 0.0000000001

    ) continue;

    setWorldCenter(

      body.item,
      body.center

    );

    // KEEP CORRECTIONS WHEN IN PORTRAIT MODE

    if (portraitMode) {

      const screenPoint = body.center.clone()

        .project(camera);

      body.item.offset.set(

        screenPoint.x - body.item.slot.x,

        screenPoint.y - body.item.slot.y

      );

      const cameraPoint = body.center.clone()

        .applyMatrix4(camera.matrixWorldInverse);

      body.item.depthOffset =

        -cameraPoint.z - body.item.depth;

    }

  }

}

// =====================================
// PORTRAIT SCREEN COORDINATES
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

// =====================================
// PRESERVE ORIGINAL DESKTOP MOVEMENT
// =====================================

function getPortraitMotion(item, localPosition) {

  const object = item.object;

  const base = object.userData.basePosition;

  let displacement;

  if (object.parent) {

    displacement = object.parent.localToWorld(
      localPosition.clone()
    ).sub(

      object.parent.localToWorld(
        base.clone()
      )

    );

  } else {

    displacement = localPosition.clone().sub(base);

  }

  const original = item.referenceCenter.clone();

  const moved = original.clone().add(displacement);

  const originalScreen = original.clone().project(camera);

  const movedScreen = moved.clone().project(camera);

  const originalDepth = original.clone()
    .applyMatrix4(camera.matrixWorldInverse).z;

  const movedDepth = moved.clone()
    .applyMatrix4(camera.matrixWorldInverse).z;

  return {

    offset: new THREE.Vector2(

      (movedScreen.x - originalScreen.x)
        * item.groupScale,

      (movedScreen.y - originalScreen.y)
        * item.groupScale

    ),

    depth: (originalDepth - movedDepth)
      * item.groupScale

  };

}

// =====================================
// POSITION PORTRAIT OBJECT
// =====================================

function positionPortraitItem(item) {

  // PRESERVE THE ORIGINAL TEXT MOVEMENT

  if (item.kind === 'text' && item.groupScale) {

    const data = item.object.userData;

    const time = clock.elapsedTime;

    const position = data.basePosition.clone();

    position.x +=

      Math.sin(time * 0.35 + data.phase) * 0.045;

    position.y +=

      Math.sin(time * 0.65 + data.phase) * 0.12;

    const motion = getPortraitMotion(item, position);

    item.offset.copy(motion.offset);

    item.depthOffset = motion.depth;

  }

  const worldCenter = worldAtScreen(

    item.slot.x + item.offset.x,

    item.slot.y + item.offset.y,

    Math.max(

      camera.near * 2,

      item.depth + item.depthOffset

    )

  );

  setWorldCenter(item, worldCenter);

}

// =====================================
// IDENTICAL DESKTOP ANIMATION IN PORTRAIT
// =====================================

function animatePortraitDrift(
  item,
  isHovered,
  delta,
  time
) {

  if (isHovered) return;

  const object = item.object;

  const data = object.userData;

  if (!item.motionPosition) {

    item.motionPosition = data.basePosition.clone();

  }

  // ORIGINAL RANDOM RESTING PERIOD

  if (

    time > data.nextPauseTime &&

    time > data.pauseUntil

  ) {

    data.pauseUntil =

      time + 0.5 + Math.random() * 2;

    data.nextPauseTime =

      time + 6 + Math.random() * 10;

  }

  // ORIGINAL RANDOM MOVEMENT

  if (time > data.pauseUntil) {

    if (time > data.nextMoveTime) {

      chooseRandomDestination(object, time);

    }

    item.motionPosition.lerp(

      data.targetPosition,

      1 - Math.exp(-data.moveSpeed * delta)

    );

    item.motionPosition.y +=

      Math.sin(time * 0.7 + data.phase)

      * delta * 0.1;

  }

  const motion = getPortraitMotion(

    item,
    item.motionPosition

  );

  // PRESERVE COLLISION CORRECTIONS WHILE MOVING

  if (!item.previousMotionOffset) {

    item.previousMotionOffset = new THREE.Vector2();

  }

  item.offset.add(

    motion.offset.clone().sub(

      item.previousMotionOffset

    )

  );

  item.offset.lerp(

    motion.offset,

    1 - Math.exp(-delta * 0.8)

  );

  item.previousMotionOffset.copy(motion.offset);

  item.depthOffset +=

    motion.depth - (item.previousMotionDepth || 0);

  item.depthOffset = THREE.MathUtils.lerp(

    item.depthOffset,

    motion.depth,

    1 - Math.exp(-delta * 0.8)

  );

  item.previousMotionDepth = motion.depth;

}

// =====================================
// MEASURE ORIGINAL GROUP COMPOSITION
// =====================================

function getGroupBounds(items, aspect) {

  let minX = Infinity;
  let maxX = -Infinity;

  let minY = Infinity;
  let maxY = -Infinity;

  const projectionScale =

    Math.abs(camera.projectionMatrix.elements[5]);

  for (const item of items) {

    const screen = item.referenceCenter.clone()

      .project(camera);

    const x = screen.x * aspect;

    const y = screen.y;

    let radiusX;
    let radiusY;

    if (item.kind === 'text') {

      const perspectiveFactor =

        camera.isPerspectiveCamera

          ? projectionScale / item.depth

          : projectionScale;

      radiusX =

        item.cameraSize.x * 0.55 * perspectiveFactor;

      radiusY =

        item.cameraSize.y * 0.55 * perspectiveFactor;

    } else {

      const radius = item.radius *

        (item.kind === 'logo' ? SETTINGS.hoverScale : 1);

      const depth = Math.max(

        item.depth - radius,

        item.depth * 0.35

      );

      const projectedRadius =

        camera.isPerspectiveCamera

          ? projectionScale * radius / depth

          : projectionScale * radius;

      radiusX = projectedRadius;
      radiusY = projectedRadius;

    }

    item.referenceX = x;
    item.referenceY = y;

    minX = Math.min(minX, x - radiusX);
    maxX = Math.max(maxX, x + radiusX);

    minY = Math.min(minY, y - radiusY);
    maxY = Math.max(maxY, y + radiusY);

  }

  return {

    centerX: (minX + maxX) / 2,

    centerY: (minY + maxY) / 2,

    width: Math.max(maxX - minX, 0.0001),

    height: Math.max(maxY - minY, 0.0001)

  };

}

// =====================================
// REARRANGE DESKTOP INTO TWO GROUPS
// =====================================

function arrangePortrait() {

  const aspect =

    window.innerWidth / window.innerHeight;

  // RIGHT SIDE OF DESKTOP: ALL LOGOS

  const logoItems = [...portraitItems.values()]

    .filter(item =>

      item.kind === 'logo' ||

      item.kind === 'personal'

    );

  // LEFT SIDE OF DESKTOP: ORIGINAL TEXT

  const textItems = [...portraitItems.values()]

    .filter(item => item.kind === 'text');

  const groups = [];

  if (logoItems.length) {

    groups.push({

      items: logoItems,

      bounds: getGroupBounds(logoItems, aspect),

      centerY: 0.28,

      availableWidth: aspect * 1.84,

      availableHeight: 1.20

    });

  }

  if (textItems.length) {

    groups.push({

      items: textItems,

      bounds: getGroupBounds(textItems, aspect),

      centerY: -0.72,

      availableWidth: aspect * 1.84,

      availableHeight: 0.40

    });

  }

  if (!groups.length) return;

  // SHARED SCALE PRESERVES THE ORIGINAL
  // RELATIVE SIZE OF EVERYTHING

  let groupScale = Infinity;

  for (const group of groups) {

    groupScale = Math.min(

      groupScale,

      group.availableWidth / group.bounds.width,

      group.availableHeight / group.bounds.height

    );

  }

  const depths = [];

  for (const group of groups) {

    for (const item of group.items) {

      const object = item.object;

      // STORE ORIGINAL DESKTOP TRANSFORMS

      if (!item.snapshot) {

        item.snapshot = {

          position: object.position.clone(),

          scale: object.scale.clone(),

          quaternion: object.quaternion.clone()

        };

        if (item.kind === 'logo') {

          item.motionPosition = object.position.clone();

        }

      }

      item.groupScale = groupScale;

      // SHIFT ENTIRE GROUP WITHOUT REARRANGING
      // INDIVIDUAL LOGOS

      item.slot.set(

        (item.referenceX - group.bounds.centerX)

          * groupScale / aspect,

        group.centerY +

          (item.referenceY - group.bounds.centerY)

          * groupScale

      );

      item.scale.copy(item.originalScale)

        .multiplyScalar(groupScale);

      const hover = item.kind === 'logo'

        ? 1 + object.userData.hoverAmount *

          (SETTINGS.hoverScale - 1)

        : 1;

      object.scale.copy(item.scale)

        .multiplyScalar(hover);

      item.offset.set(0, 0);

      item.depthOffset = 0;

      // CONTINUE THE ORIGINAL ANIMATION

      if (

        item.kind === 'logo' &&

        item.motionPosition

      ) {

        const motion = getPortraitMotion(

          item,

          item.motionPosition

        );

        item.offset.copy(motion.offset);

        item.depthOffset = motion.depth;

        item.previousMotionOffset =

          motion.offset.clone();

        item.previousMotionDepth = motion.depth;

      }

      positionPortraitItem(item);

      if (item.kind === 'logo') {

        depths.push(item.depth);

      }

    }

  }

  if (depths.length) {

    portraitDepth = depths.reduce(

      (sum, depth) => sum + depth,

      0

    ) / depths.length;

  }

  hoverLabel.style.bottom = '26%';

  hoverLabel.style.maxWidth = '90vw';

  hoverLabel.style.whiteSpace = 'nowrap';

  hoverLabel.style.fontSize = '12px';

}

// =====================================
// RESTORE DESKTOP
// =====================================

function restoreDesktop() {

  for (const item of portraitItems.values()) {

    if (!item.snapshot) continue;

    const object = item.object;

    object.position.copy(

      item.snapshot.position

    );

    object.scale.copy(

      item.snapshot.scale

    );

    object.quaternion.copy(

      item.snapshot.quaternion

    );

    item.snapshot = null;

    item.depthOffset = 0;

  }

  hoverLabel.style.bottom = '9%';

  hoverLabel.style.maxWidth = '';

  hoverLabel.style.whiteSpace = '';

  hoverLabel.style.fontSize = '15px';

}

// =====================================
// ANIMATION
// =====================================

function animate() {

  requestAnimationFrame(animate);

  const delta = Math.min(

    clock.getDelta(),

    0.05

  );

  const time = clock.elapsedTime;

  scene.updateMatrixWorld(true);

  camera.updateMatrixWorld(true);

  // SPHERICAL HOVER DETECTION

  hoveredObject = findHoveredObject();

  renderer.domElement.style.cursor =

    hoveredObject ? 'pointer' : 'default';

  if (hoveredObject) {

    hoverLabel.textContent =

      websiteNames[hoveredObject.name] ||

      hoveredObject.name;

    hoverLabel.style.opacity = '1';

  } else {

    hoverLabel.style.opacity = '0';

  }

  // PLATFORM ANIMATION

  for (const object of interactiveObjects) {

    const data = object.userData;

    const item = portraitItems.get(object);

    const isHovered = object === hoveredObject;

    const portrait = portraitMode && item;

    // PRESERVE GEOMETRY CENTER ON HOVER

    const hoverCenter = isHovered && item

      ? getObjectSphere(item).center.clone()

      : null;

    // FLOATING MOVEMENT

    if (portrait) {

      animatePortraitDrift(

        item,
        isHovered,
        delta,
        time

      );

    } else if (!isHovered) {

      if (

        time > data.nextPauseTime &&

        time > data.pauseUntil

      ) {

        data.pauseUntil =

          time + 0.5 + Math.random() * 2;

        data.nextPauseTime =

          time + 6 + Math.random() * 10;

      }

      if (time > data.pauseUntil) {

        if (time > data.nextMoveTime) {

          chooseRandomDestination(object, time);

        }

        object.position.lerp(

          data.targetPosition,

          1 - Math.exp(-data.moveSpeed * delta)

        );

        object.position.y +=

          Math.sin(time * 0.7 + data.phase)

          * delta * 0.1;

      }

    }

    // =================================
    // IMPROVED QUATERNION ROTATION
    // =================================

    if (isHovered) {

      // ALWAYS RETURN BY THE SHORTEST PATH

      object.quaternion.slerp(

        data.baseQuaternion,

        1 - Math.exp(

          -SETTINGS.rotationResetSpeed * delta

        )

      );

    } else {

      // FREE ROTATION WITHOUT INFINITE ANGLES

      const rotation = new THREE.Quaternion()

        .setFromEuler(

          new THREE.Euler(

            data.rotationSpeed.x * delta,

            data.rotationSpeed.y * delta,

            data.rotationSpeed.z * delta

          )

        );

      object.quaternion.multiply(rotation);

      object.quaternion.normalize();

    }

    // SCALE

    data.hoverAmount = THREE.MathUtils.lerp(

      data.hoverAmount,

      isHovered ? 1 : 0,

      1 - Math.exp(-8 * delta)

    );

    const hoverScale =

      1 + data.hoverAmount *

      (SETTINGS.hoverScale - 1);

    const scale = portrait

      ? item.scale

      : data.baseScale;

    object.scale.copy(scale)

      .multiplyScalar(hoverScale);

    if (portrait) {

      positionPortraitItem(item);

    } else if (hoverCenter && item) {

      setWorldCenter(item, hoverCenter);

    }

  }

  // ORIGINAL FLOATING TEXT

  if (floatingText) {

    const data = floatingText.userData;

    floatingText.position.y =

      data.basePosition.y +

      Math.sin(time * 0.65 + data.phase) * 0.12;

    floatingText.position.x =

      data.basePosition.x +

      Math.sin(time * 0.35 + data.phase) * 0.045;

    floatingText.rotation.x =

      data.baseRotation.x +

      Math.sin(time * 0.4) * 0.025;

    floatingText.rotation.y =

      data.baseRotation.y +

      Math.sin(time * 0.3) * 0.045;

    floatingText.rotation.z =

      data.baseRotation.z +

      Math.sin(time * 0.5) * 0.015;

    const item = portraitItems.get(floatingText);

    if (portraitMode && item) {

      item.offset.set(

        Math.sin(time * 0.35 + data.phase) * 0.025,

        Math.sin(time * 0.65 + data.phase) * 0.012

      );

      positionPortraitItem(item);

    }

  }

  // UPDATE PHYSICS

  scene.updateMatrixWorld(true);

  if (modelLoaded) {

    resolveCollisions();

  }

  // UPDATE SPOTLIGHT AFTER COLLISIONS

  scene.updateMatrixWorld(true);

  updateLightTarget(time);

  updateHoverPresentation(delta);
  composer.render();

}

// =====================================
// RESIZE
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

  } else if (

    camera.isOrthographicCamera && originalOrtho

  ) {

    Object.assign(camera, originalOrtho);

    if (portraitMode) {

      const centerX =

        (camera.left + camera.right) / 2;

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

  updateAtmosphericLights();

  const pixelRatio = Math.min(

    window.devicePixelRatio,

    2

  );

  renderer.setPixelRatio(pixelRatio);

  renderer.setSize(width, height);

  composer.setPixelRatio(pixelRatio);

  composer.setSize(width, height);

}

window.addEventListener('resize', resizeScene);


// =====================================
// HOVER EFFECT SETTINGS
// =====================================

const HOVER_EFFECT = {

  glowColor: 0xffe1b8,

  haloBrightness: 0.18,

  haloSize: 3.2,

  materialGlow: 0.08,

  fadeSpeed: 7,

  labelDistance: 16

};

// =====================================
// SOFT GLOW TEXTURE
// =====================================

const glowCanvas = document.createElement('canvas');

glowCanvas.width = 256;
glowCanvas.height = 256;

const glowContext = glowCanvas.getContext('2d');

const glowGradient = glowContext.createRadialGradient(

  128, 128, 0,

  128, 128, 128

);

glowGradient.addColorStop(0, 'rgba(255,255,255,0.8)');

glowGradient.addColorStop(0.25, 'rgba(255,255,255,0.45)');

glowGradient.addColorStop(0.55, 'rgba(255,255,255,0.12)');

glowGradient.addColorStop(1, 'rgba(255,255,255,0)');

glowContext.fillStyle = glowGradient;

glowContext.fillRect(0, 0, 256, 256);

const glowTexture = new THREE.CanvasTexture(glowCanvas);

glowTexture.colorSpace = THREE.SRGBColorSpace;

const glowStates = new Map();

const glowColor = new THREE.Color(

  HOVER_EFFECT.glowColor

);

// =====================================
// CREATE INDIVIDUAL LOGO GLOW
// =====================================

function createLogoGlow(object) {

  const material = new THREE.SpriteMaterial({

    map: glowTexture,

    color: HOVER_EFFECT.glowColor,

    transparent: true,

    opacity: 0,

    blending: THREE.AdditiveBlending,

    depthWrite: false,

    depthTest: false,

    toneMapped: false

  });

  const sprite = new THREE.Sprite(material);

  sprite.visible = false;

  sprite.renderOrder = 5;

  scene.add(sprite);

  const materials = [];

  // CLONE MATERIALS TO PREVENT OTHER LOGOS
  // FROM GLOWING SIMULTANEOUSLY

  object.traverse(child => {

    if (!child.isMesh || !child.material) return;

    function prepareMaterial(original) {

      if (!original.emissive) return original;

      const cloned = original.clone();

      materials.push({

        material: cloned,

        originalEmissive: cloned.emissive.clone(),

        originalIntensity: cloned.emissiveIntensity ?? 1

      });

      return cloned;

    }

    if (Array.isArray(child.material)) {

      child.material = child.material.map(

        prepareMaterial

      );

    } else {

      child.material = prepareMaterial(child.material);

    }

  });

  const state = {

    sprite,

    materials,

    amount: 0

  };

  glowStates.set(object, state);

  return state;

}

// =====================================
// ANIMATE THE GLOW
// =====================================

function updateLogoGlow(delta) {

  for (const object of interactiveObjects) {

    const isHovered = object === hoveredObject;

    let state = glowStates.get(object);

    if (!state && !isHovered) continue;

    if (!state) {

      state = createLogoGlow(object);

    }

    state.amount = THREE.MathUtils.lerp(

      state.amount,

      isHovered ? 1 : 0,

      1 - Math.exp(-HOVER_EFFECT.fadeSpeed * delta)

    );

    const item = portraitItems.get(object);

    if (!item) continue;

    const sphere = getObjectSphere(item);

    // SOFT HALO AROUND THE MODEL

    state.sprite.position.copy(sphere.center);

    const size =

      sphere.radius * HOVER_EFFECT.haloSize;

    state.sprite.scale.set(size, size, 1);

    state.sprite.material.opacity =

      state.amount * HOVER_EFFECT.haloBrightness;

    state.sprite.visible = state.amount > 0.001;

    // SUBTLE MATERIAL EMISSION

    for (const entry of state.materials) {

      if (state.amount < 0.001) {

        entry.material.emissive.copy(

          entry.originalEmissive

        );

        entry.material.emissiveIntensity =

          entry.originalIntensity;

      } else {

        entry.material.emissive.copy(

          entry.originalEmissive

        ).multiplyScalar(

          entry.originalIntensity

        ).add(

          glowColor.clone().multiplyScalar(

            state.amount * HOVER_EFFECT.materialGlow

          )

        );

        entry.material.emissiveIntensity = 1;

      }

    }

  }

}

// =====================================
// IMPROVED LABEL STYLING
// =====================================

hoverLabel.style.padding = '8px 13px';

hoverLabel.style.letterSpacing = '2px';

hoverLabel.style.background = 'rgba(15, 11, 8, 0.78)';

hoverLabel.style.border =

  '1px solid rgba(255, 225, 184, 0.20)';

hoverLabel.style.borderRadius = '4px';

hoverLabel.style.textShadow =

  '0 0 12px rgba(255, 225, 184, 0.25)';

hoverLabel.style.boxSizing = 'border-box';

hoverLabel.style.whiteSpace = 'nowrap';

// =====================================
// PROJECT LOGO SPHERE ONTO SCREEN
// =====================================

function getScreenSphere(item) {

  const sphere = getObjectSphere(item);

  const projected = sphere.center.clone().project(camera);

  const cameraPoint = sphere.center.clone()

    .applyMatrix4(camera.matrixWorldInverse);

  const depth = -cameraPoint.z;

  if (depth <= camera.near) return null;

  const width = window.innerWidth;

  const height = window.innerHeight;

  const divisor = camera.isPerspectiveCamera

    ? Math.max(depth - sphere.radius, depth * 0.35)

    : 1;

  const rx = Math.abs(

    camera.projectionMatrix.elements[0]

  ) * sphere.radius / divisor * width / 2;

  const ry = Math.abs(

    camera.projectionMatrix.elements[5]

  ) * sphere.radius / divisor * height / 2;

  const x = (projected.x + 1) * width / 2;

  const y = (1 - projected.y) * height / 2;

  return {

    x,
    y,

    rx,
    ry,

    left: x - rx,

    right: x + rx,

    top: y - ry,

    bottom: y + ry

  };

}

// =====================================
// PROJECT THE 3D INTRODUCTION TEXT
// =====================================

function getTextScreenBounds() {

  if (!floatingText) return null;

  const box = new THREE.Box3().setFromObject(

    floatingText

  );

  if (box.isEmpty()) return null;

  let left = Infinity;
  let right = -Infinity;

  let top = Infinity;
  let bottom = -Infinity;

  for (const x of [box.min.x, box.max.x]) {

    for (const y of [box.min.y, box.max.y]) {

      for (const z of [box.min.z, box.max.z]) {

        const point = new THREE.Vector3(x, y, z)

          .project(camera);

        const sx =

          (point.x + 1) * window.innerWidth / 2;

        const sy =

          (1 - point.y) * window.innerHeight / 2;

        left = Math.min(left, sx);
        right = Math.max(right, sx);

        top = Math.min(top, sy);
        bottom = Math.max(bottom, sy);

      }

    }

  }

  return { left, right, top, bottom };

}

// =====================================
// LABEL OVERLAP DETECTION
// =====================================

function overlapArea(a, b) {

  const width = Math.max(

    0,

    Math.min(a.right, b.right) -

    Math.max(a.left, b.left)

  );

  const height = Math.max(

    0,

    Math.min(a.bottom, b.bottom) -

    Math.max(a.top, b.top)

  );

  return width * height;

}

// =====================================
// SMART FLOATING LABEL POSITION
// =====================================

function updateHoverLabelPosition() {

  if (!hoveredObject) return;

  const item = portraitItems.get(hoveredObject);

  if (!item) return;

  const target = getScreenSphere(item);

  if (!target) return;

  const width = window.innerWidth;

  const height = window.innerHeight;

  hoverLabel.style.transform = 'none';

  hoverLabel.style.bottom = 'auto';

  hoverLabel.style.maxWidth = 'calc(100vw - 24px)';

  const labelWidth = hoverLabel.offsetWidth;

  const labelHeight = hoverLabel.offsetHeight;

  const gap = HOVER_EFFECT.labelDistance;

  // PREFER THE SIDE FACING SCREEN CENTER

  const side = target.x > width / 2 ? -1 : 1;

  const leftX = target.left - labelWidth - gap;

  const rightX = target.right + gap;

  const preferredX = side === -1 ? leftX : rightX;

  const oppositeX = side === -1 ? rightX : leftX;

  const middleY = target.y - labelHeight / 2;

  // POSSIBLE LABEL POSITIONS

  const candidates = [

    [preferredX, middleY],

    [preferredX, middleY - labelHeight - 6],

    [preferredX, middleY + labelHeight + 6],

    [

      target.x - labelWidth / 2,

      target.top - labelHeight - gap

    ],

    [

      target.x - labelWidth / 2,

      target.bottom + gap

    ],

    [oppositeX, middleY],

    [oppositeX, middleY - labelHeight - 6],

    [oppositeX, middleY + labelHeight + 6]

  ];

  // CREATE SCREEN-SPACE OBSTACLES

  const obstacles = [];

  for (const other of portraitItems.values()) {

    if (other.kind === 'text') continue;

    if (other.object === hoveredObject) continue;

    const bounds = getScreenSphere(other);

    if (bounds) obstacles.push(bounds);

  }

  const textBounds = getTextScreenBounds();

  if (textBounds) obstacles.push(textBounds);

  let bestPosition = null;

  let bestScore = Infinity;

  candidates.forEach(([x, y], index) => {

    // KEEP THE LABEL INSIDE THE SCREEN

    x = THREE.MathUtils.clamp(

      x,
      12,
      Math.max(12, width - labelWidth - 12)

    );

    y = THREE.MathUtils.clamp(

      y,
      12,
      Math.max(12, height - labelHeight - 12)

    );

    const rectangle = {

      left: x,

      right: x + labelWidth,

      top: y,

      bottom: y + labelHeight

    };

    // STRONGLY AVOID COVERING SELECTED LOGO

    let score = overlapArea(rectangle, target) * 100;

    // AVOID OTHER LOGOS AND NAME

    for (const obstacle of obstacles) {

      score += overlapArea(rectangle, obstacle) * 10;

    }

    // PREFER THE FIRST AVAILABLE POSITION

    score += index;

    if (score < bestScore) {

      bestScore = score;

      bestPosition = { x, y };

    }

  });

  if (bestPosition) {

    hoverLabel.style.left = bestPosition.x + 'px';

    hoverLabel.style.top = bestPosition.y + 'px';

  }

}

// =====================================
// COMPLETE HOVER PRESENTATION
// =====================================

function updateHoverPresentation(delta) {

  updateLogoGlow(delta);

  updateHoverLabelPosition();

}


animate();
