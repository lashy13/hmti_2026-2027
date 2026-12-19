import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { verifyAdmin } from "./auth.js";
import rateLimit from "express-rate-limit";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import process from "node:process";
import "dotenv/config";
import db from "./db.js";
import multer from "multer";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mkdirSync, existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { Buffer } from "node:buffer";
import { readFile, unlink } from "node:fs/promises";
const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, "uploads", "divisi");

if (!existsSync(uploadDir)) {
  mkdirSync(uploadDir, { recursive: true });
}

const storageLogo = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${extension}`);
  },
});

const uploadLogo = multer({
  storage: storageLogo,
  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
    const allowedExtensions = [".png", ".jpg", ".jpeg", ".webp"];

    const extension = path.extname(file.originalname).toLowerCase();

    if (
      !allowedTypes.includes(file.mimetype) ||
      !allowedExtensions.includes(extension)
    ) {
      return cb(new Error("Format logo harus PNG, JPG, atau WebP."));
    }

    cb(null, true);
  },
});
app.use(helmet());
app.use(
  "/uploads/divisi",
  (req, res, next) => {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    next();
  },
  express.static(uploadDir, {
    index: false,
    dotfiles: "deny",
  }),
);
function validasiPathGambar(value) {
  if (value === undefined || value === null || value === "") {
    return true;
  }

  if (typeof value !== "string" || value.length > 255) {
    return false;
  }

  return (
    /^\/[a-zA-Z0-9_/-]+(?: [a-zA-Z0-9_-]+)*\.(?:png|jpe?g|webp|gif)$/i.test(
      value,
    ) &&
    !value.includes("..") &&
    !value.includes("//")
  );
}
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
if (
  !process.env.ADMIN_USERNAME ||
  !process.env.ADMIN_PASSWORD_HASH ||
  !process.env.JWT_SECRET
) {
  throw new Error("Konfigurasi autentikasi admin belum lengkap.");
}
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Terlalu banyak percobaan login. Coba lagi dalam 15 menit.",
  },
});
const aspirasiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Terlalu banyak mengirim aspirasi. Coba lagi dalam 15 menit.",
  },
});
// ========================================
// MIDDLEWARE
// ========================================

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Izinkan request tanpa Origin, misalnya curl dan server-to-server.
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      // Browser dari origin lain tidak mendapat izin CORS.
      return callback(null, false);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false,
  }),
);

app.post("/api/admin/login", loginLimiter, async (req, res) => {
  try {
    const { username, password } = req.body;

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Username dan password wajib diisi.",
      });
    }

    const validUsername = username === process.env.ADMIN_USERNAME;
    const validPassword = await bcrypt.compare(
      password,
      process.env.ADMIN_PASSWORD_HASH || "",
    );

    if (!validUsername || !validPassword) {
      return res.status(401).json({
        success: false,
        message: "Username atau password salah.",
      });
    }

    const token = jwt.sign(
      {
        role: "admin",
        username: process.env.ADMIN_USERNAME,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1h" },
    );

    return res.json({
      success: true,
      message: "Login berhasil.",
      token,
      expiresIn: "1h",
    });
  } catch (error) {
    console.error("Gagal login admin:", error);

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server.",
    });
  }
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
// START SERVER
// ========================================

const PORT = process.env.PORT || 5000;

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
// ADMIN: GET SEMUA DATA DIVISI
// ========================================

app.get("/api/admin/divisi", verifyAdmin, (req, res) => {
  const sql = `
    SELECT
      id,
      nama,
      nomor,
      kategori,
      subtitle,
      logo,
      deskripsi,
      about_title,
      about_text,
      aktif
    FROM divisi
    ORDER BY nomor ASC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Gagal mengambil data admin divisi:", err);

      return res.status(500).json({
        success: false,
        message: "Gagal mengambil data divisi.",
      });
    }

    return res.json({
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
      logo,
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
// ADMIN: TAMBAH DIVISI
// ========================================

app.post("/api/admin/divisi", verifyAdmin, async (req, res) => {
  const {
    nama,
    nomor,
    kategori,
    subtitle,
    deskripsi,
    about_title,
    about_text,
  } = req.body;

  if (
    typeof nama !== "string" ||
    typeof nomor !== "string" ||
    !nama.trim() ||
    !nomor.trim() ||
    nama.trim().length > 100 ||
    nomor.trim().length > 10
  ) {
    return res.status(400).json({
      success: false,
      message: "Nama dan nomor divisi wajib diisi dengan format valid.",
    });
  }

  const namaBersih = nama.trim().toUpperCase();

  const fields = {
    kategori: [kategori, 100],
    subtitle: [subtitle, 255],
    deskripsi: [deskripsi, 10000],
    about_title: [about_title, 255],
    about_text: [about_text, 10000],
  };

  for (const [field, [value, maxLength]] of Object.entries(fields)) {
    if (
      value !== undefined &&
      value !== null &&
      (typeof value !== "string" || value.length > maxLength)
    ) {
      return res.status(400).json({
        success: false,
        message: `Data ${field} tidak valid.`,
      });
    }
  }

  try {
    const [result] = await dbAsync.query(
      `INSERT INTO divisi
          (nama, nomor, kategori, subtitle, deskripsi, about_title, about_text, aktif)
         VALUES (?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [
        namaBersih,
        nomor.trim(),
        kategori?.trim() || null,
        subtitle?.trim() || null,
        deskripsi?.trim() || null,
        about_title?.trim() || null,
        about_text?.trim() || null,
      ],
    );

    return res.status(201).json({
      success: true,
      message: "Divisi berhasil ditambahkan.",
      data: { id: result.insertId, nama: namaBersih },
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Nama divisi tersebut sudah terdaftar.",
      });
    }

    console.error("Gagal menambahkan divisi:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal menambahkan divisi.",
    });
  }
});

// ========================================
// ADMIN: EDIT DIVISI
// ========================================

app.put("/api/admin/divisi/:id", verifyAdmin, async (req, res) => {
  const { id } = req.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID divisi tidak valid.",
    });
  }

  const {
    nama,
    nomor,
    kategori,
    subtitle,
    deskripsi,
    about_title,
    about_text,
  } = req.body;

  if (
    typeof nama !== "string" ||
    typeof nomor !== "string" ||
    !nama.trim() ||
    !nomor.trim() ||
    nama.trim().length > 100 ||
    nomor.trim().length > 10
  ) {
    return res.status(400).json({
      success: false,
      message: "Nama dan nomor divisi wajib diisi.",
    });
  }

  const fields = {
    kategori: [kategori, 100],
    subtitle: [subtitle, 255],
    deskripsi: [deskripsi, 10000],
    about_title: [about_title, 255],
    about_text: [about_text, 10000],
  };

  for (const [field, [value, maxLength]] of Object.entries(fields)) {
    if (
      value !== undefined &&
      value !== null &&
      (typeof value !== "string" || value.length > maxLength)
    ) {
      return res.status(400).json({
        success: false,
        message: `Data ${field} tidak valid.`,
      });
    }
  }

  let connection;

  try {
    connection = await dbAsync.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.query(
      "SELECT nama FROM divisi WHERE id = ? FOR UPDATE",
      [id],
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Divisi tidak ditemukan.",
      });
    }

    const namaLama = rows[0].nama;
    const namaBaru = nama.trim().toUpperCase();

    await connection.query(
      `UPDATE divisi
       SET nama = ?, nomor = ?, kategori = ?, subtitle = ?,
           deskripsi = ?, about_title = ?, about_text = ?
       WHERE id = ?`,
      [
        namaBaru,
        nomor.trim(),
        kategori?.trim() || null,
        subtitle?.trim() || null,
        deskripsi?.trim() || null,
        about_title?.trim() || null,
        about_text?.trim() || null,
        id,
      ],
    );

    if (namaLama !== namaBaru) {
      await connection.query(
        "UPDATE pengurus SET divisi = ? WHERE divisi = ?",
        [namaBaru, namaLama],
      );

      await connection.query(
        "UPDATE proker SET division = ? WHERE division = ?",
        [namaBaru, namaLama],
      );
    }

    await connection.commit();

    return res.json({
      success: true,
      message: "Data divisi berhasil diperbarui.",
    });
  } catch (error) {
    if (connection) await connection.rollback();

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Nama divisi atau nomor sudah digunakan.",
      });
    }

    console.error("Gagal mengedit divisi:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal memperbarui data divisi.",
    });
  } finally {
    if (connection) connection.release();
  }
});

// ========================================
// ADMIN: UBAH STATUS DIVISI
// ========================================

app.patch("/api/admin/divisi/:id/status", verifyAdmin, async (req, res) => {
  const { id } = req.params;
  const { aktif } = req.body;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID divisi tidak valid.",
    });
  }

  if (typeof aktif !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "Status aktif harus berupa boolean.",
    });
  }

  try {
    const [result] = await dbAsync.query(
      "UPDATE divisi SET aktif = ? WHERE id = ?",
      [aktif, id],
    );

    if (result.affectedRows === 0) {
      const [rows] = await dbAsync.query("SELECT id FROM divisi WHERE id = ?", [
        id,
      ]);

      if (rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Divisi tidak ditemukan.",
        });
      }
    }

    return res.json({
      success: true,
      message: aktif
        ? "Divisi berhasil diaktifkan."
        : "Divisi berhasil dinonaktifkan.",
    });
  } catch (error) {
    console.error("Gagal mengubah status divisi:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal mengubah status divisi.",
    });
  }
});
// ========================================
// ADMIN: UPLOAD / GANTI LOGO DIVISI
// ========================================

app.post("/api/admin/divisi/:id/logo", verifyAdmin, (req, res) => {
  uploadLogo.single("logo")(req, res, async (uploadError) => {
    if (uploadError) {
      return res.status(400).json({
        success: false,
        message: uploadError.message || "Upload logo gagal.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "File logo wajib dipilih.",
      });
    }

    const { id } = req.params;

    if (!/^[1-9]\d*$/.test(id)) {
      await unlink(req.file.path).catch(() => {});
      return res.status(400).json({
        success: false,
        message: "ID divisi tidak valid.",
      });
    }

    try {
      const buffer = await readFile(req.file.path);

      const isPNG =
        buffer.length >= 8 &&
        buffer
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));

      const isJPEG =
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff;

      const isWebP =
        buffer.length >= 12 &&
        buffer.toString("ascii", 0, 4) === "RIFF" &&
        buffer.toString("ascii", 8, 12) === "WEBP";

      if (!isPNG && !isJPEG && !isWebP) {
        await unlink(req.file.path).catch(() => {});
        return res.status(400).json({
          success: false,
          message: "Isi file bukan gambar PNG, JPEG, atau WebP yang valid.",
        });
      }

      const [rows] = await dbAsync.query(
        "SELECT logo FROM divisi WHERE id = ?",
        [id],
      );

      if (rows.length === 0) {
        await unlink(req.file.path).catch(() => {});
        return res.status(404).json({
          success: false,
          message: "Divisi tidak ditemukan.",
        });
      }

      const logoBaru = `/uploads/divisi/${req.file.filename}`;

      await dbAsync.query("UPDATE divisi SET logo = ? WHERE id = ?", [
        logoBaru,
        id,
      ]);

      const logoLama = rows[0].logo;

      if (
        typeof logoLama === "string" &&
        logoLama.startsWith("/uploads/divisi/") &&
        !logoLama.includes("..")
      ) {
        const namaFileLama = path.basename(logoLama);
        await unlink(path.join(uploadDir, namaFileLama)).catch(() => {});
      }

      return res.json({
        success: true,
        message: "Logo divisi berhasil diperbarui.",
        data: { logo: logoBaru },
      });
    } catch (error) {
      await unlink(req.file.path).catch(() => {});
      console.error("Gagal upload logo divisi:", error);

      return res.status(500).json({
        success: false,
        message: "Gagal menyimpan logo divisi.",
      });
    }
  });
});

// ========================================
// ADMIN: HAPUS LOGO DIVISI
// ========================================

app.delete("/api/admin/divisi/:id/logo", verifyAdmin, async (req, res) => {
  const { id } = req.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID divisi tidak valid.",
    });
  }

  try {
    const [rows] = await dbAsync.query("SELECT logo FROM divisi WHERE id = ?", [
      id,
    ]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Divisi tidak ditemukan.",
      });
    }

    const logoLama = rows[0].logo;

    await dbAsync.query("UPDATE divisi SET logo = NULL WHERE id = ?", [id]);

    if (
      typeof logoLama === "string" &&
      logoLama.startsWith("/uploads/divisi/") &&
      !logoLama.includes("..")
    ) {
      const namaFile = path.basename(logoLama);

      await unlink(path.join(uploadDir, namaFile)).catch((error) => {
        console.error("Gagal menghapus file logo lama:", error);
      });
    }

    return res.json({
      success: true,
      message: "Logo divisi berhasil dihapus.",
    });
  } catch (error) {
    console.error("Gagal menghapus logo divisi:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal menghapus logo divisi.",
    });
  }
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
      logo,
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

/* ========================================
   ADMIN - EVENTS
======================================== */

// GET SEMUA EVENTS
app.get("/api/admin/events", verifyAdmin, async (req, res) => {
  try {
    const [data] = await dbAsync.query(`
      SELECT *
      FROM events
      ORDER BY id DESC
    `);

    return res.json({
      success: true,
      total: data.length,
      data,
    });
  } catch (err) {
    console.error("Gagal mengambil events admin:", err);

    return res.status(500).json({
      success: false,
      message: "Gagal mengambil data acara.",
    });
  }
});

// TAMBAH EVENT
app.post("/api/admin/events", verifyAdmin, async (req, res) => {
  const validation = validasiDataEvent(req.body);

  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  const data = validation.data;

  try {
    const [result] = await dbAsync.query(
      `INSERT INTO events (
        title, slug, date, location, category,
        description, about, image, aktif
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        data.title,
        data.slug,
        data.date,
        data.location,
        data.category,
        data.description,
        data.about,
        data.image,
      ],
    );

    return res.status(201).json({
      success: true,
      message: "Acara berhasil ditambahkan.",
      id: result.insertId,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Slug acara sudah digunakan.",
      });
    }

    console.error("Gagal menambahkan event:", err);

    return res.status(500).json({
      success: false,
      message: "Gagal menambahkan acara.",
    });
  }
});

// EDIT EVENT
app.put("/api/admin/events/:id", verifyAdmin, async (req, res) => {
  const { id } = req.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID acara tidak valid.",
    });
  }

  const validation = validasiDataEvent(req.body);

  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  const data = validation.data;

  try {
    const [result] = await dbAsync.query(
      `UPDATE events SET
        title = ?, slug = ?, date = ?, location = ?,
        category = ?, description = ?, about = ?, image = ?
      WHERE id = ?`,
      [
        data.title,
        data.slug,
        data.date,
        data.location,
        data.category,
        data.description,
        data.about,
        data.image,
        id,
      ],
    );

    if (result.affectedRows === 0) {
      const [existing] = await dbAsync.query(
        "SELECT id FROM events WHERE id = ?",
        [id],
      );

      if (existing.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Acara tidak ditemukan.",
        });
      }
    }

    return res.json({
      success: true,
      message: "Acara berhasil diperbarui.",
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Slug acara sudah digunakan.",
      });
    }

    console.error("Gagal memperbarui event:", err);

    return res.status(500).json({
      success: false,
      message: "Gagal memperbarui acara.",
    });
  }
});

