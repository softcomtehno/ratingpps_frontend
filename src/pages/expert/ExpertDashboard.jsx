import { useCallback, useEffect, useState } from "react";
import api from '../../services/api';
import { Page, Alert, Empty, Field } from "../../components/ui";
import useUnitTerms from "../../hooks/useUnitTerms";
import TableScroll from "../../components/TableScroll";

export default function ExpertDashboard() {
    const terms = useUnitTerms();
    const [expertInfo, setExpertInfo] = useState(null);
    const [history, setHistory] = useState([]);

    const [targets, setTargets] = useState({ teachers: [], institutes: [] });
    const [search, setSearch] = useState("");
    const [targetType, setTargetType] = useState("teacher");
    const [targetId, setTargetId] = useState("");
    const [points, setPoints] = useState(0);
    const [reason, setReason] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState(null);

    const fetchDashboard = useCallback(() => {
        api.get("/api/expert/dashboard")
            .then(res => {
                setExpertInfo(res.data.expertInfo);
                setHistory(res.data.history);
            })
            .catch(err => console.error(err));
    }, []);

    useEffect(() => {
        fetchDashboard();
        api.get("/api/expert/targets")
            .then(res => setTargets(res.data))
            .catch(err => console.error(err));
    }, [fetchDashboard]);

    const handleAddAdjustment = async (e) => {
        e.preventDefault();
        if (!targetId || !points || !reason) {
            setFormError("Заполните все поля");
            return;
        }
        setFormError(null);
        setSubmitting(true);
        try {
            await api.post("/api/expert/adjustment", {
                targetType,
                targetId: Number(targetId),
                points: Number(points),
                reason
            });
            
            setTargetId("");
            setPoints(0);
            setReason("");
            fetchDashboard();
        } catch (err) {
            setFormError(err.response?.data?.error || "Ошибка при сохранении");
        } finally {
            setSubmitting(false);
        }
    };

    const filteredTargets = (targetType === "teacher" ? targets.teachers : targets.institutes)
        .filter(t => t.name.toLowerCase().includes(search.toLowerCase()))
        .slice(0, 10);

    const pickType = (type) => { setTargetType(type); setTargetId(""); setSearch(""); };

    return (
        <Page
            eyebrow="Управление бонусными баллами и коэффициентами"
            title="Панель эксперта"
            actions={<span className="rp-badge rp-badge--brand">{expertInfo?.jobTitle || "Эксперт"}</span>}
        >
            <div className="rp-expert-grid">
                <section className="rp-card">
                    <div className="rp-card__head"><h2 className="rp-card__title">Внести запись</h2></div>
                    <form onSubmit={handleAddAdjustment}>
                        <div className="rp-card__body rp-stack">
                            <Field label="Объект начисления">
                                <div className="rp-btn-group">
                                    <button type="button" className="rp-btn rp-btn--outline" aria-pressed={targetType === "teacher"} onClick={() => pickType("teacher")}>Преподаватель</button>
                                    <button type="button" className="rp-btn rp-btn--outline" aria-pressed={targetType === "institute"} onClick={() => pickType("institute")}>{terms.Unit}</button>
                                </div>
                            </Field>

                            <Field label="Поиск по базе" id="exp-search">
                                {targetId ? (
                                    <div className="rp-badge rp-badge--brand rp-expert-chip">
                                        <span>{search}</span>
                                        <button type="button" className="rp-icon-btn" aria-label="Сбросить выбор" onClick={() => { setTargetId(""); setSearch(""); }}>✕</button>
                                    </div>
                                ) : (
                                    <div className="rp-expert-search">
                                        <input
                                            id="exp-search"
                                            className="rp-input"
                                            type="search"
                                            placeholder={`Имя ${targetType === "teacher" ? "преподавателя" : terms.unitGen}…`}
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            autoComplete="off"
                                        />
                                        {search && (
                                            <ul className="rp-expert-results" role="listbox">
                                                {filteredTargets.length > 0 ? filteredTargets.map((t) => (
                                                    <li key={t.id} role="presentation">
                                                        <button type="button" role="option" aria-selected="false" className="rp-nav__org-option" onClick={() => { setTargetId(t.id); setSearch(t.name); }}>
                                                            {t.name}
                                                        </button>
                                                    </li>
                                                )) : <li className="rp-muted-text rp-expert-none">Ничего не найдено</li>}
                                            </ul>
                                        )}
                                    </div>
                                )}
                            </Field>

                            <Field label="Баллы (+ или −)" id="exp-points">
                                <div className="rp-control rp-control--suffix">
                                    <input id="exp-points" className="rp-input" type="number" value={points} onChange={(e) => setPoints(e.target.value)} />
                                    <span className="rp-control__suffix">б.</span>
                                </div>
                            </Field>

                            <Field label="Обоснование решения" id="exp-reason">
                                <textarea id="exp-reason" className="rp-input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Укажите причину или ссылку на приказ…" />
                            </Field>

                            {formError && <Alert kind="error">{formError}</Alert>}
                        </div>
                        <div className="rp-card__foot">
                            <button type="submit" className="rp-btn rp-btn--primary rp-btn--block" disabled={submitting} aria-busy={submitting}>
                                {submitting ? "Сохранение…" : "Применить изменения"}
                            </button>
                        </div>
                    </form>
                </section>

                <section className="rp-table-card">
                    <header className="rp-table-card__head">
                        <h2 className="rp-table-card__title">История начислений</h2>
                        <span className="rp-table-card__meta">{history.length} записей</span>
                    </header>
                    {history.length === 0 ? (
                        <div className="rp-card__body"><Empty>Вы ещё не вносили правок</Empty></div>
                    ) : (
                        <TableScroll pin={1}>
                            <table className="rp-table">
                                <thead>
                                    <tr>
                                        <th>Объект</th>
                                        <th className="rp-num">Баллы</th>
                                        <th>Причина</th>
                                        <th>Дата</th>
                                        <th>Статус</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {history.map((row) => (
                                        <tr key={row.id}>
                                            <td data-card="title"><strong>{row.targetName}</strong></td>
                                            <td className="rp-num" data-card="total">
                                                <span className={`rp-badge ${row.points > 0 ? "rp-badge--active" : "rp-badge--danger"}`}>
                                                    {row.points > 0 ? `+${row.points}` : row.points}
                                                </span>
                                            </td>
                                            <td data-card="wide" data-label="Причина">{row.reason}</td>
                                            <td className="rp-muted-text" data-label="Дата">{row.createdAt.split(" ")[0]}</td>
                                            <td data-label="Статус">
                                                <span className={`rp-badge ${row.isActive ? "rp-badge--active" : "rp-badge--inactive"}`}>
                                                    {row.isActive ? "Активен" : "Заморожен"}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </TableScroll>
                    )}
                </section>
            </div>
        </Page>
    );
}
