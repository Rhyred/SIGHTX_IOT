
import { lazy, Suspense } from "react";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { frameOptions, keyframes, palette, rig } from "./rig";
import PrototypeStage from "./PrototypeStage";

const Scene = lazy(() => import("./Scene"));

// Where the SIGHTX dashboard (frontend/) is served. Override with VITE_DASHBOARD_URL.
const DASHBOARD_URL = import.meta.env.VITE_DASHBOARD_URL ?? "/dashboard/";

const H = "font-black tracking-tighter leading-[0.95]";
const EYEBROW = "mb-5 text-xs font-semibold uppercase tracking-[0.3em] text-brand";
const BODY = "mt-6 max-w-md text-lg leading-relaxed text-white/70";

const useCases = [
  { t: "Assistive navigation", d: "Distance and location cues through touch and sound, made for people who are blind or have low vision." },
  { t: "Obstacle awareness", d: "A quiet alert when something gets too close, indoors or out." },
  { t: "Everyday mobility", d: "Walk, commute and explore without staring at a phone." },
  { t: "Maker & research", d: "A hackable platform. Print it, open it, rebuild it your way." },
];

const steps = [
  { t: "Sense", d: "A distance sensor at the front corner and a GPS module on the temple pick up obstacles and your position." },
  { t: "Think", d: "A single ESP32-C3 reads both sensors, decides what matters, and can talk to your phone over Bluetooth or Wi-Fi." },
  { t: "Respond", d: "A vibration motor and a buzzer answer back, silently or with a tone. Nothing to look at." },
];

const dims: [string, string][] = [
  ["Frame width", "~150 mm"],
  ["Frame height", "~42 mm"],
  ["Temple length", "~135 mm"],
  ["Temple thickness", "~12–14 mm"],
];

const printed = [
  "Front frame",
  "Left temple shell",
  "Right temple shell",
  "Left temple top cover",
  "Right temple top cover",
  "Left electronics cover",
  "Right electronics cover",
];

const electronics: [string, string][] = [
  ["ESP32-C3 Super Mini (Wi-Fi + BLE)", "×1"],
  ["VL53L1X ToF distance sensor (TOF400C)", "×1"],
  ["ATGM336H GPS + BeiDou module, ceramic patch antenna", "×1"],
  ["Mini DC-DC step-up boost converter, 1.5 A", "×1"],
  ["TP4056 Li-ion charger, USB-C 1 A", "×1"],
  ["TP4056 Li-ion charger, Micro-USB 1 A", "×1"],
  ["TIP41C power transistor (load driver)", "×1"],
  ["Flat Li-Po battery", "×1"],
  ["Vibration motor and buzzer", "as fitted"],
  ["Resistors 1/4 W 1 %, heatshrink 1 mm, jumper wire", "as needed"],
];

const assembly = [
  "Solder the electronics onto the perfboard.",
  "Insulate and route the wires with heatshrink.",
  "Mount the board, GPS and battery on the temple.",
  "Attach both temples to the front frame and test.",
];

const faq: [string, string][] = [
  ["Is there a display?", "No. Smart Glasses talk to you through vibration and sound, so your view stays clear."],
  ["How does it help with navigation?", "A GPS module tracks where you are, and a distance sensor watches what's ahead. Cues reach you through vibration and sound."],
  ["Does it need a phone?", "It can connect to your phone over Bluetooth or Wi-Fi through the onboard ESP32-C3."],
  ["How is it charged?", "Through a USB-C or Micro-USB charging module into a flat Li-Po battery at the back of the temple."],
  ["Can I print it myself?", "Yes. The enclosure is modular and made for desktop 3D printers. Files and a build guide are coming."],
  ["How long does the battery last?", "Real-world runtime will be published after testing."],
  ["Is it for sale?", "Not yet. Join the early access list and we'll tell you first."],
];

