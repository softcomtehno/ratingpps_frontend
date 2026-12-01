import { useCallback, useEffect, useState } from "react";
import { Page, Loading, Empty } from "../../components/ui";
import { Link } from "react-router-dom";
import api from "../../services/api";

function Lpps() {
  const [organizations, setOrganizations] = useState([]);
  const [orgId, setOrgId] = useState(null);
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/api/organizations")
      .then((res) => {
        const list = res.data ?? [];
        setOrganizations(list);
        setOrgId(list[0]?.id ?? null);
        if (list.length === 0) setLoading(false);
      })
      .catch((error) => {
        console.log(error);
        setLoading(false);
      });
  }, []);

  // Организации независимы: учитель виден и оценивается внутри каждой своей.
  const fetchData = useCallback(async () => {
    if (!orgId) return;
    try {
      setLoading(true);
      const response = await api.get("/api/rating/users", { params: { orgId } });
      setUsers(response.data.users);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSearchInputChange = (event) => {
    setSearchQuery(event.target.value);
  };

  const filteredUsers = users.filter((user) =>
    user.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Page title="Каталог преподавателей" eyebrow="Поиск и быстрый переход к профилю с наградами">
      {organizations.length > 1 && (
        <div className="rp-stagenav__group" role="tablist" aria-label="Организация">
          {organizations.map((org) => (
            <button
              key={org.id}
              type="button"
              role="tab"
              className="rp-chip"
              aria-selected={org.id === orgId}
              aria-pressed={org.id === orgId}
              onClick={() => setOrgId(org.id)}
            >
              {org.name}
            </button>
          ))}
        </div>
      )}

      <div className="rp-control rp-control--icon">
        <svg className="rp-control__icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="9" cy="9" r="6" /><path d="M14 14l4 4" />
        </svg>
        <input
          id="teacher-search"
          type="search"
          placeholder="Введите ФИО преподавателя"
          aria-label="Поиск преподавателя"
          className="rp-input"
          value={searchQuery}
          onChange={handleSearchInputChange}
        />
      </div>

      {loading ? (
        <Loading />
      ) : filteredUsers.length === 0 ? (
        <Empty>Ничего не найдено</Empty>
      ) : (
        <div className="rp-user-grid">
          {filteredUsers.map((user) => (
            <Link key={user.id} to={`/user/${user.id}?orgId=${orgId}`} className="rp-list-card rp-user-card">
              <span className="rp-list-card__icon">{(user.name || "?").trim().charAt(0).toUpperCase()}</span>
              <span className="rp-list-card__main"><span className="rp-list-card__title">{user.name}</span></span>
              <span aria-hidden="true" className="rp-muted">→</span>
            </Link>
          ))}
        </div>
      )}
    </Page>
  );
}

export default Lpps;
