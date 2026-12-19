import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";
import "./AdminPengurus.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const FORM_KOSONG = {
  nama: "",
  jabatan: "",
  divisi: "BPH",
  deskripsi: "",
  foto: "",
  urutan: 0,
};

const DAFTAR_DIVISI = [
  "BPH",
  "ADVOKASI",
  "EKRAF",
  "HUMAS",
  "KOMINFO",
  "PSDM",
  "RISTEK",
];

function AdminPengurus() {
  const navigate = useNavigate();

  const [pengurus, setPengurus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filterDivisi, setFilterDivisi] = useState("SEMUA");
  const [form, setForm] = useState(FORM_KOSONG);
  const [editingId, setEditingId] = useState(null);

  const token = () => sessionStorage.getItem("adminToken");

  const logout = useCallback(() => {
    sessionStorage.removeItem("adminToken");
    navigate("/admin/login", { replace: true });
  }, [navigate]);

  const fetchPengurus = useCallback(async () => {
    const adminToken = token();

    if (!adminToken) {
      logout();
      return;
    }

    try {

      const response = await fetch(`${API_URL}/api/admin/pengurus`, {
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
        throw new Error(result.message || "Gagal mengambil data pengurus.");
      }

      setError("");
      setPengurus(result.data || []);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    // Memulai pemuatan data asinkron saat halaman dibuka.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchPengurus();
  }, [fetchPengurus]);

  const filteredPengurus = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return pengurus.filter((item) => {
      const cocokDivisi =
        filterDivisi === "SEMUA" || item.divisi === filterDivisi;

      const cocokSearch =
        !keyword ||
        [item.nama, item.jabatan, item.divisi]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(keyword));

      return cocokDivisi && cocokSearch;
    });
  }, [pengurus, search, filterDivisi]);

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
      nama: item.nama || "",
      jabatan: item.jabatan || "",
      divisi: item.divisi || "BPH",
      deskripsi: item.deskripsi || "",
      foto: item.foto || "",
      urutan: item.urutan ?? 0,
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const simpanPengurus = async (e) => {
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
        ? `${API_URL}/api/admin/pengurus/${editingId}`
        : `${API_URL}/api/admin/pengurus`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          ...form,
          urutan: Number(form.urutan),
        }),
      });

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan pengurus.");
      }

      setSuccess(result.message || "Data berhasil disimpan.");
      resetForm();
      await fetchPengurus();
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
        `${API_URL}/api/admin/pengurus/${item.id}/status`,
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

      setSuccess(result.message || "Status berhasil diubah.");
      await fetchPengurus();
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    }
  };

  const hapusPengurus = async (item) => {
    const yakin = window.confirm(
      `Hapus data ${item.nama}? Tindakan ini tidak dapat dibatalkan.`,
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

      const response = await fetch(`${API_URL}/api/admin/pengurus/${item.id}`, {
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
        throw new Error(result.message || "Gagal menghapus pengurus.");
      }

      setSuccess(result.message || "Pengurus berhasil dihapus.");
      setPengurus((prev) => prev.filter((data) => data.id !== item.id));

      if (editingId === item.id) {
        resetForm();
      }
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    }
  };

  const totalAktif = pengurus.filter((item) => Boolean(item.aktif)).length;
  const totalNonaktif = pengurus.length - totalAktif;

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

          <a href="/admin/pengurus" className="admin-nav-link active">
            <span className="nav-icon">♙</span>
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
            className="admin-nav-link"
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
              HMTI <span>/</span> Pengelolaan
            </div>
            <h1>Data Pengurus</h1>
            <p>Kelola informasi seluruh pengurus HMTI.</p>
          </div>

          <button
            className="admin-refresh"
            onClick={fetchPengurus}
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
            <span>Total Pengurus</span>
            <strong>{loading ? "..." : pengurus.length}</strong>
          </article>

          <article className="pengurus-stat-card">
            <span>Pengurus Aktif</span>
            <strong>{loading ? "..." : totalAktif}</strong>
          </article>

          <article className="pengurus-stat-card">
            <span>Pengurus Nonaktif</span>
            <strong>{loading ? "..." : totalNonaktif}</strong>
          </article>
        </section>

        <section className="pengurus-panel">
          <div className="pengurus-panel-heading">
            <div>
              <h2>{editingId ? "Edit Pengurus" : "Tambah Pengurus"}</h2>
              <p>
                {editingId
                  ? "Perbarui informasi pengurus yang dipilih."
                  : "Masukkan informasi pengurus baru."}
              </p>
            </div>
          </div>

          <form className="pengurus-form" onSubmit={simpanPengurus}>
            <div className="pengurus-form-grid">
              <label>
                Nama Lengkap *
                <input
                  name="nama"
                  value={form.nama}
                  onChange={ubahForm}
                  maxLength={150}
                  required
                  placeholder="Nama lengkap"
                />
              </label>

              <label>
                Jabatan *
                <input
                  name="jabatan"
                  value={form.jabatan}
                  onChange={ubahForm}
                  maxLength={150}
                  required
                  placeholder="Contoh: Ketua Departemen"
                />
              </label>

              <label>
                Divisi *
                <select
                  name="divisi"
                  value={form.divisi}
                  onChange={ubahForm}
                  required
                >
                  {DAFTAR_DIVISI.map((divisi) => (
                    <option key={divisi} value={divisi}>
                      {divisi}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Urutan Tampilan
                <input
                  type="number"
                  name="urutan"
                  value={form.urutan}
                  onChange={ubahForm}
                  min="0"
                  max="100000"
                />
              </label>

              <label className="pengurus-form-full">
                Path Foto
                <input
                  name="foto"
                  value={form.foto}
                  onChange={ubahForm}
                  maxLength={255}
                  placeholder="/pengurus/nama-foto.png"
                />
                <small>
                  Masukkan path gambar yang sudah tersedia di folder public.
                </small>
              </label>

              <label className="pengurus-form-full">
                Deskripsi
                <textarea
                  name="deskripsi"
                  value={form.deskripsi}
                  onChange={ubahForm}
                  maxLength={10000}
                  rows={4}
                  placeholder="Deskripsi pengurus..."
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
                    : "Tambah Pengurus"}
              </button>
            </div>
          </form>
        </section>

        <section className="pengurus-panel">
          <div className="pengurus-panel-heading">
            <div>
              <h2>Daftar Pengurus</h2>
              <p>Data pengurus yang tersimpan di database.</p>
            </div>

            <span className="pengurus-total">
              {filteredPengurus.length} Data
            </span>
          </div>

          <div className="pengurus-toolbar">
            <input
              type="search"
              placeholder="Cari nama atau jabatan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={filterDivisi}
              onChange={(e) => setFilterDivisi(e.target.value)}
            >
              <option value="SEMUA">Semua Divisi</option>
              {DAFTAR_DIVISI.map((divisi) => (
                <option key={divisi} value={divisi}>
                  {divisi}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="pengurus-empty">Memuat data pengurus...</div>
          ) : filteredPengurus.length === 0 ? (
            <div className="pengurus-empty">Data pengurus tidak ditemukan.</div>
          ) : (
            <div className="pengurus-table-wrapper">
              <table className="pengurus-table">
                <thead>
                  <tr>
                    <th>Pengurus</th>
                    <th>Jabatan</th>
                    <th>Divisi</th>
                    <th>Urutan</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredPengurus.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="pengurus-person">
                          {item.foto ? (
                            <img
                              src={item.foto}
                              alt={item.nama}
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <div className="pengurus-avatar">
                              {(item.nama || "?").charAt(0).toUpperCase()}
                            </div>
                          )}

                          <div>
                            <strong>{item.nama}</strong>
                            <small>ID: {item.id}</small>
                          </div>
                        </div>
                      </td>

                      <td>{item.jabatan}</td>
                      <td>{item.divisi}</td>
                      <td>{item.urutan}</td>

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
                            onClick={() => hapusPengurus(item)}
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

export default AdminPengurus;
