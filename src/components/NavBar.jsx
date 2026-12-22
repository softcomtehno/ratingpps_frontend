import { useEffect, useRef, useState } from "react";
import api from '../services/api';
import { Link, useLocation } from "react-router-dom";
import useAuthToken from "../hooks/useAuthToken";
import useTheme from "../hooks/useTheme";
import { rolesOf } from "../hooks/useUserRole";
import { getOrganizationId, reconcileOrganization, setOrganizationId } from "../services/organization";
import { unitTerms } from "../utils/terms";

// Logo lives in /public; the file name has a space, so encode it for the URL
const LOGO_SRC = encodeURI("/logo Int.png");

// Burger menu items per role. "Авторизация" goes last, after a separator.
const menuByRole = {
  visitor: [],
  teacher: [{ to: "/private_office", label: "Личный кабинет" }],
  director: [
    { to: "/private_office", label: "Личный кабинет" },
    { to: "/director" },
  ],
  admin: [
    { to: "/private_office", label: "Личный кабинет" },
    { to: "/admin", label: "Админ Панель" },
  ],
  expert: [
    { to: "/private_office", label: "Личный кабинет" },
    { to: "/expert", label: "Панель эксперта" },
  ],
};

// Links always visible in the bar
const barLinks = [
  { to: "/", label: "Главная" },
  { to: "/LPPS", label: "Список ППС" },
];

