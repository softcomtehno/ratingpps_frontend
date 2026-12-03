import { useEffect, useState, useCallback } from "react";
import api from '../../services/api';
import { Page, Loading, Alert, Empty, Accordion } from "../../components/ui";
import DirectorStageNav from "../../components/DirectorStageNav";
import useUnitTerms from "../../hooks/useUnitTerms";

export default function DirectorAnswersPage() {
    const terms = useUnitTerms();
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // { [subtitleId]: string } — local input values (one per subtitle, cleared after save)
    const [links, setLinks] = useState({});
    // { [subtitleId]: 'saving' | 'success' | 'error' | null }
    const [status, setStatus] = useState({});

    // accordion open state by titleName
    const [openTitles, setOpenTitles] = useState({});

    useEffect(() => {
        let mounted = true;
        api.get("/api/director/institute/answers")
            .then((res) => {
                if (!mounted) return;
                const data = Array.isArray(res.data) ? res.data : [];
                // De-duplicate: we only need one row per subtitle for the questions list
                const seen = new Set();
                const unique = [];
                data.forEach(q => {
                    if (!seen.has(q.subtitleName)) {
                        seen.add(q.subtitleName);
                        unique.push(q);
                    }
                });
                setQuestions(unique);
                // open all titles
                const ot = {};
                [...new Set(unique.map(q => q.titleName))].forEach(t => { ot[t] = true; });
                setOpenTitles(ot);
            })
            .catch((e) => { if (mounted) setError(e.response?.data?.message || "Ошибка загрузки"); })
            .finally(() => { if (mounted) setLoading(false); });
        return () => { mounted = false; };
    }, []);

    const toggleTitle = useCallback((name) => {
        setOpenTitles(prev => ({ ...prev, [name]: !prev[name] }));
    }, []);

    const handleSave = async (q) => {
        const sid = q.answerId ?? q.id;
        const link = (links[sid] || "").trim();
        if (!link) return;

        setStatus(prev => ({ ...prev, [sid]: 'saving' }));
        try {
            // POST creates a new InstituteAnswer record with subtitleId and link
            await api.post("/api/director/institute/answers", {
                subtitleId: q.subtitleId,
                answerLink: link
            });

            setStatus(prev => ({ ...prev, [sid]: 'success' }));
            setLinks(prev => ({ ...prev, [sid]: "" })); // clear input for next entry
            setTimeout(() => setStatus(prev => ({ ...prev, [sid]: null })), 2500);
        } catch (e) {
            setStatus(prev => ({ ...prev, [sid]: 'error' }));
            setTimeout(() => setStatus(prev => ({ ...prev, [sid]: null })), 3000);
        }
    };

    // Group by titleName
    const titleGroups = questions.reduce((acc, q) => {
        const t = q.titleName || "Без заголовка";
        if (!acc[t]) acc[t] = [];
        acc[t].push(q);
        return acc;
    }, {});

    return (
        <Page eyebrow={terms.headCabinet} title={`Вопросы ${terms.unitGen}`}>
            <DirectorStageNav />

            <p className="rp-muted-text">
                Вставьте ссылку на документ рядом с каждым вопросом и нажмите «Сохранить».
                Для одного вопроса можно добавить несколько ссылок.
            </p>

            {loading && <Loading />}
            {error && !loading && <Alert kind="error">{error}</Alert>}

            {!loading && !error && Object.keys(titleGroups).length === 0 && <Empty>Вопросов пока нет</Empty>}

            {!loading && !error && Object.entries(titleGroups).map(([titleName, items]) => (
                <Accordion
                    key={titleName}
                    title={titleName}
                    count={items.length}
                    open={!!openTitles[titleName]}
                    onToggle={() => toggleTitle(titleName)}
                >
                    {items.map((q) => {
                        const sid = q.answerId ?? q.id;
                        const st = status[sid];
                        return (
                            <div className="rp-form-group" key={sid}>
                                <label className="rp-label" htmlFor={`dq-${sid}`}>
                                    <span>{q.subtitleName}</span>
                                    {q.point != null && <span className="rp-badge rp-badge--outline rp-badge--sm">{q.point} б.</span>}
                                </label>
                                <div className="rp-inline-form">
                                    <input
                                        id={`dq-${sid}`}
                                        className="rp-input"
                                        type="text"
                                        value={links[sid] || ""}
                                        onChange={(e) => setLinks((prev) => ({ ...prev, [sid]: e.target.value }))}
                                        placeholder="Вставьте ссылку на документ…"
                                        disabled={st === "saving"}
                                    />
                                    <button
                                        type="button"
                                        className="rp-btn rp-btn--primary"
                                        onClick={() => handleSave(q)}
                                        disabled={st === "saving" || !links[sid]}
                                        aria-busy={st === "saving"}
                                    >
                                        {st === "saving" ? "Сохранение…" : "Сохранить"}
                                    </button>
                                </div>
                                {st === "success" && <span className="rp-hint rp-hint--ok" role="status">Ответ сохранён</span>}
                                {st === "error" && <span className="rp-hint rp-hint--err" role="alert">Ошибка сохранения</span>}
                            </div>
                        );
                    })}
                </Accordion>
            ))}
        </Page>
    );
}
