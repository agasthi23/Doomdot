import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { RefObject } from 'react';
import {
  CanvasTexture,
  CatmullRomCurve3,
  LatheGeometry,
  MathUtils,
  RepeatWrapping,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { Group, Mesh } from 'three';
import type { Brain } from './Robot';

/**
 * 'clear'   -> shifts hat slightly left/back so the glowing lime antenna shows
 * 'covered' -> shifts hat over the crown so the brim & cap cover the antenna cleanly
 */
type HatMode = 'clear' | 'covered';

function createKnitTextures() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c81d25';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      ctx.fillStyle = (x + y) % 8 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(x, y, 2, 3);
    }
  }

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 28, 256, 12);
  ctx.fillRect(0, 216, 256, 12);

  ctx.fillStyle = '#1b5e20';
  ctx.fillRect(0, 44, 256, 14);
  ctx.fillRect(0, 198, 256, 14);

  ctx.fillStyle = '#f8fafc';
  for (let x = 12; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 105);
    ctx.lineTo(x + 9, 128);
    ctx.lineTo(x, 151);
    ctx.lineTo(x - 9, 128);
    ctx.closePath();
    ctx.fill();

    ctx.fillRect(x + 14, 125, 4, 6);
  }

  const map = new CanvasTexture(canvas);
  map.wrapS = RepeatWrapping;
  map.wrapT = RepeatWrapping;
  map.repeat.set(3, 1);
  map.anisotropy = 8;

  return map;
}

function createFluffBump() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    const shade = Math.floor(100 + Math.random() * 155);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + Math.random() * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  const bump = new CanvasTexture(canvas);
  bump.wrapS = RepeatWrapping;
  bump.wrapT = RepeatWrapping;
  bump.repeat.set(4, 4);
  return bump;
}

export function ChristmasHeadHat({
  mode = 'covered',
  brain,
}: {
  mode?: HatMode;
  brain?: RefObject<Brain>;
}) {
  const pom = useRef<Mesh>(null);
  const fluffBump = useMemo(() => createFluffBump(), []);

  const { hatBodyGeo, brimGeo, tipPos } = useMemo(() => {
    const H = 0.62;
    const base = mode === 'covered' ? 0.36 : 0.32;
    const profile = Array.from({ length: 40 }, (_, i) => {
      const t = i / 39;
      const r = base * Math.pow(1 - t, 0.75) + 0.01;
      return new Vector2(r, t * H);
    });

    const body = new LatheGeometry(profile, 48);
    const p = body.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const k = Math.pow(Math.max(0, y / H), 2.2);
      p.setX(i, p.getX(i) - k * 0.45);
      p.setY(i, y - k * 0.18);
    }
    body.computeVertexNormals();

    const brimRx = mode === 'covered' ? 0.36 : 0.315;
    const brimRz = mode === 'covered' ? 0.33 : 0.285;
    const brimCurve = new CatmullRomCurve3(
      Array.from({ length: 33 }, (_, i) => {
        const a = (i / 32) * Math.PI * 2;
        return new Vector3(Math.cos(a) * brimRx, Math.sin(a) * 0.015, Math.sin(a) * brimRz);
      }),
      true
    );
    const brim = new TubeGeometry(brimCurve, 64, 0.094, 24, true);

    const endPos = [-0.45, H - 0.18, 0] as const;

    return { hatBodyGeo: body, brimGeo: brim, tipPos: endPos };
  }, [mode]);

  useFrame((state) => {
    if (!pom.current) return;
    const t = state.clock.elapsedTime;
    const moving = brain?.current.moving ?? 0;
    const targetY = tipPos[1] + Math.sin(t * 6) * 0.01 + moving * 0.03;
    pom.current.position.y = MathUtils.lerp(pom.current.position.y, targetY, 0.15);
    pom.current.position.x = tipPos[0] + Math.cos(t * 5) * 0.008;
  });

  const hatTransform =
    mode === 'clear'
      ? { position: [-0.25, 0.35, 0.05] as const, rotation: [0.08, 0.06, 0.38] as const }
      : { position: [0.03, 0.42, 0.03] as const, rotation: [0.06, 0.02, 0.22] as const };

  return (
    <group position={hatTransform.position} rotation={hatTransform.rotation}>
      <mesh geometry={brimGeo} position={[0, 0.015, 0]}>
        <meshPhysicalMaterial
          color="#f8fafc"
          roughness={1}
          metalness={0}
          sheen={1}
          sheenColor="#ffffff"
          bumpMap={fluffBump}
          bumpScale={0.02}
        />
      </mesh>

      <mesh geometry={hatBodyGeo}>
        <meshPhysicalMaterial
          color="#c81d25"
          roughness={0.85}
          metalness={0.02}
          sheen={1}
          sheenColor="#ff6b6b"
          sheenRoughness={0.6}
        />
      </mesh>

      <mesh ref={pom} position={tipPos}>
        <sphereGeometry args={[0.105, 24, 24]} />
        <meshPhysicalMaterial
          color="#f8fafc"
          roughness={1}
          metalness={0}
          sheen={1}
          sheenColor="#ffffff"
          bumpMap={fluffBump}
          bumpScale={0.02}
        />
      </mesh>
    </group>
  );
}

