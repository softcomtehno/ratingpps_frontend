import { useEffect, useState } from "react";
import api from '../../services/api';
import { Page, Loading, Alert, Empty, ConfirmButton } from "../../components/ui";
import DirectorStageNav from "../../components/DirectorStageNav";
import YearSelector from "../../components/YearSelector";
import useAuthToken from "../../hooks/useAuthToken";
import { useYears } from "../../hooks/useYears";
import useUnitTerms from "../../hooks/useUnitTerms";

export default function DirectorInstituteAwardsPage() {
    const terms = useUnitTerms();
    const token = useAuthToken();
    const headers = { Authorization: `Bearer ${token}` };
    const { years, selectedYear, setSelectedYear, loading: yearsLoading } = useYears();

    const [awards, setAwards] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // per-award state: { [id]: { editing, editValue, busy, msg, msgType } }
    const [rowState, setRowState] = useState({});

    const fetchAwards = () => {
        setLoading(true);
        const params = selectedYear ? { yearId: selectedYear.id } : {};
        api.get("/api/director/institute/awards", { headers, params })
            .then((res) => setAwards(Array.isArray(res.data) ? res.data : []))
            .catch((e) => setError(e.response?.data?.message || "Ошибка загрузки"))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        if (yearsLoading) return;
        setError(null);
        fetchAwards();
    }, [selectedYear, yearsLoading]); // eslint-disable-line

    const isCurrentYearSelected = Boolean(selectedYear?.isCurrent);

    const setRow = (id, patch) =>
        setRowState(prev => ({ ...prev, [id]: { ...(prev[id] || {}), ...patch } }));

    /* ── edit link ── */
    const startEdit = (award) => {
        setRow(award.answerId ?? award.id, { editing: true, editValue: award.answerLink || "", msg: null });
    };
    const cancelEdit = (id) => setRow(id, { editing: false, msg: null });

    const saveEdit = async (id) => {
        const val = (rowState[id]?.editValue || "").trim();
        if (!val) return;
        setRow(id, { busy: true, msg: null });
        try {
            await api.patch(`/api/director/institute/awards/${id}`, { answerLink: val }, { headers });
            setAwards(prev => prev.map(a => (a.answerId ?? a.id) === id ? { ...a, answerLink: val } : a));
            setRow(id, { busy: false, editing: false, msg: "✓ Ссылка обновлена", msgType: "ok" });
            setTimeout(() => setRow(id, { msg: null }), 2500);
        } catch (e) {
            setRow(id, { busy: false, msg: "✗ " + (e.response?.data?.error || "Ошибка"), msgType: "err" });
        }
    };

    /* ── delete ── */
    const handleDelete = async (id) => {
        setRow(id, { busy: true });
        try {
            await api.delete(`/api/director/institute/awards/${id}`, { headers });
            setAwards(prev => prev.filter(a => (a.answerId ?? a.id) !== id));
        } catch (e) {
            setRow(id, { busy: false, msg: "✗ " + (e.response?.data?.error || "Ошибка удаления"), msgType: "err" });
        }
    };

    /* ── freeze / unfreeze ── */
    const handleFreeze = async (id, makeActive) => {
        setRow(id, { busy: true, msg: null });
        try {
            await api.patch(`/api/director/institute/awards/${id}/freeze`, { active: makeActive }, { headers });
            setAwards(prev => prev.map(a => (a.answerId ?? a.id) === id ? { ...a, isActive: makeActive } : a));
            setRow(id, { busy: false, msg: makeActive ? "✓ Разморожено" : "❄ Заморожено", msgType: "ok" });
            setTimeout(() => setRow(id, { msg: null }), 2500);
        } catch (e) {
            setRow(id, { busy: false, msg: "✗ Ошибка", msgType: "err" });
        }
    };

    // Group by titleName
    const titleGroups = awards.reduce((acc, q) => {
        const t = q.titleName || "Без заголовка";
        if (!acc[t]) acc[t] = [];
        acc[t].push(q);
        return acc;
    }, {});

    return (
        <Page eyebrow={terms.headCabinet} title={`Награды ${terms.unitGen}`}>
            <DirectorStageNav />

            <YearSelector years={years} selectedYear={selectedYear} onChange={setSelectedYear} loading={yearsLoading} />

            {!isCurrentYearSelected && (
                <Alert kind="info">Просмотр архивного года: редактирование и удаление отключены.</Alert>
            )}

            <p className="rp-muted-text">
                Здесь отображаются ваши загруженные документы. Их можно редактировать, удалять и замораживать.
            </p>

            {loading && <Loading />}
            {error && !loading && <Alert kind="error">{error}</Alert>}

            {!loading && !error && awards.length === 0 && (
                <Empty>Пока нет подтверждённых наград. Загрузите ссылки в разделе «Вопросы {terms.unitGen}».</Empty>
            )}

            {!loading && !error && Object.entries(titleGroups).map(([titleName, items]) => (
                <section className="rp-card" key={titleName}>
                    <div className="rp-card__head">
                        <h2 className="rp-card__title">{titleName}</h2>
                        <span className="rp-badge rp-badge--brand">{items.length}</span>
                    </div>
                    <div className="rp-card__body">
                        <div className="rp-list">
                            {items.map((q) => {
                                const id = q.answerId ?? q.id;
                                const rs = rowState[id] || {};
                                const frozen = q.isActive === false;
                                return (
                                    <div key={id} className={`rp-list-card rp-award${frozen ? " is-frozen" : ""}`}>
                                        <div className="rp-award__top">
                                            <div className="rp-list-card__main">
                                                <div className="rp-list-card__title">{q.subtitleName}</div>
                                                <div className="rp-list-card__sub">
                                                    {q.point != null && <span>{q.point} б. · </span>}
                                                    {q.answerLink && <a className="rp-award__link" href={q.answerLink} target="_blank" rel="noopener noreferrer">Открыть документ ↗</a>}
                                                </div>
                                            </div>
                                            <div className="rp-list-card__aside">
                                                {frozen && <span className="rp-badge rp-badge--warning">Заморожена</span>}
                                                <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" onClick={() => startEdit(q)} disabled={rs.busy || !isCurrentYearSelected}>Изменить</button>
                                                <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" onClick={() => handleFreeze(id, frozen)} disabled={rs.busy || !isCurrentYearSelected}>
                                                    {frozen ? "Разморозить" : "Заморозить"}
                                                </button>
                                                <ConfirmButton label="Удалить" busy={!!rs.busy} disabled={!isCurrentYearSelected} onConfirm={() => handleDelete(id)} />
                                            </div>
                                        </div>

                                        {rs.editing && (
                                            <div className="rp-inline-form">
                                                <input
                                                    className="rp-input rp-input--sm"
                                                    type="text"
                                                    value={rs.editValue || ""}
                                                    onChange={(e) => setRow(id, { editValue: e.target.value })}
                                                    placeholder="Новая ссылка…"
                                                    aria-label="Новая ссылка"
                                                    disabled={rs.busy}
                                                />
                                                <button type="button" className="rp-btn rp-btn--sm rp-btn--primary" onClick={() => saveEdit(id)} disabled={rs.busy} aria-busy={!!rs.busy}>
                                                    {rs.busy ? "Сохранение…" : "Сохранить"}
                                                </button>
                                                <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" onClick={() => cancelEdit(id)} disabled={rs.busy}>Отмена</button>
                                            </div>
                                        )}

                                        {rs.msg && (
                                            <span className={`rp-hint ${rs.msgType === "ok" ? "rp-hint--ok" : "rp-hint--err"}`} role="status">{rs.msg}</span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            ))}
        </Page>
    );
}
