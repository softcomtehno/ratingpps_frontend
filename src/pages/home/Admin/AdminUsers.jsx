import { useCallback, useEffect, useState } from "react";
import api from "../../../services/api";
import { AdminPage, Alert, Loading, Empty, Field, Select } from "../../../components/ui";
import TableScroll from "../../../components/TableScroll";
import useAuthToken from "../../../hooks/useAuthToken";
import useUserRole from "../../../hooks/useUserRole";
import UserRolesModal from "./UserRolesModal";
import LinkRequests from "./LinkRequests";
import { shownEmail } from "./shownEmail";

const PAGE_SIZE = 50;

// /api/me не отдаёт ни id, ни почту, поэтому себя узнаём по почте из токена.
// Только для интерфейса: снять суперадмина с себя не даёт и сервер.
function emailFromToken(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return String(JSON.parse(atob(payload)).username ?? "").toLowerCase();
  } catch {
    return "";
  }
}

function Users() {
  const token = useAuthToken();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [page, setPage] = useState(1);
  const [organizations, setOrganizations] = useState([]);
  const [organizationsError, setOrganizationsError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState(null); // { key, items, total }
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const key = JSON.stringify([search, organizationId, page]);

  useEffect(() => {
    setOrganizationsError("");
    api.get("/api/organizations", { skipOrganization: true })
      .then((res) => setOrganizations(res.data ?? []))
      .catch((err) => setOrganizationsError(err.response?.data?.message ?? "Не удалось загрузить организации"));
  }, [attempt]);

  useEffect(() => {
    if (query.trim() === search) return undefined;
    const timer = setTimeout(() => { setSearch(query.trim()); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [query, search]);

  useEffect(() => {
    // Ответ на прежний запрос не должен затереть более новый.
    let active = true;
    setError("");
    const params = { ...(search && { search }), ...(organizationId && { organizationId }), page };
    api.get("/api/admin/users", { params, skipOrganization: true })
      .then((res) => {
        if (!active) return;
        setData({ key, items: res.data?.items ?? [], total: res.data?.total ?? 0 });
      })
      .catch((err) => { if (active) setError(err.response?.data?.message ?? "Не удалось загрузить пользователей"); });
    return () => { active = false; };
  }, [key, search, organizationId, page, version]);

  const closeModal = useCallback(() => setEditing(null), []);
  const saved = (item) => {
    setData((prev) => ({ ...prev, items: prev.items.map((u) => (u.id === item.id ? item : u)) }));
    setEditing((current) => (current?.id === item.id ? null : current));
    // Могли измениться и другие строки.
    setVersion((v) => v + 1);
  };

  const orgName = (id) => organizations.find((o) => o.id === id)?.name ?? `№${id}`;
  // Прежние результаты не остаются под новым запросом.
  const stale = !data || data.key !== key || query.trim() !== search;
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));

  return (
    <>
      <LinkRequests onResolved={() => setVersion((v) => v + 1)} />

      <section className="rp-card">
        <div className="rp-card__body rp-form-grid">
          <Field label="Поиск" id="users-search">
            <input id="users-search" type="search" className="rp-input" placeholder="ФИО или почта" value={query} onChange={(e) => setQuery(e.target.value)} />
          </Field>
          <Field label="Организация" id="users-organization">
            <Select id="users-organization" value={organizationId} onChange={(e) => { setOrganizationId(e.target.value); setPage(1); }}>
              <option value="">Все организации</option>
              {organizations.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </Select>
          </Field>
        </div>
      </section>

      {organizationsError && (
        <>
          <Alert kind="error">{organizationsError}</Alert>
          <button type="button" className="rp-btn rp-btn--outline rp-btn--sm" onClick={() => setAttempt((n) => n + 1)}>Повторить</button>
        </>
      )}
      {error && <Alert kind="error">{error}</Alert>}

      {stale ? (
        !error && <Loading />
      ) : data.items.length === 0 ? (
        <Empty>Никого не нашлось</Empty>
      ) : (
        <section className="rp-table-card">
          <header className="rp-table-card__head">
            <h2 className="rp-table-card__title">Пользователи</h2>
            <span className="rp-table-card__meta">Найдено: {data.total}</span>
          </header>
          <TableScroll pin={1}>
            <table className="rp-table">
              <thead>
                <tr>
                  <th>ФИО</th>
                  <th>Почта</th>
                  <th>Организации</th>
                  <th>Роли</th>
                  <th aria-label="Действия" />
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => (
                  <tr key={u.id}>
                    <td data-card="title">
                      <strong>{u.fullName}</strong>
                      {!u.linked && <div><span className="rp-badge rp-badge--sm rp-badge--inactive">нет связи с Bilimtrack</span></div>}
                    </td>
                    <td data-card="wide" data-label="Почта">{shownEmail(u.email)}</td>
                    <td data-card="wide" data-label="Организации">{u.organizations.map((o) => o.name).join(", ") || "—"}</td>
                    <td data-card="wide" data-label="Роли">
                      {u.isSuperAdmin && <div><span className="rp-badge rp-badge--warning">Суперадмин</span></div>}
                      {u.adminOrganizationIds.length > 0 && <div>Админ: {u.adminOrganizationIds.map(orgName).join(", ")}</div>}
                      {u.directorInstituteIds.length > 0 && <div>Руководитель подразделений: {u.directorInstituteIds.length}</div>}
                      {u.expert && <div>Эксперт: {u.expert.jobTitle}</div>}
                      {!u.isSuperAdmin && !u.adminOrganizationIds.length && !u.directorInstituteIds.length && !u.expert && "—"}
                    </td>
                    <td data-card="actions">
                      <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" aria-label={`Роли: ${u.fullName}`} onClick={() => setEditing(u)}>Роли</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        </section>
      )}

      {!stale && pages > 1 && (
        <div className="rp-actions-row">
          <button type="button" className="rp-btn rp-btn--outline rp-btn--sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Назад</button>
          <span className="rp-hint">Страница {page} из {pages}</span>
          <button type="button" className="rp-btn rp-btn--outline rp-btn--sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Вперёд →</button>
        </div>
      )}

      {editing && (
        <UserRolesModal
          key={editing.id}
          user={editing}
          organizations={organizations}
          isSelf={editing.email?.toLowerCase() === emailFromToken(token)}
          onClose={closeModal}
          onSaved={saved}
        />
      )}
    </>
  );
}

export default function AdminUsers() {
  const token = useAuthToken();
  const { isSuperAdmin, loading } = useUserRole(token);

  return (
    <AdminPage title="Пользователи" eyebrow="Роли и связь с Bilimtrack">
      {loading ? <Loading /> : isSuperAdmin ? <Users /> : <Alert kind="warning">Страница доступна только суперадминистратору.</Alert>}
    </AdminPage>
  );
}