export function ChristmasNeckScarf({ brain }: { brain: RefObject<Brain> }) {
  const scarfTail = useRef<Group>(null);
  const knitMap = useMemo(() => createKnitTextures(), []);

  const { collarGeo, tailGeo, fringePositions } = useMemo(() => {
    const collarCurve = new CatmullRomCurve3(
      Array.from({ length: 33 }, (_, i) => {
        const a = (i / 32) * Math.PI * 2;
        return new Vector3(
          Math.cos(a) * 0.31,
          Math.sin(a * 2) * 0.015,
          Math.sin(a) * 0.31
        );
      }),
      true
    );
    const collar = new TubeGeometry(collarCurve, 64, 0.09, 20, true);
    collar.scale(1, 1.5, 1);

    const tailCurve = new CatmullRomCurve3([
      new Vector3(0.14, 0.02, 0.27),
      new Vector3(0.17, -0.14, 0.31),
      new Vector3(0.18, -0.32, 0.30),
      new Vector3(0.19, -0.46, 0.28),
    ]);
    const tail = new TubeGeometry(tailCurve, 24, 0.075, 14, false);
    tail.scale(1.15, 1, 0.45);

    const end = tailCurve.getPointAt(1);
    const baseX = end.x * 1.15;
    const baseY = end.y - 0.035;
    const baseZ = end.z * 0.45;

    const fringes = [-0.055, -0.028, 0, 0.028, 0.055].map(
      (fx) => [baseX + fx, baseY, baseZ] as const
    );

    return { collarGeo: collar, tailGeo: tail, fringePositions: fringes };
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const moving = brain.current.moving;
    if (scarfTail.current) {
      const targetZ = Math.sin(t * 3.5) * 0.04 + moving * 0.18;
      const targetX = Math.sin(t * 2.5) * 0.03 + moving * 0.15;
      scarfTail.current.rotation.z = MathUtils.lerp(scarfTail.current.rotation.z, targetZ, 0.1);
      scarfTail.current.rotation.x = MathUtils.lerp(scarfTail.current.rotation.x, targetX, 0.1);
    }
  });

  const pivot: [number, number, number] = [0.16, 0.02, 0.12];
  const offset: [number, number, number] = [-pivot[0], -pivot[1], -pivot[2]];

  return (
    <group position={[0, 0.06, 0]}>
      <mesh geometry={collarGeo}>
        <meshPhysicalMaterial
          map={knitMap}
          bumpMap={knitMap}
          bumpScale={0.018}
          roughness={0.88}
          metalness={0.02}
          sheen={0.8}
          sheenColor="#ff9e9e"
          sheenRoughness={0.7}
        />
      </mesh>

      <group ref={scarfTail} position={pivot}>
        <group position={offset}>
          <mesh geometry={tailGeo}>
            <meshPhysicalMaterial
              map={knitMap}
              bumpMap={knitMap}
              bumpScale={0.018}
              roughness={0.88}
              metalness={0.02}
              sheen={0.8}
              sheenColor="#ff9e9e"
              sheenRoughness={0.7}
            />
          </mesh>

          {fringePositions.map((pos, idx) => (
            <mesh key={idx} position={pos}>
              <cylinderGeometry args={[0.008, 0.006, 0.065, 8]} />
              <meshStandardMaterial color="#c81d25" roughness={0.9} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}