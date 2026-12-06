import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link, useParams } from "react-router-dom";

import "../../styles/Prestasi.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function PrestasiDetail() {
  const { id } = useParams();

  const [prestasi, setPrestasi] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const fetchPrestasi = async () => {
      try {
        setLoading(true);
        setError(false);
        setPrestasi(null);

        const response = await fetch(`${API_URL}/api/prestasi/${id}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Prestasi tidak ditemukan");
        }

        const result = await response.json();

        if (!result.success) {
          throw new Error("Gagal mengambil data prestasi");
        }

        setPrestasi(result.data);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Gagal mengambil detail prestasi:", err);
          setError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchPrestasi();

    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <main className="prestasi-not-found">
        <h1>Memuat Prestasi...</h1>
      </main>
    );
  }

  if (error || !prestasi) {
    return (
      <main className="prestasi-not-found">
        <h1>Prestasi Tidak Ditemukan</h1>

        <p>Data prestasi yang kamu cari tidak tersedia.</p>

        <Link to="/prestasi">← Kembali ke Prestasi</Link>
      </main>
    );
  }

  return (
    <main className="prestasi-detail-page">
      <div className="prestasi-back prestasi-detail-back">
        <Link to="/prestasi" className="prestasi-back-button">
          <span>←</span>
          <span>BACK TO PRESTASI</span>
        </Link>
      </div>

      <section className="prestasi-detail">
        <motion.div
          className="prestasi-detail-image"
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
        >
          {prestasi.image && <img src={prestasi.image} alt={prestasi.title} />}
        </motion.div>

        <motion.div
          className="prestasi-detail-content"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
        >
          <span className="detail-category">{prestasi.category}</span>

          <span className="detail-year">{prestasi.year}</span>

          <h1>{prestasi.title}</h1>

          {prestasi.competition && <h3>{prestasi.competition}</h3>}

          {prestasi.deskripsi && <p>{prestasi.deskripsi}</p>}

          {prestasi.details && <p>{prestasi.details}</p>}

          <Link to="/prestasi" className="detail-back-button">
            ← LIHAT PRESTASI LAINNYA
          </Link>
        </motion.div>
      </section>
    </main>
  );
}

export default PrestasiDetail;

