# Panduan dashboard simulasi

Dashboard membuka sesi Operator dan menandai sumber data dengan label **Simulasi**. Perubahan konfigurasi, akun, dan riwayat tindakan tersimpan di browser untuk alamat aplikasi yang sedang dibuka. [Menjalankan dashboard](../README.md#menjalankan-dashboard)

## Memilih akun

Gunakan menu profil **Keluar / ganti peran**, pilih akun, lalu klik **Masuk**.

| Akun | Hal yang bisa dicoba |
|---|---|
| Pengamat | Ringkasan, detail perangkat, riwayat, pusat peringatan, diagnostik, dan preferensi pemberitahuan |
| Operator | Kemampuan Pengamat, ditambah log sistem, skenario perangkat, perintah, konfigurasi, dan penanganan peringatan |
| Admin | Kemampuan Operator, ditambah registrasi dan arsip perangkat, log audit, pengelolaan akun, aturan peringatan, dan pengaturan gateway simulasi |

Pemilihan akun dan pemeriksaan peran berlangsung di frontend. Autentikasi serta otorisasi gateway direncanakan melalui kontrak API. [Matriks peran API](API-SPECIFICATION.md#33-matriks-peran)

## Skenario yang bisa dicoba

| Tujuan | Langkah | Perilaku yang diharapkan |
|---|---|---|
| Memeriksa status perangkat | Buka **Ringkasan** dan pilih filter konektivitas. | Baris perangkat mengikuti filter. Unit yang terputus menampilkan bacaan terakhir jika tersedia. |
| Meninjau bacaan sensor | Buka **Perangkat → Unit uji 01 → Kesehatan**, pilih skenario **Objek mendekat** atau **Tidak ada pantulan**, lalu buka **Langsung**. | Tampilan menyesuaikan nilai jarak, zona, dan kualitas bacaan. |
| Menjalankan perintah | Pilih skenario **Objek di luar zona waspada**, buka **Langsung** atau **Perintah**, lalu jalankan **Uji getaran**. | Hasil simulasi bergerak dari Dikirim ke Diterima lalu Selesai. Kontrol uji aktuator bergantung pada koneksi dan zona jarak yang ditampilkan. |
| Meninjau perubahan ambang | Dalam **Konfigurasi**, turunkan ambang Peringatan dari 1.000 ke 900 mm pada Unit uji 01 dengan nilai bawaan. Simpan, lalu tinjau dialog konfirmasi. | Setelah dikonfirmasi, versi baru diterbitkan. Perangkat yang terhubung menerapkan versi itu. Perangkat terputus menunggu skenario koneksi berikutnya. |
| Mengunduh riwayat | Buka **Riwayat**, pilih rentang yang memiliki sampel, lalu klik **Unduh CSV**. | CSV berisi timestamp UTC dan sampel jarak simulasi pada rentang yang dipilih. |
| Menangani gangguan | Pilih skenario **Sensor gagal** untuk perangkat yang sehat, lalu buka **Peringatan**. | Aturan yang aktif dapat membuat peringatan. Operator atau Admin bisa mengakui dan menyelesaikannya. Perubahan skenario juga dicatat di **Log**. |

Untuk mengulang skenario dengan akun dan data bawaan, gunakan profil browser baru atau jendela privat yang baru dibuka. Perubahan di sesi simulasi lama tetap tersimpan pada profil dan origin asal.

## Cakupan dan integrasi

Sampel riwayat dihasilkan oleh browser untuk rentang yang dipilih. Perintah, versi konfigurasi, perubahan koneksi, peringatan, serta metrik gateway memakai model simulator. Font dan ikon disertakan dalam build. Pengujian integrasi MQTT, REST, WebSocket, dan persistensi PostgreSQL memakai lingkungan SIM dengan layanan gateway. Pengukuran terhadap perangkat nyata dilakukan di BENCH atau FIELD sesuai rencana uji. [Lingkungan uji](TESTING-PLAN.md#3-lingkungan-uji)
