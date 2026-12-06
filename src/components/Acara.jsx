import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/events.css";
import eventImage from "../assets/logo/image.png";

function EventCard({ event }) {
  const navigate = useNavigate();

  const [imageSrc, setImageSrc] = useState(event.image || eventImage);

  const handleClick = () => {
    navigate(`/events/${event.slug}`);
  };

  return (
    <article
      className="event-card"
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick();
        }
      }}
      aria-label={`Lihat detail ${event.title}`}
    >
      <div className="event-image-box">
        <img
          src={imageSrc}
          alt={event.title}
          className="event-image"
          onError={() => setImageSrc(eventImage)}
        />

        <span className="event-number">
          {String(event.number).padStart(2, "0")}
        </span>

        <span className="event-category">{event.category}</span>
      </div>

      <div className="event-card-content">
        <h2>{event.title}</h2>

        <div className="event-meta">
          <div>
            <span className="meta-icon">◷</span>
            <span>{event.date}</span>
          </div>

          <div>
            <span className="meta-icon">⌖</span>
            <span>{event.location}</span>
          </div>
        </div>

        <p>{event.description}</p>

        <div className="event-card-line" />

        <div className="event-more">
          <span>HMTI EVENT</span>
          <span className="event-arrow">↗</span>
        </div>
      </div>
    </article>
  );
}

function Events() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

        const response = await fetch(`${API_URL}/api/events`);

        if (!response.ok) {
          throw new Error("Gagal mengambil data events");
        }

        const result = await response.json();

        setEvents(
          result.data.map((event, index) => ({
            ...event,
            number: index + 1,
          })),
        );
      } catch (err) {
        console.error("Gagal mengambil events:", err);
        setError("Gagal memuat data event.");
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  return (
    <section className="events-page" id="events">
      <div className="events-header">
        <div className="events-header-inner">
          <span className="events-label">HMTI ACTIVITIES</span>

          <h1>
            Our <span>Events.</span>
          </h1>

          <p>
            Berbagai kegiatan dan event yang diselenggarakan untuk mengembangkan
            kreativitas, teknologi, kolaborasi, dan kemampuan mahasiswa
            Informatika.
          </p>
        </div>
      </div>

      <div className="events-container">
        <div className="events-grid">
          {loading ? (
            <p>Memuat event...</p>
          ) : error ? (
            <p>{error}</p>
          ) : events.length === 0 ? (
            <p>Belum ada event yang tersedia.</p>
          ) : (
            events.map((event) => <EventCard key={event.id} event={event} />)
          )}
        </div>
      </div>
    </section>
  );
}

export default Events;
