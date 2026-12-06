import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import "../styles/Anggota.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function Anggota() {
  const navigate = useNavigate();

  const [anggota, setAnggota] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchAnggota() {
      try {
        const response = await fetch(`${API_URL}/api/pengurus`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Gagal mengambil data pengurus");
        }

        const result = await response.json();

        if (!result.success) {
          throw new Error(result.message || "Data pengurus gagal dimuat");
        }

        setAnggota(result.data);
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

    fetchAnggota();

    return () => controller.abort();
  }, []);

  return (
    <main className="anggota-page">
      <section className="anggota-section">
        <button className="anggota-back-button" onClick={() => navigate(-1)}>
          <span className="back-arrow">←</span> Back
        </button>

        <div className="anggota-container">
          <motion.div
            className="anggota-section-header"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div>
              <span className="section-label">HMTI 2026 / 2027</span>
              <h2>
                Pengurus &<br />
                <strong>Anggota HMTI</strong>
              </h2>
            </div>

            <p>
              Satu himpunan, satu tujuan. Bersama membangun lingkungan Teknik
              Informatika yang aktif, kreatif, dan kolaboratif.
            </p>
          </motion.div>

          {loading ? (
            <p>Memuat data pengurus...</p>
          ) : error ? (
            <p>{error}</p>
          ) : anggota.length === 0 ? (
            <p>Belum ada data pengurus.</p>
          ) : (
            <div className="anggota-grid">
              {anggota.map((item, index) => (
                <motion.article
                  className="anggota-card"
                  key={item.id}
                  initial={{ opacity: 0, y: 25 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: index * 0.04 }}
                >
                  <div className="anggota-photo">
                    {item.foto ? (
                      <img
                        src={
                          item.foto.startsWith("/")
                            ? item.foto
                            : `/${item.foto}`
                        }
                        alt={item.nama}
                        loading="lazy"
                      />
                    ) : (
                      <div className="anggota-photo-placeholder">
                        {item.nama.charAt(0)}
                      </div>
                    )}

                    <div className="anggota-number">
                      {String(item.id).padStart(2, "0")}
                    </div>

                    <div className="anggota-photo-overlay"></div>
                  </div>

                  <div className="anggota-info">
                    <span className="anggota-divisi">{item.divisi}</span>
                    <h3>{item.nama}</h3>
                    <p>{item.jabatan}</p>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default Anggota;