// UBAH STATUS EVENT
app.patch("/api/admin/events/:id/status", verifyAdmin, async (req, res) => {
  const { id } = req.params;
  const { aktif } = req.body;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID acara tidak valid.",
    });
  }

  if (aktif !== true && aktif !== false && aktif !== 0 && aktif !== 1) {
    return res.status(400).json({
      success: false,
      message: "Status acara tidak valid.",
    });
  }

  try {
    const [result] = await dbAsync.query(
      "UPDATE events SET aktif = ? WHERE id = ?",
      [Number(Boolean(aktif)), id],
    );

    if (result.affectedRows === 0) {
      const [existing] = await dbAsync.query(
        "SELECT id FROM events WHERE id = ?",
        [id],
      );

      if (existing.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Acara tidak ditemukan.",
        });
      }
    }

    return res.json({
      success: true,
      message: "Status acara berhasil diperbarui.",
    });
  } catch (err) {
    console.error("Gagal mengubah status event:", err);

    return res.status(500).json({
      success: false,
      message: "Gagal mengubah status acara.",
    });
  }
});

// HAPUS EVENT
app.delete("/api/admin/events/:id", verifyAdmin, async (req, res) => {
  const { id } = req.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID acara tidak valid.",
    });
  }

  try {
    const [result] = await dbAsync.query("DELETE FROM events WHERE id = ?", [
      id,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Acara tidak ditemukan.",
      });
    }

    return res.json({
      success: true,
      message: "Acara berhasil dihapus.",
    });
  } catch (err) {
    console.error("Gagal menghapus event:", err);

    return res.status(500).json({
      success: false,
      message: "Gagal menghapus acara.",
    });
  }
});

