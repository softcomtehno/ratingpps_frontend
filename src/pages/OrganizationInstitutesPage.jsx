import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Page, Loading, Alert } from "../components/ui";
import YearSelector from "../components/YearSelector";
import { useYears } from "../hooks/useYears";
import api from "../services/api";

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || "https://api.pps.makalabox.com";

export default function OrganizationInstitutesPage() {
    const { id } = useParams();
    const orgId = useMemo(() => Number(id), [id]);

    const [org, setOrg] = useState(null);
    const [institutes, setInstitutes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const { years, selectedYear, setSelectedYear, loading: yearsLoading } = useYears(orgId);
    const selectedYearId = selectedYear?.id ?? selectedYear?.yearId ?? null;
    const selectedYearName = selectedYear?.name ?? selectedYear?.yearName ?? "Не выбран";

    useEffect(() => {
        if (!Number.isFinite(orgId) || orgId <= 0) {
            setLoading(false);
            return;
        }
        if (yearsLoading) return;

        let cancelled = false;
        const load = async () => {
            setLoading(true);
            setError(null);
            try {
                const params = selectedYearId ? { yearId: selectedYearId } : {};
                const [orgRes, instRes] = await Promise.all([
                    api.get(`/api/organizations/${orgId}`),
                    api.get(`/api/rating/organization/${orgId}/institutes`, { params }),
                ]);
                if (cancelled) return;
                setOrg(orgRes.data);
                setInstitutes(instRes.data?.institutes ?? []);
            } catch (e) {
                if (!cancelled) setError("Ошибка загрузки данных");
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();
        return () => { cancelled = true; };
    }, [orgId, selectedYearId, yearsLoading]);

    const photoUrl = useMemo(() => {
        if (!org) return null;
        if (org.photoUrl) {
            return org.photoUrl.startsWith("http") ? org.photoUrl : `${API_ORIGIN}${org.photoUrl}`;
        }
        if (org.photoFilename) {
            return `${API_ORIGIN}/uploads/organizations/${org.photoFilename}`;
        }
        return null;
    }, [org]);

    return (
        <Page
            eyebrow={org ? `Рейтинг институтов · ${org.name}` : "Рейтинг институтов"}
            title="Рейтинг институтов"
            actions={<Link to={`/organization/${orgId}`} className="rp-btn rp-btn--outline rp-btn--sm">← Назад к организации</Link>}
        >
            <YearSelector years={years} selectedYear={selectedYear} onChange={setSelectedYear} loading={yearsLoading} />

            {loading && <Loading />}
            {error && !loading && <Alert kind="error">{error}</Alert>}

            {!loading && !error && (
                <section className="rp-table-card">
                    <header className="rp-table-card__head">
                        <div>
                            <h2 className="rp-table-card__title">Институты</h2>
                            <div className="rp-table-card__meta">Учебный год: {selectedYearName} · {institutes.length} институтов</div>
                        </div>
                        {photoUrl && <img className="rp-page-head__logo" src={photoUrl} alt={org?.name ?? ""} />}
                    </header>
                    <div className="rp-table-wrap">
                        <table className="rp-table rp-table--stack">
                            <thead>
                                <tr>
                                    <th style={{ width: 56 }}>№</th>
                                    <th>Институт</th>
                                    <th>Сокращение</th>
                                    <th className="rp-num">Кол-во ППС</th>
                                    <th className="rp-num">Баллы экспертов</th>
                                    <th className="rp-num">Сумма баллов</th>
                                    <th className="rp-num">Средний балл</th>
                                </tr>
                            </thead>
                            <tbody>
                                {institutes.map((inst, index) => (
                                    <tr key={inst.id}>
                                        <td data-label="№">{index + 1}</td>
                                        <td className="rp-table__cell--name">
                                            <Link className="rp-person__name" to={`/organization/${orgId}/institutes/${inst.id}/teachers`}>
                                                {inst.name}
                                            </Link>
                                        </td>
                                        <td data-label="Сокращение">{inst.reduction || "—"}</td>
                                        <td className="rp-num" data-label="Кол-во ППС">{inst.teacherTotal ?? 0}</td>
                                        <td className="rp-num" data-label="Баллы экспертов">{inst.expertPoints ?? 0}</td>
                                        <td className="rp-num" data-label="Сумма баллов"><strong>{Number(inst.points ?? 0).toFixed(2)}</strong></td>
                                        <td className="rp-num" data-label="Средний балл"><strong>{inst.teacherTotal > 0 ? (Number(inst.points ?? 0) / inst.teacherTotal).toFixed(2) : "0.00"}</strong></td>
                                    </tr>
                                ))}
                                {institutes.length === 0 && (
                                    <tr><td colSpan="7" className="rp-muted-text">Нет данных — институтов в этой организации пока нет</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
        </Page>
    );
}
