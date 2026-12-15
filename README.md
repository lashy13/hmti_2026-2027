
# Website HMTI Informatika UMP 2026–2027

Website Himpunan Mahasiswa Teknik Informatika Universitas Muhammadiyah Purwokerto periode 2026–2027.

Website ini menyediakan informasi organisasi, pengurus, divisi, program kerja, prestasi, kegiatan, serta layanan aspirasi mahasiswa. Konten dikelola melalui halaman administrator.

## 1. Teknologi

### Frontend
- React 19
- Vite 8
- React Router
- Framer Motion
- Lucide React

### Backend
- Node.js
- Express 5
- MySQL2
- JSON Web Token
- bcryptjs
- Helmet
- express-rate-limit

### Database
- MySQL

## 2. Struktur Proyek

```text
hmti_2026-2027/
├── backend/
│   ├── auth.js
│   ├── db.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── src/
│   ├── components/
│   ├── Pages/
│   │   └── Admin/
│   └── App.jsx
├── database-pengurus.sql
├── .env.example
├── package.json
└── README.md
```

## 3. Persyaratan

Sebelum menjalankan aplikasi, siapkan:
- Node.js dan npm
- MySQL Server
- Git

Database `hmti_db` harus tersedia beserta tabel yang diperlukan backend.

## 4. Instalasi

### Clone Repository

```bash
git clone https://github.com/lashy13/hmti_2026-2027.git
cd hmti_2026-2027
```

### Menjalankan Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` sesuai konfigurasi database dan administrator.

Contoh konfigurasi:

```env
DB_HOST=127.0.0.1
DB_USER=hmti-web
DB_PASSWORD=PASSWORD_DATABASE
DB_NAME=hmti_db
DB_PORT=3306

ADMIN_USERNAME=USERNAME_ADMIN
ADMIN_PASSWORD_HASH=BCRYPT_HASH_PASSWORD
JWT_SECRET=SECRET_ACAK_YANG_KUAT

PORT=5000
```

Keterangan:
- `DB_HOST`: alamat server database.
- `DB_USER`: akun database aplikasi.
- `DB_PASSWORD`: password akun database.
- `DB_NAME`: nama database.
- `DB_PORT`: port MySQL.
- `ADMIN_USERNAME`: username administrator.
- `ADMIN_PASSWORD_HASH`: password administrator dalam bentuk hash bcrypt.
- `JWT_SECRET`: secret untuk token JWT.
- `PORT`: port backend.

Jalankan backend:

```bash
npm start
```

Backend lokal berjalan pada port `5000`.

### Menjalankan Frontend

Buka terminal baru dan masuk ke direktori utama proyek.

```bash
cd hmti_2026-2027
npm install
cp .env.example .env
```

Isi `.env` frontend:

```env
VITE_API_URL=http://localhost:5000
```

Jalankan frontend:

```bash
npm run dev
```

Buka alamat yang ditampilkan Vite di terminal.

## 5. Build Frontend

Membuat build produksi:

```bash
npm run build
```

Hasil build tersedia di direktori `dist/`.

Menjalankan preview:

```bash
npm run preview
```

## 6. Fitur Website

### Halaman Publik
- Beranda
- Profil HMTI
- Informasi divisi
- Data pengurus
- Program kerja
- Prestasi
- Kegiatan dan detail kegiatan
- Kotak aspirasi
- Informasi kontak

### Administrator

Halaman login:

```text
/admin/login
```

Fitur administrator:
- Login administrator
- Dashboard
- Pengelolaan pengurus
- Pengelolaan program kerja
- Pengelolaan prestasi
- Pengelolaan kegiatan
- Pengelolaan aspirasi

Endpoint administrator dilindungi autentikasi JWT.

## 7. API Backend

Base URL lokal:

```text
http://localhost:5000
```

### Endpoint Publik

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/pengurus` | Mengambil data pengurus |
| GET | `/api/divisi` | Mengambil data divisi |
| GET | `/api/proker` | Mengambil data program kerja |
| GET | `/api/proker/:id` | Detail program kerja |
| GET | `/api/prestasi` | Mengambil data prestasi |
| GET | `/api/events` | Mengambil data kegiatan |
| GET | `/api/events/:slug` | Detail kegiatan |
| POST | `/api/aspirasi` | Mengirim aspirasi |
| POST | `/api/admin/login` | Login administrator |

### Endpoint Administrator

Endpoint administrator menggunakan prefix:

```text
/api/admin/
```

Akses membutuhkan token JWT administrator. Pengelolaan meliputi pengurus, program kerja, prestasi, kegiatan, dan aspirasi.

## 8. Database

Nama database:

```text
hmti_db
```

Tabel utama:
- `pengurus`
- `proker`
- `proker_pj`
- `prestasi`
- `events`
- `aspirasi`

Pastikan seluruh tabel dan kolom sudah dibuat sesuai query backend sebelum menjalankan aplikasi. File `database-pengurus.sql` bukan schema database dan tidak boleh dianggap sebagai migrasi lengkap. Data di dalamnya merupakan seed pengurus versi lama; periksa dan sesuaikan sebelum digunakan.

## 9. Keamanan

Backend menerapkan:
- Hash password menggunakan bcrypt.
- Autentikasi administrator menggunakan JWT.
- Middleware perlindungan endpoint administrator.
- Rate limiting login dan pengiriman aspirasi.
- Validasi input.
- Validasi path gambar.
- Parameterized query untuk akses database.
- Helmet untuk HTTP security headers.
- Pembatasan ukuran request body.
- Akun database aplikasi dengan hak akses terbatas.

File `.env` tidak boleh diunggah ke repository. Gunakan `.env.example` sebagai template konfigurasi.

## 10. Deployment

Arsitektur deployment yang direncanakan:

```text
Pengunjung
    |
    v
Frontend React (Vercel)
    |
    | HTTPS API Request
    v
Backend Express (Server BSI)
    |
    v
MySQL (Server BSI)
```

### Frontend Vercel

Atur environment variable:

```env
VITE_API_URL=https://ALAMAT-API-BACKEND
```

Ganti dengan alamat API server BSI yang sebenarnya.

### Backend Server BSI

Konfigurasi produksi harus disesuaikan dengan:
- Host dan kredensial MySQL.
- Port backend.
- Username dan hash password administrator.
- JWT secret.
- Domain frontend yang diizinkan oleh CORS.
- HTTPS dan reverse proxy.

Deployment produksi belum dinyatakan selesai sebelum backend dan database tersedia di server BSI dan koneksi frontend berhasil diuji.

## 11. Perintah Pengembangan

Frontend:

```bash
npm run dev
npm run build
npm run preview
npm run lint
```

Backend:

```bash
cd backend
npm start
```

---

**HMTI Informatika UMP 2026–2027**
