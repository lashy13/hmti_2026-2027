import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";
import "./AdminPengurus.css";
import "./AdminProker.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const DAFTAR_DIVISI = [
  "ADVOKASI",
  "EKRAF",
  "HUMAS",
  "KOMINFO",
  "PSDM",
  "RISTEK",
];

const FORM_KOSONG = {
  division: "RISTEK",
  title: "",
  description: "",
  about: "",
  implementation: "",
  location: "",
  participants: "",
  activity_image: "",
  number: "",
  category: "",
  link: "",
  urutan: 0,
  pj: [],
};

function AdminProker() {
  const navigate = useNavigate();

  const [proker, setProker] = useState([]);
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

  const fetchProker = useCallback(async () => {
    const adminToken = token();

    if (!adminToken) {
      logout();
      return;
    }

    try {

      const response = await fetch(`${API_URL}/api/admin/proker`, {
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
        throw new Error(result.message || "Gagal mengambil data proker.");
      }

      setError("");
      setProker(result.data || []);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    // Memulai pemuatan data asinkron saat halaman dibuka.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchProker();
  }, [fetchProker]);

  const filteredProker = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return proker.filter((item) => {
      const cocokDivisi =
        filterDivisi === "SEMUA" || item.division === filterDivisi;

      const cocokSearch =
        !keyword ||
        [item.title, item.division, item.number, item.category]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(keyword));

      return cocokDivisi && cocokSearch;
    });
  }, [proker, search, filterDivisi]);

  const ubahForm = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const ubahPJ = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      pj: prev.pj.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    }));
  };

  const tambahPJ = () => {
    if (form.pj.length >= 20) {
      setError("Maksimal 20 penanggung jawab untuk satu proker.");
      return;
    }

    setError("");

    setForm((prev) => ({
      ...prev,
      pj: [...prev.pj, { name: "", position: "", photo: "" }],
    }));
  };

  const hapusPJ = (index) => {
    setForm((prev) => ({
      ...prev,
      pj: prev.pj.filter((_, i) => i !== index),
    }));
  };

  const resetForm = () => {
    setForm(FORM_KOSONG);
    setEditingId(null);
    setError("");
  };

  const mulaiEdit = (item) => {
    setEditingId(item.id);

    setForm({
      division: item.division || "RISTEK",
      title: item.title || "",
      description: item.description || "",
      about: item.about || "",
      implementation: item.implementation || "",
      location: item.location || "",
      participants: item.participants || "",
      activity_image: item.activity_image || "",
      number: item.number || "",
      category: item.category || "",
      link: item.link || "",
      urutan: item.urutan ?? 0,
      pj: (item.pj || []).map((person) => ({
        name: person.name || "",
        position: person.position || "",
        photo: person.photo || "",
      })),
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const simpanProker = async (e) => {
    e.preventDefault();

    const adminToken = token();

    if (!adminToken) {
      logout();
      return;
    }

    const pjTerisi = form.pj.filter((item) =>
      [item.name, item.position, item.photo].some((value) =>
        String(value || "").trim(),
      ),
    );

    const pjTidakValid = pjTerisi.some(
      (item) => !String(item.name || "").trim(),
    );

    if (pjTidakValid) {
      setError("Setiap PJ yang diisi wajib memiliki nama.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        ...form,
        urutan: Number(form.urutan),
        pj: pjTerisi.map((item) => ({
          name: item.name.trim(),
          position: item.position.trim(),
          photo: item.photo.trim(),
        })),
      };

      const url = editingId
        ? `${API_URL}/api/admin/proker/${editingId}`
        : `${API_URL}/api/admin/proker`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan proker.");
      }

      setSuccess(result.message || "Program kerja berhasil disimpan.");
      resetForm();
      await fetchProker();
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
        `${API_URL}/api/admin/proker/${item.id}/status`,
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

      setSuccess(result.message || "Status proker berhasil diubah.");
      await fetchProker();
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    }
  };

  const hapusProker = async (item) => {
    const yakin = window.confirm(
      `Hapus proker "${item.title}" beserta seluruh PJ-nya? Tindakan ini tidak dapat dibatalkan.`,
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

      const response = await fetch(`${API_URL}/api/admin/proker/${item.id}`, {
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
        throw new Error(result.message || "Gagal menghapus proker.");
      }

      setSuccess(result.message || "Proker berhasil dihapus.");
      setProker((prev) => prev.filter((data) => data.id !== item.id));

      if (editingId === item.id) {
        resetForm();
      }
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    }
  };

  const totalAktif = proker.filter((item) => Boolean(item.aktif)).length;
  const totalPJ = proker.reduce(
    (total, item) => total + (item.pj?.length || 0),
    0,
  );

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
            <span className="nav-icon">♙</span>
            Data Pengurus
          </a>

          <a href="/admin/proker" className="admin-nav-link active">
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
            <h1>Data Program Kerja</h1>
            <p>Kelola program kerja dan penanggung jawab setiap divisi.</p>
          </div>

          <button
            className="admin-refresh"
            onClick={fetchProker}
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

        <section className="pengurus-stat-grid proker-stat-grid">
          <article className="pengurus-stat-card">
            <span>Total Program Kerja</span>
            <strong>{loading ? "..." : proker.length}</strong>
          </article>

          <article className="pengurus-stat-card">
            <span>Proker Aktif</span>
            <strong>{loading ? "..." : totalAktif}</strong>
          </article>

          <article className="pengurus-stat-card">
            <span>Total Penanggung Jawab</span>
            <strong>{loading ? "..." : totalPJ}</strong>
          </article>
        </section>

        <section className="pengurus-panel">
          <div className="pengurus-panel-heading">
            <div>
              <h2>
                {editingId ? "Edit Program Kerja" : "Tambah Program Kerja"}
              </h2>
              <p>
                {editingId
                  ? "Perbarui informasi dan penanggung jawab proker."
                  : "Masukkan informasi program kerja yang baru."}
              </p>
            </div>
          </div>

          <form className="pengurus-form" onSubmit={simpanProker}>
            <div className="pengurus-form-grid">
              <label>
                Divisi *
                <select
                  name="division"
                  value={form.division}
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
                Judul Program Kerja *
                <input
                  name="title"
                  value={form.title}
                  onChange={ubahForm}
                  maxLength={200}
                  required
                  placeholder="Nama program kerja"
                />
              </label>

              <label>
                Nomor Proker
                <input
                  name="number"
                  value={form.number}
                  onChange={ubahForm}
                  maxLength={10}
                  placeholder="Contoh: 01"
                />
              </label>

              <label>
                Kategori
                <input
                  name="category"
                  value={form.category}
                  onChange={ubahForm}
                  maxLength={100}
                  placeholder="Contoh: INTERNAL"
                />
              </label>

              <label>
                Waktu Pelaksanaan
                <input
                  name="implementation"
                  value={form.implementation}
                  onChange={ubahForm}
                  maxLength={255}
                  placeholder="Contoh: Oktober 2026"
                />
              </label>

              <label>
                Lokasi
                <input
                  name="location"
                  value={form.location}
                  onChange={ubahForm}
                  maxLength={255}
                  placeholder="Lokasi kegiatan"
                />
              </label>

              <label>
                Peserta
                <input
                  name="participants"
                  value={form.participants}
                  onChange={ubahForm}
                  maxLength={255}
                  placeholder="Target peserta"
                />
              </label>

              <label>
                Urutan Tampilan
                <input
                  type="number"
                  name="urutan"
                  value={form.urutan}
                  onChange={ubahForm}
                  min="0"
                  step="1"
                />
              </label>

              <label className="pengurus-form-full">
                Path Gambar Kegiatan
                <input
                  name="activity_image"
                  value={form.activity_image}
                  onChange={ubahForm}
                  maxLength={255}
                  placeholder="/proker/nama-gambar.png"
                />
                <small>
                  Masukkan path gambar yang tersedia di folder public.
                </small>
              </label>

              <label className="pengurus-form-full">
                Link Terkait
                <input
                  name="link"
                  value={form.link}
                  onChange={ubahForm}
                  maxLength={255}
                  placeholder="https://..."
                />
              </label>

              <label className="pengurus-form-full">
                Deskripsi Singkat
                <textarea
                  name="description"
                  value={form.description}
                  onChange={ubahForm}
                  rows={3}
                  placeholder="Deskripsi singkat program kerja..."
                />
              </label>

              <label className="pengurus-form-full">
                Tentang Program Kerja
                <textarea
                  name="about"
                  value={form.about}
                  onChange={ubahForm}
                  rows={5}
                  placeholder="Penjelasan lengkap program kerja..."
                />
              </label>
            </div>

            <div className="proker-pj-section">
              <div className="proker-pj-heading">
                <div>
                  <h3>Penanggung Jawab (PJ)</h3>
                  <p>Tambahkan satu atau beberapa penanggung jawab proker.</p>
                </div>

                <button
                  type="button"
                  className="proker-add-pj"
                  onClick={tambahPJ}
                  disabled={form.pj.length >= 20}
                >
                  + Tambah PJ
                </button>
              </div>

              {form.pj.length === 0 ? (
                <div className="proker-pj-empty">
                  Belum ada PJ. Klik tombol Tambah PJ untuk menambahkan.
                </div>
              ) : (
                <div className="proker-pj-list">
                  {form.pj.map((person, index) => (
                    <div className="proker-pj-card" key={index}>
                      <div className="proker-pj-card-heading">
                        <strong>Penanggung Jawab {index + 1}</strong>
                        <button
                          type="button"
                          className="proker-remove-pj"
                          onClick={() => hapusPJ(index)}
                        >
                          Hapus
                        </button>
                      </div>

                      <div className="pengurus-form-grid">
                        <label>
                          Nama PJ *
                          <input
                            value={person.name}
                            onChange={(e) =>
                              ubahPJ(index, "name", e.target.value)
                            }
                            maxLength={150}
                            placeholder="Nama lengkap"
                          />
                        </label>

                        <label>
                          Jabatan
                          <input
                            value={person.position}
                            onChange={(e) =>
                              ubahPJ(index, "position", e.target.value)
                            }
                            maxLength={200}
                            placeholder="Contoh: Ketua Pelaksana"
                          />
                        </label>

                        <label className="pengurus-form-full">
                          Path Foto PJ
                          <input
                            value={person.photo}
                            onChange={(e) =>
                              ubahPJ(index, "photo", e.target.value)
                            }
                            maxLength={255}
                            placeholder="/pengurus/nama-foto.png"
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}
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
                    : "Tambah Proker"}
              </button>
            </div>
          </form>
        </section>

        <section className="pengurus-panel">
          <div className="pengurus-panel-heading">
            <div>
              <h2>Daftar Program Kerja</h2>
              <p>Seluruh proker yang tersimpan di database.</p>
            </div>

            <span className="pengurus-total">{filteredProker.length} Data</span>
          </div>

          <div className="pengurus-toolbar">
            <input
              type="search"
              placeholder="Cari judul atau kategori proker..."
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
            <div className="pengurus-empty">Memuat data proker...</div>
          ) : filteredProker.length === 0 ? (
            <div className="pengurus-empty">Data proker tidak ditemukan.</div>
          ) : (
            <div className="pengurus-table-wrapper">
              <table className="pengurus-table">
                <thead>
                  <tr>
                    <th>Program Kerja</th>
                    <th>Divisi</th>
                    <th>Pelaksanaan</th>
                    <th>Jumlah PJ</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredProker.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="proker-table-title">
                          <strong>{item.title}</strong>
                          <small>
                            ID: {item.id}
                            {item.number ? ` · No. ${item.number}` : ""}
                          </small>
                        </div>
                      </td>

                      <td>{item.division}</td>
                      <td>{item.implementation || "-"}</td>
                      <td>{item.pj?.length || 0} orang</td>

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
                            onClick={() => hapusProker(item)}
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
      </section>
    </main>
  );
}

export default AdminProker;
