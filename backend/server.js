import rateLimit from "express-rate-limit";
import express from "express";
import cors from "cors";
import process from "node:process";
import "dotenv/config";
import db from "./db.js";

const app = express();

// ========================================
// MIDDLEWARE
// ========================================

app.use(
  cors({
    origin: "*",
  }),
);

app.use(express.json({ limit: "10kb" }));
const aspirasiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Terlalu banyak pengiriman aspirasi. Coba lagi dalam 15 menit.",
  },
});
// ========================================
// TEST BACKEND
// ========================================

app.get("/", (req, res) => {
  res.json({
    message: "Backend HMTI berhasil berjalan",
  });
});

// ========================================
// TEST DATABASE
// ========================================

// ========================================
// SETUP DATABASE
// ========================================

// ========================================
// START SERVER
// ========================================

const PORT = process.env.PORT || 8080;

// GET DATA PENGURUS
app.get("/api/pengurus", (req, res) => {
  const { division } = req.query;

  let sql = `
    SELECT id, nama, jabatan, deskripsi, divisi, foto, urutan
    FROM pengurus
    WHERE aktif = TRUE
  `;

  const params = [];

  if (division) {
    sql += " AND divisi = ?";
    params.push(division.trim().toUpperCase());
  }

  sql += " ORDER BY urutan ASC";

  db.query(sql, params, (err, results) => {
    if (err) {
      console.error("Gagal mengambil data pengurus:", err);

      return res.status(500).json({
        success: false,
        message: "Gagal mengambil data pengurus",
      });
    }

    res.json({
      success: true,
      total: results.length,
      data: results,
    });
  });
});
// GET DATA PRESTASI
app.get("/api/prestasi", (req, res) => {
  const sql = `
    SELECT id, title, year, category, image, deskripsi
    FROM prestasi
    WHERE aktif = TRUE
    ORDER BY year DESC, id DESC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Gagal mengambil data prestasi:", err);

      return res.status(500).json({
        success: false,
        message: "Gagal mengambil data prestasi",
      });
    }

    res.json({
      success: true,
      total: results.length,
      data: results,
    });
  });
});
// ========================================
// GET DAFTAR DIVISI
// ========================================

app.get("/api/divisi", (req, res) => {
  const sql = `
    SELECT
      nama,
      nomor,
      kategori,
      subtitle,
      deskripsi
    FROM divisi
    WHERE aktif = TRUE
    ORDER BY nomor ASC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Gagal mengambil daftar divisi:", err);

      return res.status(500).json({
        success: false,
        message: "Gagal mengambil daftar divisi",
      });
    }

    res.json({
      success: true,
      total: results.length,
      data: results,
    });
  });
});
// ========================================
// GET DETAIL DIVISI
// ========================================

app.get("/api/divisi/:nama", (req, res) => {
  const nama = req.params.nama.trim().toUpperCase();

  const sql = `
    SELECT
      nama,
      nomor,
      kategori,
      subtitle,
      deskripsi,
      about_title,
      about_text
    FROM divisi
    WHERE nama = ? AND aktif = TRUE
    LIMIT 1
  `;

  db.query(sql, [nama], (err, results) => {
    if (err) {
      console.error("Gagal mengambil data divisi:", err);

      return res.status(500).json({
        success: false,
        message: "Gagal mengambil data divisi",
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Divisi tidak ditemukan",
      });
    }

    res.json({
      success: true,
      data: results[0],
    });
  });
});
// GET DETAIL PRESTASI BERDASARKAN ID
app.get("/api/prestasi/:id", (req, res) => {
  const { id } = req.params;

  if (!/^\d+$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID prestasi tidak valid",
    });
  }

  const sql = `
    SELECT id, title, year, category, competition, image, deskripsi, details
    FROM prestasi
    WHERE id = ? AND aktif = TRUE
    LIMIT 1
  `;

  db.query(sql, [id], (err, results) => {
    if (err) {
      console.error("Gagal mengambil detail prestasi:", err);

      return res.status(500).json({
        success: false,
        message: "Gagal mengambil detail prestasi",
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Prestasi tidak ditemukan",
      });
    }

    res.json({
      success: true,
      data: results[0],
    });
  });
});

// ========================================
// GET DAFTAR PROGRAM KERJA
// ========================================

app.get("/api/proker", (req, res) => {
  const { division } = req.query;

  let sql = `
    SELECT
      id,
      division,
      title,
      description,
      about,
      implementation,
      location,
      participants,
      activity_image,
      number,
      category,
      link,
      urutan
    FROM proker
    WHERE aktif = TRUE
  `;

  const params = [];

  if (division) {
    sql += " AND division = ?";
    params.push(division.trim().toUpperCase());
  }

  sql += " ORDER BY division ASC, urutan ASC";

  db.query(sql, params, (err, results) => {
    if (err) {
      console.error("Gagal mengambil data proker:", err);

      return res.status(500).json({
        success: false,
        message: "Gagal mengambil data proker",
      });
    }

    res.json({
      success: true,
      total: results.length,
      data: results,
    });
  });
});

