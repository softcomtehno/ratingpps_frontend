import { useEffect, useState } from "react";
import api from '../../services/api';
import { useLocation, useParams } from "react-router-dom";
import { Page, Loading, Alert, Empty } from "../../components/ui";
import useAuthToken from "../../hooks/useAuthToken";
import YearSelector from "../../components/YearSelector";
import { useYears } from "../../hooks/useYears";

function UserInfo() {
  const { id } = useParams();
  const location = useLocation();
  const token = useAuthToken();
  const orgId = new URLSearchParams(location.search).get("orgId");
  const { years, selectedYear, setSelectedYear, loading: yearsLoading } = useYears(orgId);
  const selectedYearId = selectedYear?.id ?? selectedYear?.yearId ?? null;

  useEffect(() => {
    if (yearsLoading || years.length === 0) return;
    const yearIdFromQuery = Number(new URLSearchParams(location.search).get("yearId"));
    if (!Number.isFinite(yearIdFromQuery) || yearIdFromQuery <= 0) return;
    const match = years.find((y) => (y.id ?? y.yearId) === yearIdFromQuery);
    if (match) setSelectedYear(match);
  }, [location.search, years, yearsLoading, setSelectedYear]);

  const [userData, setUserData] = useState(null);
  const [role, setRole] = useState(null);
  const [adminOrgId, setAdminOrgId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Статус заморозки по id награды; меняется на месте после модерации.
  const [statuses, setStatuses] = useState({});

  useEffect(() => {
    if (yearsLoading) return;
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = selectedYearId ? { yearId: selectedYearId } : {};
        const [profileRes, roleRes] = await Promise.all([
          api.get(orgId ? `/api/organizations/${orgId}/user/account/${id}` : `/api/user/account/${id}`, { params }),
          token
            ? api.get("/api/get/role")
            : Promise.resolve({ data: { role: "visitor", organization: null } }),
        ]);
        if (!mounted) return;
        setUserData(profileRes.data);
        setRole(roleRes.data.role ?? "visitor");
        setAdminOrgId(roleRes.data.organization?.id ?? null);

        setStatuses(Object.fromEntries(
          (profileRes.data.userAwards || []).map((item) => [item.id, item.status])
        ));
      } catch {
        if (mounted) setError("Ошибка загрузки профиля");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [id, orgId, token, selectedYearId, yearsLoading]);

  const setActive = async (itemId, active) => {
    try {
      await api.patch(`/api/admin/teacher/answers/${itemId}`, { active });
      setStatuses((prev) => ({ ...prev, [itemId]: active ? "active" : "freeze" }));
    } catch { /* статус остаётся прежним */ }
  };

  // Модерировать можно только награды своей организации.
  const isAdmin = role === "admin" && (!orgId || String(adminOrgId) === String(orgId));
  const info = userData?.userInfo;

  const awards = (userData?.userAwards || []).map((item) => ({ ...item, status: statuses[item.id] ?? item.status }));
  const totalAwards = awards.length;
  const frozenAwards = awards.filter((i) => i.status === "freeze").length;
  // Этапы у каждой организации свои, поэтому группируем по тому, что пришло.
  const stageGroups = awards.reduce((acc, item) => {
    const key = String(item.stage);
    if (!acc.has(key)) acc.set(key, { name: item.stageName || "Этап", items: [] });
    acc.get(key).items.push(item);
    return acc;
  }, new Map());

  return (
    <Page narrow>
      {loading && <Loading>Загрузка профиля…</Loading>}
      {error && !loading && <Alert kind="error">{error}</Alert>}

      {!loading && !error && userData && (
        <>
          <section className="rp-card">
            <div className="rp-card__body rp-stack">
              <div className="rp-profile">
                <div className="rp-profile__avatar" aria-hidden="true">{(info?.name ?? "?")[0]?.toUpperCase()}</div>
                <div>
                  <h1 className="rp-profile__name">{info?.name || "—"}</h1>
                  {info?.position && <div className="rp-muted-text">{info.position}</div>}
                  <div className="rp-profile__meta">
                    {info?.institute && <span className="rp-badge rp-badge--brand">{info.institute}</span>}
                    {info?.regular === "1" && <span className="rp-badge rp-badge--regular">Штатный</span>}
                    {info?.email && <span className="rp-badge rp-badge--outline">{info.email}</span>}
                  </div>
                </div>
              </div>
              {totalAwards > 0 && (
                <div className="rp-stats">
                  <div className="rp-stat">
                    <div className="rp-stat__label">Наград</div>
                    <div className="rp-stat__value">{totalAwards}</div>
                  </div>
                  <div className="rp-stat">
                    <div className="rp-stat__label">Заморожено</div>
                    <div className="rp-stat__value">{frozenAwards}</div>
                  </div>
                </div>
              )}
            </div>
          </section>

          <YearSelector years={years} selectedYear={selectedYear} onChange={setSelectedYear} loading={yearsLoading} />

          {totalAwards === 0 ? (
            <Empty>Наград пока нет</Empty>
          ) : (
            [...stageGroups].map(([stageId, group]) => (
              <section key={stageId} className="rp-card">
                <div className="rp-card__head">
                  <h2 className="rp-card__title">{group.name}</h2>
                  <span className="rp-badge rp-badge--brand">{group.items.length}</span>
                </div>
                <div className="rp-card__body">
                  <div className="rp-list">
                    {group.items.map((item, idx) => {
                      const isFrozen = item.status === "freeze";
                      return (
                        <div key={item.id} className={`rp-list-card rp-award${isFrozen ? " is-frozen" : ""}`}>
                          <div className="rp-award__top">
                            <div className="rp-list-card__icon">{idx + 1}</div>
                            <div className="rp-list-card__main"><div className="rp-list-card__title">{item.name}</div></div>
                            <div className="rp-list-card__aside">
                              <span className={`rp-badge ${isFrozen ? "rp-badge--warning" : "rp-badge--active"}`}>
                                {isFrozen ? "Заморожена" : "Активна"}
                              </span>
                            </div>
                          </div>
                          <div className="rp-award__bottom">
                            {item.link
                              ? <a href={item.link} target="_blank" rel="noopener noreferrer" className="rp-award__link">Открыть документ ↗</a>
                              : <span className="rp-muted">Нет ссылки</span>}
                            {isAdmin && (
                              <button
                                type="button"
                                className={`rp-btn rp-btn--sm ${isFrozen ? "rp-btn--primary" : "rp-btn--outline"}`}
                                onClick={() => setActive(item.id, isFrozen)}
                              >
                                {isFrozen ? "Разморозить" : "Заморозить"}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            ))
          )}

          {userData?.expertAdjustments?.length > 0 && (
            <section className="rp-card">
              <div className="rp-card__head">
                <h2 className="rp-card__title">Экспертные начисления</h2>
                <span className="rp-badge rp-badge--active">{userData.expertAdjustments.length}</span>
              </div>
              <div className="rp-card__body">
                <div className="rp-list">
                  {userData.expertAdjustments.map((adj) => (
                    <div key={adj.id} className="rp-list-card">
                      <div className={`rp-list-card__icon ${adj.points > 0 ? "rp-icon--plus" : "rp-icon--minus"}`}>
                        {adj.points > 0 ? `+${adj.points}` : adj.points}
                      </div>
                      <div className="rp-list-card__main">
                        <div className="rp-list-card__title">{adj.expertName}</div>
                        <div className="rp-list-card__sub">{adj.reason}</div>
                      </div>
                      <div className="rp-list-card__aside"><span className="rp-muted">{adj.createdAt}</span></div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </Page>
  );
}

export default UserInfo;
