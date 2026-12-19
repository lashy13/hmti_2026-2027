import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";
import "./AdminPengurus.css";
import "./AdminPrestasi.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const FORM_KOSONG = {
  title: "",
  year: new Date().getFullYear(),
  category: "",
  competition: "",
  image: "",
  deskripsi: "",
  details: "",
};

function AdminPrestasi() {
  const navigate = useNavigate();

  const [prestasi, setPrestasi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filterTahun, setFilterTahun] = useState("SEMUA");
  const [form, setForm] = useState(FORM_KOSONG);
  const [editingId, setEditingId] = useState(null);

  const token = () => sessionStorage.getItem("adminToken");

  const logout = useCallback(() => {
    sessionStorage.removeItem("adminToken");
    navigate("/admin/login", { replace: true });
  }, [navigate]);

  const fetchPrestasi = useCallback(async () => {
    const adminToken = token();

    if (!adminToken) {
      logout();
      return;
    }

    try {

      const response = await fetch(`${API_URL}/api/admin/prestasi`, {
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengambil data prestasi.");
      }

      setError("");
      setPrestasi(result.data || []);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    // Memulai pemuatan data asinkron saat halaman dibuka.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchPrestasi();
  }, [fetchPrestasi]);

  const daftarTahun = useMemo(() => {
    return [...new Set(prestasi.map((item) => String(item.year)))].sort(
      (a, b) => Number(b) - Number(a),
    );
  }, [prestasi]);

  const filteredPrestasi = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return prestasi.filter((item) => {
      const cocokTahun =
        filterTahun === "SEMUA" || String(item.year) === filterTahun;

      const cocokSearch =
        !keyword ||
        [item.title, item.category, item.competition, item.year]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(keyword));

      return cocokTahun && cocokSearch;
    });
  }, [prestasi, search, filterTahun]);

  const ubahForm = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(FORM_KOSONG);
    setEditingId(null);
  };

  const mulaiEdit = (item) => {
    setEditingId(item.id);

    setForm({
      title: item.title || "",
      year: item.year || new Date().getFullYear(),
      category: item.category || "",
      competition: item.competition || "",
      image: item.image || "",
      deskripsi: item.deskripsi || "",
      details: item.details || "",
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const simpanPrestasi = async (e) => {
    e.preventDefault();

    const adminToken = token();

    if (!adminToken) {
      logout();
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const url = editingId
        ? `${API_URL}/api/admin/prestasi/${editingId}`
        : `${API_URL}/api/admin/prestasi`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          ...form,
          year: Number(form.year),
        }),
      });

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan prestasi.");
      }

      setSuccess(result.message || "Data prestasi berhasil disimpan.");
      resetForm();
      await fetchPrestasi();
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setSaving(false);
    }
  };

  const ubahStatus = async (item) => {
    const adminToken = token();

    if (!adminToken) {
      logout();
      return;
    }

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/api/admin/prestasi/${item.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            aktif: !(item.aktif === true || Number(item.aktif) === 1),
          }),
        },
      );

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengubah status.");
      }

      setSuccess(result.message || "Status prestasi berhasil diperbarui.");
      await fetchPrestasi();
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    }
  };

  const hapusPrestasi = async (item) => {
    const yakin = window.confirm(
      `Hapus prestasi "${item.title}"? Tindakan ini tidak dapat dibatalkan.`,
    );

    if (!yakin) return;

    const adminToken = token();

    if (!adminToken) {
      logout();
      return;
    }

    try {
      setError("");
      setSuccess("");

      const response = await fetch(`${API_URL}/api/admin/prestasi/${item.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus prestasi.");
      }

      setSuccess(result.message || "Prestasi berhasil dihapus.");
      setPrestasi((prev) => prev.filter((data) => data.id !== item.id));

      if (editingId === item.id) resetForm();
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    }
  };

  const totalAktif = prestasi.filter((item) => Boolean(item.aktif)).length;
  const totalNonaktif = prestasi.length - totalAktif;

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
          <a
            href="/admin/dashboard"
            className="admin-nav-link"
            onClick={(e) => {
              e.preventDefault();
              navigate("/admin/dashboard");
            }}
          >
            <span className="nav-icon">▦</span>
            Dashboard
          </a>

          <a
            href="/admin/divisi"
            className="admin-nav-link"
            onClick={(e) => {
              e.preventDefault();
              navigate("/admin/divisi");
            }}
          >
            <span className="nav-icon">▤</span>
            Data Divisi
          </a>

          <a
            href="/admin/pengurus"
            className="admin-nav-link"
            onClick={(e) => {
              e.preventDefault();
              navigate("/admin/pengurus");
            }}
          >
            <span className="nav-icon">♟</span>
            Data Pengurus
          </a>

          <a
            href="/admin/proker"
            className="admin-nav-link"
            onClick={(e) => {
              e.preventDefault();
              navigate("/admin/proker");
            }}
          >
            <span className="nav-icon">▣</span>
            Data Proker
          </a>

          <a
            href="/admin/prestasi"
            className="admin-nav-link active"
            onClick={(e) => {
              e.preventDefault();
              navigate("/admin/prestasi");
            }}
          >
            <span className="nav-icon">🏆</span>
            Data Prestasi
          </a>

          <a
            href="/admin/aspirasi"
            className="admin-nav-link"
            onClick={(e) => {
              e.preventDefault();
              navigate("/admin/aspirasi");
            }}
          >
            <span className="nav-icon">▤</span>
            Data Aspirasi
          </a>
          <a
            href="/admin/events"
            className="admin-nav-link"
            onClick={(e) => {
              e.preventDefault();
              navigate("/admin/events");
            }}
          >
            <span className="nav-icon">▧</span>
            Data Events
          </a>
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <div className="admin-profile-info">
              <strong>Administrator</strong>
              <span>Admin HMTI</span>
            </div>
          </div>

          <button className="admin-logout" onClick={() => logout()}>
            <span>↪</span>
            Keluar
          </button>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div>
            <div className="admin-breadcrumb">
              HMTI <span>/</span> Pengelolaan
            </div>
            <h1>Data Prestasi</h1>
            <p>Kelola informasi prestasi dan pencapaian HMTI.</p>
          </div>

          <button
            className="admin-refresh"
            onClick={fetchPrestasi}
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

        {success && <div className="pengurus-notice success">{success}</div>}

        <section className="pengurus-stat-grid">
          <article className="pengurus-stat-card">
            <span>Total Prestasi</span>
            <strong>{loading ? "..." : prestasi.length}</strong>
          </article>

          <article className="pengurus-stat-card">
            <span>Prestasi Aktif</span>
            <strong>{loading ? "..." : totalAktif}</strong>
          </article>

          <article className="pengurus-stat-card">
            <span>Prestasi Nonaktif</span>
            <strong>{loading ? "..." : totalNonaktif}</strong>
          </article>
        </section>

        <section className="pengurus-panel">
          <div className="pengurus-panel-heading">
            <div>
              <h2>{editingId ? "Edit Prestasi" : "Tambah Prestasi"}</h2>
              <p>
                {editingId
                  ? "Perbarui informasi prestasi yang dipilih."
                  : "Masukkan informasi pencapaian atau prestasi baru."}
              </p>
            </div>
          </div>

          <form className="pengurus-form" onSubmit={simpanPrestasi}>
            <div className="pengurus-form-grid">
              <label>
                Judul Prestasi *
                <input
                  name="title"
                  value={form.title}
                  onChange={ubahForm}
                  maxLength={200}
                  required
                  placeholder="Contoh: Juara 2 Video Kreatif"
                />
              </label>

              <label>
                Tahun *
                <input
                  type="number"
                  name="year"
                  value={form.year}
                  onChange={ubahForm}
                  min="1901"
                  max="2155"
                  required
                />
              </label>

              <label>
                Kategori *
                <input
                  name="category"
                  value={form.category}
                  onChange={ubahForm}
                  maxLength={150}
                  required
                  placeholder="Contoh: Video Kreatif"
                />
              </label>

              <label>
                Nama Kompetisi
                <input
                  name="competition"
                  value={form.competition}
                  onChange={ubahForm}
                  maxLength={255}
                  placeholder="Nama lomba atau kompetisi"
                />
              </label>

              <label className="pengurus-form-full">
                Path Gambar
                <input
                  name="image"
                  value={form.image}
                  onChange={ubahForm}
                  maxLength={255}
                  placeholder="/prestasi/nama-gambar.png"
                />
                <small>
                  Masukkan path gambar yang sudah tersedia di folder public.
                </small>
              </label>

              {form.image && (
                <div className="prestasi-image-preview">
                  <span>Preview Gambar</span>
                  <img
                    src={form.image}
                    alt="Preview prestasi"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                </div>
              )}

              <label className="pengurus-form-full">
                Deskripsi Singkat
                <textarea
                  name="deskripsi"
                  value={form.deskripsi}
                  onChange={ubahForm}
                  maxLength={10000}
                  rows={4}
                  placeholder="Deskripsi singkat prestasi..."
                />
              </label>

              <label className="pengurus-form-full">
                Detail Prestasi
                <textarea
                  name="details"
                  value={form.details}
                  onChange={ubahForm}
                  rows={6}
                  placeholder="Ceritakan detail kompetisi, proses, dan pencapaian..."
                />
              </label>
            </div>

            <div className="pengurus-form-actions">
              {editingId && (
                <button
                  type="button"
                  className="pengurus-button secondary"
                  onClick={resetForm}
                >
                  Batal Edit
                </button>
              )}

              <button
                type="submit"
                className="pengurus-button primary"
                disabled={saving}
              >
                {saving
                  ? "Menyimpan..."
                  : editingId
                    ? "Simpan Perubahan"
                    : "Tambah Prestasi"}
              </button>
            </div>
          </form>
        </section>

        <section className="pengurus-panel">
          <div className="pengurus-panel-heading">
            <div>
              <h2>Daftar Prestasi</h2>
              <p>Seluruh data prestasi yang tersimpan di database.</p>
            </div>

            <span className="pengurus-total">
              {filteredPrestasi.length} Data
            </span>
          </div>

          <div className="pengurus-toolbar">
            <input
              type="search"
              placeholder="Cari judul, kategori, atau kompetisi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={filterTahun}
              onChange={(e) => setFilterTahun(e.target.value)}
            >
              <option value="SEMUA">Semua Tahun</option>
              {daftarTahun.map((tahun) => (
                <option key={tahun} value={tahun}>
                  {tahun}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="pengurus-empty">Memuat data prestasi...</div>
          ) : filteredPrestasi.length === 0 ? (
            <div className="pengurus-empty">Data prestasi tidak ditemukan.</div>
          ) : (
            <div className="pengurus-table-wrapper">
              <table className="pengurus-table prestasi-table">
                <thead>
                  <tr>
                    <th>Prestasi</th>
                    <th>Tahun</th>
                    <th>Kategori</th>
                    <th>Kompetisi</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredPrestasi.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="prestasi-person">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.title}
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <div className="prestasi-image-placeholder">🏆</div>
                          )}

                          <div>
                            <strong>{item.title}</strong>
                            <small>ID: {item.id}</small>
                          </div>
                        </div>
                      </td>

                      <td>{item.year}</td>
                      <td>{item.category}</td>
                      <td className="prestasi-competition">
                        {item.competition || "-"}
                      </td>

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
                          <button type="button" onClick={() => mulaiEdit(item)}>
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => ubahStatus(item)}
                          >
                            {item.aktif ? "Nonaktifkan" : "Aktifkan"}
                          </button>

                          <button
                            type="button"
                            className="danger"
                            onClick={() => hapusPrestasi(item)}
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="admin-footer">
          <span>HMTI Informatika</span>
          <span>Admin Panel © {new Date().getFullYear()}</span>
        </footer>
      </section>
    </main>
  );
}

export default AdminPrestasi;
