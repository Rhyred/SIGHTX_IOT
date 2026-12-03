# HARDWARE-SPECIFICATION — SIGHTX IoT System

Status **Draft M0 untuk review**. Dokumen ini mencatat target komponen dan pemeriksaan awal M1. Ketersediaan, revisi modul, pin, dan hasil ukur masih perlu dicatat pada inventaris fisik. [PRD-IOT](PRD-IOT.md)

## 3. Inventaris komponen

| Komponen | Target PRD | Bukti yang dibutuhkan sebelum desain dikunci |
|---|---|---|
| Gateway | Raspberry Pi 5 4 GB | Identitas unit, catu daya, pendinginan, media penyimpanan, dan adapter jaringan yang tersedia. |
| Pengendali | ESP32 | Varian, nomor papan, skematik, batas pin, dan jalur pemrograman/debug. TBD-01/20. |
| Sensor jarak | VL53L1X | Produsen dan revisi carrier, tegangan modul, pull-up I²C, akses XSHUT, serta library dan versinya. |
| Sensor sentuh | TTP223 | Revisi modul, mode output dan polaritas, level logika, serta perilaku startup. |
| Aktuator getar | Motor getar | Model motor, kebutuhan arus saat start dan operasi, data driver, dan metode pengukuran. TBD-05. |
| Indikator suara | Buzzer | Model aktif/pasif, kebutuhan tegangan/arus, dan frekuensi yang didukung. TBD-04. |
| Catu daya dan bentuk fisik | TBD-03/06 | Jenis catu, proteksi, pengisian bila relevan, mounting sensor, dan jendela optik. |

## 4. Sensor jarak dan antarmuka

1. Cocokkan datasheet sensor dengan skematik carrier yang dipakai untuk menetapkan suplai, level logika, pull-up I²C, serta akses XSHUT. Catat perbedaan antara spesifikasi IC dan modul.
2. Setelah varian ESP32 dipilih, petakan fungsi SDA, SCL, XSHUT, input sentuh, dan sinyal kontrol aktuator. Periksa pin boot, fungsi bawaan papan, serta keadaan keluaran saat reset.
3. Kunci versi library dan verifikasi tabel status mentah terhadap `valid`, `no_target`, `unreliable`, dan `error`. Ukur periode data aktual untuk setiap pasangan mode dan timing yang akan ditawarkan.

Kinerja sensor bergantung pada kondisi optik dan konfigurasi pengukuran. Gunakan datasheet untuk menentukan kondisi pengukuran awal dan ukur kembali dengan modul serta enclosure yang dipilih. [Datasheet VL53L1X, §7](https://www.st.com/resource/en/datasheet/vl53l1x.pdf)

## 5. Keterbatasan sensing dan data karakterisasi

Karakterisasi dilakukan dengan variasi permukaan, sudut, cahaya sekitar, jarak, dan ROI. Catat area yang tidak tercakup, misalnya benda di luar bidang pandang serta perubahan ketinggian di luar orientasi sensor. Catat distribusi jarak, persentase `no_target` dan `unreliable`, serta kondisi ketika rintangan tidak terdeteksi. Hasilnya menjadi dasar pemilihan ambang, arah pemasangan, dan kebijakan TBD-13. [R-01…R-03](RISK-REGISTER.md#31-keselamatan-dan-sensing) · [TC-HW-009](TESTING-PLAN.md#6-uji-hardware-hw--hil)

## 6. Sentuhan, umpan balik, dan daya

- Uji TTP223 bersama enclosure dan saat motor bergerak. Usulan gestur adalah ketuk untuk mengubah mute buzzer dan tekan lama untuk meminta status. Ukur salah-picu dan salah-lewat sebelum menyetujui TBD-12.
- Verifikasi driver motor dan buzzer berdasarkan tipe beban serta arus aktual. Ukur rel daya, arus, dan reset saat aktuator mulai dan saat keduanya aktif. Tetapkan keputusan catu dan driver berdasarkan hasil tersebut.
- Jalankan pola jarak, pola fault, dan mute di meja uji. Uji bahwa mute buzzer tetap mempertahankan getaran pada `danger` dan gangguan jaringan tidak mengubah umpan balik lokal. [Persyaratan keselamatan](PRD-IOT.md#1110-safety-and-offline-reliability-fr-saf)

## 12. Pemeriksaan awal BENCH

- [ ] Catat SKU papan, carrier dan aktuator, skematik yang digunakan, versi library, serta peta pin yang telah diperiksa.
- [ ] Catat sumber daya dan alat ukur, lalu periksa keadaan keluaran saat boot dan reset.
- [ ] Verifikasi sensor I²C dan pembacaan awal. Uji sentuh dan aktuator dengan prosedur TC-HW-001…005.
- [ ] Jalankan uji waktu boot, latensi lokal, kehilangan sensor dan WiFi, serta pemulihan. Simpan bukti dan kondisi ukur sesuai format TESTING-PLAN §13.

## 13. Referensi verifikasi komponen

Tambahkan skematik carrier VL53L1X, manual papan ESP32, datasheet TTP223 dan aktuator, serta panduan catu daya Pi setelah model teridentifikasi. Periksa nilai tegangan, arus, pull-up, interval pengukuran, serta pin startup terhadap dokumen varian yang benar. [Datasheet sensor VL53L1X](https://www.st.com/resource/en/datasheet/vl53l1x.pdf)

## Gambar referensi proyek

- [Blueprint modular](assets/hardware/SIGHTX%20Modular%20Smart%20Glasses%20Blueprint.png)
- [Skematik rancangan](assets/hardware/SIGHTX%20Smart%20Glasses%20Engineering%20Schematic.png)
- [Gambar referensi 1](assets/hardware/ChatGPT%20Image%20Dec%203%2C%202026%2C%2006_44_06%20PM-1.png)
- [Gambar referensi 2](assets/hardware/ChatGPT%20Image%20Dec%203%2C%202026%2C%2006_44_07%20PM-2.png)
