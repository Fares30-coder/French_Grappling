import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  CanvasTexture,
  type DirectionalLight,
  MathUtils,
  MeshBasicMaterial,
  NeutralToneMapping,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three';

/**
 * The staging of the public pages. The canvas is transparent: the mat's color is the page's own
 * (`bg-field`), and the scene only adds its grain, its seams and the fighters' shadows. So text can
 * sit behind the fighters, as if printed on the mat. Two rim lights stay behind the fighters
 * whatever the point of view. The editor keeps its plain scene. No image to download.
 */

/** Props of a <Canvas> that shows the dojo. Neutral tone mapping keeps the fighters' colors. */
export const DOJO_CANVAS = {
  shadows: 'percentage',
  gl: { toneMapping: NeutralToneMapping },
} as const;

const FLOOR_CM = 1200;
/** The texture covers 2 x 2 m: two rows of 2 x 1 m mats, staggered by half a mat. */
const TILE_CM = 200;
const TILE_PX = 1024;

/** Small deterministic generator: the same mat on every page and every still. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function canvas2d(size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D canvas unavailable');
  return { canvas, context };
}

/** What is printed over the page's color: the woven grain and the seams, as translucent black. */
function drawMats() {
  const { canvas, context: c } = canvas2d(TILE_PX);
  const next = random(7);
  const row = TILE_PX / 2;
  // The woven straw: short strokes across the mat, staggered from one line to the next.
  for (let x = 0; x < TILE_PX; x += 4) {
    for (let y = (x / 4) % 2 ? -4 : 0; y < TILE_PX; y += 8) {
      c.fillStyle = `rgb(0 0 0 / ${next() * 0.08})`;
      c.fillRect(x, y, 3, 7);
    }
  }
  // The seams: a thin groove along both rows, and one joint per row.
  c.fillStyle = 'rgb(0 0 0 / 0.5)';
  c.fillRect(0, 0, TILE_PX, 3);
  c.fillRect(0, row, TILE_PX, 3);
  c.fillRect(0, 0, 3, row);
  c.fillRect(row, row, 3, row);
  return canvas;
}

function createMatMaterial() {
  const map = new CanvasTexture(drawMats());
  map.wrapS = RepeatWrapping;
  map.wrapT = RepeatWrapping;
  map.repeat.setScalar(FLOOR_CM / TILE_CM);
  map.anisotropy = 8;
  map.colorSpace = SRGBColorSpace;

  // The mat melts into the page: no visible edge or horizon.
  const { canvas, context } = canvas2d(256);
  const fade = context.createRadialGradient(128, 128, 0, 128, 128, 128);
  fade.addColorStop(0, '#fff');
  fade.addColorStop(0.3, '#fff');
  fade.addColorStop(1, '#000');
  context.fillStyle = fade;
  context.fillRect(0, 0, 256, 256);
  const alphaMap = new CanvasTexture(canvas);

  const material = new MeshBasicMaterial({
    map,
    alphaMap,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  return {
    material,
    dispose() {
      for (const item of [map, alphaMap, material]) item.dispose();
    },
  };
}

const RIM_DISTANCE_CM = 400;
const TARGET = new Vector3(0, 40, 0);

/** A light behind the fighters as seen from the camera, `angle` radians off its axis. */
function RimLight({
  angle,
  color,
  intensity,
}: {
  angle: number;
  color: string;
  intensity: number;
}) {
  const ref = useRef<DirectionalLight>(null);
  useFrame(({ camera }) => {
    const heading = Math.atan2(camera.position.x - TARGET.x, camera.position.z - TARGET.z);
    const a = heading + Math.PI + angle;
    ref.current?.position.set(
      TARGET.x + Math.sin(a) * RIM_DISTANCE_CM,
      260,
      TARGET.z + Math.cos(a) * RIM_DISTANCE_CM,
    );
  });
  return <directionalLight ref={ref} color={color} intensity={intensity} />;
}

/** Half the side of the area that receives shadows, around the centre of the mat. */
const SHADOW_HALF_CM = 220;

export function Dojo() {
  const mat = useMemo(createMatMaterial, []);
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <>
      <hemisphereLight args={['#dfe8ee', '#8a8f94', 1.5]} />
      <directionalLight
        position={[140, 420, 200]}
        color="#fff3e2"
        intensity={2.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={4}
        shadow-bias={-0.0005}
        shadow-normalBias={0.6}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[-SHADOW_HALF_CM, SHADOW_HALF_CM, SHADOW_HALF_CM, -SHADOW_HALF_CM, 50, 900]}
        />
      </directionalLight>
      <RimLight angle={MathUtils.degToRad(38)} color="#e6f1ff" intensity={2.2} />
      <RimLight angle={MathUtils.degToRad(-50)} color="#ffe9d2" intensity={1.3} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat.material} renderOrder={-2}>
        <planeGeometry args={[FLOOR_CM, FLOOR_CM]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1} receiveShadow>
        <planeGeometry args={[FLOOR_CM, FLOOR_CM]} />
        <shadowMaterial color="#000010" opacity={0.42} depthWrite={false} />
      </mesh>
    </>
  );
}
