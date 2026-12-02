import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Page, Loading, Alert } from "../components/ui";
import api from "../services/api";
import { unitTerms } from "../utils/terms";

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || "https://api.pps.makalabox.com";

function OrganizationPage() {
  const { id } = useParams();
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(true);

  const orgId = useMemo(() => Number(id), [id]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/api/organizations/${orgId}`);
        if (!cancelled) setOrg(res.data);
      } catch (e) {
        console.error("Ошибка загрузки организации:", e);
        if (!cancelled) setOrg(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (Number.isFinite(orgId) && orgId > 0) load();
    else {
      setLoading(false);
      setOrg(null);
    }

    return () => {
      cancelled = true;
    };
  }, [orgId]);

  const photoUrl = useMemo(() => {
    if (!org) return null;

    // если бэк отдаёт готовый url
    if (org.photoUrl) {
      const u = org.photoUrl.startsWith("http") ? org.photoUrl : `${API_ORIGIN}${org.photoUrl}`;
      return u;
    }

    // если бэк отдаёт только имя файла
    if (org.photoFilename) {
      return `${API_ORIGIN}/uploads/organizations/${org.photoFilename}`;
    }

    return null;
  }, [org]);

  const sections = org ? [
    { to: `/organization/${org.id}/teachers`, title: "Рейтинг преподавателей", desc: "Список преподавателей организации и их баллы." },
    { to: `/organization/${org.id}/institutes`, title: `Рейтинг ${unitTerms(org.type).unitsGen}`, desc: `Рейтинг ${unitTerms(org.type).unitsGen} внутри организации по баллам.` },
    { to: `/organization/${org.id}/awards-rating`, title: "Рейтинг по наградам", desc: "Рейтинг преподавателей организации по выбранной награде." },
    { to: `/organization/${org.id}/positions-rating`, title: "Рейтинг по должностям", desc: "Рейтинг преподавателей среди коллег на той же должности." },
  ] : [];

  return (
    <Page
      eyebrow="Выберите направление рейтинга для просмотра"
      title={org?.name ?? "Организация"}
      actions={<Link className="rp-btn rp-btn--outline rp-btn--sm" to="/">← Назад</Link>}
    >
      {loading && <Loading />}

      {!loading && !org && <Alert kind="error">Организация не найдена или нет доступа.</Alert>}

      {!loading && org && (
        <>
          {photoUrl && (
            <div className="rp-org-hero">
              <img className="rp-page-head__logo" src={photoUrl} alt={org.name} />
            </div>
          )}
          <div className="rp-org-grid">
            {sections.map((sec) => (
              <Link key={sec.to} to={sec.to} className="rp-card rp-card--interactive rp-section-link">
                <div className="rp-card__body">
                  <h2 className="rp-card__title">{sec.title}</h2>
                  <p className="rp-card__sub">{sec.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </Page>
  );
}

export default OrganizationPage;
