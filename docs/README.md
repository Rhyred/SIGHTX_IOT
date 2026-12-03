# Dokumentasi SIGHTX

Dashboard React saat ini menggunakan simulator browser. PRD dan spesifikasi di bawah mendefinisikan target integrasi dengan gateway dan perangkat. Status implementasi dan keputusan yang masih terbuka tercatat di PRD. [Status repositori](PRD-IOT.md#3-hasil-analisis-repositori) · [Review M0](PRD-IOT.md#161-gerbang-review-sebelum-integrasi-dashboard)

## Panduan penggunaan

| Dokumen | Isi |
|---|---|
| [README proyek](../README.md) | Cara instalasi, menjalankan dashboard, dan membuat build |
| [Panduan dashboard simulasi](DASHBOARD-SIMULATION.md) | Akun, skenario perangkat, tindakan operator, dan cakupan simulasi |

## Produk dan desain

| Dokumen | Isi |
|---|---|
| [PRD](PRD-IOT.md) | Ruang lingkup, kebutuhan, kriteria penerimaan, dan milestone |
| [Arsitektur sistem](SYSTEM-ARCHITECTURE.md) | Aliran data, mesin status, dan pemulihan layanan |
| [Spesifikasi hardware](HARDWARE-SPECIFICATION.md) | Inventaris, pemeriksaan meja uji, dan referensi gambar |
| [Desain mekanik dan file CAD](../design/README.md) | Model Blender, daftar bagian STL, ukuran mesh, dan alur persiapan cetak |
| [Checklist validasi desain](../design/test.md) | Pemeriksaan mesh, pencetakan, dan perakitan |
| [Spesifikasi software](SOFTWARE-SPECIFICATION.md) | Struktur kode saat ini dan rancangan firmware, backend, frontend, serta deployment |
| [Spesifikasi UI/UX](UI-UX-SPECIFICATION.md) | Perilaku target, sketsa layar, dan aksesibilitas |

## Kontrak integrasi

| Dokumen | Isi |
|---|---|
| [Protokol MQTT](MQTT-PROTOCOL.md) | Topik, identitas sesi, pengiriman ulang, dan ACL |
| [Spesifikasi API](API-SPECIFICATION.md) | REST, WebSocket, otorisasi, dan galat |
| [Desain database](DATABASE-DESIGN.md) | Model PostgreSQL, normalisasi waktu, agregasi, dan retensi |

## Verifikasi

| Dokumen | Isi |
|---|---|
| [Rencana pengujian](TESTING-PLAN.md) | Skenario uji, lingkungan SIM/BENCH/FIELD, dan format bukti |
| [Daftar risiko](RISK-REGISTER.md) | Risiko, mitigasi, pemilik, dan cara verifikasi |

Saat meninjau perubahan, gunakan ID kebutuhan PRD untuk menelusuri spesifikasi dan kasus uji. Catat perubahan kontrak serta keputusan desain pada dokumen terkait. [Matriks keterlacakan](PRD-IOT.md#18-keterlacakan-ringkas)
