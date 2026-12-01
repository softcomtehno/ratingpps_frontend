import { useEffect, useState, useCallback } from "react";
import api from '../../../services/api';
import { AdminPage, Alert, Loading, Empty, Modal, Field, Select, ConfirmButton } from "../../../components/ui";

const EMPTY_TITLE = { titleName: "", stageId: "" };
const EMPTY_SUB = { subtitleName: "", point: "" };

export default function AdminTeacherQuestions() {
    /* ── state ─────────────────────────────────────────────────── */
    const [stages, setStages] = useState([]);
    const [titles, setTitles] = useState([]);
    const [subtitles, setSubtitles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedStageId, setSelectedStageId] = useState(null);
    const [selectedTitle, setSelectedTitle] = useState(null);

    /* title modal */
    const [titleModal, setTitleModal] = useState(null);
    const [editingTitle, setEditingTitle] = useState(null);
    const [titleForm, setTitleForm] = useState(EMPTY_TITLE);
    const [titleSaving, setTitleSaving] = useState(false);
    const [titleError, setTitleError] = useState("");

    /* subtitle modal */
    const [subModal, setSubModal] = useState(null);
    const [editingSub, setEditingSub] = useState(null);
    const [subForm, setSubForm] = useState(EMPTY_SUB);
    const [subSaving, setSubSaving] = useState(false);
    const [subError, setSubError] = useState("");

    const [deletingTitleId, setDeletingTitleId] = useState(null);
    const [deletingSubId, setDeletingSubId] = useState(null);
    const [deletingStageId, setDeletingStageId] = useState(null);
    const [globalError, setGlobalError] = useState("");

    /* stage modal */
    const EMPTY_STAGE = { name: "", isPermanent: false, active: true };
    const [stageModal, setStageModal] = useState(null); // null | "add" | "edit"
    const [editingStage, setEditingStage] = useState(null);
    const [stageForm, setStageForm] = useState(EMPTY_STAGE);
    const [stageSaving, setStageSaving] = useState(false);
    const [stageError, setStageError] = useState("");

    /* ── fetch ─────────────────────────────────────────────────── */
    const fetchAll = useCallback(async () => {
        setLoading(true);
        try {
            const [stRes, tRes, sRes] = await Promise.all([
                api.get("/api/admin/teacher/questions/stages"),
                api.get("/api/admin/teacher/questions/titles"),
                api.get("/api/admin/teacher/questions/subtitles"),
            ]);
            setStages(Array.isArray(stRes.data) ? stRes.data : []);
            const ts = Array.isArray(tRes.data) ? tRes.data : [];
            const ss = Array.isArray(sRes.data) ? sRes.data : [];
            setTitles(ts);
            setSubtitles(ss);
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

    /* ── Filtered titles by stage ───────────────────────────────── */
    const filteredTitles = selectedStageId
        ? titles.filter(t => t.stageId === selectedStageId)
        : titles;

    const activeSubs = selectedTitle
        ? subtitles.filter(s => s.titleId === selectedTitle.titleId)
        : [];

    /* ── Stage CRUD ─────────────────────────────────────────────── */
    const openAddStage = () => {
        setStageForm({ name: "", isPermanent: false, active: true });
        setStageError("");
        setEditingStage(null);
        setStageModal("add");
    };

    const openEditStage = (s) => {
        setStageForm({ name: s.name, isPermanent: s.isPermanent ?? false, active: s.active ?? true });
        setStageError("");
        setEditingStage(s);
        setStageModal("edit");
    };

    const closeStageModal = () => { setStageModal(null); setEditingStage(null); setStageError(""); };

    const handleSaveStage = async () => {
        if (!stageForm.name.trim()) { setStageError("Введите название этапа"); return; }
        setStageSaving(true); setStageError("");
        try {
            const body = {
                name: stageForm.name.trim(),
                isPermanent: stageForm.isPermanent,
                active: stageForm.active,
            };
            if (stageModal === "add") {
                await api.post("/api/admin/teacher/questions/stages", body);
            } else {
                await api.put(`/api/admin/teacher/questions/stages/${editingStage.id}`, body);
            }
            await fetchAll();
            closeStageModal();
        } catch (e) {
            setStageError(e.response?.data?.error ?? "Ошибка при сохранении");
        } finally { setStageSaving(false); }
    };

    const handleDeleteStage = async (stageId) => {
        setDeletingStageId(stageId); setGlobalError("");
        try {
            await api.delete(`/api/admin/teacher/questions/stages/${stageId}`);
            if (selectedStageId === stageId) setSelectedStageId(null);
            await fetchAll();
        } catch (e) {
            setGlobalError(e.response?.data?.error ?? "Ошибка при удалении этапа");
        } finally { setDeletingStageId(null); }
    };

    /* ── Title CRUD ────────────────────────────────────────────── */
    const openAddTitle = () => {
        setTitleForm({ ...EMPTY_TITLE, stageId: selectedStageId ?? "" });
        setTitleError("");
        setEditingTitle(null);
        setTitleModal("add");
    };

    const openEditTitle = (t) => {
        setTitleForm({ titleName: t.titleName, stageId: t.stageId });
        setTitleError("");
        setEditingTitle(t);
        setTitleModal("edit");
    };

    const closeTitleModal = () => { setTitleModal(null); setEditingTitle(null); setTitleError(""); };

    const handleSaveTitle = async () => {
        if (!titleForm.titleName.trim()) { setTitleError("Введите название"); return; }
        if (!titleForm.stageId) { setTitleError("Выберите этап"); return; }
        setTitleSaving(true); setTitleError("");
        try {
            const body = { titleName: titleForm.titleName.trim(), stageId: Number(titleForm.stageId) };
            if (titleModal === "add") {
                await api.post("/api/admin/teacher/questions/titles", body);
            } else {
                await api.put(`/api/admin/teacher/questions/titles/${editingTitle.titleId}`, body);
            }
            await fetchAll();
            closeTitleModal();
        } catch (e) {
            setTitleError(e.response?.data?.error ?? "Ошибка при сохранении");
        } finally { setTitleSaving(false); }
    };

    const handleDeleteTitle = async (titleId) => {
        setDeletingTitleId(titleId); setGlobalError("");
        try {
            await api.delete(`/api/admin/teacher/questions/titles/${titleId}`);
            if (selectedTitle?.titleId === titleId) setSelectedTitle(null);
            await fetchAll();
        } catch (e) {
            setGlobalError(e.response?.data?.error ?? "Ошибка при удалении");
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
                await api.post("/api/admin/teacher/questions/subtitles", body);
            } else {
                await api.put(`/api/admin/teacher/questions/subtitles/${editingSub.subtitleId}`, body);
            }
            await fetchAll();
            closeSubModal();
        } catch (e) {
            setSubError(e.response?.data?.error ?? "Ошибка при сохранении");
        } finally { setSubSaving(false); }
    };

    const handleDeleteSub = async (subtitleId) => {
        setDeletingSubId(subtitleId); setGlobalError("");
        try {
            await api.delete(`/api/admin/teacher/questions/subtitles/${subtitleId}`);
            await fetchAll();
        } catch (e) {
            setGlobalError(e.response?.data?.error ?? "Ошибка при удалении");
        } finally { setDeletingSubId(null); }
    };

    /* ── Render ────────────────────────────────────────────────── */
    const currentStage = stages.find((st) => st.id === selectedStageId);

    const modalFooter = (onClose, onSave, saving) => (
        <>
            <button type="button" className="rp-btn rp-btn--outline" onClick={onClose} disabled={saving}>Отмена</button>
            <button type="button" className="rp-btn rp-btn--primary" onClick={onSave} disabled={saving} aria-busy={saving}>
                {saving ? "Сохранение…" : "Сохранить"}
            </button>
        </>
    );

    const crumbs = (
        <nav className="rp-crumbs" aria-label="Путь">
            <button type="button" className="rp-chip" aria-pressed={!selectedTitle && !selectedStageId} onClick={() => { setSelectedTitle(null); setSelectedStageId(null); }}>Этапы</button>
            {selectedStageId && (
                <>
                    <span aria-hidden="true" className="rp-muted">›</span>
                    <button type="button" className="rp-chip" aria-pressed={!selectedTitle} onClick={() => setSelectedTitle(null)}>{currentStage?.name}</button>
                </>
            )}
            {selectedTitle && (
                <>
                    <span aria-hidden="true" className="rp-muted">›</span>
                    <span className="rp-chip" aria-pressed="true">{selectedTitle.titleName}</span>
                </>
            )}
        </nav>
    );

    return (
        <AdminPage title="Вопросы преподавателей" eyebrow="Этапы, заголовки и подзаголовки для оценки преподавателей">
            {crumbs}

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
                                        <div className="rp-list-card__main">
                                            <div className="rp-list-card__title">{sub.subtitleName}</div>
                                        </div>
                                        <div className="rp-list-card__aside">
                                            {sub.isPermanent && <span className="rp-badge rp-badge--warning">Постоянный</span>}
                                            <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" onClick={() => openEditSub(sub)}>Изменить</button>
                                            <ConfirmButton label="Удалить" busy={deletingSubId === sub.subtitleId} onConfirm={() => handleDeleteSub(sub.subtitleId)} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
            ) : selectedStageId ? (
                <section className="rp-card">
                    <div className="rp-card__head">
                        <div>
                            <h2 className="rp-card__title">{currentStage?.name}</h2>
                            <p className="rp-card__sub">{filteredTitles.length} заголовков</p>
                        </div>
                        <button type="button" className="rp-btn rp-btn--primary rp-btn--sm" onClick={openAddTitle}>+ Добавить</button>
                    </div>
                    <div className="rp-card__body">
                        {filteredTitles.length === 0 ? (
                            <Empty>Заголовки не найдены</Empty>
                        ) : (
                            <div className="rp-list">
                                {filteredTitles.map((t) => {
                                    const subCount = subtitles.filter((x) => x.titleId === t.titleId).length;
                                    return (
                                        <div key={t.titleId} className="rp-list-card">
                                            <button type="button" className="rp-list-card__main rp-linkish" onClick={() => setSelectedTitle(t)}>
                                                <span className="rp-list-card__title">{t.titleName}</span>
                                                <span className="rp-list-card__sub">{subCount} подзаголовков →</span>
                                            </button>
                                            <div className="rp-list-card__aside">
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
            ) : (
                <section className="rp-card">
                    <div className="rp-card__head">
                        <div>
                            <h2 className="rp-card__title">Этапы оценки</h2>
                            <p className="rp-card__sub">{stages.length} этапов</p>
                        </div>
                        <button type="button" className="rp-btn rp-btn--primary rp-btn--sm" onClick={openAddStage}>+ Добавить этап</button>
                    </div>
                    <div className="rp-card__body">
                        {stages.length === 0 ? (
                            <Empty>Этапов пока нет</Empty>
                        ) : (
                            <div className="rp-list">
                                {stages.map((stage) => {
                                    const stageTitles = titles.filter((t) => t.stageId === stage.id);
                                    return (
                                        <div key={stage.id} className="rp-list-card">
                                            <button type="button" className="rp-list-card__main rp-linkish" onClick={() => setSelectedStageId(stage.id)}>
                                                <span className="rp-list-card__title">{stage.name}</span>
                                                <span className="rp-list-card__sub">{stageTitles.length} заголовков →</span>
                                            </button>
                                            <div className="rp-list-card__aside">
                                                <span className={`rp-badge ${stage.isPermanent ? "rp-badge--inactive" : "rp-badge--active"}`}>
                                                    {stage.isPermanent ? "Постоянный" : "Ежегодный"}
                                                </span>
                                                <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" onClick={() => openEditStage(stage)}>Изменить</button>
                                                <ConfirmButton label="Удалить" busy={deletingStageId === stage.id} onConfirm={() => handleDeleteStage(stage.id)} title="Удалит этап со всеми заголовками и подзаголовками" />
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
                    <Field label="Название" id="title-name-t">
                        <input id="title-name-t" className="rp-input" type="text" placeholder="Введите название…" value={titleForm.titleName} onChange={(e) => setTitleForm((f) => ({ ...f, titleName: e.target.value }))} />
                    </Field>
                    <Field label="Этап" id="title-stage-t">
                        <Select id="title-stage-t" value={titleForm.stageId} onChange={(e) => setTitleForm((f) => ({ ...f, stageId: e.target.value }))}>
                            <option value="">— выберите этап —</option>
                            {stages.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}
                        </Select>
                    </Field>
                    {titleError && <Alert kind="error">{titleError}</Alert>}
                </Modal>
            )}

            {subModal && (
                <Modal title={subModal === "add" ? "Новый подзаголовок" : "Редактировать подзаголовок"} onClose={closeSubModal} footer={modalFooter(closeSubModal, handleSaveSub, subSaving)}>
                    <Field label="Название" id="sub-name-t">
                        <input id="sub-name-t" className="rp-input" type="text" placeholder="Введите название…" value={subForm.subtitleName} onChange={(e) => setSubForm((f) => ({ ...f, subtitleName: e.target.value }))} />
                    </Field>
                    <Field label="Баллы" id="sub-point-t">
                        <input id="sub-point-t" className="rp-input" type="number" min="0" placeholder="0" value={subForm.point} onChange={(e) => setSubForm((f) => ({ ...f, point: e.target.value }))} />
                    </Field>
                    {subError && <Alert kind="error">{subError}</Alert>}
                </Modal>
            )}

            {stageModal && (
                <Modal title={stageModal === "add" ? "Новый этап" : "Редактировать этап"} onClose={closeStageModal} footer={modalFooter(closeStageModal, handleSaveStage, stageSaving)}>
                    <Field label="Название" id="stage-name">
                        <input id="stage-name" className="rp-input" type="text" placeholder="Например: Личные достижения" value={stageForm.name} onChange={(e) => setStageForm((f) => ({ ...f, name: e.target.value }))} />
                    </Field>
                    <label className="rp-switch">
                        <input type="checkbox" checked={stageForm.isPermanent} onChange={() => setStageForm((f) => ({ ...f, isPermanent: !f.isPermanent }))} />
                        <span className="rp-switch__track" />
                        {stageForm.isPermanent ? "Постоянный (не зависит от года)" : "Ежегодный"}
                    </label>
                    <label className="rp-switch">
                        <input type="checkbox" checked={stageForm.active} onChange={() => setStageForm((f) => ({ ...f, active: !f.active }))} />
                        <span className="rp-switch__track" />
                        {stageForm.active ? "Активен" : "Неактивен"}
                    </label>
                    {stageError && <Alert kind="error">{stageError}</Alert>}
                </Modal>
            )}
        </AdminPage>
    );
}
