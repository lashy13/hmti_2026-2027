import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./AdminDashboard.css";
import "./AdminPengurus.css";
import "./AdminDivisi.css";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

const FORM_KOSONG = {
  nama: "",
  nomor: "",
  kategori: "",
  subtitle: "",
  deskripsi: "",
  about_title: "",
  about_text: "",
};

function AdminDivisi() {
  const navigate = useNavigate();

  const [divisi, setDivisi] = useState([]);
  const [form, setForm] = useState(FORM_KOSONG);
  const [editingId, setEditingId] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [logoLama, setLogoLama] = useState("");
  const [hapusLogoLama, setHapusLogoLama] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = () => sessionStorage.getItem("adminToken");

  const logout = useCallback(() => {
    sessionStorage.removeItem("adminToken");
    navigate("/admin/login", { replace: true });
  }, [navigate]);

  const headers = () => ({
    Authorization: `Bearer ${token()}`,
  });

  const fetchDivisi = useCallback(async () => {
    const adminToken = token();

    if (!adminToken) {
      logout();
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/admin/divisi`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengambil data divisi.");
      }

      setDivisi(result.data || []);
      setError("");
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    // Memuat data divisi ketika halaman admin dibuka.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDivisi();
  }, [fetchDivisi]);

  const filteredDivisi = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return divisi.filter((item) =>
      [item.nama, item.nomor, item.kategori, item.subtitle]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(keyword)),
    );
  }, [divisi, search]);

  const totalAktif = divisi.filter((item) => item.aktif).length;

  const resetForm = () => {
    setForm(FORM_KOSONG);
    setEditingId(null);
    setLogoFile(null);
    setLogoPreview("");
    setLogoLama("");
    setHapusLogoLama(false);
  };

  const ubahForm = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const pilihLogo = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowed = ["image/png", "image/jpeg", "image/webp"];

    if (!allowed.includes(file.type)) {
      setError("Logo harus berupa PNG, JPG, atau WebP.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Ukuran logo maksimal 2 MB.");
      event.target.value = "";
      return;
    }

    setError("");
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    setHapusLogoLama(false);
  };

  const mulaiEdit = (item) => {
    setEditingId(item.id);
    setForm({
      nama: item.nama || "",
      nomor: item.nomor || "",
      kategori: item.kategori || "",
      subtitle: item.subtitle || "",
      deskripsi: item.deskripsi || "",
      about_title: item.about_title || "",
      about_text: item.about_text || "",
    });
    setLogoLama(item.logo || "");
    setLogoFile(null);
    setLogoPreview("");
    setHapusLogoLama(false);
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const simpanDivisi = async (event) => {
    event.preventDefault();

    if (!token()) {
      logout();
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const endpoint = editingId
        ? `${API_URL}/api/admin/divisi/${editingId}`
        : `${API_URL}/api/admin/divisi`;

      const response = await fetch(endpoint, {
        method: editingId ? "PUT" : "POST",
        headers: {
          ...headers(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan data divisi.");
      }

      const savedId = editingId || result.data?.id;

      if (logoFile && savedId) {
        const data = new FormData();
        data.append("logo", logoFile);

        const uploadResponse = await fetch(
          `${API_URL}/api/admin/divisi/${savedId}/logo`,
          {
            method: "POST",
            headers: headers(),
            body: data,
          },
        );

        const uploadResult = await uploadResponse.json();

        if (uploadResponse.status === 401 || uploadResponse.status === 403) {
          logout();
          return;
        }

        if (!uploadResponse.ok) {
          throw new Error(
            `Data divisi tersimpan, tetapi upload logo gagal: ${uploadResult.message || "Terjadi kesalahan."}`,
          );
        }
      }

      setSuccess(result.message || "Data divisi berhasil disimpan.");
      resetForm();
      await fetchDivisi();
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setSaving(false);
    }
  };

  const ubahStatus = async (item) => {
    const aktifBaru = !item.aktif;
    const pesan = aktifBaru
      ? `Aktifkan kembali divisi ${item.nama}?`
      : `Nonaktifkan divisi ${item.nama}? Divisi tidak akan ditampilkan di halaman publik.`;

    if (!window.confirm(pesan)) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/api/admin/divisi/${item.id}/status`,
        {
          method: "PATCH",
          headers: {
            ...headers(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ aktif: aktifBaru }),
        },
      );

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengubah status divisi.");
      }

      setSuccess(result.message);
      await fetchDivisi();
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    }
  };

  const hapusLogo = async () => {
    if (!editingId || !logoLama) return;

    if (!window.confirm("Hapus logo divisi ini?")) return;

    try {
      setError("");

      const response = await fetch(
        `${API_URL}/api/admin/divisi/${editingId}/logo`,
        {
          method: "DELETE",
          headers: headers(),
        },
      );

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus logo.");
      }

      setLogoLama("");
      setHapusLogoLama(true);
      setSuccess(result.message);
      await fetchDivisi();
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    }
  };

  const logoSaatIni = logoPreview ||
    (!hapusLogoLama && logoLama ? `${API_URL}${logoLama}` : "");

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

          <Link to="/admin/divisi" className="admin-nav-link active">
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
            <span>↪</span>Keluar
          </button>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div>
            <div className="admin-breadcrumb">HMTI <span>/</span> Pengelolaan</div>
            <h1>Data Divisi</h1>
            <p>Kelola identitas, informasi, dan logo setiap divisi.</p>
          </div>
          <button className="admin-refresh" onClick={fetchDivisi} disabled={loading}>
            <span>↻</span>{loading ? "Memuat..." : "Muat Ulang"}
          </button>
        </header>

        {error && <div className="admin-error" role="alert"><span>!</span>{error}</div>}
        {success && <div className="pengurus-notice success">{success}</div>}

        <section className="pengurus-stat-grid">
          <article className="pengurus-stat-card">
            <span>Total Divisi</span>
            <strong>{loading ? "..." : divisi.length}</strong>
          </article>
          <article className="pengurus-stat-card">
            <span>Divisi Aktif</span>
            <strong>{loading ? "..." : totalAktif}</strong>
          </article>
          <article className="pengurus-stat-card">
            <span>Divisi Nonaktif</span>
            <strong>{loading ? "..." : divisi.length - totalAktif}</strong>
          </article>
        </section>

        <section className="pengurus-panel admin-divisi-panel">
          <div className="pengurus-panel-heading">
            <div>
              <h2>{editingId ? "Edit Divisi" : "Tambah Divisi"}</h2>
              <p>Lengkapi informasi divisi. Nama dan nomor wajib diisi.</p>
            </div>
          </div>

          <form className="pengurus-form" onSubmit={simpanDivisi}>
            <div className="pengurus-form-grid">
              <label>
                Nama Divisi *
                <input name="nama" value={form.nama} onChange={ubahForm} maxLength={100} required placeholder="Contoh: RISTEK" />
              </label>

              <label>
                Nomor Divisi *
                <input name="nomor" value={form.nomor} onChange={ubahForm} maxLength={10} required placeholder="Contoh: 07" />
              </label>

              <label>
                Kategori
                <input name="kategori" value={form.kategori} onChange={ubahForm} maxLength={100} placeholder="Contoh: TECHNOLOGY" />
              </label>

              <label>
                Subtitle
                <input name="subtitle" value={form.subtitle} onChange={ubahForm} maxLength={255} placeholder="Nama atau slogan divisi" />
              </label>

              <label className="pengurus-form-full">
                Deskripsi
                <textarea name="deskripsi" value={form.deskripsi} onChange={ubahForm} rows={4} maxLength={10000} placeholder="Deskripsi singkat divisi..." />
              </label>

              <label className="pengurus-form-full">
                Judul Profil Divisi
                <input name="about_title" value={form.about_title} onChange={ubahForm} maxLength={255} placeholder="Contoh: Mengenal Divisi RISTEK" />
              </label>

              <label className="pengurus-form-full">
                Isi Profil / Visi dan Misi
                <textarea name="about_text" value={form.about_text} onChange={ubahForm} rows={6} maxLength={10000} placeholder="Tuliskan profil, visi, misi, atau informasi lengkap divisi..." />
              </label>

              <div className="admin-divisi-logo-field">
                <label>Logo Divisi</label>

                <div className="admin-divisi-upload-box">
                  <input
                    id="divisi-logo"
                    className="admin-divisi-file-input"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={pilihLogo}
                  />

                  {logoSaatIni ? (
                    <div className="admin-divisi-logo-preview">
                      <div className="admin-divisi-preview-image">
                        <img src={logoSaatIni} alt="Preview logo divisi" />
                      </div>

                      <div className="admin-divisi-preview-info">
                        <strong>
                          {logoFile ? "Logo baru dipilih" : "Logo saat ini"}
                        </strong>
                        <span>
                          {logoFile
                            ? logoFile.name
                            : "Logo yang tersimpan pada divisi"}
                        </span>

                        <div className="admin-divisi-upload-actions">
                          <label
                            htmlFor="divisi-logo"
                            className="admin-divisi-select-button"
                          >
                            Ganti Logo
                          </label>

                          {logoLama && editingId && !logoFile && (
                            <button
                              type="button"
                              className="admin-divisi-delete-logo"
                              onClick={hapusLogo}
                            >
                              Hapus Logo
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="admin-divisi-upload-empty">
                      <div className="admin-divisi-upload-icon">
                        <span>＋</span>
                      </div>

                      <strong>Upload Logo Divisi</strong>
                      <p>
                        Pilih gambar logo dari perangkat kamu.
                        Gunakan gambar dengan kualitas yang jelas.
                      </p>

                      <label
                        htmlFor="divisi-logo"
                        className="admin-divisi-select-button"
                      >
                        Pilih Logo
                      </label>

                      <small>PNG, JPG, atau WebP · Maksimal 2 MB</small>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="pengurus-form-actions">
              <button type="submit" className="pengurus-submit" disabled={saving}>
                {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Tambah Divisi"}
              </button>
              {editingId && (
                <button type="button" className="pengurus-cancel" onClick={resetForm}>
                  Batal Edit
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="pengurus-panel">
          <div className="pengurus-panel-heading admin-divisi-list-heading">
            <div>
              <h2>Daftar Divisi</h2>
              <p>Kelola data dan status divisi yang terdaftar.</p>
            </div>
            <input
              className="admin-divisi-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari divisi..."
            />
          </div>

          {loading ? (
            <div className="admin-divisi-empty">Memuat data divisi...</div>
          ) : filteredDivisi.length === 0 ? (
            <div className="admin-divisi-empty">Tidak ada data divisi yang cocok.</div>
          ) : (
            <div className="admin-divisi-list">
              {filteredDivisi.map((item) => (
                <article className="admin-divisi-card" key={item.id}>
                  <div className="admin-divisi-card-logo">
                    {item.logo ? (
                      <img src={`${API_URL}${item.logo}`} alt={`Logo ${item.nama}`} />
                    ) : (
                      <span>{item.nama.slice(0, 2)}</span>
                    )}
                  </div>
                  <div className="admin-divisi-card-info">
                    <div className="admin-divisi-card-title">
                      <strong>{item.nama}</strong>
                      <span className={item.aktif ? "admin-divisi-status active" : "admin-divisi-status inactive"}>
                        {item.aktif ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                    <p>{item.nomor} · {item.kategori || "Tanpa kategori"}</p>
                    <small>{item.subtitle || "Belum ada subtitle"}</small>
                  </div>
                  <div className="admin-divisi-card-actions">
                    <button type="button" onClick={() => mulaiEdit(item)}>Edit</button>
                    <button type="button" onClick={() => ubahStatus(item)}>
                      {item.aktif ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

export default AdminDivisi;
