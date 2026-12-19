import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import "./AdminEvents.css";
import "./AdminDashboard.css";
import "./AdminPengurus.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const EMPTY_FORM = {
  title: "",
  slug: "",
  date: "",
  location: "",
  category: "",
  description: "",
  about: "",
  image: "",
};

function buatSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function AdminEvents() {
  const navigate = useNavigate();
  const location = useLocation();

  const [events, setEvents] = useState([]);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // AUTHENTICATION

  const logout = useCallback(() => {
    sessionStorage.removeItem("adminToken");
    navigate("/admin/login", { replace: true });
  }, [navigate]);

  // API REQUEST

  const request = useCallback(
    async (path, options = {}) => {
      const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`,
          ...options.headers,
        },
      });

      const result = await response.json().catch(() => ({}));

      if (response.status === 401 || response.status === 403) {
        logout();
        throw new Error("Sesi login berakhir. Silakan login kembali.");
      }

      if (!response.ok) {
        throw new Error(result.message || "Terjadi kesalahan pada server.");
      }

      return result;
    },
    [logout],
  );

  // AMBIL DATA EVENTS

  const fetchEvents = useCallback(async () => {

    try {
      const result = await request("/api/admin/events");
      setError("");
      setEvents(result.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    // Memulai pemuatan data asinkron saat halaman dibuka.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchEvents();
  }, [fetchEvents]);

  // STATISTIK

  const stats = useMemo(
    () => ({
      total: events.length,
      aktif: events.filter((item) => (item.aktif === true || Number(item.aktif) === 1)).length,
      nonaktif: events.filter((item) => !(item.aktif === true || Number(item.aktif) === 1)).length,
    }),
    [events],
  );

  // FILTER DATA

  const filteredEvents = useMemo(() => {
    return events.filter((item) => {
      const keyword = search.toLowerCase();

      const cocokSearch =
        item.title?.toLowerCase().includes(keyword) ||
        item.category?.toLowerCase().includes(keyword) ||
        item.location?.toLowerCase().includes(keyword);

      const cocokStatus =
        filterStatus === "semua" ||
        (filterStatus === "aktif" && (item.aktif === true || Number(item.aktif) === 1)) ||
        (filterStatus === "nonaktif" && !(item.aktif === true || Number(item.aktif) === 1));

      return cocokSearch && cocokStatus;
    });
  }, [events, search, filterStatus]);

  // FORM HANDLER

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => {
      const next = {
        ...previous,
        [name]: value,
      };

      if (name === "title" && !editingId) {
        next.slug = buatSlug(value);
      }

      return next;
    });
  }

  function resetForm() {
    setForm({ ...EMPTY_FORM });
    setEditingId(null);
  }

  // EDIT EVENT

  function editEvent(item) {
    setForm({
      title: item.title || "",
      slug: item.slug || "",
      date: item.date || "",
      location: item.location || "",
      category: item.category || "",
      description: item.description || "",
      about: item.about || "",
      image: item.image || "",
    });

    setEditingId(item.id);
    setError("");
    setNotice("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // TAMBAH DAN UPDATE EVENT

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        slug: buatSlug(form.slug),
      };

      const path = editingId
        ? `/api/admin/events/${editingId}`
        : "/api/admin/events";

      await request(path, {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });

      setNotice(
        editingId
          ? "Acara berhasil diperbarui."
          : "Acara berhasil ditambahkan.",
      );

      resetForm();
      await fetchEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // UBAH STATUS

  async function toggleStatus(item) {
    const aktif = !(item.aktif === true || Number(item.aktif) === 1);

    try {
      setError("");
      setNotice("");

      await request(`/api/admin/events/${item.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ aktif }),
      });

      setNotice("Status acara berhasil diperbarui.");
      await fetchEvents();
    } catch (err) {
      setError(err.message);
    }
  }

  // HAPUS EVENT

  async function deleteEvent(item) {
    const yakin = window.confirm(
      `Yakin ingin menghapus acara "${item.title}"?`,
    );

    if (!yakin) return;

    try {
      setError("");
      setNotice("");

      await request(`/api/admin/events/${item.id}`, {
        method: "DELETE",
      });

      if (editingId === item.id) {
        resetForm();
      }

      setNotice("Acara berhasil dihapus.");
      await fetchEvents();
    } catch (err) {
      setError(err.message);
    }
  }

  // MENU SIDEBAR

  const menus = [
    {
      label: "Dashboard",
      path: "/admin/dashboard",
      icon: "▦",
    },
    {
      label: "Data Divisi",
      path: "/admin/divisi",
      icon: "▤",
    },
    {
      label: "Data Pengurus",
      path: "/admin/pengurus",
      icon: "♙",
    },
    {
      label: "Data Proker",
      path: "/admin/proker",
      icon: "▣",
    },
    {
      label: "Data Prestasi",
      path: "/admin/prestasi",
      icon: "🏆",
    },
    {
      label: "Data Aspirasi",
      path: "/admin/aspirasi",
      icon: "▤",
    },
    {
      label: "Data Events",
      path: "/admin/events",
      icon: "▧",
    },
  ];

  function isActive(menu) {
    return location.pathname === menu.path;
  }

  // TAMPILAN

  return (
    <div className="admin-layout">
      {/* SIDEBAR */}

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
          {menus.map((menu) => (
            <Link
              key={menu.path}
              to={menu.path}
              className={`admin-nav-link ${isActive(menu) ? "active" : ""}`}
            >
              <span className="nav-icon">{menu.icon}</span>

              {menu.label}
            </Link>
          ))}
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

      {/* KONTEN UTAMA */}

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <h1>Manajemen Events</h1>
            <p>Kelola seluruh acara HMTI.</p>
          </div>

          <button
            className="admin-refresh"
            onClick={fetchEvents}
            disabled={loading}
          >
            {loading ? "Memuat..." : "Refresh"}
          </button>
        </header>

        {/* NOTIFIKASI */}

        {error && <div className="admin-error">{error}</div>}

        {notice && <div className="pengurus-notice">{notice}</div>}

        {/* STATISTIK */}

        <section className="pengurus-stat-grid">
          <div className="pengurus-stat-card">
            <span>Total Acara</span>
            <strong>{stats.total}</strong>
          </div>

          <div className="pengurus-stat-card">
            <span>Acara Aktif</span>
            <strong>{stats.aktif}</strong>
          </div>

          <div className="pengurus-stat-card">
            <span>Acara Nonaktif</span>
            <strong>{stats.nonaktif}</strong>
          </div>
        </section>

        {/* FORM EVENT */}

        <section className="pengurus-panel">
          <div className="pengurus-panel-heading">
            <div>
              <h2>{editingId ? "Edit Acara" : "Tambah Acara"}</h2>

              <p>Lengkapi informasi acara di bawah ini.</p>
            </div>
          </div>

          <form className="pengurus-form" onSubmit={handleSubmit}>
            <div className="pengurus-form-grid">
              <div>
                <label>Judul Acara *</label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  maxLength={200}
                  required
                />
              </div>

              <div>
                <label>Slug *</label>
                <input
                  name="slug"
                  value={form.slug}
                  onChange={handleChange}
                  maxLength={200}
                  required
                />
              </div>

              <div>
                <label>Tanggal</label>
                <input
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  maxLength={100}
                  placeholder="Contoh: Mei 2027"
                />
              </div>

              <div>
                <label>Lokasi</label>
                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  maxLength={255}
                />
              </div>

              <div>
                <label>Kategori</label>
                <input
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  maxLength={100}
                  placeholder="Contoh: NATIONAL EVENT"
                />
              </div>

              <div>
                <label>URL Gambar</label>
                <input
                  name="image"
                  value={form.image}
                  onChange={handleChange}
                  maxLength={255}
                  placeholder="/events/nitro.jpg"
                />
              </div>

              <div className="pengurus-form-full">
                <label>Deskripsi Singkat</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={3}
                />
              </div>

              <div className="pengurus-form-full">
                <label>Informasi Lengkap</label>
                <textarea
                  name="about"
                  value={form.about}
                  onChange={handleChange}
                  rows={5}
                />
              </div>
            </div>

            <div className="pengurus-form-actions">
              <button
                type="submit"
                className="pengurus-button primary"
                disabled={saving}
              >
                {saving
                  ? "Menyimpan..."
                  : editingId
                    ? "Simpan Perubahan"
                    : "Tambah Acara"}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="pengurus-button"
                  onClick={resetForm}
                >
                  Batal Edit
                </button>
              )}
            </div>
          </form>
        </section>

        {/* DAFTAR EVENTS */}

        <section className="pengurus-panel">
          <div className="pengurus-panel-heading">
            <div>
              <h2>Daftar Acara</h2>
              <p>{filteredEvents.length} acara ditemukan.</p>
            </div>
          </div>

          {/* SEARCH DAN FILTER */}

          <div className="pengurus-toolbar">
            <input
              placeholder="Cari judul, kategori, atau lokasi..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              <option value="semua">Semua Status</option>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </div>

          {/* TABEL */}

          <div className="pengurus-table-wrapper">
            <table className="pengurus-table">
              <thead>
                <tr>
                  <th>Acara</th>
                  <th>Tanggal</th>
                  <th>Lokasi</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="pengurus-empty">
                      Memuat data acara...
                    </td>
                  </tr>
                ) : filteredEvents.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="pengurus-empty">
                      Belum ada acara ditemukan.
                    </td>
                  </tr>
                ) : (
                  filteredEvents.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="event-admin-person">
                          <strong>{item.title}</strong>
                          <small>{item.category || "-"}</small>
                          <small>/{item.slug}</small>
                        </div>
                      </td>

                      <td>{item.date || "-"}</td>

                      <td>{item.location || "-"}</td>

                      <td>
                        <span
                          className={`pengurus-status ${
                            item.aktif ? "active" : "inactive"
                          }`}
                        >
                          {item.aktif ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>

                      <td>
                        <div className="pengurus-actions">
                          <button onClick={() => editEvent(item)}>Edit</button>

                          <button onClick={() => toggleStatus(item)}>
                            {item.aktif ? "Nonaktifkan" : "Aktifkan"}
                          </button>

                          <button
                            className="danger"
                            onClick={() => deleteEvent(item)}
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminEvents;
