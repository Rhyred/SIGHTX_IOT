"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Stage coordinates: viewBox 1000 x 600.
// (cx, cy) = final slot on the temple, (w, h) = size, (sx, sy, sr) = floating start position / rotation.
type Part = {
  n: string;
  d: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
  sx: number;
  sy: number;
  sr: number;
  art: ReactNode;
};

const Screws = ({ w, h, r = 3.5 }: { w: number; h: number; r?: number }) => (
  <>
    {[
      [-w / 2 + 7, -h / 2 + 7],
      [w / 2 - 7, -h / 2 + 7],
      [-w / 2 + 7, h / 2 - 7],
      [w / 2 - 7, h / 2 - 7],
    ].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r={r} fill="#cfd3d8" stroke="#7b8088" strokeWidth={0.8} />
    ))}
  </>
);

const parts: Part[] = [
  {
    n: "VL53L1X distance sensor",
    d: "Front-right corner, facing forward. Measures the distance to obstacles in front of you.",
    cx: 275, cy: 305, w: 56, h: 76, sx: 80, sy: 70, sr: -35,
    art: (
      <>
        <rect x={-28} y={-38} width={56} height={76} rx={4} fill="#5b2a86" />
        <Screws w={56} h={76} />
        <rect x={-20} y={-14} width={40} height={28} rx={2} fill="#111" />
        <circle cx={-8} cy={0} r={8} fill="#2a1a3a" stroke="#8a8f96" strokeWidth={1.2} />
        <circle cx={11} cy={0} r={5.5} fill="#2a1a3a" stroke="#8a8f96" strokeWidth={1.2} />
      </>
    ),
  },
  {
    n: "ESP32-C3 Super Mini",
    d: "The brain. USB-C, ceramic antenna, Wi-Fi and Bluetooth LE, soldered on the perfboard.",
    cx: 365, cy: 315, w: 78, h: 100, sx: 370, sy: 530, sr: 30,
    art: (
      <>
        <rect x={-39} y={-50} width={78} height={100} rx={3} fill="#15171a" stroke="#d8a542" strokeWidth={1} />
        <polyline
          points="-28,-34 -28,-44 -20,-44 -20,-36 -12,-36 -12,-44 -4,-44 -4,-36 4,-36 4,-44 12,-44 12,-36 20,-36 20,-44 28,-44"
          fill="none" stroke="#d8a542" strokeWidth={2}
        />
        <rect x={-27} y={-24} width={54} height={48} rx={2} fill="#c9ced4" />
        <text x={0} y={2} textAnchor="middle" fontSize={9} fontWeight={800} fill="#222">ESP32-C3</text>
        <rect x={-14} y={30} width={28} height={16} rx={4} fill="#dfe3e8" stroke="#8a8f96" strokeWidth={1} />
        <rect x={-8} y={35} width={16} height={6} rx={3} fill="#444" />
      </>
    ),
  },
  {
    n: "ATGM336H GPS module",
    d: "Dual-mode GPS and BeiDou with a ceramic patch antenna, laid flat on top of the temple.",
    cx: 375, cy: 235, w: 84, h: 84, sx: 300, sy: 60, sr: 25,
    art: (
      <>
        <rect x={-42} y={-42} width={84} height={84} rx={4} fill="#2c6b3a" />
        <rect x={-33} y={-33} width={66} height={66} rx={3} fill="#e8d9a8" stroke="#b9a874" strokeWidth={1} />
        <circle cx={0} cy={0} r={6} fill="#cfd3d8" stroke="#8a8f96" strokeWidth={1} />
      </>
    ),
  },
  {
    n: "Metal-film resistors",
    d: "1/4 W, 1 % blue resistors soldered neatly on the perfboard.",
    cx: 455, cy: 308, w: 56, h: 66, sx: 130, sy: 540, sr: -20,
    art: (
      <>
        {[-22, 0, 22].map((y) => (
          <g key={y} transform={`translate(0 ${y})`}>
            <line x1={-28} x2={28} y1={0} y2={0} stroke="#b5b9bf" strokeWidth={2} />
            <rect x={-16} y={-6} width={32} height={12} rx={6} fill="#5b9bd5" />
            <rect x={-9} y={-6} width={3} height={12} fill="#1b2a44" />
            <rect x={-2} y={-6} width={3} height={12} fill="#c0392b" />
            <rect x={5} y={-6} width={3} height={12} fill="#d8a542" />
          </g>
        ))}
      </>
    ),
  },
  {
    n: "Mini DC-DC boost converter",
    d: "Steps the battery voltage up to what the sensor and board need (1.5 A).",
    cx: 540, cy: 302, w: 90, h: 80, sx: 620, sy: 540, sr: 15,
    art: (
      <>
        <rect x={-45} y={-40} width={90} height={80} rx={4} fill="#1f5fbf" />
        <rect x={-34} y={-28} width={38} height={38} rx={3} fill="#222" stroke="#555" strokeWidth={1} />
        <text x={-15} y={-5} textAnchor="middle" fontSize={11} fontWeight={800} fill="#ddd">470</text>
        <rect x={12} y={-4} width={26} height={26} rx={3} fill="#3b82f6" stroke="#9cc0ff" strokeWidth={1} />
        <circle cx={25} cy={9} r={7} fill="#cfd3d8" stroke="#6b7078" strokeWidth={1} />
        <rect x={-34} y={20} width={22} height={12} rx={2} fill="#c9ced4" />
      </>
    ),
  },
  {
    n: "TIP41C driver",
    d: "Power transistor that drives loads like the vibration motor and buzzer.",
    cx: 625, cy: 245, w: 44, h: 76, sx: 540, sy: 70, sr: -20,
    art: (
      <>
        <rect x={-18} y={-38} width={36} height={30} rx={2} fill="#c9ced4" stroke="#8a8f96" strokeWidth={1} />
        <circle cx={0} cy={-27} r={5} fill="#15171a" />
        <rect x={-18} y={-8} width={36} height={30} rx={2} fill="#17191c" />
        <text x={0} y={11} textAnchor="middle" fontSize={7} fontWeight={700} fill="#9aa0a8">TIP41C</text>
        {[-11, 0, 11].map((x) => (
          <line key={x} x1={x} x2={x} y1={22} y2={38} stroke="#b5b9bf" strokeWidth={2.4} />
        ))}
      </>
    ),
  },
  {
    n: "TP4056 charger · USB-C",
    d: "Charges the Li-Po from a USB-C cable (1 A).",
    cx: 705, cy: 312, w: 70, h: 76, sx: 850, sy: 525, sr: -30,
    art: (
      <>
        <rect x={-35} y={-38} width={70} height={76} rx={4} fill="#1d4fa8" />
        <rect x={-22} y={-26} width={26} height={26} rx={2} fill="#15171a" />
        <rect x={10} y={-28} width={14} height={14} rx={2} fill="#2a2d33" />
        <rect x={-17} y={22} width={34} height={16} rx={6} fill="#dfe3e8" stroke="#8a8f96" strokeWidth={1} />
        <rect x={-10} y={27} width={20} height={6} rx={3} fill="#444" />
      </>
    ),
  },
  {
    n: "TP4056 charger · Micro-USB",
    d: "Second charging module, Micro-USB version (1 A).",
    cx: 785, cy: 308, w: 60, h: 70, sx: 780, sy: 60, sr: 30,
    art: (
      <>
        <rect x={-30} y={-35} width={60} height={70} rx={4} fill="#1d4fa8" />
        <rect x={-18} y={-24} width={22} height={22} rx={2} fill="#15171a" />
        <rect x={8} y={-26} width={12} height={12} rx={2} fill="#2a2d33" />
        <path d="M-14 35 v-12 h28 v12 z" fill="#dfe3e8" stroke="#8a8f96" strokeWidth={1} />
        <rect x={-8} y={26} width={16} height={5} rx={1} fill="#444" />
      </>
    ),
  },
  {
    n: "Flat Li-Po battery",
    d: "Sits at the rear of the temple by the ear, balancing the weight of the front.",
    cx: 880, cy: 290, w: 90, h: 74, sx: 925, sy: 120, sr: 15,
    art: (
      <>
        <rect x={-45} y={-37} width={90} height={74} rx={6} fill="#e6b422" stroke="#b98a0f" strokeWidth={1.5} />
        <rect x={-32} y={-18} width={56} height={36} rx={3} fill="#f6e08a" opacity={0.75} />
        <line x1={45} x2={58} y1={-14} y2={-26} stroke="#c0392b" strokeWidth={3} strokeLinecap="round" />
        <line x1={45} x2={58} y1={0} y2={0} stroke="#17191c" strokeWidth={3} strokeLinecap="round" />
        <line x1={45} x2={58} y1={14} y2={26} stroke="#d8a542" strokeWidth={3} strokeLinecap="round" />
      </>
    ),
  },
];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export default function PrototypeStage() {
  const root = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGRectElement>(null);
  const ripple = useRef<SVGCircleElement>(null);
  const api = useRef<{ replay: () => void; stopTour: () => void; startTour: () => void; ripple: (i: number) => void } | null>(null);

  const [part, setPart] = useState(-1);
  const [ready, setReady] = useState(false);
  const [touring, setTouring] = useState(false);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      const outer = gsap.utils.toArray<SVGGElement>("[data-part]");
      const inner = outer.map((o) => o.querySelector<SVGGElement>("[data-bob]")!);
      let bobs: gsap.core.Tween[] = [];
      let master: gsap.core.Timeline | null = null;
      let tour: gsap.core.Timeline | null = null;
      let inView = false;

      const scatter = (animate: boolean) => {
        outer.forEach((el, i) => {
          const p = parts[i];
          const vars = { x: p.sx, y: p.sy, rotation: p.sr, scale: 1.1, opacity: 1, transformOrigin: "0 0" };
          if (animate) gsap.to(el, { ...vars, duration: 1, ease: "power2.inOut", delay: i * 0.04 });
          else gsap.set(el, vars);
        });
      };

      const startBob = () => {
        bobs.forEach((b) => b.kill());
        bobs = inner.map((el, i) =>
          gsap.fromTo(
            el,
            { y: -8, rotation: -3 },
            { y: 8, rotation: 3, duration: 1.5 + i * 0.17, yoyo: true, repeat: -1, ease: "sine.inOut" }
          )
        );
      };

      const ripplePing = (i: number) => {
        if (!ripple.current) return;
        gsap.fromTo(
          ripple.current,
          { attr: { cx: parts[i].cx, cy: parts[i].cy, r: 6 }, opacity: 1 },
          { attr: { r: 52 }, opacity: 0, duration: 0.8, ease: "power2.out" }
        );
      };

      const stopTour = () => {
        tour?.kill();
        tour = null;
        setTouring(false);
        if (cursor.current) gsap.to(cursor.current, { opacity: 0, duration: 0.3 });
      };

      const startTour = () => {
        tour?.kill();
        setTouring(true);
        const el = cursor.current!;
        const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.5 });
        tl.fromTo(el, { opacity: 0, left: "62%", top: "96%", scale: 1 }, { opacity: 1, duration: 0.4 });
        parts.forEach((p, i) => {
          tl.to(el, { left: `${p.cx / 10}%`, top: `${p.cy / 6}%`, duration: 1, ease: "power2.inOut" });
          tl.to(el, { scale: 0.8, duration: 0.1 });
          tl.call(() => {
            ripplePing(i);
            setPart(i);
          });
          tl.to(el, { scale: 1, duration: 0.15 });
          tl.to({}, { duration: 2.6 });
        });
        tl.to(el, { opacity: 0, duration: 0.4 });
        tl.paused(!inView);
        tour = tl;
      };

      const assemble = () => {
        master?.kill();
        const tl = gsap.timeline({
          onComplete: () => {
            setReady(true);
            startTour();
          },
        });
        tl.to("#proto-board", { opacity: 1, duration: 0.8 });
        outer.forEach((el, i) => {
          const t = 0.4 + i * 0.32;
          tl.call(
            () => {
              bobs[i]?.kill();
              gsap.to(inner[i], { y: 0, rotation: 0, duration: 0.5 });
            },
            undefined,
            t
          );
          tl.to(el, { x: parts[i].cx, y: parts[i].cy, rotation: 0, duration: 1.3, ease: "power3.inOut" }, t);
          tl.to(el, { scale: 1, duration: 1.3, ease: "back.out(1.7)" }, t);
        });
        master = tl;
      };

      const replay = () => {
        master?.kill();
        stopTour();
        setReady(false);
        setPart(-1);
        gsap.to("#proto-board", { opacity: 0.25, duration: 0.6 });
        scatter(true);
        master = gsap.timeline();
        master.call(startBob, undefined, 1);
        master.call(assemble, undefined, 1.8);
      };

      api.current = { replay, stopTour, startTour, ripple: ripplePing };

      if (reduce) {
        outer.forEach((el, i) =>
          gsap.set(el, { x: parts[i].cx, y: parts[i].cy, rotation: 0, scale: 1, opacity: 1, transformOrigin: "0 0" })
        );
        gsap.set("#proto-board", { opacity: 1 });
        setReady(true);
        setPart(0);
        return;
      }

      scatter(false);
      gsap.set("#proto-board", { opacity: 0.25 });
      startBob();

      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        onToggle: (s) => {
          inView = s.isActive;
          tour?.paused(!inView);
        },
      });
      ScrollTrigger.create({ trigger: root.current, start: "top 65%", once: true, onEnter: assemble });
    }, root);

    return () => ctx.revert();
  }, []);

  // Orange ring glides to the selected component.
  useEffect(() => {
    if (!ring.current) return;
    const p = parts[Math.max(part, 0)];
    gsap.to(ring.current, {
      attr: { x: p.cx - p.w / 2 - 9, y: p.cy - p.h / 2 - 9, width: p.w + 18, height: p.h + 18 },
      opacity: ready && part >= 0 ? 1 : 0,
      duration: 0.5,
      ease: "power3.out",
      overwrite: "auto",
    });
  }, [part, ready]);

  const select = (i: number) => {
    if (!ready) return;
    api.current?.stopTour();
    api.current?.ripple(i);
    setPart(i);
  };

  const sel = part >= 0 ? parts[part] : null;
  const above = sel ? sel.cy < 260 : false;

  return (
    <div ref={root} className="mt-10">
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0a0a0a] [background-image:radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:22px_22px]">
        <svg viewBox="0 0 1000 600" className="block w-full select-none" role="group" aria-label="Interactive prototype: components assembling into the glasses">
          {/* Glasses silhouette: front frame, right temple and ear hook */}
          <g>
            <rect x={52} y={215} width={246} height={190} rx={46} fill="rgba(255,255,255,0.035)" stroke="#1c1c1c" strokeWidth={26} />
            <rect x={52} y={215} width={246} height={190} rx={46} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={1} />
            <rect x={295} y={250} width={610} height={100} rx={14} fill="#161616" stroke="rgba(255,255,255,0.12)" strokeWidth={1} />
            <path d="M890 300 Q968 300 972 360 L972 410" fill="none" stroke="#161616" strokeWidth={44} strokeLinecap="round" />
            {/* perfboard */}
            <rect id="proto-board" x={300} y={258} width={540} height={84} rx={6} fill="#a9772f" opacity={0.25} />
          </g>

          {/* Floating -> assembled components */}
          {parts.map((p, i) => (
            <g
              key={p.n}
              data-part
              opacity={0}
              role="button"
              tabIndex={ready ? 0 : -1}
              aria-label={p.n}
              onClick={() => select(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  select(i);
                }
              }}
              style={{ cursor: ready ? "pointer" : "default", outline: "none" }}
            >
              <g data-bob>
                {p.art}
                <rect x={-p.w / 2 - 8} y={-p.h / 2 - 8} width={p.w + 16} height={p.h + 16} fill="transparent" />
              </g>
            </g>
          ))}

          {/* Overlay: ring, ripple, badges, connector */}
          <rect
            ref={ring}
            x={parts[0].cx - parts[0].w / 2 - 9}
            y={parts[0].cy - parts[0].h / 2 - 9}
            width={parts[0].w + 18}
            height={parts[0].h + 18}
            rx={10}
            fill="none"
            stroke="#ff5500"
            strokeWidth={2.5}
            opacity={0}
            pointerEvents="none"
          />
          <circle ref={ripple} cx={0} cy={0} r={6} fill="none" stroke="#ff5500" strokeWidth={3} opacity={0} pointerEvents="none" />
          {sel && ready && (
            <line
              key={part}
              className="proto-line"
              x1={sel.cx}
              x2={sel.cx}
              y1={above ? sel.cy - sel.h / 2 - 10 : sel.cy + sel.h / 2 + 10}
              y2={above ? 158 : 418}
              stroke="#ff5500"
              strokeWidth={2}
              strokeDasharray="5 5"
              pointerEvents="none"
            />
          )}
          {parts.map((p, i) => (
            <g
              key={`b-${p.n}`}
              transform={`translate(${p.cx - p.w / 2 + 2} ${p.cy - p.h / 2 - 4})`}
              style={{ opacity: ready ? 1 : 0, transition: "opacity .5s ease", cursor: "pointer" }}
              pointerEvents={ready ? "auto" : "none"}
              onClick={() => select(i)}
            >
              <circle r={11} fill={part === i ? "#ff5500" : "#000"} stroke={part === i ? "#ff5500" : "rgba(255,255,255,0.8)"} strokeWidth={1.5} />
              <text y={4} textAnchor="middle" fontSize={11} fontWeight={800} fill={part === i ? "#000" : "#fff"}>{i + 1}</text>
            </g>
          ))}
        </svg>

        {/* Short explanation, anchored near the selected component (desktop) */}
        {sel && ready && (
          <div
            className="pointer-events-none absolute hidden w-[min(22rem,48%)] md:block"
            style={{
              left: `${clamp(sel.cx / 10, 25, 75)}%`,
              transform: "translateX(-50%)",
              ...(above ? { bottom: "75%" } : { top: "71.7%" }),
            }}
          >
            <div key={part} className="proto-pop rounded-2xl border border-brand/50 bg-black/85 p-4 backdrop-blur">
              <p className="text-[10px] font-bold uppercase tracking-widest text-brand">
                Part {part + 1} of {parts.length}
              </p>
              <h3 className="mt-1 text-lg font-bold leading-tight">{sel.n}</h3>
              <p className="mt-1 text-sm leading-relaxed text-white/70">{sel.d}</p>
            </div>
          </div>
        )}

        {/* Animated tour cursor */}
        <div ref={cursor} className="pointer-events-none absolute z-20 opacity-0" style={{ left: "62%", top: "96%", transformOrigin: "0 0" }}>
          <svg width={28} height={28} viewBox="0 0 24 24" className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
            <path d="M3 2l7.5 19 2.6-7.9L21 10.5z" fill="#fff" stroke="#000" strokeWidth={1.2} strokeLinejoin="round" />
          </svg>
        </div>

        <div className="absolute left-4 top-4 rounded-full border border-white/15 bg-black/60 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-white/70 backdrop-blur">
          {!ready ? "Parts floating in…" : touring ? "Auto tour · click to take over" : "Click a part"}
        </div>
      </div>

      {/* Mobile explanation card */}
      <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur md:hidden">
        {sel ? (
          <>
            <p className="text-xs font-bold uppercase tracking-widest text-brand">Part {part + 1} of {parts.length}</p>
            <h3 className="mt-1 text-xl font-bold">{sel.n}</h3>
            <p className="mt-1 text-white/70">{sel.d}</p>
          </>
        ) : (
          <p className="text-white/60">Tap a part to see what it does.</p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {parts.map((p, i) => (
          <button
            key={p.n}
            onClick={() => select(i)}
            className={`rounded-full border px-3 py-1.5 text-sm transition ${
              part === i ? "border-brand bg-brand/15 text-white" : "border-white/15 text-white/60 hover:border-white/40"
            }`}
          >
            {i + 1}. {p.n}
          </button>
        ))}
        <span className="mx-1 hidden h-5 w-px bg-white/15 sm:block" />
        <button
          onClick={() => ready && api.current?.startTour()}
          className="rounded-full border border-white/15 px-3 py-1.5 text-sm text-white/80 transition hover:border-white/40"
        >
          ▶ Auto tour
        </button>
        <button
          onClick={() => api.current?.replay()}
          className="rounded-full bg-brand px-3 py-1.5 text-sm font-semibold text-black transition hover:brightness-110"
        >
          ↻ Replay animation
        </button>
      </div>
    </div>
  );
}
