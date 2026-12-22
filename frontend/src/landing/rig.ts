// Shared mutable state between GSAP (writes) and the R3F scene (reads every frame).
// Kept outside React so scrolling never triggers re-renders.

export type RigState = {
  rotX: number;
  rotY: number;
  x: number;
  y: number;
  scale: number;
  camZ: number;
  explode: number; // 0 = assembled, 1 = exploded view
  sense: number; // 0..1 distance-sensor pulses
  locate: number; // 0..1 GPS pulse
  feel: number; // 0..1 haptic glow
};

export const rig: RigState = {
  rotX: 0,
  rotY: 0,
  x: 0,
  y: 0.1,
  scale: 1,
  camZ: 7.5,
  explode: 0,
  sense: 0,
  locate: 0,
  feel: 0,
};

const base: RigState = {
  rotX: 0,
  rotY: 0,
  x: 0,
  y: 0,
  scale: 1,
  camZ: 7.5,
  explode: 0,
  sense: 0,
  locate: 0,
  feel: 0,
};
const k = (o: Partial<RigState>): RigState => ({ ...base, ...o });

// One keyframe per page section (index = section index, same order as the page).
export const keyframes: RigState[] = [
  // 0 Hero — three-quarter view from the right, like the prototype photo
  k({ rotX: 0.12, rotY: -0.85, x: -0.35, y: 0.7, scale: 1.15 }),
  // 1 Intro — three-quarter turn, glasses on the right
  k({ rotX: 0.08, rotY: -0.65, x: 1.9 }),
  // 2 Modular — exploded view, glasses on the left
  k({ rotX: 0.3, rotY: -0.55, x: -1.7, scale: 0.85, camZ: 8.5, explode: 1 }),
  // 3 Sense — push in on the front, glasses on the right
  k({ rotY: -0.3, x: 1.8, y: -0.1, scale: 1.15, camZ: 6.5, sense: 1 }),
  // 4 Location — right temple turned to camera, looking down at the GPS
  k({ rotX: 0.45, rotY: -1.0, x: 1.8, scale: 1.05, camZ: 7, locate: 1 }),
  // 5 Feel — side profile, glasses on the left
  k({ rotX: 0.05, rotY: -1.15, x: -1.8, feel: 1 }),
  // 6 Customize — centered, slight angle
  k({ rotX: 0.05, rotY: 0.45, y: -0.45 }),
  // 7 How it works — small, parked at the top
  k({ rotY: 0.2, y: 1.5, scale: 0.5 }),
  // 8 Prototype photo — slides out of view above
  k({ rotY: 0.2, y: 4.5, scale: 0.5 }),
  // 9 Specs & build — out of view
  k({ rotY: 0.2, y: 4.5, scale: 0.5 }),
  // 10 Use cases / FAQ / CTA — out of view
  k({ rotY: 0.2, y: 4.5, scale: 0.5 }),
];

export const palette = {
  front: "#161616",
  temple: "#161616",
};

export const frameOptions = [
  { id: "black", name: "Midnight Black", front: "#161616", temple: "#161616", swatch: "#161616" },
  { id: "orange", name: "Signal Orange", front: "#ff5500", temple: "#ff5500", swatch: "#ff5500" },
  { id: "two", name: "Two-Tone", front: "#161616", temple: "#ff5500", swatch: "linear-gradient(135deg,#161616 50%,#ff5500 50%)" },
] as const;