// ========================================
// ADMIN - GET DAFTAR ASPIRASI
// ========================================

app.get("/api/admin/aspirasi", verifyAdmin, (req, res) => {
  const sql = `
    SELECT
      id,
      nama,
      nim,
      email,
      aspirasi,
      created_at
    FROM aspirasi
    ORDER BY created_at DESC, id DESC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Gagal mengambil aspirasi admin:", err);

      return res.status(500).json({
        success: false,
        message: "Gagal mengambil data aspirasi.",
      });
    }

    return res.status(200).json({
      success: true,
      total: results.length,
      data: results,
    });
  });
});

// ========================================
// ADMIN - DELETE SATU ASPIRASI
// ========================================

app.delete("/api/admin/aspirasi/:id", verifyAdmin, (req, res) => {
  const { id } = req.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID aspirasi tidak valid.",
    });
  }

  const sql = "DELETE FROM aspirasi WHERE id = ?";

  db.query(sql, [id], (err, result) => {
    if (err) {
      console.error("Gagal menghapus aspirasi:", err);

      return res.status(500).json({
        success: false,
        message: "Gagal menghapus aspirasi.",
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Aspirasi tidak ditemukan.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Aspirasi berhasil dihapus.",
      id: Number(id),
    });
  });
});
// ========================================
// POST ASPIRASI
// ========================================

app.post("/api/aspirasi", aspirasiLimiter, (req, res) => {
  const { nama, nim, email, aspirasi } = req.body || {};

  // Validasi tipe data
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

  // Bersihkan data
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

  // Validasi panjang minimal
  if (cleanNama.length < 2 || cleanAspirasi.length < 5) {
    return res.status(400).json({
      success: false,
      message: "Nama atau isi aspirasi terlalu pendek.",
    });
  }

  // Validasi email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(cleanEmail)) {
    return res.status(400).json({
      success: false,
      message: "Format email tidak valid.",
    });
  }

  // Simpan ke database
  const sql = `
    INSERT INTO aspirasi (
      nama,
      nim,
      email,
      aspirasi
    )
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
        data: {
          id: result.insertId,
          nama: cleanNama,
          nim: cleanNim,
          email: cleanEmail,
          aspirasi: cleanAspirasi,
        },
      });
    },
  );
});

