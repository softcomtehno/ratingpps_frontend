import { useEffect, useState, useCallback } from "react";
import api from '../../../services/api';
import { AdminPage, Alert, Loading, Empty, Modal, Field, ConfirmButton } from "../../../components/ui";
import useAuthToken from "../../../hooks/useAuthToken";
import useUnitTerms from "../../../hooks/useUnitTerms";

const EMPTY_TITLE = { titleName: "", isActive: true };
const EMPTY_SUB = { subtitleName: "", point: "" };

export default function AdminInstituteQuestions() {
    const terms = useUnitTerms();
    const token = useAuthToken();
    const authHeader = { Authorization: `Bearer ${token}` };

    /* ── state ─────────────────────────────────────────────────── */
    const [titles, setTitles] = useState([]);
    const [subtitles, setSubtitles] = useState([]);
    const [loading, setLoading] = useState(true);

    /* selected title for drill-down */
    const [selectedTitle, setSelectedTitle] = useState(null);

    /* title modal */
    const [titleModal, setTitleModal] = useState(null); // null | "add" | "edit"
    const [editingTitle, setEditingTitle] = useState(null);
    const [titleForm, setTitleForm] = useState(EMPTY_TITLE);
    const [titleSaving, setTitleSaving] = useState(false);
    const [titleError, setTitleError] = useState("");

    /* subtitle modal */
    const [subModal, setSubModal] = useState(null); // null | "add" | "edit"
    const [editingSub, setEditingSub] = useState(null);
    const [subForm, setSubForm] = useState(EMPTY_SUB);
    const [subSaving, setSubSaving] = useState(false);
    const [subError, setSubError] = useState("");

    const [deletingTitleId, setDeletingTitleId] = useState(null);
    const [deletingSubId, setDeletingSubId] = useState(null);
    const [globalError, setGlobalError] = useState("");

    /* ── fetch ─────────────────────────────────────────────────── */
    const fetchAll = useCallback(async () => {
        setLoading(true);
        try {
            const [tRes, sRes] = await Promise.all([
                api.get("/api/institute/question/title"),
                api.get("/api/institute/question/subtitle"),
            ]);
            const ts = Array.isArray(tRes.data) ? tRes.data : [];
            const ss = Array.isArray(sRes.data) ? sRes.data : [];
            setTitles(ts);
            setSubtitles(ss);
            // keep selectedTitle in sync
            if (selectedTitle) {
                const fresh = ts.find(t => t.titleId === selectedTitle.titleId);
                setSelectedTitle(fresh ?? null);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }, []); // eslint-disable-line

    useEffect(() => { fetchAll(); }, [fetchAll]);

    /* ── Title CRUD ────────────────────────────────────────────── */
    const openAddTitle = () => {
        setTitleForm(EMPTY_TITLE);
        setTitleError("");
        setEditingTitle(null);
        setTitleModal("add");
    };

    const openEditTitle = (t) => {
        setTitleForm({ titleName: t.titleName, isActive: t.isActive });
        setTitleError("");
        setEditingTitle(t);
        setTitleModal("edit");
    };

    const closeTitleModal = () => { setTitleModal(null); setEditingTitle(null); setTitleError(""); };

    const handleSaveTitle = async () => {
        if (!titleForm.titleName.trim()) { setTitleError("Введите название"); return; }
        setTitleSaving(true); setTitleError("");
        try {
            if (titleModal === "add") {
                await api.post("/api/admin/institute/question/title",
                    { titleName: titleForm.titleName.trim(), isActive: titleForm.isActive },
                    { headers: authHeader });
            } else {
                await api.put(`/api/admin/institute/question/title/${editingTitle.titleId}`,
                    { titleName: titleForm.titleName.trim(), isActive: titleForm.isActive },
                    { headers: authHeader });
            }
            await fetchAll();
            closeTitleModal();
        } catch (e) {
            setTitleError(e.response?.data?.message ?? "Ошибка при сохранении");
        } finally { setTitleSaving(false); }
    };

    const handleDeleteTitle = async (titleId) => {
        setDeletingTitleId(titleId); setGlobalError("");
        try {
            await api.delete(`/api/admin/institute/question/title/${titleId}`, { headers: authHeader });
            if (selectedTitle?.titleId === titleId) setSelectedTitle(null);
            await fetchAll();
        } catch (e) {
            setGlobalError(e.response?.data?.message ?? "Ошибка при удалении заголовка");
        } finally { setDeletingTitleId(null); }
    };

    /* ── Subtitle CRUD ─────────────────────────────────────────── */
    const openAddSub = () => {
        setSubForm(EMPTY_SUB);
        setSubError("");
        setEditingSub(null);
        setSubModal("add");
    };

    const openEditSub = (s) => {
        setSubForm({ subtitleName: s.subtitleName, point: String(s.point) });
        setSubError("");
        setEditingSub(s);
        setSubModal("edit");
    };

    const closeSubModal = () => { setSubModal(null); setEditingSub(null); setSubError(""); };

    const handleSaveSub = async () => {
        if (!subForm.subtitleName.trim()) { setSubError("Введите название"); return; }
        if (subForm.point === "" || isNaN(Number(subForm.point))) { setSubError("Укажите корректный балл"); return; }
        setSubSaving(true); setSubError("");
        try {
            const body = {
                subtitleName: subForm.subtitleName.trim(),
                titleId: selectedTitle.titleId,
                point: Number(subForm.point),
            };
            if (subModal === "add") {
                await api.post("/api/admin/institute/question/subtitle", body, { headers: authHeader });
            } else {
                await api.put(`/api/admin/institute/question/subtitle/${editingSub.subtitleId}`, body, { headers: authHeader });
            }
            await fetchAll();
            closeSubModal();
        } catch (e) {
            setSubError(e.response?.data?.message ?? "Ошибка при сохранении");
        } finally { setSubSaving(false); }
    };

    const handleDeleteSub = async (subtitleId) => {
        setDeletingSubId(subtitleId); setGlobalError("");
        try {
            await api.delete(`/api/admin/institute/question/subtitle/${subtitleId}`, { headers: authHeader });
            await fetchAll();
        } catch (e) {
            setGlobalError(e.response?.data?.message ?? "Ошибка при удалении подзаголовка");
        } finally { setDeletingSubId(null); }
    };

    /* ── Computed ──────────────────────────────────────────────── */
    const activeSubs = selectedTitle
        ? subtitles.filter(s => s.titleId === selectedTitle.titleId)
        : [];

    /* ── Render ────────────────────────────────────────────────── */
    const modalFooter = (onClose, onSave, saving) => (
        <>
            <button type="button" className="rp-btn rp-btn--outline" onClick={onClose} disabled={saving}>Отмена</button>
            <button type="button" className="rp-btn rp-btn--primary" onClick={onSave} disabled={saving} aria-busy={saving}>
                {saving ? "Сохранение…" : "Сохранить"}
            </button>
        </>
    );

    return (
        <AdminPage title={`Вопросы ${terms.unitsGen}`} eyebrow={`Заголовки и подзаголовки для оценки ${terms.unitsGen}`}>
            <nav className="rp-crumbs" aria-label="Путь">
                <button type="button" className="rp-chip" aria-pressed={!selectedTitle} onClick={() => setSelectedTitle(null)}>Заголовки</button>
                {selectedTitle && (
                    <>
                        <span aria-hidden="true" className="rp-muted">›</span>
                        <span className="rp-chip" aria-pressed="true">{selectedTitle.titleName}</span>
                    </>
                )}
            </nav>

            {globalError && <Alert kind="error" onClose={() => setGlobalError("")}>{globalError}</Alert>}

            {loading ? (
                <Loading />
            ) : selectedTitle ? (
                <section className="rp-card">
                    <div className="rp-card__head">
                        <div>
                            <h2 className="rp-card__title">{selectedTitle.titleName}</h2>
                            <p className="rp-card__sub">{activeSubs.length} подзаголовков</p>
                        </div>
                        <div className="rp-inline-form">
                            <button type="button" className="rp-btn rp-btn--outline rp-btn--sm" onClick={() => setSelectedTitle(null)}>← Назад</button>
                            <button type="button" className="rp-btn rp-btn--primary rp-btn--sm" onClick={openAddSub}>+ Добавить</button>
                        </div>
                    </div>
                    <div className="rp-card__body">
                        {activeSubs.length === 0 ? (
                            <Empty>Подзаголовки не найдены</Empty>
                        ) : (
                            <div className="rp-list">
                                {activeSubs.map((sub) => (
                                    <div key={sub.subtitleId} className="rp-list-card">
                                        <span className="rp-badge rp-badge--brand">{sub.point} б.</span>
                                        <div className="rp-list-card__main"><div className="rp-list-card__title">{sub.subtitleName}</div></div>
                                        <div className="rp-list-card__aside">
                                            <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" onClick={() => openEditSub(sub)}>Изменить</button>
                                            <ConfirmButton label="Удалить" busy={deletingSubId === sub.subtitleId} onConfirm={() => handleDeleteSub(sub.subtitleId)} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
            ) : (
                <section className="rp-card">
                    <div className="rp-card__head">
                        <div>
                            <h2 className="rp-card__title">Заголовки</h2>
                            <p className="rp-card__sub">{titles.length} шт.</p>
                        </div>
                        <button type="button" className="rp-btn rp-btn--primary rp-btn--sm" onClick={openAddTitle}>+ Добавить</button>
                    </div>
                    <div className="rp-card__body">
                        {titles.length === 0 ? (
                            <Empty>Заголовки не найдены</Empty>
                        ) : (
                            <div className="rp-list">
                                {titles.map((t) => {
                                    const subCount = subtitles.filter((x) => x.titleId === t.titleId).length;
                                    return (
                                        <div key={t.titleId} className="rp-list-card">
                                            <button type="button" className="rp-list-card__main rp-linkish" onClick={() => setSelectedTitle(t)}>
                                                <span className="rp-list-card__title">{t.titleName}</span>
                                                <span className="rp-list-card__sub">{subCount} подзаголовков →</span>
                                            </button>
                                            <div className="rp-list-card__aside">
                                                <span className={`rp-badge ${t.isActive ? "rp-badge--active" : "rp-badge--inactive"}`}>{t.isActive ? "Активен" : "Неактивен"}</span>
                                                <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" onClick={() => openEditTitle(t)}>Изменить</button>
                                                <ConfirmButton label="Удалить" busy={deletingTitleId === t.titleId} onConfirm={() => handleDeleteTitle(t.titleId)} title="Удалит заголовок и все его подзаголовки" />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </section>
            )}

            {titleModal && (
                <Modal title={titleModal === "add" ? "Новый заголовок" : "Редактировать заголовок"} onClose={closeTitleModal} footer={modalFooter(closeTitleModal, handleSaveTitle, titleSaving)}>
                    <Field label="Название" id="title-name">
                        <input id="title-name" name="titleName" className="rp-input" type="text" placeholder="Введите название…" value={titleForm.titleName} onChange={(e) => setTitleForm((f) => ({ ...f, titleName: e.target.value }))} />
                    </Field>
                    <label className="rp-switch">
                        <input type="checkbox" checked={titleForm.isActive} onChange={() => setTitleForm((f) => ({ ...f, isActive: !f.isActive }))} />
                        <span className="rp-switch__track" />
                        {titleForm.isActive ? "Активен" : "Неактивен"}
                    </label>
                    {titleError && <Alert kind="error">{titleError}</Alert>}
                </Modal>
            )}

            {subModal && (
                <Modal title={subModal === "add" ? "Новый подзаголовок" : "Редактировать подзаголовок"} onClose={closeSubModal} footer={modalFooter(closeSubModal, handleSaveSub, subSaving)}>
                    <Field label="Название" id="sub-name">
                        <input id="sub-name" name="subtitleName" className="rp-input" type="text" placeholder="Введите название…" value={subForm.subtitleName} onChange={(e) => setSubForm((f) => ({ ...f, subtitleName: e.target.value }))} />
                    </Field>
                    <Field label="Баллы" id="sub-point">
                        <input id="sub-point" name="point" className="rp-input" type="number" min="0" placeholder="0" value={subForm.point} onChange={(e) => setSubForm((f) => ({ ...f, point: e.target.value }))} />
                    </Field>
                    {subError && <Alert kind="error">{subError}</Alert>}
                </Modal>
            )}
        </AdminPage>
    );
}
