import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import "../styles/DivisionPage.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

function getImageUrl(path) {
  if (!path) return null;

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  return `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

function parseAboutText(value) {
  if (Array.isArray(value)) return value;
  if (!value) return [];

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [value];
  } catch {
    return [value];
  }
}

function DivisionPage({ division, backTo = "/divisions" }) {
  const navigate = useNavigate();

  const [divisionData, setDivisionData] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const divisionClass = `${division?.toLowerCase().replace(/\s+/g, "-")}-page`;

  useEffect(() => {
    const controller = new AbortController();

    async function fetchDivisionData() {
      try {
        setLoading(true);
        setError("");

        const divisionName = division.trim().toUpperCase();

        const [divisionRes, prokerRes, membersRes] = await Promise.all([
          fetch(`${API_URL}/api/divisi/${encodeURIComponent(divisionName)}`, {
            signal: controller.signal,
          }),
          fetch(
            `${API_URL}/api/proker?division=${encodeURIComponent(divisionName)}`,
            { signal: controller.signal },
          ),
          fetch(
            `${API_URL}/api/pengurus?division=${encodeURIComponent(divisionName)}`,
            { signal: controller.signal },
          ),
        ]);

        if (!divisionRes.ok || !prokerRes.ok || !membersRes.ok) {
          throw new Error("Gagal mengambil data divisi dari server.");
        }

        const [divisionResult, prokerResult, membersResult] = await Promise.all(
          [divisionRes.json(), prokerRes.json(), membersRes.json()],
        );

        if (
          !divisionResult.success ||
          !prokerResult.success ||
          !membersResult.success
        ) {
          throw new Error("Respons API tidak valid.");
        }

        const data = divisionResult.data;

        setDivisionData({
          number: data.nomor,
          category: data.kategori,
          subtitle: data.subtitle,
          description: data.deskripsi,
          aboutTitle: data.about_title,
          aboutText: parseAboutText(data.about_text),
        });

        setPrograms(
          prokerResult.data.map((program) => ({
            id: program.id,
            number: program.number,
            category: program.category,
            title: program.title,
            description: program.description,
            link: program.link,
            image: program.activity_image,
          })),
        );
        setMembers(
          membersResult.data.map((member) => ({
            id: member.id,
            name: member.nama,
            role: member.jabatan,
            photo: member.foto,
          })),
        );
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Gagal mengambil data divisi:", err);
          setError(err.message || "Terjadi kesalahan saat mengambil data.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    if (division) {
      fetchDivisionData();
    }

    return () => controller.abort();
  }, [division]);

  return (
    <div className={`division-page ${divisionClass}`}>
      {/* BACK BUTTON */}

      <div className="division-back">
        <button
          type="button"
          onClick={() => navigate(backTo, { replace: true })}
        >
          <span>←</span>
          <span>BACK</span>
        </button>
      </div>

      {loading && <p>Memuat data divisi...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && divisionData && (
        <>
          {/* HERO */}

          <section className="division-hero">
            <div className="division-hero-number">{divisionData.number}</div>

            <div className="division-hero-content">
              <span className="division-category">{divisionData.category}</span>

              <h1>{division}</h1>

              <h2>{divisionData.subtitle}</h2>

              <p>{divisionData.description}</p>
            </div>
          </section>

          {/* ABOUT */}

          <section className="division-about">
            <div className="division-about-inner">
              <div className="division-about-title">
                <span className="division-about-label">ABOUT</span>

                <h2>{divisionData.aboutTitle}</h2>
              </div>

              <div className="division-about-text">
                {divisionData.aboutText.map((text, index) => (
                  <p key={index}>{text}</p>
                ))}
              </div>
            </div>
          </section>

          {/* PROGRAMS */}

          <section className="division-programs">
            <div className="division-section-inner">
              <div className="division-section-heading">
                <span>PROGRAMS</span>

                <h2>OUR PROGRAMS</h2>
              </div>

              <div className="program-list">
                {programs.map((program) => {
                  const hasLink = Boolean(program.link);

                  const cardContent = (
                    <>
                      {program.image && (
                        <div className="program-image">
                          <img src={program.image} alt={program.title} />
                        </div>
                      )}

                      <div className="program-content">
                        <span className="program-category">
                          {program.category}
                        </span>

                        <div className="program-number">{program.number}</div>

                        <h3>{program.title}</h3>

                        <p>{program.description}</p>

                        {hasLink && <span className="program-arrow">→</span>}
                      </div>
                    </>
                  );

                  if (hasLink) {
                    return (
                      <Link
                        key={program.id}
                        to={program.link}
                        className="program-card"
                      >
                        {cardContent}
                      </Link>
                    );
                  }

                  return (
                    <div key={program.id} className="program-card">
                      {cardContent}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* MEMBERS */}

          <section className="division-members">
            <div className="division-section-inner">
              <div className="division-section-heading">
                <span>OUR TEAM</span>

                <h2>MEMBERS</h2>
              </div>

              <div className="members-grid">
                {members.map((member) => (
                  <div className="member-card" key={member.id}>
                    <div className="member-photo">
                      <img
                        src={member.photo || "/placeholder.png"}
                        alt={member.name}
                      />
                    </div>

                    <div className="member-info">
                      <h3>{member.name}</h3>

                      <p>{member.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default DivisionPage;