// ========================================
// ADMIN - CRUD DATA PENGURUS
// ========================================

const divisiPengurus = [
  "BPH",
  "ADVOKASI",
  "EKRAF",
  "HUMAS",
  "KOMINFO",
  "PSDM",
  "RISTEK",
];

function validasiPengurus(data) {
  const { nama, jabatan, divisi, deskripsi, foto, urutan } = data;

  if (
    typeof nama !== "string" ||
    typeof jabatan !== "string" ||
    typeof divisi !== "string"
  ) {
    return "Nama, jabatan, dan divisi wajib diisi.";
  }

  if (!nama.trim() || !jabatan.trim() || !divisi.trim()) {
    return "Nama, jabatan, dan divisi wajib diisi.";
  }

  if (nama.trim().length > 150 || jabatan.trim().length > 150) {
    return "Nama atau jabatan terlalu panjang.";
  }

  if (!divisiPengurus.includes(divisi.trim().toUpperCase())) {
    return "Divisi tidak valid.";
  }

  if (
    deskripsi !== undefined &&
    deskripsi !== null &&
    typeof deskripsi !== "string"
  ) {
    return "Format deskripsi tidak valid.";
  }

  if (typeof deskripsi === "string" && deskripsi.length > 10000) {
    return "Deskripsi terlalu panjang.";
  }

  if (foto !== undefined && foto !== null && typeof foto !== "string") {
    return "Format foto tidak valid.";
  }

  if (!validasiPathGambar(foto)) {
    return "Path foto tidak valid. Gunakan path gambar lokal yang diizinkan.";
  }
  if (
    urutan !== undefined &&
    (!Number.isInteger(Number(urutan)) ||
      Number(urutan) < 0 ||
      Number(urutan) > 100000)
  ) {
    return "Urutan harus berupa angka positif.";
  }

  return null;
}

