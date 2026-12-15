import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminLogin.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function AdminLogin() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Username atau password salah.");
      }

      if (!result.token) {
        throw new Error("Token autentikasi tidak ditemukan.");
      }

      sessionStorage.setItem("adminToken", result.token);
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="admin-login-page">
      <div className="admin-login-decoration decoration-one"></div>
      <div className="admin-login-decoration decoration-two"></div>

      <section className="admin-login-container">
        <div className="admin-login-brand">
          <div className="admin-login-logo">H</div>
          <div>
            <h2>HMTI</h2>
            <span>INFORMATIKA</span>
          </div>
        </div>

        <div className="admin-login-card">
          <div className="admin-login-heading">
            <span className="admin-login-label">ADMINISTRATION</span>
            <h1>Selamat Datang</h1>
            <p>Silakan masuk untuk mengelola aspirasi mahasiswa HMTI.</p>
          </div>

          <form onSubmit={handleLogin}>
            <div className="admin-login-field">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                placeholder="Masukkan username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
                disabled={loading}
              />
            </div>

            <div className="admin-login-field">
              <label htmlFor="password">Password</label>

              <div className="admin-password-wrapper">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  disabled={loading}
                />

                <button
                  type="button"
                  className="admin-password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={loading}
                >
                  {showPassword ? "Sembunyikan" : "Lihat"}
                </button>
              </div>
            </div>

            {error && (
              <div className="admin-login-error" role="alert">
                <span>!</span>
                {error}
              </div>
            )}

            <button
              className="admin-login-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? "Sedang Memproses..." : "Masuk ke Dashboard"}
              {!loading && <span>→</span>}
            </button>
          </form>

          <div className="admin-login-security">
            <span>◈</span>
            Akses terbatas untuk administrator HMTI
          </div>
        </div>

        <footer className="admin-login-footer">
          <span>HMTI Informatika</span>
          <span>© {new Date().getFullYear()} All Rights Reserved</span>
        </footer>
      </section>
    </main>
  );
}

export default AdminLogin;
