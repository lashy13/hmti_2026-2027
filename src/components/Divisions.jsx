import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import ristekLogo from "../assets/Divisions/ristek.png";
import humasLogo from "../assets/Divisions/humas.png";
import ekraf from "../assets/Divisions/ekraf.png";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const divisionConfig = {
  KOMINFO: {
    className: "division-card division-featured kominfo-card",
    logo: null,
  },
  PSDM: {
    className: "division-card psdm-card",
    logo: null,
  },
  ADVOKASI: {
    className: "division-card advokasi-card",
    logo: null,
  },
  HUMAS: {
    className: "division-card humas-card",
    logo: humasLogo,
  },
  EKRAF: {
    className: "division-card ekraf-card",
    logo: ekraf,
  },
  RISTEK: {
    className: "division-card ristek-card",
    logo: ristekLogo,
  },
};

function Divisions() {
  const navigate = useNavigate();

  const [divisions, setDivisions] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [divisionResponse, programResponse] = await Promise.all([
          fetch(`${API_URL}/api/divisi`),
          fetch(`${API_URL}/api/proker`),
        ]);

        if (!divisionResponse.ok || !programResponse.ok) {
          throw new Error("Gagal mengambil data dari server");
        }

        const divisionResult = await divisionResponse.json();
        const programResult = await programResponse.json();

        setDivisions(divisionResult.data || []);
        setPrograms(programResult.data || []);
      } catch (err) {
        console.error("Gagal memuat data divisi:", err);
        setError("Data divisi gagal dimuat.");
      }
    };

    fetchData();
  }, []);

  return (
    <section id="divisions" className="divisions-section">
      {/* BACK TO HMTI */}
      <button className="back-hmti-button" onClick={() => navigate("/hmti")}>
        <span>←</span>
        BACK TO HMTI
      </button>

      {/* HEADER */}
      <div className="divisions-header">
        <div>
          <span className="division-mini">ORGANIZATIONAL STRUCTURE</span>
          <h2>
            SIX
            <br />
            <span>DIVISIONS.</span>
          </h2>
        </div>

        <p>
          HMTI terdiri dari enam divisi yang memiliki peran dan fokus
          masing-masing. Bersama-sama, setiap divisi menjadi bagian dari
          perjalanan mahasiswa Teknik Informatika untuk berkembang, berkarya,
          dan berkontribusi.
        </p>
      </div>

      {/* DIVISION GRID */}
      <div className="divisions-grid">
        {error ? (
          <p>{error}</p>
        ) : (
          divisions.map((division, index) => {
            const name = division.nama.toUpperCase();
            const config = divisionConfig[name];

            if (!config) return null;

            const divisionPrograms = programs.filter(
              (program) => program.division?.toUpperCase() === name,
            );

            return (
              <motion.article
                key={name}
                className={config.className}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.45,
                  delay: index * 0.05,
                }}
              >
                <div className="division-top">
                  <span>{division.nomor}</span>
                  <span>{division.kategori}</span>
                </div>

                <div className="division-symbol-img">
                  {config.logo && (
                    <img src={config.logo} alt={`${name} Logo`} />
                  )}
                </div>

                <div className="division-content">
                  <h3>{name}</h3>

                  <span className="division-full">{division.subtitle}</span>

                  <p>{division.deskripsi}</p>

                  <div className="division-mini-programs">
                    {divisionPrograms.map((program) => (
                      <div className="division-mini-program" key={program.id}>
                        <span>{program.title}</span>
                        <small>{program.category}</small>
                      </div>
                    ))}
                  </div>

                  <button
                    className="division-explore-btn"
                    onClick={() => navigate(`/divisions/${name.toLowerCase()}`)}
                  >
                    <span>Explore Division</span>

                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>

                <div className="division-bottom">
                  <span>{division.nomor} / 06</span>
                  <span>{name}</span>
                </div>
              </motion.article>
            );
          })
        )}
      </div>

      {/* FOOTER */}
      <div className="division-footer">
        <div className="division-counter">
          <strong>06</strong>
          <span>
            DIVISIONS
            <br />
            ONE COMMUNITY
          </span>
        </div>

        <div className="division-footer-line"></div>

        <span className="division-footer-text">
          DIFFERENT ROLES. ONE ORGANIZATION.
        </span>
      </div>
    </section>
  );
}

export default Divisions;