// GET SEMUA PENGURUS UNTUK ADMIN
app.get("/api/admin/pengurus", verifyAdmin, (req, res) => {
  const sql = `
    SELECT id, nama, jabatan, deskripsi, divisi, foto, urutan, aktif
    FROM pengurus
    ORDER BY divisi ASC, urutan ASC, id ASC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Gagal mengambil data pengurus admin:", err);
      return res.status(500).json({
        success: false,
        message: "Gagal mengambil data pengurus.",
      });
    }

    return res.json({
      success: true,
      total: results.length,
      data: results,
    });
  });
});

// TAMBAH PENGURUS
app.post("/api/admin/pengurus", verifyAdmin, (req, res) => {
  const error = validasiPengurus(req.body);

  if (error) {
    return res.status(400).json({ success: false, message: error });
  }

  const {
    nama,
    jabatan,
    divisi,
    deskripsi = "",
    foto = "",
    urutan = 0,
  } = req.body;

  const sql = `
    INSERT INTO pengurus
      (nama, jabatan, divisi, deskripsi, foto, urutan, aktif)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `;

  db.query(
    sql,
    [
      nama.trim(),
      jabatan.trim(),
      divisi.trim().toUpperCase(),
      deskripsi.trim(),
      foto.trim(),
      Number(urutan),
    ],
    (err, result) => {
      if (err) {
        console.error("Gagal menambahkan pengurus:", err);
        return res.status(500).json({
          success: false,
          message: "Gagal menambahkan pengurus.",
        });
      }

      return res.status(201).json({
        success: true,
        message: "Pengurus berhasil ditambahkan.",
        id: result.insertId,
      });
    },
  );
});

// EDIT PENGURUS
app.put("/api/admin/pengurus/:id", verifyAdmin, (req, res) => {
  const { id } = req.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID pengurus tidak valid.",
    });
  }

  const error = validasiPengurus(req.body);

  if (error) {
    return res.status(400).json({ success: false, message: error });
  }

  const {
    nama,
    jabatan,
    divisi,
    deskripsi = "",
    foto = "",
    urutan = 0,
  } = req.body;

  const sql = `
    UPDATE pengurus
    SET nama = ?,
        jabatan = ?,
        divisi = ?,
        deskripsi = ?,
        foto = ?,
        urutan = ?
    WHERE id = ?
  `;

  db.query(
    sql,
    [
      nama.trim(),
      jabatan.trim(),
      divisi.trim().toUpperCase(),
      deskripsi.trim(),
      foto.trim(),
      Number(urutan),
      id,
    ],
    (err, result) => {
      if (err) {
        console.error("Gagal mengedit pengurus:", err);
        return res.status(500).json({
          success: false,
          message: "Gagal mengedit pengurus.",
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Pengurus tidak ditemukan.",
        });
      }

      return res.json({
        success: true,
        message: "Data pengurus berhasil diperbarui.",
      });
    },
  );
});

// UBAH STATUS AKTIF PENGURUS
app.patch("/api/admin/pengurus/:id/status", verifyAdmin, (req, res) => {
  const { id } = req.params;
  const { aktif } = req.body;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID pengurus tidak valid.",
    });
  }

  if (aktif !== true && aktif !== false && aktif !== 0 && aktif !== 1) {
    return res.status(400).json({
      success: false,
      message: "Status aktif tidak valid.",
    });
  }

  db.query(
    "UPDATE pengurus SET aktif = ? WHERE id = ?",
    [Number(Boolean(aktif)), id],
    (err, result) => {
      if (err) {
        console.error("Gagal mengubah status pengurus:", err);
        return res.status(500).json({
          success: false,
          message: "Gagal mengubah status pengurus.",
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Pengurus tidak ditemukan.",
        });
      }

      return res.json({
        success: true,
        message: "Status pengurus berhasil diperbarui.",
      });
    },
  );
});

// HAPUS PENGURUS
app.delete("/api/admin/pengurus/:id", verifyAdmin, (req, res) => {
  const { id } = req.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID pengurus tidak valid.",
    });
  }

  db.query("DELETE FROM pengurus WHERE id = ?", [id], (err, result) => {
    if (err) {
      console.error("Gagal menghapus pengurus:", err);
      return res.status(500).json({
        success: false,
        message: "Gagal menghapus pengurus.",
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Pengurus tidak ditemukan.",
      });
    }

    return res.json({
      success: true,
      message: "Pengurus berhasil dihapus.",
    });
  });
});

// ========================================
// ADMIN - CRUD PRESTASI
// ========================================

// Validasi data prestasi
function validasiDataPrestasi(body) {
  const { title, year, category, competition, image, deskripsi, details } =
    body;

  if (typeof title !== "string" || !title.trim() || title.trim().length > 200) {
    return { error: "Judul wajib diisi (maksimal 200 karakter)." };
  }

  const tahun = Number(year);

  if (!Number.isInteger(tahun) || tahun < 1901 || tahun > 2155) {
    return { error: "Tahun prestasi tidak valid." };
  }

  if (
    typeof category !== "string" ||
    !category.trim() ||
    category.trim().length > 150
  ) {
    return { error: "Kategori wajib diisi (maksimal 150 karakter)." };
  }

  if (!validasiPathGambar(image)) {
    return { error: "Path gambar prestasi tidak valid." };
  }

  const optionalFields = [
    { name: "competition", value: competition, max: 255 },
    { name: "deskripsi", value: deskripsi, max: 65535 },
    { name: "details", value: details, max: 65535 },
  ];
  for (const field of optionalFields) {
    if (
      field.value !== undefined &&
      field.value !== null &&
      (typeof field.value !== "string" || field.value.length > field.max)
    ) {
      return { error: `Format ${field.name} tidak valid.` };
    }
  }

  return {
    data: {
      title: title.trim(),
      year: tahun,
      category: category.trim(),
      competition: competition?.trim() || null,
      image: image?.trim() || null,
      deskripsi: deskripsi?.trim() || null,
      details: details?.trim() || null,
    },
  };
}

// GET SEMUA PRESTASI UNTUK ADMIN
app.get("/api/admin/prestasi", verifyAdmin, (req, res) => {
  const sql = `
    SELECT
      id, title, year, category, competition,
      image, deskripsi, details, aktif, created_at
    FROM prestasi
    ORDER BY year DESC, id DESC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Gagal mengambil data prestasi:", err);
      return res.status(500).json({
        success: false,
        message: "Gagal mengambil data prestasi.",
      });
    }

    return res.json({
      success: true,
      total: results.length,
      data: results,
    });
  });
});

