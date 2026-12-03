import { useEffect, useState } from "react";
import api from '../../services/api';
import { Link } from "react-router-dom";
import { Page, Loading, Alert, Empty, ConfirmButton } from "../../components/ui";
import DirectorStageNav from "../../components/DirectorStageNav";
import useUnitTerms from "../../hooks/useUnitTerms";
import TableScroll from "../../components/TableScroll";

export default function DirectorTeachersPage() {
    const terms = useUnitTerms();
    const [teachers, setTeachers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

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
                setTeachers(Array.isArray(data.teachers) ? data.teachers : []);
            } catch (e) {
                if (mounted) setError(e.response?.data?.message || "Ошибка загрузки сотрудников");
            } finally {
                if (mounted) setLoading(false);
            }
        };
        load();
        return () => { mounted = false; };
    }, []);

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

    const totalScore = teachers.reduce((sum, t) => sum + (t.totalScore ?? t.score ?? 0), 0);

    const sorted = teachers
        .slice()
        .sort((a, b) => (b.totalScore ?? b.score ?? 0) - (a.totalScore ?? a.score ?? 0));

    return (
        <Page eyebrow={terms.headCabinet} title="Сотрудники">
            <DirectorStageNav />

            {loading && <Loading>Загрузка сотрудников…</Loading>}
            {error && !loading && <Alert kind="error">{error}</Alert>}

            {!loading && !error && (
                <>
                    <div className="rp-stats">
                        <div className="rp-stat">
                            <div className="rp-stat__label">Сотрудников</div>
                            <div className="rp-stat__value">{teachers.length}</div>
                        </div>
                        <div className="rp-stat">
                            <div className="rp-stat__label">Сумма баллов</div>
                            <div className="rp-stat__value">{totalScore}</div>
                        </div>
                    </div>

                    {dismissError && <Alert kind="error">{dismissError}</Alert>}

                    {teachers.length === 0 ? (
                        <Empty>Сотрудники не найдены</Empty>
                    ) : (
                        <section className="rp-table-card">
                            <TableScroll>
                                <table className="rp-table">
                                    <thead>
                                        <tr>
                                            <th style={{ width: 56 }}>№</th>
                                            <th>Сотрудник</th>
                                            <th className="rp-num">Баллы</th>
                                            <th aria-label="Действия" />
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sorted.map((t, idx) => {
                                            const tid = t.teacherId ?? t.id;
                                            const score = t.totalScore ?? t.score ?? 0;
                                            const fullName = [t.lastName, t.firstName, t.middleName].filter(Boolean).join(" ") || t.name || "—";
                                            return (
                                                <tr key={tid}>
                                                    <td data-card="place">{idx + 1}</td>
                                                    <td data-card="title">
                                                        <div className="rp-person">
                                                            <span className="rp-avatar">{(t.lastName ?? t.name ?? "?")[0].toUpperCase()}</span>
                                                            <div>
                                                                <Link className="rp-person__name" to={`/user/${tid}`}>{fullName}</Link>
                                                                {(t.position || t.email) && (
                                                                    <div className="rp-person__sub">{[t.position, t.email].filter(Boolean).join(" · ")}</div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="rp-num" data-card="total" data-label="Баллы"><strong>{score}</strong></td>
                                                    <td className="rp-num" data-card="actions">
                                                        <ConfirmButton label="Уволить" busy={dismissingId === tid} onConfirm={() => handleDismiss(tid)} title="Уволить сотрудника" />
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </TableScroll>
                        </section>
                    )}
                </>
            )}
        </Page>
    );
}
