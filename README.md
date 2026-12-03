# JAKITA — Ada Apa di Jakarta? 🏙️✨

> **"Bingung mau ke mana? Yuk, cari tahu Jakarta."**  
> *Platform discovery modern untuk menemukan tempat seru, viral, populer, hidden gem, kuliner legendaris, cafe estetik, museum, taman, dan itinerary di Jakarta.*

---

## 🌟 Tentang JAKITA

**JAKITA** (singkatan dari **"Jakarta + Kita"**) lahir dari pertanyaan harian warga dan wisatawan: *"Ada Apa di Jakarta?"*. 

Aplikasi ini dirancang sebagai produk startup travel modern berkelas dunia yang membantu:
- 🧳 **Wisatawan & Pendatang** yang baru pertama kali tiba di Jakarta
- ☕ **Anak Muda & Komunitas** yang mencari cafe aesthetic, tempat WFC, dan spot nongkrong viral
- 👨‍👩‍👧 **Keluarga** yang mencari ruang terbuka hijau ramah anak dan edukatif
- ✨ **Penikmat Hidden Gem** yang menyukai galeri seni tenang, perpustakaan megah, dan kedai intim
- 🍜 **Pecinta Kuliner** yang berburu street food malam dan warung legendaris

---

## 🎨 Palet Warna & Desain UI/UX

Mengikuti konstitusi desain modern dan friendly:
- **Background Utama:** `#FEFCF3` (Warm Cream lembut dan nyaman di mata)
- **Cards & Content Box:** `#FFFFFF` (Clean, rounded 24px-36px, soft shadow)
- **Aksen Soft:** `#F9DFDF` (Blush pink lembut untuk highlight & badge)
- **Aksen Pendukung:** `#4E6548` (Olive green alami untuk tombol aksi & penunjuk arah)
- **Tipografi:** *Plus Jakarta Sans*

---

## ⚡ Fitur Utama

1. **Floating Search Bar & Quick Categories**
   - Pencarian real-time terhubung langsung ke database Firestore.
   - Kategori pill horizontal: *Kuliner, Cafe, Hidden Gem, Tempat Foto, Taman, Museum, Belanja, Hiburan, Keluarga, Night Spot*.
2. **Yang Lagi Ramai di Jakarta (Trending)**
   - Algoritma peringkat berdasarkan skor popularitas, views, dan favorit.
3. **"Mau Ngapain Hari Ini?" (Mood Discovery)**
   - Filter 1-klik untuk mood: *Nongkrong, Makan Enak, Foto-Foto, Jalan Santai, Hidden Gem, Ajak Keluarga, Tempat Viral*.
4. **Peta Interaktif Jakarta (Leaflet + OpenStreetMap)**
   - **Bebas dari Google Maps API sebagai peta utama.**
   - Marker kategori berwarna dengan ikon khas.
   - Popup info singkat & tombol *"Petunjuk Arah"* (navigasi eksternal ke GPS).
   - Fitur deteksi lokasi pengguna saat ini.
5. **JAKITA AI Assistant**
   - Natural language query parser: memahami wilayah (*Jaksel, Jakpus, PIK, Blok M, dll*), budget (*murah, gratis*), mood (*indoor saat hujan, ramah anak*).
   - Menghasilkan kartu tempat nyata langsung di gelembung obrolan chat.
   - Dilengkapi *Fallback Recommendation Engine* offline jika koneksi AI terganggu.
6. **Smart Itinerary Planner ("Rencanakan Jalan-Jalan")**
   - Generator jadwal jam-per-jam otomatis berdasarkan durasi (4 jam, 8 jam, seharian), budget, area, dan minat.
   - Dapat disimpan ke akun pengguna secara permanen di Firestore.
7. **Detail Tempat & Sistem Ulasan Nyata**
   - Galeri foto, alamat, kisaran harga, fasilitas, tips waktu kunjungan terbaik.
   - Sistem review 1-5 bintang yang menghitung ulang rata-rata rating tempat secara otomatis.
8. **Favorit & Profil Pengguna**
   - Sinkronisasi bookmark favorit secara instan ke cloud Firestore.
9. **Admin Portal & Seeding Data**
   - Manajemen CRUD tempat (tambah/edit/hapus).
   - Moderasi ulasan pengunjung.
   - Tombol satu-klik untuk menyuntikkan 20+ tempat autentik Jakarta ke Firestore.

---

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router v7, Lucide React
- **Peta:** React Leaflet + OpenStreetMap
- **Backend / BaaS:** Firebase (Authentication, Cloud Firestore, Firebase Storage)
- **AI Service:** JAKITA Natural Language Semantic Engine dengan Firestore context matching

---

## 🚀 Panduan Konfigurasi Firebase

### 1. Buat Firebase Project
1. Buka [Firebase Console](https://console.firebase.google.com/)
2. Klik **"Add project"** dan beri nama proyek (misal: `jakita-app`).

### 2. Aktifkan Firebase Authentication
1. Di menu kiri, pilih **Build > Authentication**
2. Klik **Get Started**
3. Di tab **Sign-in method**, aktifkan:
   - **Email/Password**
   - **Google** (masukkan email dukungan proyek)

### 3. Aktifkan Cloud Firestore
1. Pilih **Build > Firestore Database**
2. Klik **Create database**
3. Pilih lokasi server terdekat (contoh: `asia-southeast1` untuk Jakarta/Singapura).
4. Di tab **Rules**, gunakan aturan keamanan dari file `firestore.rules` di repositori ini.

### 4. Aktifkan Firebase Storage (Opsional untuk upload foto admin)
1. Pilih **Build > Storage**
2. Klik **Get Started** dan selesaikan konfigurasi.

### 5. Dapatkan Firebase Web Config
1. Buka **Project Settings** (ikon gerigi) > tab **General**.
2. Di bagian **Your apps**, pilih icon Web (`</>`) dan daftarkan aplikasi.
3. Salin konfigurasi Firebase ke file `.env` (atau gunakan `firebase-applet-config.json`):

```bash
VITE_FIREBASE_API_KEY="AIzaSy..."
VITE_FIREBASE_AUTH_DOMAIN="your-app.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="your-project-id"
VITE_FIREBASE_STORAGE_BUCKET="your-app.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="123456789"
VITE_FIREBASE_APP_ID="1:123456789:web:abcdef"
```

---

## 💻 Menjalankan Aplikasi Secara Lokal

```bash
# 1. Install dependencies
npm install

# 2. Jalankan development server
npm run dev
```

Buka browser di `http://localhost:3000`.

---

## 📦 Deployment ke Firebase Hosting

```bash
# 1. Build aset produksi
npm run build

# 2. Install Firebase CLI jika belum ada
npm install -g firebase-tools

# 3. Login dan inisialisasi
firebase login
firebase init hosting

# 4. Deploy
firebase deploy
```

---

*Dibuat dengan ❤️ untuk seluruh penjelajah keindahan dan keunikan Jakarta.*
"# LOKA" 
