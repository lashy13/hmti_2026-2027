import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./AdminDashboard.css";
import "./AdminAspirasi.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function AdminAspirasi() {
  const navigate = useNavigate();

  const [aspirasi, setAspirasi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedAspirasi, setSelectedAspirasi] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const logout = useCallback(() => {
    sessionStorage.removeItem("adminToken");
    navigate("/admin/login", { replace: true });
  }, [navigate]);

  const fetchAspirasi = useCallback(async () => {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      logout();
      return;
    }

    try {

      const response = await fetch(`${API_URL}/api/admin/aspirasi`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengambil aspirasi.");
      }

      setError("");
      setAspirasi(result.data || []);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    // Memulai pemuatan data asinkron saat halaman dibuka.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchAspirasi();
  }, [fetchAspirasi]);

  const hapusAspirasi = async (id) => {
    const yakin = window.confirm(
      "Apakah kamu yakin ingin menghapus aspirasi ini? Data yang dihapus tidak dapat dikembalikan.",
    );

    if (!yakin) return;

    const token = sessionStorage.getItem("adminToken");

    try {
      setDeletingId(id);
      setError("");

      const response = await fetch(`${API_URL}/api/admin/aspirasi/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus aspirasi.");
      }

      setAspirasi((prev) => prev.filter((item) => item.id !== id));

      if (selectedAspirasi?.id === id) {
        setSelectedAspirasi(null);
      }
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setDeletingId(null);
    }
  };

  const filteredAspirasi = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    if (!keyword) return aspirasi;

    return aspirasi.filter((item) =>
      [item.nama, item.nim, item.email, item.aspirasi]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(keyword)),
    );
  }, [aspirasi, search]);

  const formatTanggal = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "-";

    return parsedDate.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-logo">H</div>
          <div>
            <h2>HMTI</h2>
            <span>ADMINISTRATION</span>
          </div>
        </div>

        <div className="admin-sidebar-label">MENU UTAMA</div>

        <nav className="admin-navigation">
          <Link to="/admin/dashboard" className="admin-nav-link">
            <span className="nav-icon">▦</span>
            Dashboard
          </Link>

          <Link to="/admin/divisi" className="admin-nav-link">
            <span className="nav-icon">▤</span>
            Data Divisi
          </Link>

          <Link to="/admin/pengurus" className="admin-nav-link">
            <span className="nav-icon">♟</span>
            Data Pengurus
          </Link>

          <Link to="/admin/proker" className="admin-nav-link">
            <span className="nav-icon">▣</span>
            Data Proker
          </Link>

          <Link to="/admin/prestasi" className="admin-nav-link">
            <span className="nav-icon">🏆</span>
            Data Prestasi
          </Link>

          <Link to="/admin/aspirasi" className="admin-nav-link active">
            <span className="nav-icon">▤</span>
            Data Aspirasi
          </Link>

          <Link to="/admin/events" className="admin-nav-link">
            <span className="nav-icon">▧</span>
            Data Events
          </Link>
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <div className="admin-profile-info">
              <strong>Administrator</strong>
              <span>Admin HMTI</span>
            </div>
          </div>

          <button className="admin-logout" onClick={logout}>
            <span>↪</span>
            Keluar
          </button>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div>
            <div className="admin-breadcrumb">
              HMTI <span>/</span> Data Aspirasi
            </div>
            <h1>Data Aspirasi</h1>
            <p>Kelola aspirasi dan masukan dari mahasiswa.</p>
          </div>

          <button
            className="admin-refresh"
            onClick={fetchAspirasi}
            disabled={loading}
          >
            <span>↻</span>
            {loading ? "Memuat..." : "Muat Ulang"}
          </button>
        </header>

        {error && (
          <div className="admin-error" role="alert">
            <span>!</span>
            {error}
          </div>
        )}

        <section className="aspirasi-stat-grid">
          <article className="aspirasi-stat-card">
            <span>Total Aspirasi</span>
            <strong>{loading ? "..." : aspirasi.length}</strong>
            <p>Seluruh aspirasi tersimpan</p>
          </article>

          <article className="aspirasi-stat-card">
            <span>Aspirasi Hari Ini</span>
            <strong>
              {loading
                ? "..."
                : aspirasi.filter(
                    (item) =>
                      item.created_at &&
                      new Date(item.created_at).toDateString() ===
                        new Date().toDateString(),
                  ).length}
            </strong>
            <p>Aspirasi yang masuk hari ini</p>
          </article>
        </section>

        <section className="aspirasi-panel">
          <div className="aspirasi-panel-heading">
            <div>
              <h2>Daftar Aspirasi</h2>
              <p>Daftar pesan yang dikirimkan oleh mahasiswa.</p>
            </div>

            <span>{filteredAspirasi.length} Data</span>
          </div>

          <div className="aspirasi-toolbar">
            <div className="aspirasi-search">
              <span>⌕</span>
              <input
                type="search"
                placeholder="Cari nama, NIM, email, atau aspirasi..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <div className="aspirasi-empty">
              <div className="admin-loader"></div>
              <p>Sedang memuat data aspirasi...</p>
            </div>
          ) : aspirasi.length === 0 ? (
            <div className="aspirasi-empty">
              <span>▤</span>
              <h3>Belum Ada Aspirasi</h3>
              <p>Aspirasi yang dikirim mahasiswa akan muncul di sini.</p>
            </div>
          ) : filteredAspirasi.length === 0 ? (
            <div className="aspirasi-empty">
              <span>⌕</span>
              <h3>Data Tidak Ditemukan</h3>
              <p>Coba gunakan kata kunci pencarian yang berbeda.</p>
            </div>
          ) : (
            <div className="aspirasi-table-wrapper">
              <table className="aspirasi-table">
                <thead>
                  <tr>
                    <th>MAHASISWA</th>
                    <th>NIM</th>
                    <th>EMAIL</th>
                    <th>ASPIRASI</th>
                    <th>TANGGAL</th>
                    <th>AKSI</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredAspirasi.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="aspirasi-student">
                          <div className="aspirasi-avatar">
                            {(item.nama || "?").charAt(0).toUpperCase()}
                          </div>
                          <strong>{item.nama || "-"}</strong>
                        </div>
                      </td>

                      <td>{item.nim || "-"}</td>
                      <td>{item.email || "-"}</td>

                      <td>
                        <div className="aspirasi-message-preview">
                          {item.aspirasi}
                        </div>
                      </td>

                      <td>{formatTanggal(item.created_at)}</td>

                      <td>
                        <div className="aspirasi-actions">
                          <button
                            className="aspirasi-detail-button"
                            onClick={() => setSelectedAspirasi(item)}
                          >
                            Detail
                          </button>

                          <button
                            className="aspirasi-delete-button"
                            onClick={() => hapusAspirasi(item.id)}
                            disabled={deletingId === item.id}
                          >
                            {deletingId === item.id ? "..." : "Hapus"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="aspirasi-table-footer">
            Menampilkan {filteredAspirasi.length} dari {aspirasi.length} data
            aspirasi
          </div>
        </section>

        <footer className="admin-footer">
          <span>HMTI Informatika</span>
          <span>Admin Panel © {new Date().getFullYear()}</span>
        </footer>
      </section>

      {selectedAspirasi && (
        <div
          className="aspirasi-modal-backdrop"
          onClick={() => setSelectedAspirasi(null)}
        >
          <section
            className="aspirasi-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspirasi-modal-heading">
              <div>
                <span>DETAIL PESAN</span>
                <h2>Informasi Aspirasi</h2>
              </div>

              <button
                onClick={() => setSelectedAspirasi(null)}
                aria-label="Tutup detail"
              >
                ×
              </button>
            </div>

            <div className="aspirasi-detail-info">
              <div>
                <span>Nama Mahasiswa</span>
                <strong>{selectedAspirasi.nama || "-"}</strong>
              </div>
              <div>
                <span>NIM</span>
                <strong>{selectedAspirasi.nim || "-"}</strong>
              </div>
              <div>
                <span>Email</span>
                <strong>{selectedAspirasi.email || "-"}</strong>
              </div>
              <div>
                <span>Tanggal Pengiriman</span>
                <strong>{formatTanggal(selectedAspirasi.created_at)}</strong>
              </div>
            </div>

            <div className="aspirasi-detail-message">
              <span>Isi Aspirasi</span>
              <p>{selectedAspirasi.aspirasi}</p>
            </div>

            <div className="aspirasi-modal-footer">
              <button
                className="aspirasi-close-button"
                onClick={() => setSelectedAspirasi(null)}
              >
                Tutup
              </button>

              <button
                className="aspirasi-delete-button"
                onClick={() => hapusAspirasi(selectedAspirasi.id)}
                disabled={deletingId === selectedAspirasi.id}
              >
                {deletingId === selectedAspirasi.id
                  ? "Menghapus..."
                  : "Hapus Aspirasi"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default AdminAspirasi;
