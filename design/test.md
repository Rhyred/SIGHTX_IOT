# Checklist validasi desain mekanik

Checklist ini disiapkan untuk meninjau model Blender, STL, hasil cetak, dan
perakitan SIGHTX. Belum ada hasil yang dianggap lulus sampai bukti dan kondisi
uji dicatat.

## 1. Sumber dan ekspor

- [ ] Tentukan file Blender yang menjadi sumber desain terkini:
      `Desain_Frame.blend` / `Desain_Frame._printblend.blend` / lainnya.
- [ ] Catat alasan pemilihan sumber dan revisi Blender yang digunakan.
- [ ] Pastikan ekspor STL berasal dari revisi tersebut dan nama file sesuai
      daftar pada [dokumentasi desain](README.md#komponen-pada-ekspor-terpisah).
- [ ] Pastikan file cadangan `Desain_Frame.blend1` tidak keliru diperlakukan
      sebagai sumber terbaru.
- [ ] Catat tanggal ekspor, operator, serta perubahan sejak ekspor sebelumnya.

## 2. Pemeriksaan mesh dan slicer

Untuk setiap STL yang akan dicetak:

- [ ] Impor mesh dan pastikan satuan serta skala terkonfirmasi; STL tidak
      membawa informasi satuan.
- [ ] Periksa orientasi, ukuran, sisi kiri/kanan, lubang, dinding tipis, dan
      permukaan yang seharusnya bersentuhan.
- [ ] Jalankan pemeriksaan mesh pada Blender atau slicer; catat peringatan dan
      keputusan perbaikannya.
- [ ] Tinjau kebutuhan support dan risiko deformasi untuk orientasi cetak yang
      dipilih.
- [ ] Cocokkan bahan aktual dengan label PLA, TPU, atau MAL pada nama file.
      Konfirmasi arti `MAL` sebelum memilih bahan untuk bagian tersebut.
- [ ] Simpan nama slicer, profil, tinggi layer, infill, support, orientasi, dan
      estimasi waktu/bahan.

| Komponen/berkas | Satuan & skala | Mesh | Orientasi | Bahan aktual | Hasil/catatan |
|---|---|---|---|---|---|
| 01 Front Frame | | | | | |
| 02 Right Temple Shell | | | | | |
| 03 Right Temple Top | | | | | |
| 04 Right Electronics Cover | | | | | |
| 05 Left Temple Shell | | | | | |
| 06 Left Temple Top | | | | | |
| 07 Left Electronics Cover | | | | | |
| 08 Rear Goggle Strap | | | | | |
| 09 Right Inner Comfort Foam | | | | | |
| 10 Left Inner Comfort Foam | | | | | |

## 3. Pemeriksaan cetak dan perakitan

- [ ] Catat printer, bahan dan batch, setelan aktual, tanggal, serta identitas
      orang yang melakukan pemeriksaan.
- [ ] Periksa cacat cetak, retak, warping, tepi tajam, dan area yang dapat
      mengganggu kenyamanan atau keselamatan pemakai.
- [ ] Cocokkan frame dan tangkai kiri/kanan; pastikan penutup dapat dipasang dan
      dilepas tanpa merusak bagian.
- [ ] Periksa ruang untuk papan, sensor, kabel, aktuator, dan akses servis
      terhadap komponen yang benar-benar digunakan.
- [ ] Periksa bidang pandang dan jalur optik sensor setelah komponen terpasang.
- [ ] Uji kecocokan, kestabilan, dan kenyamanan pada pemakaian terbatas sebelum
      uji lapangan.
- [ ] Catat hasil ukur, foto, bagian yang gagal, perubahan CAD, serta nomor
      revisi yang diuji.

## Catatan hasil

| Tanggal | Revisi desain | Printer/bahan | Hasil | Tindakan/tautan bukti |
|---|---|---|---|---|
| | | | Belum diuji | |