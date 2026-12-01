import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import NavBar from "../components/NavBar";
import api from "../services/api";
// Kept for its global .main/.contents rules, which other pages still rely on
import "./Home.css";

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || "https://api.pps.makalabox.com";
const SKELETON_COUNT = 4;

const ArrowIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 10h11M11 5.5L15.5 10 11 14.5" />
  </svg>
);

// Placeholder card shown while organizations load
const OrgCardSkeleton = () => (
  <div className="rp-org-card" aria-hidden="true">
    <div className="rp-org-card__media" style={{ background: "var(--surface)", display: "grid", placeItems: "center" }}>
      <div className="rp-skeleton" style={{ width: 96, height: 96, borderRadius: "50%" }} />
    </div>
    <div className="rp-org-card__body">
      <div className="rp-org-card__main">
        <div className="rp-skeleton" style={{ width: "60%", height: 16, margin: "3px 0 8px" }} />
        <div className="rp-skeleton" style={{ width: "85%", height: 12 }} />
      </div>
    </div>
  </div>
);

function Home() {
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/api/organizations")
      .then((res) => {
        const items = Array.isArray(res.data)
          ? res.data
          : (res.data?.["hydra:member"] ?? res.data?.member ?? []);

        setOrganizations(items);
      })
      .catch((err) => {
        console.error("Ошибка загрузки организаций:", err);
        setError("Не удалось загрузить организации");
      })
      .finally(() => setLoading(false));
  }, []);

  const getOrgPath = (org) => `/organization/${org.id}`;

  const getOrgPhotoUrl = (org) => {
    if (org.photoUrl) {
      // Already absolute or relative to the API origin
      return org.photoUrl.startsWith("http") ? org.photoUrl : `${API_ORIGIN}${org.photoUrl}`;
    }

    if (org.photoFilename) {
      return `${API_ORIGIN}/uploads/organizations/${org.photoFilename}`;
    }

    return null;
  };

  return (
    <div className="rp-page rp-root">
      <NavBar />

      <main className="rp-container">
        <header className="rp-page-head">
          <div>
            <p className="rp-page-head__eyebrow">Рейтинг профессорско-преподавательского состава</p>
            <h1 className="rp-page-head__title">Выберите организацию</h1>
          </div>
        </header>

        {error && (
          <div className="rp-alert rp-alert--error" role="alert" style={{ marginBottom: 20 }}>
            <div className="rp-alert__body" style={{ paddingTop: 0 }}>
              <span className="rp-alert__title">{error}</span>
              <span className="rp-alert__text">Проверьте подключение и обновите страницу.</span>
            </div>
          </div>
        )}

        {!loading && !error && organizations.length === 0 && (
          <div className="rp-empty">Организации пока не добавлены</div>
        )}

        <div className="rp-org-grid">
          {loading && Array.from({ length: SKELETON_COUNT }, (_, i) => <OrgCardSkeleton key={i} />)}

          {!loading && organizations.map((org) => {
            const img = getOrgPhotoUrl(org);

            return (
              <Link key={org.id} to={getOrgPath(org)} className="rp-org-card">
                <div className="rp-org-card__media">
                  {img ? (
                    <img className="rp-org-card__img" src={img} alt="" loading="lazy" />
                  ) : (
                    <div className="rp-org-card__img" style={{ display: "grid", placeItems: "center", color: "var(--navy-700)", font: "700 28px/1 var(--font-sans)" }}>
                      {org.name?.slice(0, 2) ?? "—"}
                    </div>
                  )}
                </div>
                <div className="rp-org-card__body">
                  <div className="rp-org-card__main">
                    <div className="rp-org-card__text">{org.name}</div>
                  </div>
                  <span className="rp-org-card__go"><ArrowIcon /></span>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}

export default Home;
