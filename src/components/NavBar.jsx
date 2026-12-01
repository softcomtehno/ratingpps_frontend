import { useEffect, useRef, useState } from "react";
import api from '../services/api';
import { Link } from "react-router-dom";
import useAuthToken from "../hooks/useAuthToken";
import { getOrganizationId, reconcileOrganization, setOrganizationId } from "../services/organization";

const NavBar = () => {
  const [role, setRole] = useState("visitor");
  const [organizations, setOrganizations] = useState([]);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [organizationId, setOrganizationIdState] = useState(getOrganizationId());
  const [menuOpen, setMenuOpen] = useState(false);
  const [orgOpen, setOrgOpen] = useState(false);
  const orgRef = useRef(null);
  const token = useAuthToken();

  useEffect(() => {
    const load = async () => {
      // 1) Роль
      try {
        // Без заголовка организации: сохранённый выбор мог устареть, и тогда
        // бэкенд отказал бы в самом запросе, который нужен, чтобы его поправить.
        const res = await api.get("/api/get/role", { skipOrganization: true });
        const available = res?.data?.organizations ?? [];
        const superAdmin = Boolean(res?.data?.isSuperAdmin);
        setRole(res?.data?.role ?? "visitor");
        setOrganizations(available);
        setIsSuperAdmin(superAdmin);

        const before = getOrganizationId();
        const chosen = reconcileOrganization(available, superAdmin);
        setOrganizationIdState(chosen);
        // Страница уже могла загрузить данные без выбранной организации.
        if (chosen !== before && getOrganizationId() === chosen) {
          window.location.reload();
        }
      } catch {
        setRole("visitor");
        setOrganizations([]);
      }
    };

    load();
  }, [token]);

  // Закрываем список организаций по клику вне него и по Escape
  useEffect(() => {
    if (!orgOpen) return undefined;
    const onDown = (e) => {
      if (orgRef.current && !orgRef.current.contains(e.target)) setOrgOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOrgOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [orgOpen]);

  // Меню для ролей (чтобы не дублировать 4 раза одно и то же)
  const menuByRole = {
    visitor: [
      { to: "/LPPS", label: "Список ППС" },
      { to: "/Authorization", label: "Авторизация" },
    ],
    teacher: [
      { to: "/LPPS", label: "Список ППС" },
      { to: "/Authorization", label: "Авторизация" },
      { to: "/private_office", label: "Личный кабинет" },
    ],
    director: [
      { to: "/LPPS", label: "Список ППС" },
      { to: "/Authorization", label: "Авторизация" },
      { to: "/private_office", label: "Личный кабинет" },
      { to: "/director", label: "Панель директора" },
    ],
    admin: [
      { to: "/LPPS", label: "Список ППС" },
      { to: "/Authorization", label: "Авторизация" },
      { to: "/private_office", label: "Личный кабинет" },
      { to: "/admin", label: "Админ Панель" },
    ],
    expert: [
      { to: "/LPPS", label: "Список ППС" },
      { to: "/Authorization", label: "Авторизация" },
      { to: "/private_office", label: "Личный кабинет" },
      { to: "/expert", label: "Панель эксперта" },
    ],
  };

  const burgerItems = menuByRole[role] ?? menuByRole.visitor;
  const canSwitch = organizations.length > 1;

  const currentOrg = organizations.find((o) => String(o.id) === String(organizationId));

  const switchOrganization = (value) => {
    setOrgOpen(false);
    if (String(value) === String(organizationId)) return;
    setOrganizationId(value);
    window.location.reload();
  };

  return (
    <nav className="nav">
      <div className="nav__in">
        <Link to="/" className="nav__title">
          <h2>Рейтинг ППС!</h2>
        </Link>

        <ul className="nav__list" style={{ justifyContent: 'flex-end' }}>
          <li>
            <Link to="/">Главная</Link>
          </li>

          {canSwitch && (
            <li>
              <div className="org-select" ref={orgRef}>
                <button
                  type="button"
                  className={`org-select__btn ${orgOpen ? "org-select__btn--open" : ""}`}
                  aria-haspopup="listbox"
                  aria-expanded={orgOpen}
                  aria-label="Организация"
                  onClick={() => setOrgOpen((v) => !v)}
                >
                  <span className="org-select__value">{currentOrg?.name ?? "Выберите организацию"}</span>
                  <svg className="org-select__chevron" width="14" height="14" viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                {orgOpen && (
                  <ul className="org-select__list" role="listbox">
                    {organizations.map((o) => {
                      const active = String(o.id) === String(organizationId);
                      return (
                        <li
                          key={o.id}
                          role="option"
                          aria-selected={active}
                          className={`org-select__option ${active ? "org-select__option--active" : ""}`}
                          onClick={() => switchOrganization(o.id)}
                        >
                          <span>{o.name}</span>
                          {active && <span className="org-select__check">✓</span>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </li>
          )}

          {/* Бургер */}
          <li>
            <div className="hamburger-menu">
              <button
                type="button"
                className="menu__toggle"
                aria-label="Открыть меню"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((v) => !v)}
              >
                ☰
              </button>
              <ul className={`menu__box ${menuOpen ? "menu__box--open" : ""}`}>
                {burgerItems.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="menu__item" onClick={() => setMenuOpen(false)}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        </ul>
      </div>
    </nav>
  );
};

export default NavBar;
