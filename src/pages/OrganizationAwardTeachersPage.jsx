import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Page, Loading, Alert, Select, Field } from "../components/ui";
import YearSelector from "../components/YearSelector";
import { useYears } from "../hooks/useYears";
import api from "../services/api";
import { unitTerms } from "../utils/terms";
import TableScroll from "../components/TableScroll";

export default function OrganizationAwardTeachersPage() {
  const { id } = useParams();
  const orgId = Number(id);

  const { years, selectedYear, setSelectedYear, loading: yearsLoading } = useYears(orgId);
  const selectedYearId = selectedYear?.id ?? selectedYear?.yearId ?? null;
  const selectedYearName = selectedYear?.name ?? selectedYear?.yearName ?? "Не выбран";

  const [org, setOrg] = useState(null);
  const [awards, setAwards] = useState([]);
  const [selectedTitleId, setSelectedTitleId] = useState(null);
  const [selectedSubId, setSelectedSubId] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!Number.isFinite(orgId) || orgId <= 0) return;
    let cancelled = false;
    const load = async () => {
      try {
        const [orgRes, questionsRes] = await Promise.all([
          api.get(`/api/organizations/${orgId}`),
          // Asks for this organization's questions rather than a stage the
          // backend picked: the page is about the organization in the URL, and
          // the stage it used to be pinned to was the wrong one anyway.
          api.get(`/api/rating/organization/${orgId}/questions`),
        ]);
        if (cancelled) return;
        const awardsData = (questionsRes.data?.questions ?? []).map(q => q.question);
        setOrg(orgRes.data);
        setAwards(awardsData);
        if (awardsData.length > 0) {
          const firstTitle = awardsData[0];
          const firstSub = firstTitle.subtitle?.[0];
          setSelectedTitleId(firstTitle.id);
          setSelectedSubId(firstSub?.id ?? null);
        }
      } catch {
        if (!cancelled) setError("Ошибка загрузки данных");
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [orgId]);

  const selectedTitle = useMemo(
    () => awards.find((a) => Number(a.id) === Number(selectedTitleId)) ?? null,
    [awards, selectedTitleId]
  );
  const subtitleOptions = useMemo(
    () => selectedTitle?.subtitle ?? [],
    [selectedTitle]
  );

  useEffect(() => {
    if (!selectedTitle) return;
    if (!subtitleOptions.some((s) => Number(s.id) === Number(selectedSubId))) {
      setSelectedSubId(subtitleOptions[0]?.id ?? null);
    }
  }, [selectedTitle, selectedSubId, subtitleOptions]);

  useEffect(() => {
    if (yearsLoading || !selectedTitleId || !selectedSubId) return;
    let cancelled = false;
    const loadRows = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = selectedYearId ? { yearId: selectedYearId } : {};
        const res = await api.get(`/api/rating/organization/${orgId}/awards/${selectedTitleId}/${selectedSubId}/teachers`, { params });
        if (!cancelled) setRows(res.data?.teachers ?? []);
      } catch {
        if (!cancelled) setError("Ошибка загрузки рейтинга по награде");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadRows();
    return () => {
      cancelled = true;
    };
  }, [orgId, selectedTitleId, selectedSubId, selectedYearId, yearsLoading]);

  return (
    <Page
      eyebrow={`Данные за учебный год: ${selectedYearName}`}
      title={`Рейтинг по награде${org?.name ? ` — ${org.name}` : ""}`}
      actions={<Link to={`/organization/${orgId}`} className="rp-btn rp-btn--outline rp-btn--sm">← Назад к организации</Link>}
    >
      <YearSelector years={years} selectedYear={selectedYear} onChange={setSelectedYear} loading={yearsLoading} />

      <div className="rp-form-grid">
        <Field label="Награда" id="aw-title">
          <Select id="aw-title" value={selectedTitleId ?? ""} onChange={(e) => setSelectedTitleId(Number(e.target.value))}>
            {awards.map((award) => (<option key={award.id} value={award.id}>{award.name}</option>))}
          </Select>
        </Field>
        <Field label="Уточнение" id="aw-sub">
          <Select id="aw-sub" value={selectedSubId ?? ""} onChange={(e) => setSelectedSubId(Number(e.target.value))}>
            {subtitleOptions.map((sub) => (<option key={sub.id} value={sub.id}>{sub.name}</option>))}
          </Select>
        </Field>
      </div>

      {loading && <Loading />}
      {error && !loading && <Alert kind="error">{error}</Alert>}

      {!loading && !error && (
        <section className="rp-table-card">
          <header className="rp-table-card__head">
            <h2 className="rp-table-card__title">Преподаватели с наградой</h2>
            <span className="rp-table-card__meta">{rows.length} человек</span>
          </header>
          <TableScroll>
            <table className="rp-table">
              <thead>
                <tr>
                  <th style={{ width: 56 }}>№</th>
                  <th>Преподаватель</th>
                  <th>{unitTerms(org?.type).Unit}</th>
                  <th className="rp-num">Баллы по награде</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={`${row.teacherId}-${idx}`}>
                    <td data-card="place">{idx + 1}</td>
                    <td data-card="title">
                      <Link className="rp-person__name" to={`/user/${row.teacherId}?orgId=${orgId}${selectedYearId ? `&yearId=${selectedYearId}` : ""}`}>{row.name}</Link>
                    </td>
                    <td data-card="wide">{row.institute}</td>
                    <td className="rp-num" data-card="total" data-label="Баллы"><strong>{Number(row.point ?? 0).toFixed(2)}</strong></td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td colSpan="4" data-card="wide" className="rp-muted-text">Нет преподавателей с этой наградой в выбранном году</td></tr>
                )}
              </tbody>
            </table>
          </TableScroll>
        </section>
      )}
    </Page>
  );
}
