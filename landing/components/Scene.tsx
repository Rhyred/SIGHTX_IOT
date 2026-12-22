"use client";

import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import Glasses from "./Glasses";

export default function Scene() {
  return (
    <div className="pointer-events-none fixed inset-0 z-[1]">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ fov: 35, position: [0, 0, 7.5], near: 0.1, far: 50 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[3, 4, 5]} intensity={2.8} />
        <directionalLight position={[-4, 1, 4]} intensity={1.1} />
        <pointLight position={[-5, 1, -4]} intensity={8} color="#ff5500" />
        <pointLight position={[5, -2, -4]} intensity={5} color="#ff5500" />

        {/* procedural studio environment (no network fetch) */}
        <Environment resolution={256} environmentIntensity={0.9}>
          <Lightformer form="rect" intensity={4} position={[0, 5, 3]} scale={[10, 2, 1]} />
          <Lightformer form="rect" intensity={2.5} position={[-6, 1, 2]} scale={[2, 6, 1]} />
          <Lightformer form="rect" intensity={1.6} position={[6, 1, 2]} scale={[2, 6, 1]} color="#ff7a33" />
          <Lightformer form="ring" intensity={1} position={[0, 0, -6]} scale={6} color="#ff5500" />
        </Environment>

        <Glasses />
      </Canvas>
    </div>
  );
}
