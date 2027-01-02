# Memories of Unbelonging

Simpan setiap bab sebagai file teks UTF-8 di folder `bab/`. Ganti contoh di `bab/bab-01.txt` dengan isi Bab 1. Untuk bab berikutnya, buat file baru, misalnya `bab/bab-02.txt`.

Nama file menjadi teks tautan di daftar bab. Contoh: `Bab 02 - Judul Bab.txt`. Simpan hanya file bab berakhiran `.txt` di folder `bab/`. Pada GitHub Pages, daftar dibaca dari branch `main` melalui API GitHub. Jika membuka HTML langsung dari File Explorer, klik **Buka folder bab** dan pilih folder `bab`.

Tulis paragraf seperti biasa. Beri satu baris kosong di antara paragraf, judul, dan penanda foto.

- `# Bab 1` untuk judul bab.
- `## Subjudul` untuk judul bagian.
- Simpan gambar di folder `foto/`. Untuk menampilkannya, tulis penanda pada blok tersendiri.

```text
Paragraf sebelum foto.

[foto: foto-01.jpg | Keterangan foto di sini]

Paragraf setelah foto.
```

Samakan nama file dan ekstensi, termasuk huruf besar-kecil. Keterangan boleh dikosongkan dengan menulis `[foto: foto-01.jpg]`.

Halaman pembaca ada di `index.html`. Buka langsung dari File Explorer atau lewat GitHub Pages. Untuk mengubah warna, font, atau ukuran teks, edit blok `<style>` di `index.html`.

## Sitasi dan referensi

Pakai `[[sitasi: (Boellstorff, 2004)]]` di dalam paragraf dan `[[referensi: Entri bibliografi lengkap]]` pada blok tersendiri. Reader menampilkan keduanya dalam abu-abu, dengan penanda agar pembaca layar melewatinya. Hasil tombol Salin tidak menyertakannya. Perilaku TTS bawaan browser bisa berbeda.
