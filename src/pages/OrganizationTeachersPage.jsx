import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import NavBar from "../components/NavBar";
import YearSelector from "../components/YearSelector";
import { useYears } from "../hooks/useYears";
import api from "../services/api";
import TableScroll from "../components/TableScroll";
import CardToggle from "../components/CardToggle";
import SortSelect from "../components/SortSelect";

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || "https://api.pps.makalabox.com";
const EXPERT_SORT_KEY = -1;

const OrganizationTeachersPage = () => {
  const params = useParams();
  const id = params.orgId ?? params.id;

  const [org, setOrg] = useState(null);
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { years, selectedYear, setSelectedYear, loading: yearsLoading } = useYears(id);
  const selectedYearId = selectedYear?.id ?? selectedYear?.yearId ?? null;

  const [sortStageId, setSortStageId] = useState(null);
  const [sortDirection, setSortDirection] = useState("desc");

  useEffect(() => {
    if (!id || yearsLoading) {
      if (!id) { setError("Не найден id организации в URL"); setLoading(false); }
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const yearParam = selectedYearId ? `?yearId=${selectedYearId}` : '';

    Promise.all([
      api.get(`/api/organizations/${id}`).then(r => r.data).catch(() => null),
      fetch(`${API_ORIGIN}/api/rating/organization/${id}/pps${yearParam}`, {
        signal: controller.signal,
      })
        .then(res => {
          if (!res.ok) throw new Error("Ошибка загрузки рейтинга");
          return res.json();
        })
        .then(data => Array.isArray(data) ? data : Object.values(data ?? {})),
    ])
      .then(([orgData, ratingsData]) => {
        setOrg(orgData);
        setRatings(ratingsData);
        setLoading(false);
      })
      .catch(err => {
        if (err.name === "AbortError") return;
        setError(err.message || "Ошибка");
        setLoading(false);
      });

    return () => controller.abort();
  }, [id, selectedYearId, yearsLoading]);

  const stageData = useMemo(() => {
    const first = ratings?.[0];
    const awards = Array.isArray(first?.awards) ? first.awards : [];
    return awards.map((a) => ({
      stageId: a.stageId,
      stageTitle: a.stageTitle,
    }));
  }, [ratings]);

  const photoUrl = useMemo(() => {
    if (!org) return null;
    if (org.photoUrl)
      return org.photoUrl.startsWith("http") ? org.photoUrl : `${API_ORIGIN}${org.photoUrl}`;
    if (org.photoFilename)
      return `${API_ORIGIN}/uploads/organizations/${org.photoFilename}`;
    return null;
  }, [org]);

  const teachers = useMemo(() => {
    const list = Array.isArray(ratings) ? [...ratings] : [];

    if (sortStageId === EXPERT_SORT_KEY) {
      list.sort((a, b) => {
        const aPoints = Number(a?.expertPoints ?? 0);
        const bPoints = Number(b?.expertPoints ?? 0);
        return sortDirection === "asc" ? aPoints - bPoints : bPoints - aPoints;
      });
      return list;
    }

    if (sortStageId !== null) {
      list.sort((a, b) => {
        const aPoints = a?.awards?.find((item) => item.stageId === sortStageId)?.teacherPoint ?? 0;
        const bPoints = b?.awards?.find((item) => item.stageId === sortStageId)?.teacherPoint ?? 0;
        return sortDirection === "asc" ? aPoints - bPoints : bPoints - aPoints;
      });
      return list;
    }

    list.sort((a, b) => {
      const at = Number(a?.total ?? 0);
      const bt = Number(b?.total ?? 0);
      return sortDirection === "asc" ? at - bt : bt - at;
    });

    return list;
  }, [ratings, sortStageId, sortDirection]);

  const handleSort = (stageId) => {
    if (stageId === sortStageId) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortStageId(stageId);
      setSortDirection("desc");
    }
  };

  const handleSortTotal = () => {
    if (sortStageId === null) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortStageId(null);
      setSortDirection("desc");
    }
  };

  const handleSortExpert = () => {
    if (sortStageId === EXPERT_SORT_KEY) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortStageId(EXPERT_SORT_KEY);
      setSortDirection("desc");
    }
  };

  // Max total among loaded teachers: base for the score bar width
  const maxTotal = useMemo(
    () => teachers.reduce((m, t) => Math.max(m, Number(t?.total ?? 0)), 0),
    [teachers]
  );

  const initials = (name) =>
    (name ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "—";

  const placeClass = (idx) => (idx < 3 ? `rp-place rp-place--${idx + 1}` : "rp-place");

  // aria-sort value for a sortable column
  const ariaSort = (active) => (active ? (sortDirection === "asc" ? "ascending" : "descending") : "none");

  // Render helpers (plain functions, not components)
  const sortButton = (active, onClick, label, title) => (
    <button type="button" className="rp-table__sort" aria-sort={ariaSort(active)} onClick={onClick} title={title}>
      {label}
    </button>
  );

  const points = (value) =>
    value != null && Number(value) !== 0 ? value : <span className="rp-muted">—</span>;

  return (
    <div className="rp-page rp-root">
      <NavBar />

      <main className="rp-container rp-stack">
        <header className="rp-page-head" style={{ marginBottom: 0 }}>
          {photoUrl && <img className="rp-page-head__logo" src={photoUrl} alt="" />}
          <div>
            <p className="rp-page-head__eyebrow">{org?.name ?? `Организация #${id}`}</p>
            <h1 className="rp-page-head__title">Рейтинг преподавателей</h1>
          </div>
        </header>

        <YearSelector years={years} selectedYear={selectedYear} onChange={setSelectedYear} loading={yearsLoading} />

        {loading && (
          <div className="rp-loading" role="status">
            <span className="rp-spinner" />
            Загрузка…
          </div>
        )}

        {error && !loading && (
          <div className="rp-alert rp-alert--error" role="alert">
            <div className="rp-alert__body" style={{ paddingTop: 0 }}>
              <span className="rp-alert__title">Не удалось загрузить рейтинг</span>
              <span className="rp-alert__text">{error}. Проверьте подключение и обновите страницу.</span>
            </div>
          </div>
        )}

        {!loading && !error && teachers.length === 0 && (
          <div className="rp-empty">Нет данных по преподавателям для этой организации</div>
        )}

        {!loading && !error && teachers.length > 0 && (
          <>
            <div className="rp-stats">
              <div className="rp-stat">
                <div className="rp-stat__label">Преподавателей</div>
                <div className="rp-stat__value">{teachers.length}</div>
              </div>
              <div className="rp-stat">
                <div className="rp-stat__label">Этапов</div>
                <div className="rp-stat__value">{stageData.length}</div>
              </div>
              <div className="rp-stat">
                <div className="rp-stat__label">Макс. балл</div>
                <div className="rp-stat__value">{maxTotal}</div>
              </div>
            </div>

            <SortSelect
              options={[
                { key: "total", label: "Итого" },
                { key: "expert", label: "Эксперты" },
                ...stageData.map((s) => ({ key: String(s.stageId), label: s.stageTitle })),
              ]}
              sortKey={sortStageId === null ? "total" : sortStageId === EXPERT_SORT_KEY ? "expert" : String(sortStageId)}
              direction={sortDirection}
              onChange={(key, direction) => {
                setSortStageId(key === "total" ? null : key === "expert" ? EXPERT_SORT_KEY : stageData.find((s) => String(s.stageId) === key).stageId);
                setSortDirection(direction);
              }}
            />

            <section className="rp-table-card">
              <header className="rp-table-card__head">
                <div>
                  <h2 className="rp-table-card__title">Рейтинг ППС</h2>
                  <div className="rp-table-card__meta">
                    {selectedYear?.name ? `${selectedYear.name} учебный год · ` : ""}
                    {teachers.length} преподавателей
                  </div>
                </div>
              </header>

              <TableScroll>
                <table className="rp-table">
                  <thead>
                    <tr>
                      <th style={{ width: 56 }}>№</th>
                      <th>Преподаватель</th>
                      {stageData.map((stage) => (
                        <th key={String(stage.stageId)} className="rp-num">
                          {sortButton(sortStageId === stage.stageId, () => handleSort(stage.stageId), stage.stageTitle, "Сортировать по этапу")}
                        </th>
                      ))}
                      <th className="rp-num">
                        {sortButton(sortStageId === EXPERT_SORT_KEY, handleSortExpert, "Эксперты", "Сортировать по экспертным баллам")}
                      </th>
                      <th className="rp-num">
                        {sortButton(sortStageId === null, handleSortTotal, "Итого", "Сортировать по общему рейтингу")}
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {teachers.map((teacher, idx) => {
                      const total = Number(teacher?.total ?? 0);
                      const pct = maxTotal > 0 ? Math.max(0, Math.round((total / maxTotal) * 100)) : 0;
                      const name = teacher?.name ?? "Без имени";
                      return (
                        <tr key={teacher?.id ?? teacher?.teacherId ?? `${teacher?.name}-${idx}`}>
                          <td data-card="place"><span className={placeClass(idx)}>{idx + 1}</span></td>
                          <td data-card="title">
                            <div className="rp-person" title={name}>
                              <span className="rp-avatar" aria-hidden="true">{initials(teacher?.name)}</span>
                              {teacher?.id ? (
                                <Link
                                  className="rp-person__name"
                                  to={`/user/${teacher.id}?orgId=${id}${selectedYearId ? `&yearId=${selectedYearId}` : ""}`}
                                >
                                  {name}
                                </Link>
                              ) : (
                                <span className="rp-person__name">{name}</span>
                              )}
                            </div>
                          </td>

                          {stageData.map((stage) => {
                            const award = teacher?.awards?.find((a) => a.stageId === stage.stageId);
                            return (
                              <td key={String(stage.stageId)} className="rp-num" data-card="extra" data-label={stage.stageTitle}>
                                {points(award?.teacherPoint)}
                              </td>
                            );
                          })}

                          <td className="rp-num" data-card="extra" data-label="Эксперты">{points(teacher?.expertPoints)}</td>

                          <td data-card="total" data-label="Итого">
                            <div className="rp-score">
                              <span className="rp-score__bar"><i style={{ width: `${pct}%` }} /></span>
                              <span className="rp-score__val">{teacher?.total ?? 0}</span>
                            </div>
                          </td>
                          <CardToggle />
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </TableScroll>
            </section>
          </>
        )}
      </main>
    </div>
  );
};

export default OrganizationTeachersPage;