const NavBar = () => {
  const [roles, setRoles] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [organizationId, setOrganizationIdState] = useState(getOrganizationId());
  const [menuOpen, setMenuOpen] = useState(false);
  const [orgOpen, setOrgOpen] = useState(false);
  const orgRef = useRef(null);
  const token = useAuthToken();
  const [theme, toggleTheme] = useTheme();
  const { pathname } = useLocation();
  const navRef = useRef(null);

  useEffect(() => {
    const load = async () => {
      try {
        // Без заголовка организации: сохранённый выбор мог устареть, и тогда
        // бэкенд отказал бы в самом запросе, который нужен, чтобы его поправить.
        const res = await api.get("/api/get/role", { skipOrganization: true });
        const available = res?.data?.organizations ?? [];
        setRoles(rolesOf(res?.data));
        setOrganizations(available);

        const before = getOrganizationId();
        const chosen = reconcileOrganization(available);
        setOrganizationIdState(chosen);
        // Страница уже могла загрузить данные без выбранной организации.
        if (chosen !== before && getOrganizationId() === chosen) {
          window.location.reload();
        }
      } catch {
        setRoles([]);
        setOrganizations([]);
      }
    };

    load();
  }, [token]);

  // Close the dropdown on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) setMenuOpen(false);
    };
    const onKey = (e) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  // Close the dropdown after navigation
  useEffect(() => { setMenuOpen(false); setOrgOpen(false); }, [pathname]);

  // Close the organization list on outside click or Escape
  useEffect(() => {
    if (!orgOpen) return undefined;
    const onClick = (e) => {
      if (orgRef.current && !orgRef.current.contains(e.target)) setOrgOpen(false);
    };
    const onKey = (e) => { if (e.key === "Escape") setOrgOpen(false); };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [orgOpen]);

  const canSwitch = organizations.length > 1;
  const currentOrg = organizations.find((o) => String(o.id) === String(organizationId));

  const switchOrganization = (value) => {
    setOrgOpen(false);
    if (String(value) === String(organizationId)) return;
    setOrganizationId(value);
    window.location.reload();
  };

  // Панель руководителя называется по типу его организации.
  const headPanel = unitTerms((currentOrg ?? organizations[0])?.type).headPanel;
  // Пункты всех ролей без повторов, в порядке menuByRole.
  const merged = Object.keys(menuByRole).filter((role) => roles.includes(role)).flatMap((role) => menuByRole[role]);
  const items = [...new Map(merged.map((item) => [item.to, item])).values()].map((item) =>
    item.to === "/director" ? { ...item, label: headPanel } : item
  );
  const current = (to) => (pathname === to ? "page" : undefined);

  return (
    <nav className="rp-nav rp-root" ref={navRef} aria-label="Основная навигация">
      <div className="rp-nav__in">
        <Link to="/" className="rp-nav__brand">
          <span className="rp-nav__mark"><img src={LOGO_SRC} alt="" /></span>
          <span className="rp-nav__title">Рейтинг ППС</span>
        </Link>

        <ul className="rp-nav__list">
          {barLinks.map((link) => (
            <li key={link.to} className="rp-nav__bar-link">
              <Link to={link.to} className="rp-nav__link" aria-current={current(link.to)}>
                {link.label}
              </Link>
            </li>
          ))}
          {canSwitch && (
            <li className="rp-nav__org" ref={orgRef}>
              <button
                type="button"
                className="rp-nav__org-btn"
                aria-haspopup="listbox"
                aria-expanded={orgOpen}
                aria-label="Организация"
                onClick={() => { setOrgOpen((v) => !v); setMenuOpen(false); }}
              >
                <span className="rp-nav__org-value">{currentOrg?.name ?? "Выберите организацию"}</span>
                <svg className="rp-nav__org-chevron" width="14" height="14" viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {orgOpen && (
                <ul className="rp-nav__org-list" role="listbox" aria-label="Организация">
                  {organizations.map((o) => {
                    const active = String(o.id) === String(organizationId);
                    return (
                      <li key={o.id} role="presentation">
                        <button
                          type="button"
                          role="option"
                          aria-selected={active}
                          className="rp-nav__org-option"
                          onClick={() => switchOrganization(o.id)}
                        >
                          <span>{o.name}</span>
                          {active && <span className="rp-nav__org-check" aria-hidden="true">✓</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          )}
          <li>
            <button
              type="button"
              className="rp-nav__toggle"
              aria-label={theme === "dark" ? "Включить светлую тему" : "Включить тёмную тему"}
              title={theme === "dark" ? "Светлая тема" : "Тёмная тема"}
              onClick={toggleTheme}
            >
              {theme === "dark" ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
                </svg>
              )}
            </button>
          </li>
          <li>
            <button
              type="button"
              className="rp-nav__toggle"
              aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"}
              aria-expanded={menuOpen}
              aria-controls="rp-nav-menu"
              onClick={() => { setMenuOpen((v) => !v); setOrgOpen(false); }}
            >
              {/* Burger glyph, same shape as src/img/burger.svg */}
              <svg width="18" height="10" viewBox="0 0 34 18" fill="#fff" aria-hidden="true">
                <rect width="34" height="2" rx="1" />
                <rect x="13" y="8" width="21" height="2" rx="1" />
                <rect y="16" width="34" height="2" rx="1" />
              </svg>
            </button>
          </li>
        </ul>

        {/* Dropdown sits inside the bar row so it aligns with the bar's right edge */}
        {menuOpen && (
          <ul className="rp-nav__menu" id="rp-nav-menu">
            {/* На телефоне ссылки из шапки живут в меню */}
            {barLinks.map((link) => (
              <li key={link.to} className="rp-nav__phone-only">
                <Link to={link.to} className="rp-nav__item" aria-current={current(link.to)}>
                  {link.label}
                </Link>
              </li>
            ))}
            <li className="rp-nav__sep rp-nav__phone-only" role="separator" />
            {items.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="rp-nav__item" aria-current={current(item.to)}>
                  {item.label}
                </Link>
              </li>
            ))}
            {items.length > 0 && <li className="rp-nav__sep" role="separator" />}
            <li>
              <Link to="/Authorization" className="rp-nav__item" aria-current={current("/Authorization")}>
                Авторизация
              </Link>
            </li>
          </ul>
        )}
      </div>
    </nav>
  );
};

export default NavBar;