// TAMBAH PRESTASI
app.post("/api/admin/prestasi", verifyAdmin, (req, res) => {
  const validation = validasiDataPrestasi(req.body);

  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  const { title, year, category, competition, image, deskripsi, details } =
    validation.data;

  const sql = `
    INSERT INTO prestasi
    (title, year, category, competition, image, deskripsi, details, aktif)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `;

  db.query(
    sql,
    [title, year, category, competition, image, deskripsi, details],
    (err, result) => {
      if (err) {
        console.error("Gagal menambahkan prestasi:", err);
        return res.status(500).json({
          success: false,
          message: "Gagal menambahkan prestasi.",
        });
      }

      return res.status(201).json({
        success: true,
        message: "Prestasi berhasil ditambahkan.",
        id: result.insertId,
      });
    },
  );
});

// EDIT PRESTASI
app.put("/api/admin/prestasi/:id", verifyAdmin, (req, res) => {
  const { id } = req.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID prestasi tidak valid.",
    });
  }

  const validation = validasiDataPrestasi(req.body);

  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  const { title, year, category, competition, image, deskripsi, details } =
    validation.data;

  const sql = `
    UPDATE prestasi
    SET
      title = ?,
      year = ?,
      category = ?,
      competition = ?,
      image = ?,
      deskripsi = ?,
      details = ?
    WHERE id = ?
  `;

  db.query(
    sql,
    [title, year, category, competition, image, deskripsi, details, id],
    (err, result) => {
      if (err) {
        console.error("Gagal memperbarui prestasi:", err);
        return res.status(500).json({
          success: false,
          message: "Gagal memperbarui prestasi.",
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Prestasi tidak ditemukan.",
        });
      }

      return res.json({
        success: true,
        message: "Prestasi berhasil diperbarui.",
      });
    },
  );
});

// UBAH STATUS AKTIF PRESTASI
app.patch("/api/admin/prestasi/:id/status", verifyAdmin, (req, res) => {
  const { id } = req.params;
  const { aktif } = req.body;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID prestasi tidak valid.",
    });
  }

  if (aktif !== true && aktif !== false && aktif !== 0 && aktif !== 1) {
    return res.status(400).json({
      success: false,
      message: "Status aktif tidak valid.",
    });
  }

  db.query(
    "UPDATE prestasi SET aktif = ? WHERE id = ?",
    [Number(Boolean(aktif)), id],
    (err, result) => {
      if (err) {
        console.error("Gagal mengubah status prestasi:", err);
        return res.status(500).json({
          success: false,
          message: "Gagal mengubah status prestasi.",
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Prestasi tidak ditemukan.",
        });
      }

      return res.json({
        success: true,
        message: "Status prestasi berhasil diperbarui.",
      });
    },
  );
});

// HAPUS PRESTASI
app.delete("/api/admin/prestasi/:id", verifyAdmin, (req, res) => {
  const { id } = req.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID prestasi tidak valid.",
    });
  }

  db.query("DELETE FROM prestasi WHERE id = ?", [id], (err, result) => {
    if (err) {
      console.error("Gagal menghapus prestasi:", err);
      return res.status(500).json({
        success: false,
        message: "Gagal menghapus prestasi.",
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Prestasi tidak ditemukan.",
      });
    }

    return res.json({
      success: true,
      message: "Prestasi berhasil dihapus.",
    });
  });
});

// ========================================
// ADMIN PROKER + PENANGGUNG JAWAB (PJ)
// ========================================

const dbAsync = db.promise();

const DIVISI_PROKER = [
  "ADVOKASI",
  "EKRAF",
  "HUMAS",
  "KOMINFO",
  "PSDM",
  "RISTEK",
];

