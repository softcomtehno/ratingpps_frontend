import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Page, Loading, Alert } from "../components/ui";
import YearSelector from "../components/YearSelector";
import { useYears } from "../hooks/useYears";
import api from "../services/api";
import { unitTerms } from "../utils/terms";
import TableScroll from "../components/TableScroll";

export default function OrganizationInstituteTeachersPage() {
  const { id, instituteId } = useParams();
  const orgId = Number(id);
  const instId = Number(instituteId);

  const { years, selectedYear, setSelectedYear, loading: yearsLoading } = useYears(orgId);
  const selectedYearId = selectedYear?.id ?? selectedYear?.yearId ?? null;
  const selectedYearName = selectedYear?.name ?? selectedYear?.yearName ?? "Не выбран";

  const [data, setData] = useState(null);
  const [orgType, setOrgType] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api.get(`/api/organizations/${orgId}`)
      .then((res) => { if (!cancelled) setOrgType(res.data?.type); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [orgId]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!Number.isFinite(orgId) || !Number.isFinite(instId) || yearsLoading) return;

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = selectedYearId ? { yearId: selectedYearId } : {};
        const res = await api.get(`/api/rating/organization/${orgId}/institutes/${instId}/teachers`, { params });
        if (!cancelled) setData(res.data);
      } catch (e) {
        if (!cancelled) setError("Ошибка загрузки преподавателей");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [orgId, instId, selectedYearId, yearsLoading]);

  const teachers = useMemo(() => data?.teachers ?? [], [data]);
  const withPoints = useMemo(() => teachers.filter((t) => Number(t.points) > 0).length, [teachers]);
  const withoutPoints = teachers.length - withPoints;
  const completionPct = teachers.length > 0 ? Math.round((withPoints / teachers.length) * 100) : 0;
  const pieStyle = {
    background: `conic-gradient(var(--green-600) 0 ${completionPct}%, var(--neutral-bg) ${completionPct}% 100%)`,
  };

  const title = `${data?.institute?.name ?? `№ ${instId}`}${data?.institute?.reduction ? ` (${data.institute.reduction})` : ""}`;

  const terms = unitTerms(orgType);

  return (
    <Page
      eyebrow={`Данные за учебный год: ${selectedYearName}`}
      title={title}
      actions={<Link to={`/organization/${orgId}/institutes`} className="rp-btn rp-btn--outline rp-btn--sm">← К рейтингу {terms.unitsGen}</Link>}
    >
      <YearSelector years={years} selectedYear={selectedYear} onChange={setSelectedYear} loading={yearsLoading} />

      {loading && <Loading />}
      {error && !loading && <Alert kind="error">{error}</Alert>}

      {!loading && !error && (
        <>
          <section className="rp-card">
            <div className="rp-card__body rp-completion">
              <div className="rp-pie" style={pieStyle} role="img" aria-label={`Заполнение: ${completionPct}%`}>
                <div className="rp-pie__hole">{completionPct}%</div>
              </div>
              <div className="rp-stats rp-completion__stats">
                <div className="rp-stat">
                  <div className="rp-stat__label">С баллами</div>
                  <div className="rp-stat__value">{withPoints}</div>
                </div>
                <div className="rp-stat">
                  <div className="rp-stat__label">Без баллов</div>
                  <div className="rp-stat__value">{withoutPoints}</div>
                </div>
                <div className="rp-stat">
                  <div className="rp-stat__label">Всего преподавателей</div>
                  <div className="rp-stat__value">{teachers.length}</div>
                </div>
              </div>
            </div>
          </section>

          <section className="rp-table-card">
            <header className="rp-table-card__head">
              <h2 className="rp-table-card__title">Преподаватели {terms.unitGen}</h2>
            </header>
            <TableScroll>
              <table className="rp-table">
                <thead>
                  <tr>
                    <th style={{ width: 56 }}>№</th>
                    <th>Преподаватель</th>
                    <th className="rp-num">Баллы</th>
                    <th>Статус</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((teacher, idx) => {
                    const points = Number(teacher.points ?? 0);
                    const hasPoints = points > 0;
                    return (
                      <tr key={teacher.teacherId ?? idx}>
                        <td data-card="place">{idx + 1}</td>
                        <td data-card="title">
                          {teacher.teacherId ? (
                            <Link className="rp-person__name" to={`/user/${teacher.teacherId}?orgId=${orgId}`}>{teacher.fullName}</Link>
                          ) : (
                            teacher.fullName
                          )}
                        </td>
                        <td className="rp-num" data-card="total" data-label="Баллы"><strong>{points.toFixed(2)}</strong></td>
                        <td data-label="Статус">
                          <span className={`rp-badge ${hasPoints ? "rp-badge--active" : "rp-badge--inactive"}`}>
                            {hasPoints ? "Есть заполнение" : "Нет заполнения"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {teachers.length === 0 && (
                    <tr><td colSpan="4" data-card="wide" className="rp-muted-text">Преподавателей пока нет</td></tr>
                  )}
                </tbody>
              </table>
            </TableScroll>
          </section>
        </>
      )}
    </Page>
  );
}
