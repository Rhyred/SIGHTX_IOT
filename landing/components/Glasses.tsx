"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { rig, palette } from "@/lib/rig";

type Radii = [number, number, number, number]; // top-left, top-right, bottom-right, bottom-left

function rrPath<T extends THREE.Path>(p: T, w: number, h: number, [tl, tr, br, bl]: Radii, cy = 0): T {
  const x = -w / 2;
  const X = w / 2;
  const y = cy - h / 2;
  const Y = cy + h / 2;
  p.moveTo(x + bl, y);
  p.lineTo(X - br, y);
  p.quadraticCurveTo(X, y, X, y + br);
  p.lineTo(X, Y - tr);
  p.quadraticCurveTo(X, Y, X - tr, Y);
  p.lineTo(x + tl, Y);
  p.quadraticCurveTo(x, Y, x, Y - tl);
  p.lineTo(x, y + bl);
  p.quadraticCurveTo(x, y, x + bl, y);
  return p;
}

// Shared materials for the electronics (created once).
const mat = (color: string, roughness = 0.5, metalness = 0.1) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const M = {
  perf: mat("#b78a3c", 0.6),
  pcbBlack: mat("#0c0c0f", 0.45, 0.2),
  pcbGreen: mat("#14532d", 0.6),
  pcbBlue: mat("#1d4ed8", 0.5),
  pcbPurple: mat("#4c2a85", 0.5),
  ceramic: mat("#e7dcc0", 0.5),
  silver: mat("#c8ccd2", 0.25, 0.9),
  black: mat("#050505", 0.7),
  yellow: mat("#e3b91f", 0.55),
  resistor: mat("#4aa3d8", 0.5),
  wireRed: mat("#d11a1a", 0.6),
  wireBlack: mat("#111111", 0.6),
  wireYellow: mat("#e8c500", 0.6),
};

