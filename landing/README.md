# Smart Glasses — landing page

Landing page produk SIGHTX bergaya scrollytelling: kacamata 3D prosedural yang bergerak mengikuti scroll, section fitur (jarak, lokasi, feedback), foto prototipe dengan titik interaktif, spesifikasi, FAQ, dan form early access.

Stack: Next.js (App Router), TypeScript, Tailwind CSS, Three.js (`@react-three/fiber`, `@react-three/drei`), GSAP ScrollTrigger.

## Menjalankan

Jalankan dari folder `landing/` (butuh Node.js 20.19+ atau 22.12+).

```powershell
cd landing
npm.cmd ci
npm.cmd run dev
```

Buka `http://localhost:3000`. Build produksi: `npm.cmd run build` lalu `npm.cmd run start`.

## Struktur

| Path | Isi |
|---|---|
| `app/` | Layout, halaman, dan CSS global |
| `components/Experience.tsx` | Semua section dan animasi scroll |
| `components/Glasses.tsx` | Model 3D kacamata (geometri prosedural) |
| `components/Scene.tsx` | Canvas, lampu, dan environment |
| `lib/rig.ts` | Keyframe posisi dan rotasi kacamata per section, pilihan warna frame |
| `public/prototype.webp` | Foto prototipe |

Aplikasi ini terpisah dari dashboard di `frontend/`.
