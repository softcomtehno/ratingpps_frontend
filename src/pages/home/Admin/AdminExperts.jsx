import { useEffect, useState, useCallback } from "react";
import api from '../../../services/api';
import { AdminPage, Alert, Loading, Empty, Modal, Field, Select, ConfirmButton } from "../../../components/ui";
import useAuthToken from "../../../hooks/useAuthToken";
import TableScroll from "../../../components/TableScroll";

export default function AdminExperts() {
    const token = useAuthToken();

    const [experts, setExperts] = useState([]);
    const [loadingExperts, setLoadingExperts] = useState(true);
    const [teachers, setTeachers] = useState([]);

    // Modals
    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedTeacherId, setSelectedTeacherId] = useState("");
    const [jobTitle, setJobTitle] = useState("");
    const [addLoading, setAddLoading] = useState(false);
    const [addError, setAddError] = useState("");

    const [showAdjustmentsPanel, setShowAdjustmentsPanel] = useState(false);
    const [allAdjustments, setAllAdjustments] = useState([]);
    const [loadingAdjustments, setLoadingAdjustments] = useState(false);
    const [message, setMessage] = useState(null);

    const fetchExperts = useCallback(() => {
        setLoadingExperts(true);
        api.get("/api/admin/experts", { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => setExperts(Array.isArray(res.data) ? res.data : []))
            .catch((err) => console.error(err))
            .finally(() => setLoadingExperts(false));
    }, [token]);

    const fetchAdjustments = useCallback(() => {
        setLoadingAdjustments(true);
        api.get("/api/admin/experts/adjustments/all", { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => setAllAdjustments(Array.isArray(res.data) ? res.data : []))
            .catch((err) => console.error(err))
            .finally(() => setLoadingAdjustments(false));
    }, [token]);

    useEffect(() => {
        fetchExperts();
        // Load teachers for the selection
        api.get("/api/teacher/")
            .then((res) => setTeachers(Array.isArray(res.data) ? res.data : []))
            .catch((err) => console.error(err));
    }, [fetchExperts]);

    const handleAddExpert = async () => {
        if (!selectedTeacherId || !jobTitle) {
            setAddError("Заполните все поля");
            return;
        }
        setAddLoading(true);
        setAddError("");
        try {
            await api.post("/api/admin/experts", {
                teacherId: Number(selectedTeacherId),
                jobTitle: jobTitle
            }, { headers: { Authorization: `Bearer ${token}` } });
            fetchExperts();
            setShowAddModal(false);
            setSelectedTeacherId("");
            setJobTitle("");
        } catch (err) {
            setAddError(err.response?.data?.error || "Ошибка при добавлении");
        } finally {
            setAddLoading(false);
        }
    };

    const handleDeleteExpert = async (id) => {
        try {
            await api.delete(`/api/admin/experts/${id}`, { headers: { Authorization: `Bearer ${token}` } });
            setExperts(experts.filter(e => e.id !== id));
        } catch (err) {
            setMessage("Ошибка при удалении");
        }
    };

    const toggleAdjustmentStatus = async (id) => {
        try {
            const res = await api.post(`/api/admin/experts/adjustments/${id}/toggle`, {}, { headers: { Authorization: `Bearer ${token}` } });
            setAllAdjustments(prev => prev.map(a => a.id === id ? { ...a, isActive: res.data.isActive } : a));
        } catch (err) {
            setMessage("Ошибка при изменении статуса");
        }
    };

    const closeAdd = () => setShowAddModal(false);

    return (
        <AdminPage
            title="Эксперты"
            eyebrow="Назначение ролей и модерация бонусных баллов"
            actions={
                <>
                    <button
                        type="button"
                        className="rp-btn rp-btn--outline rp-btn--sm"
                        aria-pressed={showAdjustmentsPanel}
                        onClick={() => {
                            const next = !showAdjustmentsPanel;
                            setShowAdjustmentsPanel(next);
                            if (next) fetchAdjustments();
                        }}
                    >
                        {showAdjustmentsPanel ? "Скрыть начисления" : "Все начисления"}
                    </button>
                    <button type="button" className="rp-btn rp-btn--primary rp-btn--sm" onClick={() => setShowAddModal(true)}>+ Добавить эксперта</button>
                </>
            }
        >
            {message && <Alert kind="error" onClose={() => setMessage(null)}>{message}</Alert>}

            {loadingExperts ? (
                <Loading />
            ) : experts.length === 0 ? (
                <Empty>Эксперты пока не назначены</Empty>
            ) : (
                <section className="rp-card">
                    <div className="rp-card__body">
                        <div className="rp-list">
                            {experts.map((e) => (
                                <div key={e.id} className="rp-list-card">
                                    <div className="rp-list-card__icon">{e.fullName[0]}</div>
                                    <div className="rp-list-card__main">
                                        <div className="rp-list-card__title">{e.fullName}</div>
                                        <div className="rp-list-card__sub">{e.jobTitle}</div>
                                    </div>
                                    <div className="rp-list-card__aside">
                                        <ConfirmButton label="Удалить" onConfirm={() => handleDeleteExpert(e.id)} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {showAdjustmentsPanel && (
                loadingAdjustments ? (
                    <Loading />
                ) : (
                    <section className="rp-table-card">
                        <header className="rp-table-card__head">
                            <h2 className="rp-table-card__title">История всех начислений</h2>
                            <span className="rp-table-card__meta">{allAdjustments.length} записей</span>
                        </header>
                        {allAdjustments.length === 0 ? (
                            <div className="rp-card__body"><Empty>Истории начислений пока нет</Empty></div>
                        ) : (
                            <TableScroll pin={1}>
                                <table className="rp-table">
                                    <thead>
                                        <tr>
                                            <th>Эксперт</th>
                                            <th>Кому / куда</th>
                                            <th className="rp-num">Баллы</th>
                                            <th>Причина</th>
                                            <th>Статус</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {allAdjustments.map((a) => (
                                            <tr key={a.id}>
                                                <td data-card="title"><strong>{a.expertName}</strong></td>
                                                <td data-label="Кому / куда">{a.targetName}</td>
                                                <td className="rp-num" data-card="total">
                                                    <span className={`rp-badge ${a.points > 0 ? "rp-badge--active" : "rp-badge--danger"}`}>
                                                        {a.points > 0 ? `+${a.points}` : a.points}
                                                    </span>
                                                </td>
                                                <td data-card="wide" data-label="Причина">{a.reason}</td>
                                                <td data-card="actions">
                                                    <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" onClick={() => toggleAdjustmentStatus(a.id)}>
                                                        {a.isActive ? "Заморозить" : "Разморозить"}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </TableScroll>
                        )}
                    </section>
                )
            )}

            {showAddModal && (
                <Modal
                    title="Новый эксперт"
                    onClose={closeAdd}
                    footer={
                        <>
                            <button type="button" className="rp-btn rp-btn--outline" onClick={closeAdd}>Отмена</button>
                            <button type="button" className="rp-btn rp-btn--primary" onClick={handleAddExpert} disabled={addLoading} aria-busy={addLoading}>
                                {addLoading ? "Добавление…" : "Добавить"}
                            </button>
                        </>
                    }
                >
                    <Field label="Преподаватель" id="expert-teacher-select">
                        <Select id="expert-teacher-select" name="teacherId" value={selectedTeacherId} onChange={(e) => setSelectedTeacherId(e.target.value)}>
                            <option value="">— Выбрать —</option>
                            {teachers.map((t) => <option key={t.teacherId} value={t.teacherId}>{t.name}</option>)}
                        </Select>
                    </Field>
                    <Field label="Название роли" id="expert-job-title" hint="Например: Библиотекарь">
                        <input id="expert-job-title" name="jobTitle" className="rp-input" type="text" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Библиотекарь" />
                    </Field>
                    {addError && <Alert kind="error">{addError}</Alert>}
                </Modal>
            )}
        </AdminPage>
    );
}
