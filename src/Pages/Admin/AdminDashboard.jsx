import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const MENU = [
  {
    title: "Data Divisi",
    description: "Kelola identitas, informasi, dan logo divisi.",
    path: "/admin/divisi",
    icon: "▤",
    color: "blue",
  },
  {
    title: "Data Pengurus",
    description: "Kelola anggota dan struktur kepengurusan HMTI.",
    path: "/admin/pengurus",
    icon: "♟",
    color: "blue",
  },
  {
    title: "Data Proker",
    description: "Kelola program kerja seluruh divisi.",
    path: "/admin/proker",
    icon: "▣",
    color: "purple",
  },
  {
    title: "Data Prestasi",
    description: "Kelola pencapaian dan penghargaan HMTI.",
    path: "/admin/prestasi",
    icon: "🏆",
    color: "orange",
  },
  {
    title: "Data Events",
    description: "Kelola acara dan kegiatan HMTI.",
    path: "/admin/events",
    icon: "▧",
    color: "green",
  },
  {
    title: "Data Aspirasi",
    description: "Lihat dan kelola aspirasi mahasiswa.",
    path: "/admin/aspirasi",
    icon: "▤",
    color: "cyan",
  },
];

function AdminDashboard() {
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState({
    pengurus: [],
    divisi: [],
    proker: [],
    prestasi: [],
    events: [],
    aspirasi: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const logout = useCallback(() => {
    sessionStorage.removeItem("adminToken");
    navigate("/admin/login", { replace: true });
  }, [navigate]);

  const fetchDashboard = useCallback(async () => {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      logout();
      return;
    }

    try {

      const endpoints = [
        ["pengurus", "/api/admin/pengurus"],
        ["divisi", "/api/admin/divisi"],
        ["proker", "/api/admin/proker"],
        ["prestasi", "/api/admin/prestasi"],
        ["events", "/api/admin/events"],
        ["aspirasi", "/api/admin/aspirasi"],
      ];

      const responses = await Promise.all(
        endpoints.map(async ([key, endpoint]) => {
          const response = await fetch(`${API_URL}${endpoint}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          const result = await response.json();

          return { key, response, result };
        }),
      );

      const unauthorized = responses.some(
        ({ response }) => response.status === 401 || response.status === 403,
      );

      if (unauthorized) {
        logout();
        return;
      }

      const failed = responses.find(
        ({ response, result }) => !response.ok || result.success === false,
      );

      if (failed) {
        throw new Error(
          failed.result.message || "Gagal mengambil data dashboard.",
        );
      }

      const newData = {};

      responses.forEach(({ key, result }) => {
        newData[key] = Array.isArray(result.data) ? result.data : [];
      });

      setError("");
      setDashboardData(newData);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan saat mengambil data.");
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    // Memulai pemuatan data asinkron saat halaman dibuka.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDashboard();
  }, [fetchDashboard]);

  const statistics = useMemo(() => {
    const countActive = (items) =>
      items.filter((item) => Number(item.aktif) === 1 || item.aktif === true)
        .length;

    return [
      {
        title: "Total Divisi",
        total: dashboardData.divisi.length,
        active: countActive(dashboardData.divisi),
        icon: "▤",
        color: "blue",
        description: "Divisi dalam kepengurusan HMTI",
      },
      {
        title: "Total Pengurus",
        total: dashboardData.pengurus.length,
        active: countActive(dashboardData.pengurus),
        icon: "♟",
        color: "blue",
        description: "Anggota kepengurusan",
      },
      {
        title: "Total Program Kerja",
        total: dashboardData.proker.length,
        active: countActive(dashboardData.proker),
        icon: "▣",
        color: "purple",
        description: "Program kerja seluruh divisi",
      },
      {
        title: "Total Prestasi",
        total: dashboardData.prestasi.length,
        active: countActive(dashboardData.prestasi),
        icon: "🏆",
        color: "orange",
        description: "Pencapaian dan penghargaan",
      },
      {
        title: "Total Events",
        total: dashboardData.events.length,
        active: countActive(dashboardData.events),
        icon: "▧",
        color: "green",
        description: "Acara dan kegiatan",
      },
      {
        title: "Total Aspirasi",
        total: dashboardData.aspirasi.length,
        active: null,
        icon: "▤",
        color: "cyan",
        description: "Pesan dari mahasiswa",
      },
    ];
  }, [dashboardData]);

  const aspirasiHariIni = useMemo(() => {
    const today = new Date().toDateString();

    return dashboardData.aspirasi.filter((item) => {
      if (!item.created_at) return false;

      return new Date(item.created_at).toDateString() === today;
    }).length;
  }, [dashboardData.aspirasi]);

  const aspirasiTerbaru = useMemo(() => {
    return [...dashboardData.aspirasi]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 5);
  }, [dashboardData.aspirasi]);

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

  const tanggalSekarang = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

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
          <Link to="/admin/dashboard" className="admin-nav-link active">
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

          <Link to="/admin/aspirasi" className="admin-nav-link">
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
              HMTI <span>/</span> Dashboard
            </div>
            <h1>Dashboard</h1>
            <p>Ringkasan dan pusat pengelolaan data HMTI.</p>
          </div>

          <button
            className="admin-refresh"
            onClick={fetchDashboard}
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

        <section className="dashboard-welcome">
          <div className="dashboard-welcome-content">
            <span className="dashboard-eyebrow">HMTI ADMINISTRATION PANEL</span>

            <h2>Selamat Datang, Administrator!</h2>

            <p>
              Pantau seluruh informasi dan kelola konten website HMTI
              Informatika melalui satu halaman.
            </p>

            <div className="dashboard-welcome-date">
              <span>◷</span>
              {tanggalSekarang}
            </div>
          </div>

          <div className="dashboard-welcome-decoration">
            <div className="dashboard-decoration-circle">
              <span>H</span>
            </div>
            <div className="dashboard-decoration-small">HMTI</div>
          </div>
        </section>

        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-section-label">OVERVIEW</span>
              <h2>Ringkasan Data</h2>
              <p>Informasi keseluruhan data website HMTI.</p>
            </div>

            <span className="dashboard-live-status">
              <span></span>
              Data Admin
            </span>
          </div>

          <div className="dashboard-stat-grid">
            {statistics.map((item) => (
              <article className="dashboard-stat-card" key={item.title}>
                <div className="dashboard-stat-header">
                  <div className={`dashboard-stat-icon ${item.color}`}>
                    {item.icon}
                  </div>
                  <span className="dashboard-stat-title">{item.title}</span>
                </div>

                <strong className="dashboard-stat-number">
                  {loading ? "..." : item.total}
                </strong>

                <p>{item.description}</p>

                {item.active !== null && (
                  <div className="dashboard-stat-footer">
                    <span className="dashboard-active-dot"></span>
                    {loading ? "Memuat status..." : `${item.active} data aktif`}
                  </div>
                )}

                {item.active === null && (
                  <div className="dashboard-stat-footer">
                    <span className="dashboard-active-dot"></span>
                    {loading
                      ? "Memuat data..."
                      : `${aspirasiHariIni} aspirasi hari ini`}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-section-label">MANAGEMENT</span>
              <h2>Pengelolaan Website</h2>
              <p>Pilih bagian yang ingin kamu kelola.</p>
            </div>
          </div>

          <div className="dashboard-management-grid">
            {MENU.map((item) => (
              <Link
                to={item.path}
                className="dashboard-management-card"
                key={item.path}
              >
                <div className="dashboard-management-top">
                  <div className={`dashboard-management-icon ${item.color}`}>
                    {item.icon}
                  </div>
                  <span className="dashboard-management-arrow">↗</span>
                </div>

                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-section-label">
                LATEST SUBMISSIONS
              </span>
              <h2>Aspirasi Terbaru</h2>
              <p>Lima aspirasi terakhir yang dikirim mahasiswa.</p>
            </div>

            <Link to="/admin/aspirasi" className="dashboard-view-all">
              Lihat Semua <span>→</span>
            </Link>
          </div>

          <div className="dashboard-recent-card">
            {loading ? (
              <div className="dashboard-empty">
                <div className="admin-loader"></div>
                <p>Memuat aspirasi terbaru...</p>
              </div>
            ) : aspirasiTerbaru.length === 0 ? (
              <div className="dashboard-empty">
                <div className="dashboard-empty-icon">▤</div>
                <h3>Belum Ada Aspirasi</h3>
                <p>Aspirasi yang dikirim mahasiswa akan muncul di sini.</p>
              </div>
            ) : (
              <div className="dashboard-recent-list">
                {aspirasiTerbaru.map((item) => (
                  <div className="dashboard-recent-item" key={item.id}>
                    <div className="dashboard-recent-avatar">
                      {(item.nama || "?").charAt(0).toUpperCase()}
                    </div>

                    <div className="dashboard-recent-info">
                      <strong>{item.nama || "Tanpa Nama"}</strong>
                      <p>{item.aspirasi || "-"}</p>
                    </div>

                    <span className="dashboard-recent-date">
                      {formatTanggal(item.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <footer className="admin-footer">
          <span>HMTI Informatika</span>
          <span>Admin Panel © {new Date().getFullYear()}</span>
        </footer>
      </section>
    </main>
  );
}

export default AdminDashboard;
