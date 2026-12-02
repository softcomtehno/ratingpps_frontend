import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminPage, Alert, Loading, Empty } from "../../../components/ui";
import useAuthToken from "../../../hooks/useAuthToken";
import useUserRole from "../../../hooks/useUserRole";
import api from "../../../services/api";

export default function AdminPositions() {
  const token = useAuthToken();
  const { organization, isSuperAdmin } = useUserRole(token);
  // Без выбранной организации суперадмин видит все списки, но добавить некуда.
  const mustPick = isSuperAdmin && !organization;
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [reduction, setReduction] = useState("");
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editReduction, setEditReduction] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  const loadPositions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/admin/positions", { headers });
      setPositions(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      setError(e.response?.data?.error || "Ошибка загрузки должностей");
    } finally {
      setLoading(false);
    }
  }, [headers]);

  useEffect(() => {
    loadPositions();
  }, [loadPositions]);

  const handleCreate = async () => {
    if (!name.trim()) return;
    setSaving(true);
    setError("");
    try {
      await api.post(
        "/api/admin/positions",
        { name: name.trim(), reduction: reduction.trim() || null },
        { headers }
      );
      setName("");
      setReduction("");
      await loadPositions();
    } catch (e) {
      setError(e.response?.data?.error || "Ошибка при добавлении");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (position) => {
    setEditingId(position.id);
    setEditName(position.name ?? "");
    setEditReduction(position.reduction ?? "");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
    setEditReduction("");
  };

  const saveEdit = async () => {
    if (!editingId || !editName.trim()) return;
    setEditSaving(true);
    setError("");
    try {
      await api.put(
        `/api/admin/positions/${editingId}`,
        { name: editName.trim(), reduction: editReduction.trim() || null },
        { headers }
      );
      cancelEdit();
      await loadPositions();
    } catch (e) {
      setError(e.response?.data?.error || "Ошибка при сохранении");
    } finally {
      setEditSaving(false);
    }
  };

  return (
    <AdminPage title="Должности" eyebrow={organization ? `Должности организации «${organization.name}»` : "У каждой организации свой список должностей"}>
      {mustPick && <Alert kind="info">Чтобы добавить должность, выберите организацию в верхнем меню.</Alert>}

      {!mustPick && <section className="rp-card">
        <div className="rp-card__head"><h2 className="rp-card__title">Добавить должность</h2></div>
        <div className="rp-card__body">
          <div className="rp-inline-form">
            <input className="rp-input" placeholder="Название должности" aria-label="Название должности" value={name} onChange={(e) => setName(e.target.value)} />
            <input className="rp-input" placeholder="Сокращение (необязательно)" aria-label="Сокращение" value={reduction} onChange={(e) => setReduction(e.target.value)} />
            <button type="button" className="rp-btn rp-btn--primary" onClick={handleCreate} disabled={saving || !name.trim()} aria-busy={saving}>
              {saving ? "Добавление…" : "Добавить"}
            </button>
          </div>
        </div>
      </section>}

      {error && <Alert kind="error" onClose={() => setError("")}>{error}</Alert>}

      {loading ? (
        <Loading />
      ) : positions.length === 0 ? (
        <Empty>Список должностей пуст</Empty>
      ) : (
        <section className="rp-card">
          <div className="rp-card__body">
            <div className="rp-list">
              {positions.map((position) => (
                <div key={position.id} className="rp-list-card">
                  {editingId === position.id ? (
                    <div className="rp-inline-form" style={{ width: "100%" }}>
                      <input className="rp-input rp-input--sm" aria-label="Название" value={editName} onChange={(e) => setEditName(e.target.value)} />
                      <input className="rp-input rp-input--sm" aria-label="Сокращение" value={editReduction} onChange={(e) => setEditReduction(e.target.value)} />
                      <button type="button" className="rp-btn rp-btn--sm rp-btn--primary" onClick={saveEdit} disabled={editSaving} aria-busy={editSaving}>{editSaving ? "Сохранение…" : "Сохранить"}</button>
                      <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" onClick={cancelEdit} disabled={editSaving}>Отмена</button>
                    </div>
                  ) : (
                    <>
                      <div className="rp-list-card__icon">{(position.name || "?")[0]}</div>
                      <div className="rp-list-card__main">
                        <div className="rp-list-card__title">{position.name}</div>
                        <div className="rp-list-card__sub">{[mustPick && position.organizationName, position.reduction || "Без сокращения"].filter(Boolean).join(" · ")}</div>
                      </div>
                      <div className="rp-list-card__aside">
                        <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" onClick={() => startEdit(position)}>Редактировать</button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </AdminPage>
  );
}
