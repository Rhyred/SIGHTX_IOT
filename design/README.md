# Desain mekanik SIGHTX

Folder ini menyimpan model CAD kacamata SIGHTX dan mesh STL untuk persiapan
cetak 3D. Isi folder merupakan artefak desain; keberadaan file tidak berarti
komponen sudah dicetak, dirakit, atau divalidasi secara fisik.

## Isi folder

| File/folder | Keterangan |
|---|---|
| `Desain_Frame.blend` | File proyek Blender untuk desain frame. |
| `Desain_Frame._printblend.blend` | File Blender dengan nama varian `printblend`; status dan perbedaannya dari file utama perlu dikonfirmasi sebelum dipakai sebagai sumber ekspor. |
| `Desain_Frame.blend1` | File cadangan Blender. |
| `Desain_Frame.stl` | Ekspor STL tunggal dari desain frame. |
| `SIGHTX_STL_Export/` | Ekspor STL per komponen, dengan penamaan urut dan label material pada nama file. |
| `test.md` | Checklist pemeriksaan mesh, persiapan cetak, dan perakitan. |

## Komponen pada ekspor terpisah

| No. | File | Bagian | Label material pada nama |
|---:|---|---|---|
| 01 | `01_Front_Frame_PLA.stl` | Frame depan | PLA |
| 02 | `02_Right_Temple_Shell_PLA.stl` | Cangkang tangkai kanan | PLA |
| 03 | `03_Right_Temple_Top_PLA.stl` | Bagian atas tangkai kanan | PLA |
| 04 | `04_Right_Electronics_Cover_PLA.stl` | Penutup elektronik kanan | PLA |
| 05 | `05_Left_Temple_Shell_PLA.stl` | Cangkang tangkai kiri | PLA |
| 06 | `06_Left_Temple_Top_PLA.stl` | Bagian atas tangkai kiri | PLA |
| 07 | `07_Left_Electronics_Cover_PLA.stl` | Penutup elektronik kiri | PLA |
| 08 | `08_Rear_Goggle_Strap_TPU.stl` | Tali belakang | TPU |
| 09 | `09_Right_Inner_Comfort_Foam_MAL.stl` | Bantalan kenyamanan dalam kanan | MAL |
| 10 | `10_Left_Inner_Comfort_Foam_MAL.stl` | Bantalan kenyamanan dalam kiri | MAL |

Label material berasal dari nama file, bukan spesifikasi material yang telah
diverifikasi. Arti label `MAL` belum dijelaskan dan perlu dikonfirmasi. Cocokkan
material, orientasi, dukungan, dan toleransi dengan printer serta bahan yang
benar-benar digunakan.

## Ukuran mesh

Dimensi berikut adalah rentang sumbu X/Y/Z dari vertex pada STL komponen, dalam
satuan koordinat mesh. STL tidak menyimpan satuan fisik; angka ini **bukan**
konfirmasi ukuran milimeter. Verifikasi unit dan skala di Blender atau slicer
sebelum mencetak.

| File | Rentang X × Y × Z |
|---|---:|
| `01_Front_Frame_PLA.stl` | 146.200 × 22.839 × 46.000 |
| `02_Right_Temple_Shell_PLA.stl` | 22.100 × 120.200 × 13.956 |
| `03_Right_Temple_Top_PLA.stl` | 13.764 × 100.800 × 11.300 |
| `04_Right_Electronics_Cover_PLA.stl` | 20.000 × 81.000 × 2.200 |
| `05_Left_Temple_Shell_PLA.stl` | 22.100 × 120.200 × 13.956 |
| `06_Left_Temple_Top_PLA.stl` | 13.764 × 100.800 × 11.300 |
| `07_Left_Electronics_Cover_PLA.stl` | 20.000 × 81.000 × 2.200 |
| `08_Rear_Goggle_Strap_TPU.stl` | 146.851 × 84.517 × 22.000 |
| `09_Right_Inner_Comfort_Foam_MAL.stl` | 15.800 × 85.200 × 2.200 |
| `10_Left_Inner_Comfort_Foam_MAL.stl` | 15.800 × 85.200 × 2.200 |

## Alur kerja yang disarankan

1. Buka file Blender yang sudah dipastikan sebagai sumber desain terkini.
   Bandingkan dengan varian `printblend` dan periksa riwayat/perubahan sebelum
   memilih salah satunya.
2. Periksa skala, orientasi, geometri, ruang komponen elektronik, dudukan sensor,
   jalur kabel, dan pasangan sisi kiri/kanan.
3. Ekspor ulang bagian yang berubah ke `SIGHTX_STL_Export/` dengan nama bagian
   dan label material yang konsisten. Jangan menimpa ekspor sebelum memastikan
   sumber dan orientasinya.
4. Buka setiap STL di slicer yang dituju. Konfirmasi satuan, ukuran, orientasi,
   kebutuhan support, dan tidak adanya peringatan mesh.
5. Catat setelan slicer, printer, bahan aktual, revisi sumber Blender, serta
   hasil pemeriksaan pada [checklist desain](test.md).
6. Setelah cetak, uji kecocokan antarbagian dan terhadap komponen elektronik
   aktual sebelum menyatakan desain siap digunakan.

Dokumen terkait: [spesifikasi hardware](../docs/HARDWARE-SPECIFICATION.md) dan
[gambar referensi hardware](../docs/assets/hardware/).
