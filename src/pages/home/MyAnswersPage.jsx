import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import api from '../../services/api';
import NavBar from "../../components/NavBar";
import StageNav from "../../components/StageNav";
import YearSelector from "../../components/YearSelector";
import useAuthToken from "../../hooks/useAuthToken";
import { useYears } from "../../hooks/useYears";

// ─── Placeholder endpoints ─────────────────────────────────────────────────
// PUT   /api/teacher/answers/{answerId}       body: { answerLink }
// DELETE /api/teacher/answers/{answerId}
// ──────────────────────────────────────────────────────────────────────────

export default function MyAnswersPage() {
    const [stages, setStages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const token = useAuthToken();
    const { years, selectedYear, setSelectedYear, loading: yearsLoading } = useYears();

    useEffect(() => {
        if (yearsLoading) return;
        let mounted = true;
        setLoading(true);
        setError(null);
        const params = selectedYear ? { yearId: selectedYear.id } : {};
        api
            .get("/api/teacher/answers", { params })
            .then((res) => { if (mounted) setStages(Array.isArray(res.data) ? res.data : []); })
            .catch((e) => { if (mounted) setError(e.response?.data?.message || "Ошибка загрузки наград"); })
            .finally(() => { if (mounted) setLoading(false); });
        return () => { mounted = false; };
    }, [selectedYear, yearsLoading, token]);

    const isCurrentYearSelected = Boolean(selectedYear?.isCurrent);

    const updateAnswer = (stageId, answerId, patch) =>
        setStages((prev) =>
            prev.map((s) => s.stageId !== stageId ? s : {
                ...s,
                answers: s.answers.map((a) => a.answerId !== answerId ? a : { ...a, ...patch }),
            })
        );

    const removeAnswer = (stageId, answerId) =>
        setStages((prev) =>
            prev.map((s) => s.stageId !== stageId ? s : {
                ...s, answers: s.answers.filter((a) => a.answerId !== answerId),
            })
        );

    const handleSaveLink = async (stageId, answerId, newLink) => {
        await api.put(`/api/teacher/answers/${answerId}`, { answerLink: newLink });
        // Бэкенд снимает заморозку, когда ссылка исправлена.
        updateAnswer(stageId, answerId, { answerLink: newLink, isActive: true });
    };

    const handleDelete = async (stageId, answerId) => {
        await api.delete(`/api/teacher/answers/${answerId}`);
        removeAnswer(stageId, answerId);
    };

    const totalCount = stages.reduce((sum, s) => sum + (s.answers?.length ?? 0), 0);
    const frozenCount = stages.reduce((sum, s) => sum + (s.answers?.filter((a) => !a.isActive).length ?? 0), 0);

    return (
        <div className="rp-page rp-root">
            <NavBar />

            <main className="rp-container">
                <header className="rp-page-head">
                    <div>
                        <p className="rp-page-head__eyebrow">Личный кабинет</p>
                        <h1 className="rp-page-head__title">Мои награды</h1>
                    </div>
                </header>

                <div className="rp-stack">
                    <StageNav />

                    <YearSelector
                        years={years}
                        selectedYear={selectedYear}
                        onChange={setSelectedYear}
                        loading={yearsLoading}
                    />

                    {!isCurrentYearSelected && (
                        <div className="rp-alert rp-alert--info" role="status">
                            <div className="rp-alert__body">
                                <span className="rp-alert__text">Просмотр архивного года: редактирование и удаление отключены.</span>
                            </div>
                        </div>
                    )}

                    {!loading && !error && totalCount > 0 && (
                        <div className="rp-stats">
                            <div className="rp-stat">
                                <div className="rp-stat__label">Всего</div>
                                <div className="rp-stat__value">{totalCount}</div>
                            </div>
                            <div className="rp-stat">
                                <div className="rp-stat__label">Активных</div>
                                <div className="rp-stat__value">{totalCount - frozenCount}</div>
                            </div>
                            <div className="rp-stat">
                                <div className="rp-stat__label">Заморожено</div>
                                <div className="rp-stat__value">{frozenCount}</div>
                            </div>
                        </div>
                    )}

                    {loading && (
                        <div className="rp-card">
                            <div className="rp-loading" role="status">
                                <span className="rp-spinner" aria-hidden="true" />
                                Загрузка наград…
                            </div>
                        </div>
                    )}

                    {error && !loading && (
                        <div className="rp-alert rp-alert--error" role="alert">
                            <div className="rp-alert__body"><span className="rp-alert__text">{error}</span></div>
                        </div>
                    )}

                    {!loading && !error && stages.length === 0 && (
                        <div className="rp-empty">Наград пока нет</div>
                    )}

                    {!loading && !error && stages.map((stage) => (
                        <section key={stage.stageId} className="rp-card">
                            <div className="rp-card__head">
                                <h2 className="rp-card__title">{stage.stageName}</h2>
                                <span className="rp-badge rp-badge--brand">{stage.answers?.length ?? 0}</span>
                            </div>
                            <div className="rp-card__body">
                                {(!stage.answers || stage.answers.length === 0) ? (
                                    <div className="rp-empty">Нет наград в этом этапе</div>
                                ) : (
                                    <div className="rp-list">
                                        {stage.answers.map((award, idx) => (
                                            <AwardRow
                                                key={award.answerId}
                                                award={award}
                                                index={idx + 1}
                                                frozen={!award.isActive}
                                                readOnly={!isCurrentYearSelected}
                                                onSaveLink={(l) => handleSaveLink(stage.stageId, award.answerId, l)}
                                                onDelete={() => handleDelete(stage.stageId, award.answerId)}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </section>
                    ))}
                </div>
            </main>
        </div>
    );
}

// ── AwardRow — двухуровневая структура ─────────────────────────────────────
function AwardRow({ award, index, frozen, readOnly, onSaveLink, onDelete }) {
    const [editing, setEditing] = useState(false);
    const [linkValue, setLinkValue] = useState(award.answerLink || "");
    const [busy, setBusy] = useState(false);
    const [rowError, setRowError] = useState(null);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const handleSave = async () => {
        setBusy(true); setRowError(null);
        try { await onSaveLink(linkValue); setEditing(false); }
        catch { setRowError("Не удалось сохранить ссылку"); }
        finally { setBusy(false); }
    };

    const handleDelete = async () => {
        if (!confirmDelete) { setConfirmDelete(true); return; }
        setBusy(true);
        try { await onDelete(); }
        catch { setRowError("Не удалось удалить"); setBusy(false); setConfirmDelete(false); }
    };

    return (
        <div className={`rp-list-card rp-award${frozen ? " is-frozen" : ""}`}>
            <div className="rp-award__top">
                <div className="rp-list-card__icon">{index}</div>
                <div className="rp-list-card__main">
                    <div className="rp-list-card__title">{award.answerName}</div>
                </div>
                <div className="rp-list-card__aside">
                    <span className={`rp-badge ${frozen ? "rp-badge--warning" : "rp-badge--active"}`}>
                        {frozen ? "Заморожена" : "Активна"}
                    </span>
                    <button
                        type="button"
                        className={`rp-btn rp-btn--sm ${confirmDelete ? "rp-btn--danger" : "rp-btn--danger-soft"}`}
                        onClick={handleDelete}
                        disabled={busy || readOnly}
                        aria-label={confirmDelete ? "Подтвердить удаление" : "Удалить награду"}
                        onBlur={() => setConfirmDelete(false)}
                    >
                        {confirmDelete ? "Подтвердить" : "Удалить"}
                    </button>
                </div>
            </div>

            <div className="rp-award__bottom">
                {editing ? (
                    <>
                        <input
                            className="rp-input rp-input--sm rp-award__input"
                            value={linkValue}
                            onChange={(e) => setLinkValue(e.target.value)}
                            placeholder="https://..."
                            aria-label="Ссылка на документ"
                            autoFocus
                        />
                        <button type="button" className="rp-btn rp-btn--sm rp-btn--primary" onClick={handleSave} disabled={busy} aria-busy={busy}>
                            {busy ? "Сохранение…" : "Сохранить"}
                        </button>
                        <button
                            type="button"
                            className="rp-btn rp-btn--sm rp-btn--outline"
                            onClick={() => { setEditing(false); setLinkValue(award.answerLink || ""); }}
                            disabled={busy}
                        >
                            Отмена
                        </button>
                    </>
                ) : (
                    <>
                        {award.answerLink
                            ? <a href={award.answerLink} target="_blank" rel="noopener noreferrer" className="rp-award__link">Открыть документ ↗</a>
                            : <span className="rp-muted">Нет ссылки</span>
                        }
                        <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" onClick={() => { setEditing(true); setRowError(null); }} disabled={readOnly}>
                            Изменить ссылку
                        </button>
                        {frozen && (
                            <span className="rp-award__note">Заморожена администратором — исправьте ссылку</span>
                        )}
                    </>
                )}
                {rowError && <span className="rp-award__error" role="alert">{rowError}</span>}
            </div>
        </div>
    );
}

AwardRow.propTypes = {
    award: PropTypes.shape({
        answerName: PropTypes.string,
        answerLink: PropTypes.string,
    }).isRequired,
    index: PropTypes.number.isRequired,
    frozen: PropTypes.bool,
    readOnly: PropTypes.bool,
    onSaveLink: PropTypes.func.isRequired,
    onDelete: PropTypes.func.isRequired,
};