function validasiDataEvent(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Data acara tidak valid." };
  }

  if (typeof body.title !== "string" || typeof body.slug !== "string") {
    return { error: "Judul dan slug wajib berupa teks." };
  }

  const title = body.title.trim();
  const slug = body.slug.trim().toLowerCase();

  if (!title || title.length > 200) {
    return { error: "Judul acara wajib diisi (maksimal 200 karakter)." };
  }

  if (!slug || slug.length > 200 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return {
      error:
        "Slug wajib diisi menggunakan huruf kecil, angka, dan tanda hubung.",
    };
  }

  const limits = {
    date: 100,
    location: 255,
    category: 100,
    description: 10000,
    about: 10000,
    image: 255,
  };

  const fields = { title, slug };

  for (const [field, max] of Object.entries(limits)) {
    const value = body[field];

    if (value !== undefined && value !== null && typeof value !== "string") {
      return { error: `Kolom ${field} harus berupa teks.` };
    }

    const normalized = typeof value === "string" ? value.trim() : "";

    if (normalized.length > max) {
      return { error: `Kolom ${field} maksimal ${max} karakter.` };
    }

    fields[field] = normalized || null;
  }
  if (!validasiPathGambar(fields.image)) {
    return { error: "Path gambar acara tidak valid." };
  }
  return { data: fields };
}

function validasiDataProker(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Data proker tidak valid." };
  }

  if (typeof body.division !== "string" || typeof body.title !== "string") {
    return { error: "Divisi dan judul proker wajib berupa teks." };
  }

  const division = body.division.trim().toUpperCase();
  const title = body.title.trim();

  if (!DIVISI_PROKER.includes(division)) {
    return { error: "Divisi proker tidak valid." };
  }

  if (!title || title.length > 200) {
    return { error: "Judul proker wajib diisi (maksimal 200 karakter)." };
  }

  const pjInput = body.pj === undefined ? [] : body.pj;

  if (!Array.isArray(pjInput) || pjInput.length > 20) {
    return { error: "Daftar PJ tidak valid atau melebihi 20 orang." };
  }

  const pj = [];

  for (const item of pjInput) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return { error: "Format data PJ tidak valid." };
    }

    if (typeof item.name !== "string") {
      return { error: "Nama setiap PJ wajib berupa teks." };
    }

    for (const field of ["position", "photo"]) {
      if (
        item[field] !== undefined &&
        item[field] !== null &&
        typeof item[field] !== "string"
      ) {
        return { error: `Kolom ${field} pada PJ harus berupa teks.` };
      }
    }

    const name = item.name.trim();
    const position =
      typeof item.position === "string" ? item.position.trim() : "";
    const photo = typeof item.photo === "string" ? item.photo.trim() : "";

    if (!name || name.length > 150) {
      return { error: "Nama setiap PJ wajib diisi (maksimal 150 karakter)." };
    }

    if (position.length > 200 || photo.length > 255) {
      return { error: "Data jabatan atau foto PJ terlalu panjang." };
    }

    if (!validasiPathGambar(photo)) {
      return { error: "Path foto PJ tidak valid." };
    }

    pj.push({
      name,
      position: position || null,
      photo: photo || null,
    });
  }

  const batas = {
    description: 10000,
    about: 10000,
    implementation: 255,
    location: 255,
    participants: 255,
    activity_image: 255,
    number: 10,
    category: 100,
    link: 255,
  };

  const fields = { division, title };

  for (const [field, max] of Object.entries(batas)) {
    const value = body[field];

    if (value !== undefined && value !== null && typeof value !== "string") {
      return { error: `Kolom ${field} harus berupa teks.` };
    }

    const normalized = typeof value === "string" ? value.trim() : "";

    if (normalized.length > max) {
      return { error: `Kolom ${field} maksimal ${max} karakter.` };
    }

    fields[field] = normalized || null;
  }

  if (!validasiPathGambar(fields.activity_image)) {
    return { error: "Path gambar aktivitas proker tidak valid." };
  }

  const rawUrutan = body.urutan ?? 0;
  const urutan =
    typeof rawUrutan === "number"
      ? rawUrutan
      : typeof rawUrutan === "string" && /^\d+$/.test(rawUrutan.trim())
        ? Number(rawUrutan)
        : NaN;

  if (!Number.isSafeInteger(urutan) || urutan < 0) {
    return {
      error: "Urutan harus berupa bilangan bulat nonnegatif (0 atau lebih).",
    };
  }

  fields.urutan = urutan;
  fields.pj = pj;

  return { data: fields };
}

