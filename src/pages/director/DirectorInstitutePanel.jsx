import { useEffect, useState } from "react";
import api from '../../services/api';
import { Link } from "react-router-dom";
import { Page, Loading, Alert, Empty, ConfirmButton } from "../../components/ui";
import DirectorStageNav from "../../components/DirectorStageNav";
import useUnitTerms from "../../hooks/useUnitTerms";
import { unitTerms } from "../../utils/terms";

export default function DirectorInstitutePanel() {
    const terms = useUnitTerms();
    const [institute, setInstitute] = useState(null);
    const [teachers, setTeachers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState(false);
    const [editTotal, setEditTotal] = useState("");

    const [dismissingId, setDismissingId] = useState(null);
    const [dismissError, setDismissError] = useState(null);

    useEffect(() => {
        let mounted = true;
        const load = async () => {
            setLoading(true);
            setError(null);
            try {
                const res = await api.get("/api/director/institute");
                if (!mounted) return;
                const data = res.data;
                setInstitute({
                    id: data.instituteId ?? data.id,
                    name: data.instituteName ?? data.name ?? "—",
                    organizationName: data.organizationName ?? "",
                    teacherTotal: data.teacherTotal ?? 0
                });
                setEditTotal(data.teacherTotal ?? 0);
                setTeachers(Array.isArray(data.teachers) ? data.teachers : []);
            } catch (e) {
                if (mounted) setError(e.response?.data?.message || "Ошибка загрузки данных");
            } finally {
                if (mounted) setLoading(false);
            }
        };
        load();
        return () => { mounted = false; };
    }, []);

    const handleSaveInstitute = async () => {
        setSaving(true);
        try {
            await api.put("/api/director/institute", { teacherTotal: parseInt(editTotal) });
            setInstitute(prev => ({ ...prev, teacherTotal: parseInt(editTotal) }));
            setEditing(false);
        } catch (e) {
            setError(e.response?.data?.message || "Не удалось сохранить настройки");
        } finally {
            setSaving(false);
        }
    };

    const handleDismiss = async (teacherId) => {
        setDismissingId(teacherId);
        setDismissError(null);
        try {
            await api.delete(`/api/director/institute/teacher/${teacherId}`);
            setTeachers((prev) => prev.filter((t) => (t.teacherId ?? t.id) !== teacherId));
        } catch (e) {
            setDismissError(e.response?.data?.message || "Не удалось уволить преподавателя");
        } finally {
            setDismissingId(null);
        }
    };

    return (
        <Page eyebrow={terms.headCabinet} title={terms.myUnit}>
            <DirectorStageNav />

            {loading && <Loading>Загрузка данных…</Loading>}
            {error && !loading && <Alert kind="error">{error}</Alert>}

            {!loading && !error && institute && (
                <>
                    <section className="rp-card">
                        <div className="rp-card__body rp-stack">
                            <div className="rp-profile">
                                <div className="rp-profile__avatar" aria-hidden="true">{(institute.name ?? "?")[0]?.toUpperCase()}</div>
                                <div>
                                    <p className="rp-card__sub">{institute.organizationName}</p>
                                    <h2 className="rp-profile__name">{institute.name}</h2>
                                    <div className="rp-profile__meta"><span className="rp-badge rp-badge--brand">{unitTerms(institute.organizationType).headOfUnit}</span></div>
                                </div>
                            </div>

                            {editing ? (
                                <div className="rp-form-grid">
                                    <div className="rp-form-group">
                                        <label className="rp-label" htmlFor="dir-total">Всего ППС</label>
                                        <input id="dir-total" type="number" min="0" value={editTotal} onChange={(e) => setEditTotal(e.target.value)} className="rp-input" />
                                    </div>
                                    <div className="rp-actions-row" style={{ alignItems: "flex-end" }}>
                                        <button type="button" className="rp-btn rp-btn--outline" onClick={() => setEditing(false)}>Отмена</button>
                                        <button type="button" className="rp-btn rp-btn--primary" onClick={handleSaveInstitute} disabled={saving} aria-busy={saving}>
                                            {saving ? "Сохранение…" : "Сохранить"}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="rp-stats">
                                    <div className="rp-stat">
                                        <div className="rp-stat__label">Всего ППС</div>
                                        <div className="rp-stat__value">{institute.teacherTotal}</div>
                                    </div>
                                    <div className="rp-actions-row" style={{ alignItems: "center" }}>
                                        <button type="button" className="rp-btn rp-btn--outline rp-btn--sm" onClick={() => setEditing(true)}>Изменить</button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>

                    {dismissError && <Alert kind="error">{dismissError}</Alert>}

                    <section className="rp-card">
                        <div className="rp-card__head">
                            <h2 className="rp-card__title">Преподаватели</h2>
                            <span className="rp-badge rp-badge--brand">{teachers.length} чел.</span>
                        </div>
                        <div className="rp-card__body">
                            {teachers.length === 0 ? (
                                <Empty>Преподаватели не найдены</Empty>
                            ) : (
                                <div className="rp-list">
                                    {teachers.map((t) => {
                                        const tid = t.teacherId ?? t.id;
                                        const fullName = [t.lastName, t.firstName, t.middleName].filter(Boolean).join(" ") || t.name || "—";
                                        return (
                                            <div key={tid} className="rp-list-card">
                                                <div className="rp-list-card__icon">{(t.name ?? t.lastName ?? "?")[0].toUpperCase()}</div>
                                                <div className="rp-list-card__main">
                                                    <Link className="rp-person__name" to={`/user/${tid}`}>{fullName}</Link>
                                                    {(t.email || t.position) && (
                                                        <div className="rp-list-card__sub">{[t.position, t.email].filter(Boolean).join(" · ")}</div>
                                                    )}
                                                </div>
                                                <div className="rp-list-card__aside">
                                                    <ConfirmButton label="Уволить" busy={dismissingId === tid} onConfirm={() => handleDismiss(tid)} />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </section>
                </>
            )}
        </Page>
    );
}
