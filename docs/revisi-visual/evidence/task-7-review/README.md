# Tinjau rencana produksi dari Tanya AI

Capture `review-{375,1280}-{light,dark}.png` dibuat dengan `node e2e/scripts/captureAiReview.js` dan server Vite terisolasi pada port 5199. Seluruh API memakai fixture sintetis. Respons hitung diperiksa menerima usulan 1.500 sachet dan mengembalikan 1.500 kemasan serta 7,5 kg bubuk untuk 5 g per sachet. Sampel 375 gelap diperiksa secara visual dan menampilkan racikan, jumlah, tanggal, bahan, dampak stok, dan tombol Ubah, Batal serta Simpan rencana.

Angka dan jadwal berasal dari fixture sintetis untuk memeriksa tampilan. Perhitungan server memerlukan tes tersendiri. Mockup tidak menyediakan kartu konfirmasi AI sebagai pembanding langsung.
