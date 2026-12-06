import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";

import "../../styles/Prestasi.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function Prestasi() {
  const [prestasiData, setPrestasiData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchPrestasi() {
      try {
        const response = await fetch(`${API_URL}/api/prestasi`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Gagal mengambil data prestasi");
        }

        const result = await response.json();

        if (!result.success) {
          throw new Error(result.message || "Data prestasi gagal dimuat");
        }

        setPrestasiData(result.data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchPrestasi();

    return () => controller.abort();
  }, []);

  return (
    <main className="prestasi-page">
      <div className="prestasi-back">
        <Link to="/" className="prestasi-back-button">
          <span>←</span>
          <span>BACK TO HOME</span>
        </Link>
      </div>

      <section className="prestasi-hero">
        <motion.div
          className="prestasi-hero-content"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <span className="prestasi-eyebrow">HMTI UMP • ACHIEVEMENTS</span>

          <h1>
            OUR
            <br />
            <span>PRESTASI</span>
          </h1>

          <p>
            Dokumentasi berbagai pencapaian dan prestasi mahasiswa Teknik
            Informatika Universitas Muhammadiyah Purwokerto.
          </p>
        </motion.div>
      </section>

      <section className="prestasi-section">
        <div className="prestasi-section-header">
          <div>
            <span>ACHIEVEMENTS</span>

            <h2>
              Pencapaian
              <br />
              <strong>Mahasiswa HMTI</strong>
            </h2>
          </div>

          <p>
            Setiap pencapaian merupakan bagian dari proses belajar, berkembang,
            dan berkarya.
          </p>
        </div>

        {loading ? (
          <p>Memuat data prestasi...</p>
        ) : error ? (
          <p>{error}</p>
        ) : prestasiData.length === 0 ? (
          <p>Belum ada data prestasi.</p>
        ) : (
          <div className="prestasi-grid">
            {prestasiData.map((item, index) => (
              <motion.div
                key={item.id}
                className="prestasi-card"
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.6,
                  delay: index * 0.1,
                }}
              >
                <Link
                  to={`/prestasi/${item.id}`}
                  className="prestasi-card-link"
                >
                  <div className="prestasi-image">
                    <img
                      src={
                        item.image?.startsWith("/")
                          ? item.image
                          : `/${item.image}`
                      }
                      alt={item.title}
                    />

                    <div className="prestasi-overlay">
                      <span>VIEW DETAIL</span>
                      <strong>↗</strong>
                    </div>
                  </div>

                  <div className="prestasi-card-content">
                    <div className="prestasi-meta">
                      <span>{item.category}</span>
                      <span>{item.year}</span>
                    </div>

                    <h3>{item.title}</h3>

                    <div className="prestasi-arrow">
                      VIEW ACHIEVEMENT
                      <span>→</span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default Prestasi;