function Wire({ y, m, len = 1.45 }: { y: number; m: THREE.Material; len?: number }) {
  return (
    <mesh position={[0.034, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={m}>
      <cylinderGeometry args={[0.007, 0.007, len, 6]} />
    </mesh>
  );
}

function Temple({
  side,
  frameMat,
  templeMat,
}: {
  side: 1 | -1;
  frameMat: THREE.Material;
  templeMat: THREE.Material;
}) {
  const body = useRef<THREE.Group>(null);
  const top = useRef<THREE.Group>(null);
  const plate = useRef<THREE.Group>(null);
  const gpsRing = useRef<THREE.Mesh>(null);
  const rings = useRef<THREE.Mesh[]>([]);

  const pillMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#ff5500",
        emissive: new THREE.Color("#ff5500"),
        emissiveIntensity: 0.6,
        roughness: 0.4,
      }),
    []
  );
  const ledMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#ff5500",
        emissive: new THREE.Color("#ff5500"),
        emissiveIntensity: 0.8,
      }),
    []
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const e = rig.explode;
    if (body.current) {
      body.current.position.x = side * (1.6 + e * 0.55);
      body.current.position.z = -0.05 - e * 0.25;
    }
    if (top.current) top.current.position.y = 0.205 + e * 0.85;
    if (plate.current) plate.current.position.x = side * (0.115 + e * 0.75);

    pillMat.emissiveIntensity = 0.6 + rig.feel * (1.6 + Math.sin(t * 5) * 0.9);
    ledMat.emissiveIntensity = 0.8 + rig.sense * (1.5 + Math.sin(t * 6) * 0.6);

    if (gpsRing.current) {
      const phase = (t * 0.7) % 1;
      gpsRing.current.scale.setScalar(1 + phase * 3);
      (gpsRing.current.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * rig.locate * 0.7;
    }
    rings.current.forEach((m, i) => {
      if (!m) return;
      const phase = (t * 0.55 + i / 3) % 1;
      m.position.z = 0.22 + phase * 3;
      m.scale.setScalar(1 + phase * 3.5);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * rig.sense * 0.55;
    });
  });

  const right = side === 1;

  return (
    <group ref={body} position={[side * 1.6, 0.05, -0.05]}>
      {/* chunky end block at the front corner */}
      <RoundedBox args={[0.3, 0.5, 0.55]} radius={0.06} smoothness={3} position={[0, 0, -0.1]} material={frameMat} />

      {/* temple bar, ear section and curved tip */}
      <RoundedBox args={[0.2, 0.36, 1.5]} radius={0.05} smoothness={3} position={[0, 0, -1.12]} material={templeMat} />
      <RoundedBox args={[0.18, 0.26, 0.95]} radius={0.05} smoothness={3} position={[0, -0.05, -2.35]} material={templeMat} />
      <RoundedBox args={[0.17, 0.4, 0.22]} radius={0.06} smoothness={3} position={[0, -0.2, -2.8]} rotation={[-0.35, 0, 0]} material={templeMat} />

      {/* haptic glow strip on the ear section */}
      <mesh position={[side * 0.097, -0.04, -2.3]} material={pillMat}>
        <boxGeometry args={[0.014, 0.05, 0.3]} />
      </mesh>

      {/* top cover (+ GPS on the right) */}
      <group ref={top} position={[0, 0.205, -1.12]}>
        <RoundedBox args={[0.16, 0.05, 1.4]} radius={0.02} smoothness={3} material={templeMat} />
        {right ? (
          <group position={[0, 0.04, 0.38]}>
            {/* GPS module: green board + ceramic patch antenna */}
            <mesh material={M.pcbGreen}>
              <boxGeometry args={[0.26, 0.02, 0.32]} />
            </mesh>
            <mesh position={[0, 0.025, 0]} material={M.ceramic}>
              <boxGeometry args={[0.2, 0.03, 0.2]} />
            </mesh>
            <mesh ref={gpsRing} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.15, 0.17, 48]} />
              <meshBasicMaterial color="#ff5500" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ) : (
          <mesh position={[0, 0.035, 0.3]} material={M.pcbBlue}>
            <boxGeometry args={[0.1, 0.02, 0.13]} />
          </mesh>
        )}
      </group>

      {/* outer plate: perfboard with electronics on the right, vented cover on the left */}
      <group ref={plate} position={[side * 0.115, 0, -1.15]}>
        {right ? (
          <>
            <RoundedBox args={[0.025, 0.34, 1.55]} radius={0.01} smoothness={2} material={M.perf} />

            {/* ESP32-C3 Super Mini */}
            <group position={[0.02, 0, 0.53]}>
              <mesh material={M.pcbBlack}>
                <boxGeometry args={[0.015, 0.32, 0.2]} />
              </mesh>
              <mesh position={[0.012, 0.02, 0]} material={M.silver}>
                <boxGeometry args={[0.012, 0.11, 0.11]} />
              </mesh>
              <mesh position={[0.016, -0.14, 0]} material={M.silver}>
                <boxGeometry args={[0.02, 0.05, 0.08]} />
              </mesh>
            </group>

            {/* resistors */}
            {[0.36, 0.31, 0.26, 0.21].map((z) => (
              <mesh key={z} position={[0.024, -0.09, z]} material={M.resistor}>
                <cylinderGeometry args={[0.011, 0.011, 0.07, 8]} />
              </mesh>
            ))}

            {/* DC-DC boost converter */}
            <group position={[0.02, 0, 0.1]}>
              <mesh material={M.pcbBlue}>
                <boxGeometry args={[0.015, 0.17, 0.26]} />
              </mesh>
              <mesh position={[0.04, 0.02, -0.03]} material={M.black}>
                <boxGeometry args={[0.06, 0.08, 0.08]} />
              </mesh>
              <mesh position={[0.02, -0.05, 0.07]} material={M.pcbBlue}>
                <boxGeometry args={[0.03, 0.04, 0.04]} />
              </mesh>
            </group>

            {/* TIP41C */}
            <group position={[0.03, 0, -0.2]}>
              <mesh position={[0, -0.02, 0]} material={M.black}>
                <boxGeometry args={[0.05, 0.1, 0.075]} />
              </mesh>
              <mesh position={[-0.015, 0.07, 0]} material={M.silver}>
                <boxGeometry args={[0.012, 0.09, 0.075]} />
              </mesh>
            </group>

            {/* two TP4056 charger boards */}
            {[-0.42, -0.62].map((z, i) => (
              <group key={z} position={[0.02, 0, z]}>
                <mesh material={M.pcbBlue}>
                  <boxGeometry args={[0.015, 0.2, 0.17]} />
                </mesh>
                <mesh position={[0.012, -0.09, 0]} material={M.silver}>
                  <boxGeometry args={[0.02, i === 0 ? 0.045 : 0.035, i === 0 ? 0.08 : 0.065]} />
                </mesh>
              </group>
            ))}

            {/* flat Li-Po battery */}
            <RoundedBox args={[0.05, 0.28, 0.42]} radius={0.015} smoothness={2} position={[0.03, -0.02, -1.0]} material={M.yellow} />

            {/* wiring */}
            <Wire y={0.13} m={M.wireRed} />
            <Wire y={-0.13} m={M.wireBlack} />
            <Wire y={0.0} m={M.wireYellow} len={1.2} />
            {[0.4, -0.25, -0.7].map((z) => (
              <mesh key={z} position={[0.034, 0.13, z]} rotation={[Math.PI / 2, 0, 0]} material={M.black}>
                <cylinderGeometry args={[0.012, 0.012, 0.1, 8]} />
              </mesh>
            ))}
          </>
        ) : (
          <>
            <RoundedBox args={[0.035, 0.17, 1.5]} radius={0.015} smoothness={3} material={templeMat} />
            {[-0.45, -0.3, -0.15, 0, 0.15].map((z) => (
              <mesh key={z} position={[-0.02, 0, z - 0.1]} material={M.black}>
                <boxGeometry args={[0.012, 0.09, 0.025]} />
              </mesh>
            ))}
          </>
        )}
      </group>

      {/* ToF distance sensor on the front-right end block, facing forward */}
      {right && (
        <group position={[0, 0, 0.185]}>
          <RoundedBox args={[0.27, 0.32, 0.03]} radius={0.01} smoothness={2} material={M.pcbPurple} />
          {[-0.06, 0.06].map((x) => (
            <mesh key={x} position={[x, 0.02, 0.02]} material={M.black}>
              <boxGeometry args={[0.07, 0.07, 0.02]} />
            </mesh>
          ))}
          {[
            [-0.1, 0.13],
            [0.1, 0.13],
            [-0.1, -0.13],
            [0.1, -0.13],
          ].map(([x, y]) => (
            <mesh key={`${x}${y}`} position={[x, y, 0.02]} rotation={[Math.PI / 2, 0, 0]} material={M.silver}>
              <cylinderGeometry args={[0.018, 0.018, 0.02, 12]} />
            </mesh>
          ))}
          <mesh position={[0.0, -0.1, 0.02]} material={ledMat}>
            <sphereGeometry args={[0.02, 12, 12]} />
          </mesh>
          {/* distance pulses */}
          {[0, 1, 2].map((i) => (
            <mesh
              key={i}
              ref={(el) => {
                if (el) rings.current[i] = el;
              }}
            >
              <ringGeometry args={[0.1, 0.115, 64]} />
              <meshBasicMaterial color="#ff5500" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

export default function Glasses() {
  const root = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const { camera, size } = useThree();

  const frameMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: palette.front, roughness: 0.5, metalness: 0.15 }),
    []
  );
  const templeMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: palette.temple, roughness: 0.5, metalness: 0.15 }),
    []
  );

  // Wayfarer-style rim: thicker on top, rounder at the bottom.
  const eyeGeo = useMemo(() => {
    const shape = rrPath(new THREE.Shape(), 1.5, 0.95, [0.14, 0.14, 0.38, 0.38]);
    shape.holes.push(rrPath(new THREE.Path(), 1.26, 0.7, [0.1, 0.1, 0.3, 0.3], -0.04));
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 4,
      curveSegments: 14,
    });
    g.translate(0, 0, -0.11);
    return g;
  }, []);

  const lensGeo = useMemo(
    () => new THREE.ShapeGeometry(rrPath(new THREE.Shape(), 1.3, 0.74, [0.11, 0.11, 0.31, 0.31], -0.04), 14),
    []
  );

  const frameColor = useMemo(() => new THREE.Color(), []);
  const templeColor = useMemo(() => new THREE.Color(), []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const mobile = size.width < 768;

    // smooth palette transitions
    const k = 1 - Math.exp(-7 * dt);
    frameMat.color.lerp(frameColor.set(palette.front), k);
    templeMat.color.lerp(templeColor.set(palette.temple), k);

    const g = root.current;
    if (g) {
      // shrink on narrow / squarish viewports so the model never swallows the copy
      const aspect = size.width / size.height;
      const fit = mobile ? 0.62 : Math.min(1, Math.max(0.55, aspect / 1.75));
      g.scale.setScalar(rig.scale * fit);
      g.position.x = mobile ? 0 : rig.x * fit;
      g.position.y = mobile ? rig.y * 0.5 + 0.9 : rig.y;
      const px = state.pointer.x;
      const py = state.pointer.y;
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, rig.rotY + px * 0.18, 6, dt);
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, rig.rotX - py * 0.1, 6, dt);
    }
    if (inner.current) {
      inner.current.position.y = Math.sin(t * 1.1) * 0.04;
      inner.current.rotation.y = Math.sin(t * 0.5) * 0.04;
    }

    camera.position.z = THREE.MathUtils.damp(camera.position.z, rig.camZ, 6, dt);
  });

  return (
    <group ref={root}>
      <group ref={inner}>
        {/* front frame */}
        <mesh geometry={eyeGeo} material={frameMat} position={[-0.8, 0, 0]} />
        <mesh geometry={eyeGeo} material={frameMat} position={[0.8, 0, 0]} />
        <RoundedBox args={[0.34, 0.14, 0.22]} radius={0.05} smoothness={3} position={[0, 0.25, 0]} material={frameMat} />

        {/* clear lenses */}
        {[-0.8, 0.8].map((x) => (
          <mesh key={x} geometry={lensGeo} position={[x, 0, 0]}>
            <meshStandardMaterial
              color="#b9cde0"
              transparent
              opacity={0.14}
              roughness={0.04}
              metalness={0.9}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}

        <Temple side={1} frameMat={frameMat} templeMat={templeMat} />
        <Temple side={-1} frameMat={frameMat} templeMat={templeMat} />
      </group>
    </group>
  );
}
