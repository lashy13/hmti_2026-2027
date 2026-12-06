import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/ProkerDetail.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function ProkerDetail({ id }) {
  const navigate = useNavigate();

  const [proker, setProker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchProker() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/api/proker/${id}`, {
          signal: controller.signal,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Gagal mengambil data proker");
        }

        setProker(result.data);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Gagal mengambil data proker:", err);
          setError(err.message || "Terjadi kesalahan saat mengambil data.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchProker();

    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <main className="proker-detail">
        <p>Memuat data program kerja...</p>
      </main>
    );
  }

  if (error || !proker) {
    return (
      <main className="proker-detail">
        <p>{error || "Program kerja tidak ditemukan."}</p>
        <button onClick={() => navigate(-1)}>Kembali</button>
      </main>
    );
  }

  const {
    division,
    title,
    description,
    about,
    activity_image,
    pj = [],
  } = proker;

  const divisionPath = String(division).trim().toLowerCase();

  const handleBack = () => {
    navigate(`/divisions/${divisionPath}`, {
      replace: true,
    });
  };

  return (
    <main className={`proker-detail ${divisionPath}-page`}>
      <div className="proker-top-back">
        <button
          type="button"
          className="proker-back-button"
          onClick={handleBack}
        >
          <span className="back-arrow">←</span>
          <span>BACK TO {division}</span>
        </button>
      </div>

      <section className="proker-hero">
        <div className="proker-orb proker-orb-one"></div>
        <div className="proker-orb proker-orb-two"></div>
        <div className="proker-grid"></div>

        <div className="proker-hero-number">{division}</div>

        <div className="proker-hero-content">
          <span className="proker-label">{division} / PROGRAM KERJA</span>

          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </section>

      <section className="proker-main-content">
        <div className="proker-activity">
          <div className="proker-section-label">ACTIVITY</div>

          <div className="proker-activity-wrapper">
            {activity_image ? (
              <>
                <div className="proker-activity-shine"></div>

                <img
                  src={activity_image}
                  alt={`${title} activity`}
                  className="proker-activity-image"
                />

                <div className="proker-activity-overlay">
                  <span>{title}</span>
                </div>
              </>
            ) : (
              <div className="proker-activity-placeholder">
                <span>ACTIVITY PHOTO</span>
                <small>Foto kegiatan belum tersedia</small>
              </div>
            )}
          </div>
        </div>

        <div className="proker-about">
          <div className="proker-section-label">ABOUT PROGRAM</div>

          <div className="proker-about-content">
            <h2>{title}</h2>
            <p>{about}</p>
          </div>
        </div>
      </section>

      {pj.length > 0 && (
        <section className="proker-pj-section">
          <div className="proker-section-label">PERSON IN CHARGE</div>

          <h2 className="proker-pj-title">
            The People Behind<span> {title}</span>
          </h2>

          <div className="proker-pj-grid">
            {pj.map((person) => (
              <div className="proker-pj" key={person.id}>
                <div className="proker-pj-photo-wrapper">
                  <div className="proker-pj-ring"></div>

                  <div className="proker-pj-photo">
                    {person.photo ? (
                      <img src={person.photo} alt={person.name} />
                    ) : (
                      <div className="proker-pj-placeholder">
                        {person.name
                          ? person.name.charAt(0).toUpperCase()
                          : "P"}
                      </div>
                    )}
                  </div>
                </div>

                <div className="proker-pj-info">
                  <span>PENANGGUNG JAWAB</span>
                  <h3>{person.name}</h3>
                  <p>{person.position}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export default ProkerDetail;