// Simpan proker dan PJ dalam satu transaksi.
async function simpanProkerTransaksi(connection, data, id = null) {
  const {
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
    urutan,
    pj,
  } = data;

  let prokerId = id;

  if (id) {
    const [existing] = await connection.query(
      "SELECT id FROM proker WHERE id = ? FOR UPDATE",
      [id],
    );

    if (existing.length === 0) {
      const error = new Error("Program kerja tidak ditemukan.");
      error.statusCode = 404;
      throw error;
    }

    await connection.query(
      `UPDATE proker SET
        division = ?, title = ?, description = ?, about = ?,
        implementation = ?, location = ?, participants = ?,
        activity_image = ?, number = ?, category = ?, link = ?,
        urutan = ?
      WHERE id = ?`,
      [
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
        urutan,
        id,
      ],
    );

    // Ganti daftar PJ sesuai data terbaru dari formulir.
    await connection.query("DELETE FROM proker_pj WHERE proker_id = ?", [id]);
  } else {
    const [result] = await connection.query(
      `INSERT INTO proker (
        division, title, description, about,
        implementation, location, participants,
        activity_image, number, category, link, urutan, aktif
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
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
        urutan,
      ],
    );

    prokerId = result.insertId;
  }

  for (const item of pj) {
    await connection.query(
      `INSERT INTO proker_pj (proker_id, name, position, photo)
       VALUES (?, ?, ?, ?)`,
      [prokerId, item.name, item.position, item.photo],
    );
  }

  return prokerId;
}

// GET SEMUA PROKER UNTUK ADMIN, TERMASUK YANG NONAKTIF
app.get("/api/admin/proker", verifyAdmin, async (req, res) => {
  try {
    const [proker] = await dbAsync.query(`
      SELECT *
      FROM proker
      ORDER BY division ASC, urutan ASC, id ASC
    `);

    const [pj] = await dbAsync.query(`
      SELECT id, proker_id, name, position, photo
      FROM proker_pj
      ORDER BY id ASC
    `);

    const pjMap = {};

    for (const item of pj) {
      if (!pjMap[item.proker_id]) {
        pjMap[item.proker_id] = [];
      }

      pjMap[item.proker_id].push(item);
    }

    const data = proker.map((item) => ({
      ...item,
      pj: pjMap[item.id] || [],
    }));

    return res.json({
      success: true,
      total: data.length,
      data,
    });
  } catch (err) {
    console.error("Gagal mengambil data proker admin:", err);

    return res.status(500).json({
      success: false,
      message: "Gagal mengambil data proker.",
    });
  }
});

// TAMBAH PROKER
app.post("/api/admin/proker", verifyAdmin, async (req, res) => {
  const validation = validasiDataProker(req.body);

  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  let connection;

  try {
    connection = await dbAsync.getConnection();
    await connection.beginTransaction();

    const id = await simpanProkerTransaksi(connection, validation.data);

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Program kerja berhasil ditambahkan.",
      id,
    });
  } catch (err) {
    if (connection) await connection.rollback();

    console.error("Gagal menambahkan proker:", err);

    return res.status(err.statusCode || 500).json({
      success: false,
      message: err.statusCode
        ? err.message
        : "Gagal menambahkan program kerja.",
    });
  } finally {
    if (connection) connection.release();
  }
});

// EDIT PROKER + PJ
app.put("/api/admin/proker/:id", verifyAdmin, async (req, res) => {
  const { id } = req.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID proker tidak valid.",
    });
  }

  const validation = validasiDataProker(req.body);

  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  let connection;

  try {
    connection = await dbAsync.getConnection();
    await connection.beginTransaction();

    await simpanProkerTransaksi(connection, validation.data, Number(id));

    await connection.commit();

    return res.json({
      success: true,
      message: "Program kerja berhasil diperbarui.",
    });
  } catch (err) {
    if (connection) await connection.rollback();

    console.error("Gagal memperbarui proker:", err);

    return res.status(err.statusCode || 500).json({
      success: false,
      message: err.statusCode
        ? err.message
        : "Gagal memperbarui program kerja.",
    });
  } finally {
    if (connection) connection.release();
  }
});

// UBAH STATUS PROKER
app.patch("/api/admin/proker/:id/status", verifyAdmin, async (req, res) => {
  const { id } = req.params;
  const { aktif } = req.body;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID proker tidak valid.",
    });
  }

  if (aktif !== true && aktif !== false && aktif !== 0 && aktif !== 1) {
    return res.status(400).json({
      success: false,
      message: "Status aktif tidak valid.",
    });
  }

  try {
    const [result] = await dbAsync.query(
      "UPDATE proker SET aktif = ? WHERE id = ?",
      [Number(Boolean(aktif)), id],
    );

    if (result.affectedRows === 0) {
      const [existing] = await dbAsync.query(
        "SELECT id FROM proker WHERE id = ?",
        [id],
      );

      if (existing.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Program kerja tidak ditemukan.",
        });
      }
    }

    return res.json({
      success: true,
      message: "Status program kerja berhasil diperbarui.",
    });
  } catch (err) {
    console.error("Gagal mengubah status proker:", err);

    return res.status(500).json({
      success: false,
      message: "Gagal mengubah status program kerja.",
    });
  }
});

// HAPUS PROKER (PJ IKUT TERHAPUS MELALUI ON DELETE CASCADE)
app.delete("/api/admin/proker/:id", verifyAdmin, async (req, res) => {
  const { id } = req.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID proker tidak valid.",
    });
  }

  try {
    const [result] = await dbAsync.query("DELETE FROM proker WHERE id = ?", [
      id,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Program kerja tidak ditemukan.",
      });
    }

    return res.json({
      success: true,
      message: "Program kerja dan data PJ berhasil dihapus.",
    });
  } catch (err) {
    console.error("Gagal menghapus proker:", err);

    return res.status(500).json({
      success: false,
      message: "Gagal menghapus program kerja.",
    });
  }
});

async function startServer() {
  try {
    await dbAsync.query("SELECT 1");
    console.log("✅ MySQL berhasil terhubung");

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`🚀 Backend HMTI berjalan di port ${PORT}`);
    });
  } catch (error) {
    console.error(
      "❌ Backend gagal dimulai karena koneksi MySQL bermasalah:",
      error.message,
    );
    process.exitCode = 1;
  }
}

startServer();
