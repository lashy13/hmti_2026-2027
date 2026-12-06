import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "../styles/EventDetail.css";
import eventImage from "../assets/logo/image.png";

function EventDetail() {
  const navigate = useNavigate();
  const { slug } = useParams();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        setLoading(true);
        setError("");
        setImageError(false);

        const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

        const response = await fetch(`${API_URL}/api/events/${slug}`);

        if (response.status === 404) {
          throw new Error("Event tidak ditemukan.");
        }

        if (!response.ok) {
          throw new Error("Gagal mengambil detail event.");
        }

        const result = await response.json();
        setEvent(result.data);
      } catch (err) {
        console.error("Gagal mengambil detail event:", err);
        setError(err.message || "Terjadi kesalahan.");
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [slug]);

  if (loading) {
    return <p>Memuat detail event...</p>;
  }

  if (error) {
    return (
      <section className="event-detail-page">
        <p>{error}</p>
        <button type="button" onClick={() => navigate("/")}>
          Kembali ke Events
        </button>
      </section>
    );
  }

  if (!event) return null;

  return (
    <section className="event-detail-page">
      <div className="event-detail-back">
        <button
          type="button"
          onClick={() => navigate("/")}
          aria-label="Kembali ke halaman utama"
        >
          <span>←</span>
          <span>KEMBALI KE EVENTS</span>
        </button>
      </div>

      <section className="event-detail-hero">
        <div className="event-detail-grid" />
        <div className="event-detail-glow" />

        <div className="event-detail-content">
          <span className="event-detail-label">{event.category}</span>

          <h1>{event.title}</h1>

          <p>{event.description}</p>

          <div className="event-detail-meta">
            <div>
              <span>DATE</span>
              <strong>{event.date}</strong>
            </div>

            <div>
              <span>LOCATION</span>
              <strong>{event.location}</strong>
            </div>

            <div>
              <span>EVENT</span>
              <strong>HMTI</strong>
            </div>
          </div>
        </div>
      </section>

      <main className="event-detail-main">
        <div className="event-detail-image">
          <img
            src={event.image && !imageError ? event.image : eventImage}
            alt={event.title}
            onError={() => setImageError(true)}
          />
        </div>

        <div className="event-detail-about">
          <span className="event-section-label">ABOUT EVENT</span>

          <h2>
            About <span>{event.title}.</span>
          </h2>

          <p>{event.about}</p>
        </div>
      </main>
    </section>
  );
}

export default EventDetail;
