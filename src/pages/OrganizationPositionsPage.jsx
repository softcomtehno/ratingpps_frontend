import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Page, Loading, Alert, Empty, Select, Field } from "../components/ui";
import YearSelector from "../components/YearSelector";
import { useYears } from "../hooks/useYears";
import api from "../services/api";
import { unitTerms } from "../utils/terms";
import TableScroll from "../components/TableScroll";

export default function OrganizationPositionsPage() {
  const { id } = useParams();
  const orgId = Number(id);

  const { years, selectedYear, setSelectedYear, loading: yearsLoading } = useYears(orgId);
  const selectedYearId = selectedYear?.id ?? selectedYear?.yearId ?? null;

  const [org, setOrg] = useState(null);
  const [positions, setPositions] = useState(null);
  const [positionId, setPositionId] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get(`/api/organizations/${orgId}`),
      api.get(`/api/organizations/${orgId}/positions`),
    ])
      .then(([orgRes, posRes]) => {
        if (cancelled) return;
        const list = Array.isArray(posRes.data) ? posRes.data : [];
        setOrg(orgRes.data);
        setPositions(list);
        setPositionId(list[0]?.id ?? null);
      })
      .catch(() => { if (!cancelled) setError("Ошибка загрузки данных"); });
    return () => { cancelled = true; };
  }, [orgId]);

  useEffect(() => {
    if (yearsLoading || !positionId) return undefined;
    let cancelled = false;
    setLoading(true);
    setError(null);
    const params = selectedYearId ? { yearId: selectedYearId } : {};
    api
      .get(`/api/rating/organization/${orgId}/positions/${positionId}/teachers`, { params })
      .then((res) => { if (!cancelled) setRows(res.data?.teachers ?? []); })
      .catch(() => { if (!cancelled) setError("Ошибка загрузки рейтинга по должности"); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [orgId, positionId, selectedYearId, yearsLoading]);

  const terms = unitTerms(org?.type);

  return (
    <Page
      eyebrow={`Данные за учебный год: ${selectedYear?.name ?? "Не выбран"}`}
      title={`Рейтинг по должностям${org?.name ? ` — ${org.name}` : ""}`}
      actions={<Link to={`/organization/${orgId}`} className="rp-btn rp-btn--outline rp-btn--sm">← Назад к организации</Link>}
    >
      <YearSelector years={years} selectedYear={selectedYear} onChange={setSelectedYear} loading={yearsLoading} />

      {positions?.length === 0 && <Empty>В этой организации пока нет должностей</Empty>}

      {positions?.length > 0 && (
        <div className="rp-form-grid">
          <Field label="Должность" id="pos-select">
            <Select id="pos-select" value={positionId ?? ""} onChange={(e) => setPositionId(Number(e.target.value))}>
              {positions.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
            </Select>
          </Field>
        </div>
      )}

      {loading && <Loading />}
      {error && !loading && <Alert kind="error">{error}</Alert>}

      {!loading && !error && positionId && (
        <section className="rp-table-card">
          <header className="rp-table-card__head">
            <h2 className="rp-table-card__title">Рейтинг преподавателей</h2>
            <span className="rp-table-card__meta">{rows.length} человек</span>
          </header>
          <TableScroll>
            <table className="rp-table">
              <thead>
                <tr>
                  <th style={{ width: 56 }}>№</th>
                  <th>Преподаватель</th>
                  <th>{terms.Unit}</th>
                  <th className="rp-num">Итого</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={row.teacherId}>
                    <td data-card="place"><span className={idx < 3 ? `rp-place rp-place--${idx + 1}` : "rp-place"}>{idx + 1}</span></td>
                    <td data-card="title">
                      <Link className="rp-person__name" to={`/user/${row.teacherId}?orgId=${orgId}${selectedYearId ? `&yearId=${selectedYearId}` : ""}`}>{row.fullName}</Link>
                    </td>
                    <td data-card="wide">{row.institute}</td>
                    <td className="rp-num" data-card="total" data-label="Итого"><strong>{row.points}</strong></td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td colSpan="4" data-card="wide" className="rp-muted-text">На этой должности пока никого нет</td></tr>
                )}
              </tbody>
            </table>
          </TableScroll>
        </section>
      )}
    </Page>
  );
}