export default function Experience() {
  const main = useRef<HTMLElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState("black");
  const [sent, setSent] = useState(false);

  const pick = (id: string) => {
    const o = frameOptions.find((f) => f.id === id)!;
    palette.front = o.front;
    palette.temple = o.temple;
    setActive(id);
  };

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    Object.assign(rig, keyframes[0]);

    const ctx = gsap.context(() => {
      const sections = gsap.utils.toArray<HTMLElement>("[data-sec]");

      // Glasses move between keyframes as each section scrolls into place.
      sections.forEach((sec, i) => {
        if (i === 0 || !keyframes[i]) return;
        gsap.fromTo(
          rig,
          { ...keyframes[i - 1] },
          {
            ...keyframes[i],
            ease: "none",
            immediateRender: false,
            scrollTrigger: {
              trigger: sec,
              start: "top bottom",
              end: "top 20%",
              scrub: reduce ? true : 0.8,
            },
          }
        );
      });

      // Giant hero word fades out as you scroll away.
      gsap.to("#bgword", {
        opacity: 0,
        yPercent: -15,
        ease: "none",
        scrollTrigger: { trigger: sections[0], start: "top top", end: "bottom top", scrub: true },
      });

      // Text reveals.
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          y: reduce ? 0 : 50,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" },
        });
      });

      // Range counter in the sensing section.
      const val = { v: 0 };
      gsap.to(val, {
        v: 4,
        ease: "none",
        scrollTrigger: { trigger: "#sense", start: "top 70%", end: "center 40%", scrub: true },
        onUpdate: () => {
          if (counter.current) counter.current.textContent = val.v.toFixed(1);
        },
      });
    }, main);

    return () => ctx.revert();
  }, []);

  const textSide = (side: "l" | "r") =>
    `relative z-10 w-full max-w-xl ${side === "l" ? "md:mr-auto" : "md:ml-auto"}`;
  const sec = "relative flex min-h-screen items-end md:items-center px-6 py-24 md:px-16";
  const fade = "pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent md:hidden";
  const card = "rounded-2xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur";

  return (
    <>
      {/* Giant background word (behind the 3D canvas) */}
      <div
        id="bgword"
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center select-none"
      >
        <span className="text-[24vw] font-black leading-none tracking-tighter text-white/[0.06]">GLASSES</span>
      </div>

      <Suspense fallback={null}><Scene /></Suspense>

      {/* Navbar */}
      <nav className="fixed inset-x-0 top-0 z-50 flex h-14 items-center justify-between border-b border-white/10 bg-black/40 px-6 backdrop-blur-xl md:px-10">
        <a href="#top" className="flex items-center gap-2 text-sm font-bold tracking-tight">
          <span className="h-2.5 w-2.5 rounded-full bg-brand" />
          Smart Glasses
        </a>
        <div className="flex items-center gap-2 md:gap-3">
          <a
            href={DASHBOARD_URL}
            className="rounded-full border border-white/25 px-4 py-1.5 text-sm font-semibold text-white transition hover:border-brand hover:text-brand"
          >
            Dashboard
          </a>
          <a
            href="#cta"
            className="rounded-full bg-brand px-4 py-1.5 text-sm font-semibold text-black transition hover:brightness-110"
          >
            <span className="hidden sm:inline">Get Early Access</span>
            <span className="sm:hidden">Early Access</span>
          </a>
        </div>
      </nav>

      <main ref={main} id="top" className="relative z-10">
        {/* 0 — Hero */}
        <section data-sec className="relative flex min-h-screen items-end justify-center px-6 pb-16 text-center md:pb-20">
          <div className="max-w-5xl">
            <p data-reveal className={EYEBROW}>Introducing</p>
            <h1 data-reveal className={`${H} text-5xl sm:text-7xl lg:text-8xl`}>
              See the world.
              <br />
              <span className="text-brand">Feel what&apos;s near.</span>
            </h1>
            <p data-reveal className="mx-auto mt-6 max-w-xl text-base text-white/70 md:text-lg">
              Navigation glasses that sense obstacles, track your location, and guide you through touch and sound.
              No screen.
            </p>
          </div>
        </section>

        {/* 1 — Intro */}
        <section data-sec className={sec}>
          <div className={fade} />
          <div className={textSide("l")}>
            <p data-reveal className={EYEBROW}>The idea</p>
            <h2 data-reveal className={`${H} text-5xl md:text-7xl`}>
              Eyewear that guides.
            </h2>
            <p data-reveal className={BODY}>
              Smart Glasses look like the pair you already wear. Inside, they help people who are blind or have
              low vision find their way, with distance to obstacles and your location delivered as vibration and
              sound instead of a screen.
            </p>
          </div>
        </section>

        {/* 2 — Modular */}
        <section data-sec className={sec}>
          <div className={fade} />
          <div className={textSide("r")}>
            <p data-reveal className={EYEBROW}>Modular by design</p>
            <h2 data-reveal className={`${H} text-5xl md:text-7xl`}>
              Built to be <span className="text-brand">opened.</span>
            </h2>
            <p data-reveal className={BODY}>
              A 3D-printable frame in a handful of parts. Covers pop off, temples detach, and every piece can
              be repaired, reprinted or remixed.
            </p>
          </div>
        </section>

        {/* 3 — Sense */}
        <section id="sense" data-sec className={sec}>
          <div className={fade} />
          <div className={textSide("l")}>
            <p data-reveal className={EYEBROW}>Awareness</p>
            <h2 data-reveal className={`${H} text-5xl md:text-7xl`}>
              It knows what&apos;s ahead.
            </h2>
            <div data-reveal className="mt-8 flex items-baseline gap-3">
              <span ref={counter} className="text-8xl font-black tabular-nums tracking-tighter text-brand md:text-9xl">
                0.0
              </span>
              <span className="text-3xl font-bold text-white/80">m</span>
            </div>
            <p data-reveal className={BODY}>
              A laser time-of-flight sensor on the front corner reads the distance to whatever is in front of
              you, in real time.
            </p>
          </div>
        </section>

        {/* 4 — Location */}
        <section data-sec className={sec}>
          <div className={fade} />
          <div className={textSide("l")}>
            <p data-reveal className={EYEBROW}>Location</p>
            <h2 data-reveal className={`${H} text-5xl md:text-7xl`}>
              It knows <span className="text-brand">where you are.</span>
            </h2>
            <p data-reveal className={BODY}>
              A dual-mode GPS and BeiDou module lies flat on top of the temple and tracks your position, so
              direction and navigation cues can reach you as you walk.
            </p>
            <div data-reveal className="mt-8 flex flex-wrap gap-2">
              {["GPS + BeiDou", "Ceramic patch antenna", "Works outdoors"].map((c) => (
                <span key={c} className="rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-sm text-white/80">
                  {c}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 5 — Feel */}
        <section data-sec className={sec}>
          <div className={fade} />
          <div className={textSide("r")}>
            <p data-reveal className={EYEBROW}>Feedback</p>
            <h2 data-reveal className={`${H} text-5xl md:text-7xl`}>
              Feel the way.
              <br />
              Hear the cue.
            </h2>
            <div data-reveal className="mt-8 grid gap-3">
              {[
                ["Haptic", "A gentle vibration you feel, never see."],
                ["Sound", "A soft tone that says what a glance can't."],
                ["Phone link", "Bluetooth and Wi-Fi to connect with your phone."],
              ].map(([t, d]) => (
                <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur">
                  <p className="text-sm font-bold uppercase tracking-widest text-brand">{t}</p>
                  <p className="mt-1 text-white/70">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6 — Customize */}
        <section data-sec className="relative flex min-h-screen flex-col justify-between px-6 pb-16 pt-28 text-center md:px-16">
          <div>
            <p data-reveal className={EYEBROW}>Make it yours</p>
            <h2 data-reveal className={`${H} text-5xl md:text-8xl`}>
              Your frame. <span className="text-brand">Your colors.</span>
            </h2>
          </div>
          <div data-reveal className="mx-auto flex flex-wrap items-center justify-center gap-3">
            {frameOptions.map((o) => (
              <button
                key={o.id}
                onClick={() => pick(o.id)}
                aria-pressed={active === o.id}
                className={`flex items-center gap-3 rounded-full border px-5 py-3 text-sm font-semibold backdrop-blur transition ${
                  active === o.id
                    ? "border-brand bg-brand/15 text-white"
                    : "border-white/15 bg-white/5 text-white/70 hover:border-white/40"
                }`}
              >
                <span className="h-5 w-5 rounded-full border border-white/30" style={{ background: o.swatch }} />
                {o.name}
              </button>
            ))}
          </div>
        </section>

        {/* 7 — How it works */}
        <section data-sec className="relative min-h-screen px-6 pb-24 pt-[52vh] md:px-16 md:pt-[48vh]">
          <div className="mx-auto max-w-6xl">
            <p data-reveal className={`${EYEBROW} text-center`}>How it works</p>
            <h2 data-reveal className={`${H} text-center text-5xl md:text-7xl`}>
              Sense. Think. <span className="text-brand">Respond.</span>
            </h2>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {steps.map((s, i) => (
                <div key={s.t} data-reveal className={card}>
                  <span className="text-5xl font-black text-brand/80">0{i + 1}</span>
                  <h3 className="mt-3 text-xl font-bold">{s.t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">{s.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 8 — Working prototype */}
        <section data-sec id="prototype" className="relative min-h-screen px-6 py-24 md:px-16">
          <div className="mx-auto max-w-6xl">
            <p data-reveal className={EYEBROW}>Working prototype</p>
            <h2 data-reveal className={`${H} text-5xl md:text-7xl`}>
              The real thing. <span className="text-brand">Up close.</span>
            </h2>
            <p data-reveal className={BODY}>
              Every module is soldered by hand onto a perfboard along the right temple. Watch the parts float in and snap into place, then click any module to see what it does.
            </p>

            <PrototypeStage />
          </div>
        </section>

        {/* 9 — Specs & build */}
        <section data-sec id="specs" className="relative min-h-screen px-6 py-24 md:px-16">
          <div className="mx-auto max-w-6xl">
            <p data-reveal className={EYEBROW}>Specs &amp; build</p>
            <h2 data-reveal className={`${H} text-5xl md:text-7xl`}>
              Small parts. <span className="text-brand">Big picture.</span>
            </h2>

            <div data-reveal className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 md:grid-cols-4">
              {dims.map(([k, v]) => (
                <div key={k} className="bg-black p-6">
                  <p className="text-3xl font-black text-brand md:text-4xl">{v}</p>
                  <p className="mt-1 text-xs uppercase tracking-widest text-white/50">{k}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div data-reveal className={card}>
                <h3 className="text-sm font-bold uppercase tracking-widest text-brand">3D-printed parts · 7</h3>
                <ul className="mt-4 space-y-2 text-white/75">
                  {printed.map((p) => (
                    <li key={p} className="flex justify-between border-b border-white/10 pb-2 text-sm">
                      <span>{p}</span>
                      <span className="text-white/40">×1</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div data-reveal className={card}>
                <h3 className="text-sm font-bold uppercase tracking-widest text-brand">Electronics</h3>
                <ul className="mt-4 space-y-2 text-white/75">
                  {electronics.map(([n, q]) => (
                    <li key={n} className="flex justify-between gap-4 border-b border-white/10 pb-2 text-sm">
                      <span>{n}</span>
                      <span className="shrink-0 text-white/40">{q}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <h3 data-reveal className="mt-16 text-2xl font-black tracking-tight md:text-3xl">Assembly in four steps</h3>
            <ol className="mt-6 grid gap-4 md:grid-cols-4">
              {assembly.map((a, i) => (
                <li key={a} data-reveal className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <span className="text-xs font-bold text-brand">STEP {i + 1}</span>
                  <p className="mt-2 text-sm leading-relaxed text-white/75">{a}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 10 — Use cases, open source, FAQ, CTA */}
        <section data-sec id="cta" className="relative min-h-screen px-6 pb-12 pt-24 md:px-16">
          <div className="mx-auto max-w-6xl">
            <h2 data-reveal className={`${H} text-center text-5xl md:text-7xl`}>
              Made for <span className="text-brand">more than looking.</span>
            </h2>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {useCases.map((u) => (
                <div key={u.t} data-reveal className={card}>
                  <h3 className="text-lg font-bold">{u.t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">{u.d}</p>
                </div>
              ))}
            </div>

            {/* Open source */}
            <div data-reveal className="mt-20 rounded-3xl border border-brand/40 bg-brand/10 p-8 text-center md:p-12">
              <p className={EYEBROW}>Open &amp; printable</p>
              <h3 className={`${H} text-4xl md:text-5xl`}>Print your own.</h3>
              <p className="mx-auto mt-4 max-w-lg text-white/70">
                All enclosure parts are designed for desktop 3D printers. Grab the files, follow the build guide, make it yours.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <a href="#" className="rounded-full bg-brand px-6 py-3 font-semibold text-black hover:brightness-110">
                  Download STL files
                </a>
                <a href="#" className="rounded-full border border-white/25 px-6 py-3 font-semibold hover:border-white/60">
                  Build guide
                </a>
              </div>
            </div>

            {/* FAQ */}
            <div className="mx-auto mt-20 max-w-3xl">
              <h3 data-reveal className={`${H} text-center text-4xl md:text-5xl`}>Questions</h3>
              <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
                {faq.map(([q, a]) => (
                  <details key={q} data-reveal className="group py-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between text-lg font-semibold">
                      {q}
                      <span className="ml-4 text-2xl text-brand transition group-open:rotate-45">+</span>
                    </summary>
                    <p className="mt-3 text-white/65">{a}</p>
                  </details>
                ))}
              </div>
            </div>

            <div data-reveal className="mx-auto mt-24 max-w-xl text-center">
              <h3 className={`${H} text-4xl md:text-6xl`}>
                Be first to <span className="text-brand">wear it.</span>
              </h3>
              {sent ? (
                <p className="mt-8 text-lg text-brand">Thanks — you&apos;re on the list.</p>
              ) : (
                <form
                  className="mt-8 flex flex-col gap-3 sm:flex-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSent(true);
                  }}
                >
                  <input
                    type="email"
                    required
                    placeholder="you@email.com"
                    className="flex-1 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-white outline-none placeholder:text-white/40 focus:border-brand"
                  />
                  <button className="rounded-full bg-brand px-6 py-3 font-semibold text-black transition hover:brightness-110">
                    Join the list
                  </button>
                </form>
              )}
            </div>

            <footer className="mt-24 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-sm text-white/40 sm:flex-row">
              <span>© 2026 Smart Glasses</span>
              <nav className="flex gap-5">
                <a href="#specs" className="hover:text-white">Specs</a>
                <a href="#prototype" className="hover:text-white">Prototype</a>
                <a href={DASHBOARD_URL} className="hover:text-white">Dashboard</a>
                <a href="#" className="hover:text-white">GitHub</a>
                <a href="#" className="hover:text-white">Contact</a>
              </nav>
            </footer>
          </div>
        </section>
      </main>
    </>
  );
}
