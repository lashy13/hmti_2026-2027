import { useState } from "react";
import "../styles/aspirasi.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

function Aspirasi() {
  const [formData, setFormData] = useState({
    nama: "",
    nim: "",
    email: "",
    aspirasi: "",
  });

  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    const payload = {
      nama: formData.nama.trim(),
      nim: formData.nim.trim(),
      email: formData.email.trim().toLowerCase(),
      aspirasi: formData.aspirasi.trim(),
    };

    if (!payload.nama || !payload.nim || !payload.email || !payload.aspirasi) {
      setStatus("✕ Semua kolom wajib diisi.");
      return;
    }

    if (
      payload.nama.length > 150 ||
      payload.nim.length > 30 ||
      payload.email.length > 150 ||
      payload.aspirasi.length > 5000
    ) {
      setStatus("✕ Ada isian yang melebihi batas karakter.");
      return;
    }

    setLoading(true);
    setStatus("");

    try {
      const response = await fetch(`${API_URL}/api/aspirasi`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengirim aspirasi.");
      }

      setStatus("✓ Aspirasi berhasil dikirim!");

      setFormData({
        nama: "",
        nim: "",
        email: "",
        aspirasi: "",
      });
    } catch (error) {
      console.error("Gagal mengirim aspirasi:", error);

      setStatus(
        error.message === "Failed to fetch"
          ? "✕ Tidak dapat terhubung ke server. Coba lagi nanti."
          : `✕ ${error.message || "Gagal mengirim aspirasi."}`,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="aspirasi-page" id="aspirasi">
      <div className="aspirasi-glow glow-one"></div>
      <div className="aspirasi-glow glow-two"></div>

      <main className="aspirasi-main">
        <div className="aspirasi-heading">
          <span className="aspirasi-eyebrow">YOUR VOICE MATTERS</span>

          <h1>
            Sampaikan
            <br />
            <span>Aspirasi Kamu.</span>
          </h1>

          <p>
            Punya ide, kritik, saran, atau masukan untuk HMTI? Sampaikan
            pendapatmu melalui form di bawah.
          </p>
        </div>

        <section className="aspirasi-card">
          <div className="aspirasi-card-header">
            <div>
              <span>ASPIRATION FORM</span>
              <h2>Ceritakan kepada kami.</h2>
            </div>

            <div className="aspirasi-number">01</div>
          </div>

          <form className="aspirasi-form" onSubmit={handleSubmit}>
            <div className="aspirasi-form-row">
              <div className="aspirasi-field">
                <label htmlFor="nama">NAMA</label>

                <input
                  id="nama"
                  name="nama"
                  type="text"
                  placeholder="Masukkan nama kamu"
                  value={formData.nama}
                  onChange={handleChange}
                  maxLength={150}
                  autoComplete="name"
                  required
                />
              </div>

              <div className="aspirasi-field">
                <label htmlFor="nim">NIM</label>

                <input
                  id="nim"
                  name="nim"
                  type="text"
                  placeholder="Masukkan NIM kamu"
                  value={formData.nim}
                  onChange={handleChange}
                  maxLength={30}
                  required
                />
              </div>
            </div>

            <div className="aspirasi-field">
              <label htmlFor="email">EMAIL</label>

              <input
                id="email"
                name="email"
                type="email"
                placeholder="nama@gmail.com"
                value={formData.email}
                onChange={handleChange}
                maxLength={150}
                autoComplete="email"
                required
              />
            </div>

            <div className="aspirasi-field">
              <label htmlFor="aspirasi">ASPIRASI / PESAN</label>

              <textarea
                id="aspirasi"
                name="aspirasi"
                placeholder="Tuliskan aspirasi, kritik, saran, atau ide kamu..."
                value={formData.aspirasi}
                onChange={handleChange}
                rows={9}
                maxLength={5000}
                required
              />
            </div>

            <div className="aspirasi-form-bottom">
              <p>
                Masukan kamu akan membantu HMTI berkembang menjadi lebih baik.
              </p>

              <button
                type="submit"
                className="aspirasi-submit"
                disabled={loading}
              >
                {loading ? "MENGIRIM..." : "KIRIM ASPIRASI"}
                <span>→</span>
              </button>
            </div>

            {status && (
              <div
                className={`aspirasi-status ${
                  status.startsWith("✓") ? "success" : "error"
                }`}
                role="status"
                aria-live="polite"
              >
                {status}
              </div>
            )}
          </form>
        </section>
      </main>
    </section>
  );
}

export default Aspirasi;
