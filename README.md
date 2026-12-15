# Portal PKN – Adm. Bisnis FISIP Yudharta

Frontend statis (HTML + JavaScript) yang di-host di **GitHub Pages**.
Data tetap di Google Sheet "Mahasiswa PKN 2026/2027" lewat API Google Apps Script.

```
portal-pkn/
├── index.html
├── css/style.css
├── js/
│   ├── config.js      <- isi API_URL
│   ├── gas-shim.js    <- pengganti google.script.run (fetch ke API)
│   └── app.js         <- logika UI
└── apps-script/Code.gs  <- backend API (di-paste ke Apps Script)
```

## Langkah deploy

### 1. Backend (Apps Script)
1. Buka Google Sheet > Extensions > Apps Script. Hapus kode lama, paste `apps-script/Code.gs`.
2. Jalankan fungsi `setupAccounts` sekali, lalu ubah password di Project Settings > Script Properties
   (`KAPRODI_PASS`, `DOSEN_PASS`, `TU_PASS`).
3. Deploy > New deployment > **Web app** — Execute as: *Me*, Who has access: *Anyone*.
4. Salin URL `/exec`.

### 2. Frontend (GitHub Pages)
1. Tempel URL tadi ke `js/config.js` (`API_URL`).
2. Push ke repo `portal-pkn`, lalu Settings > Pages > Source: branch `main` / root.
3. Buka `https://<username>.github.io/portal-pkn/`.

Setiap kali `Code.gs` diubah, buat **New version** pada deployment agar perubahan aktif.

## Catatan keamanan
- Password tidak lagi ada di kode/halaman; diverifikasi di server dan disimpan di Script Properties.
- Fungsi tulis (`updateJadwalUjian`, `updateDataAdminTU`) kini dicek ulang di server sesuai peran
  (sebelumnya siapa pun yang bisa memanggil fungsi itu dapat menulis).
- Data rekap (`getAllMahasiswa`) tetap publik seperti versi lama, termasuk link Zoom/Drive. Jika tidak
  diinginkan, batasi field untuk akses publik di `Code.gs`.
