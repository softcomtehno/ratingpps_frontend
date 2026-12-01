import { useEffect, useState } from "react";
import { AdminPage, Alert, Loading, Empty, ConfirmButton } from "../../../components/ui";
import api from "../../../services/api";

function AdminYears() {
  const [years, setYears] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newYearName, setNewYearName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const fetchYears = async () => {
    try {
      const resp = await api.get("/api/admin/years");
      setYears(resp.data);
    } catch (e) {
      setError("Ошибка загрузки годов");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchYears();
  }, []);

  const handleCreate = async () => {
    if (!newYearName.trim()) return;
    setCreating(true);
    setError(null);
    try {
      await api.post("/api/admin/years", { name: newYearName.trim() });
      setNewYearName("");
      showSuccess(`Год "${newYearName.trim()}" создан и установлен как текущий`);
      fetchYears();
    } catch (e) {
      setError(e?.response?.data?.error || "Ошибка создания года");
    } finally {
      setCreating(false);
    }
  };

  const handleSetCurrent = async (year) => {
    if (year.isCurrent) return;
    try {
      await api.patch(`/api/admin/years/${year.id}/set-current`);
      showSuccess(`"${year.name}" установлен как текущий`);
      fetchYears();
    } catch (e) {
      setError(e?.response?.data?.error || "Ошибка");
    }
  };

  const handleToggleLock = async (year) => {
    try {
      await api.patch(`/api/admin/years/${year.id}/lock`);
      showSuccess(`Год "${year.name}" ${year.isLocked ? "разблокирован" : "заблокирован"}`);
      fetchYears();
    } catch (e) {
      setError(e?.response?.data?.error || "Ошибка");
    }
  };

  const handleDelete = async (year) => {
    if (year.isCurrent) {
      setError("Нельзя удалить текущий год. Сначала установите другой год как текущий.");
      return;
    }
    try {
      await api.delete(`/api/admin/years/${year.id}`);
      showSuccess(`Год "${year.name}" удалён`);
      fetchYears();
    } catch (e) {
      setError(e?.response?.data?.error || "Ошибка удаления");
    }
  };

  return (
    <AdminPage title="Учебные годы" eyebrow="Управление академическими годами">
      {error && <Alert kind="error" onClose={() => setError(null)}>{error}</Alert>}
      {successMsg && <Alert kind="success">{successMsg}</Alert>}

      <section className="rp-card">
        <div className="rp-card__head"><h2 className="rp-card__title">Создать новый год</h2></div>
        <div className="rp-card__body rp-stack">
          <p className="rp-muted-text">
            При создании нового года текущий год будет переведён в архив (isCurrent = false, isLocked = true).
            Новые записи наград будут созданы только для категорий без срока действия (постоянные).
          </p>
          <div className="rp-inline-form">
            <input
              type="text"
              className="rp-input"
              value={newYearName}
              onChange={(e) => setNewYearName(e.target.value)}
              placeholder="Например: 2025-2026"
              aria-label="Название года"
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              id="new-year-name-input"
            />
            <button type="button" className="rp-btn rp-btn--primary" onClick={handleCreate} disabled={creating || !newYearName.trim()} aria-busy={creating} id="create-year-btn">
              {creating ? "Создание…" : "+ Создать год"}
            </button>
          </div>
        </div>
      </section>

      {loading ? (
        <Loading />
      ) : years.length === 0 ? (
        <Empty>Нет годов. Создайте первый.</Empty>
      ) : (
        <section className="rp-card">
          <div className="rp-card__body">
            <div className="rp-list">
              {years.map((year) => (
                <div key={year.id} className={`rp-list-card${year.isCurrent ? " rp-list-card--current" : ""}`}>
                  <div className="rp-list-card__main">
                    <div className="rp-list-card__title">{year.name}</div>
                  </div>
                  <div className="rp-list-card__aside">
                    {year.isCurrent && <span className="rp-badge rp-badge--active">Текущий</span>}
                    {year.isLocked && <span className="rp-badge rp-badge--warning">Закрыт</span>}
                    {!year.isCurrent && (
                      <ConfirmButton tone="neutral" label="Сделать текущим" confirmLabel="Подтвердить" onConfirm={() => handleSetCurrent(year)} title="Установить как текущий" />
                    )}
                    <ConfirmButton tone="neutral" label={year.isLocked ? "Разблокировать" : "Закрыть"} onConfirm={() => handleToggleLock(year)} />
                    {!year.isCurrent && (
                      <ConfirmButton label="Удалить" onConfirm={() => handleDelete(year)} title="Удалить год — действие необратимо" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </AdminPage>
  );
}

export default AdminYears;
