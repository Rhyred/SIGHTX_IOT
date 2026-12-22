
# SIGHTX IoT System

SIGHTX dirancang sebagai perangkat peringatan jarak berbasis ESP32 dengan sensor VL53L1X, input sentuh TTP223, motor getar, dan buzzer. Dashboard React + Vite + TypeScript sudah dapat dijalankan dengan data simulasi. Integrasi gateway Raspberry Pi 5, Mosquitto, FastAPI, PostgreSQL, dan perangkat fisik mengikuti milestone pengembangan. [Status proyek](docs/PRD-IOT.md#3-hasil-analisis-repositori)

## Menjalankan dashboard

Gunakan Node.js 20 mulai versi 20.19, atau Node.js 22.12 ke atas, beserta npm. Jalankan perintah ini dari root repositori.

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Buka alamat yang ditampilkan Vite, biasanya `http://localhost:5173`. Alamat itu menampilkan landing page Smart Glasses, dan dashboard ada di `http://localhost:5173/dashboard/` (tombol **Dashboard** di navbar landing). Keduanya satu aplikasi Vite dengan satu port. Sesi bawaan memakai akun simulasi Operator. Untuk mencoba peran lain atau mengubah kondisi sensor, ikuti [Panduan dashboard simulasi](docs/DASHBOARD-SIMULATION.md).

Untuk membuat dan meninjau build produksi, jalankan perintah ini di `frontend/`.

```powershell
npm.cmd run build
npm.cmd run preview
```

Hasil build berada di `frontend/dist/`. Server hosting perlu mengarahkan rute dashboard seperti `/dashboard/devices/sightx-01` ke `dashboard/index.html`. Landing page (`/`) tidak butuh pengarahan khusus. Alamat tombol Dashboard bisa diganti lewat `VITE_DASHBOARD_URL` (bawaannya `/dashboard/`).

## Struktur repositori

| Direktori                                                                      | Isi                                                                  |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| [docs/](docs/README.md)                                                         | PRD, spesifikasi, kontrak, risiko, rencana uji, dan panduan simulasi |
| [design/](design/README.md)                                                     | Model CAD Blender, ekspor STL per komponen, dan checklist validasi |
| [docs/assets/hardware/](docs/HARDWARE-SPECIFICATION.md#gambar-referensi-proyek) | Gambar referensi Smart Glasses                                       |
| [frontend/](frontend/package.json)                                              | Landing page (`/`) dan dashboard (`/dashboard/`), satu aplikasi Vite |

Di `frontend/src/`, folder `landing/` memuat landing page (React Three Fiber, GSAP, Tailwind). Folder `app/` memuat rute dan state sesi dashboard. Halaman dikelompokkan di `features/`, dengan instrumen bersama di `components/`, model data di `simulation/`, dan stylesheet di `styles/`. [Struktur perangkat lunak](docs/SOFTWARE-SPECIFICATION.md#2-struktur-repositori)