// ========================================
// GET DETAIL PROGRAM KERJA + PJ
// ========================================

app.get("/api/proker/:id", (req, res) => {
  const { id } = req.params;

  if (!/^\d+$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID proker tidak valid",
    });
  }

  const prokerSql = `
    SELECT id, division, title, description,
           about, implementation, location,
           participants, activity_image
    FROM proker
    WHERE id = ? AND aktif = TRUE
    LIMIT 1
  `;

  db.query(prokerSql, [id], (err, results) => {
    if (err) {
      console.error("Gagal mengambil detail proker:", err);

      return res.status(500).json({
        success: false,
        message: "Gagal mengambil detail proker",
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Program kerja tidak ditemukan",
      });
    }

    const proker = results[0];

    const pjSql = `
      SELECT id, name, position, photo
      FROM proker_pj
      WHERE proker_id = ?
      ORDER BY id ASC
    `;

    db.query(pjSql, [id], (pjErr, pjResults) => {
      if (pjErr) {
        console.error("Gagal mengambil data PJ:", pjErr);

        return res.status(500).json({
          success: false,
          message: "Gagal mengambil data PJ",
        });
      }

      res.json({
        success: true,
        data: {
          ...proker,
          pj: pjResults,
        },
      });
    });
  });
});
// ========================================
// GET DAFTAR EVENTS
// ========================================

app.get("/api/events", (req, res) => {
  const sql = `
    SELECT id, title, slug, date, location,
           category, description, about, image
    FROM events
    WHERE aktif = TRUE
    ORDER BY id ASC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Gagal mengambil data events:", err);

      return res.status(500).json({
        success: false,
        message: "Gagal mengambil data events",
      });
    }

    res.json({
      success: true,
      total: results.length,
      data: results,
    });
  });
});

// ========================================
// GET DETAIL EVENT BERDASARKAN SLUG
// ========================================

app.get("/api/events/:slug", (req, res) => {
  const { slug } = req.params;

  const sql = `
    SELECT id, title, slug, date, location,
           category, description, about, image
    FROM events
    WHERE slug = ? AND aktif = TRUE
    LIMIT 1
  `;

  db.query(sql, [slug], (err, results) => {
    if (err) {
      console.error("Gagal mengambil detail event:", err);

      return res.status(500).json({
        success: false,
        message: "Gagal mengambil detail event",
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Event tidak ditemukan",
      });
    }

    res.json({
      success: true,
      data: results[0],
    });
  });
});

// ========================================
// POST ASPIRASI
// ========================================

app.post("/api/aspirasi", aspirasiLimiter, (req, res) => {
  const { nama, nim, email, aspirasi } = req.body || {};

  // Pastikan semua data berupa string
  if (
    typeof nama !== "string" ||
    typeof nim !== "string" ||
    typeof email !== "string" ||
    typeof aspirasi !== "string"
  ) {
    return res.status(400).json({
      success: false,
      message: "Format data tidak valid.",
    });
  }

  // Bersihkan spasi
  const cleanNama = nama.trim();
  const cleanNim = nim.trim();
  const cleanEmail = email.trim().toLowerCase();
  const cleanAspirasi = aspirasi.trim();

  // Validasi data wajib
  if (!cleanNama || !cleanNim || !cleanEmail || !cleanAspirasi) {
    return res.status(400).json({
      success: false,
      message: "Semua data wajib diisi.",
    });
  }

  // Validasi panjang data
  if (
    cleanNama.length > 150 ||
    cleanNim.length > 30 ||
    cleanEmail.length > 150 ||
    cleanAspirasi.length > 5000
  ) {
    return res.status(400).json({
      success: false,
      message: "Ada data yang melebihi batas karakter.",
    });
  }

  if (cleanNama.length < 2 || cleanAspirasi.length < 5) {
    return res.status(400).json({
      success: false,
      message: "Nama atau isi aspirasi terlalu pendek.",
    });
  }

  // Validasi format email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(cleanEmail)) {
    return res.status(400).json({
      success: false,
      message: "Format email tidak valid.",
    });
  }

  const sql = `
    INSERT INTO aspirasi (nama, nim, email, aspirasi)
    VALUES (?, ?, ?, ?)
  `;

  db.query(
    sql,
    [cleanNama, cleanNim, cleanEmail, cleanAspirasi],
    (err, result) => {
      if (err) {
        console.error("Gagal menyimpan aspirasi:", err);

        return res.status(500).json({
          success: false,
          message: "Terjadi kesalahan saat menyimpan aspirasi.",
        });
      }

      return res.status(201).json({
        success: true,
        message: "Aspirasi berhasil dikirim!",
        id: result.insertId,
      });
    },
  );
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Backend HMTI berjalan di port ${PORT}`);
});
