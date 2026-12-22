import { Link } from "react-router-dom";
import { Page } from "../../../components/ui";
import useUnitTerms from "../../../hooks/useUnitTerms";
import useUserRole from "../../../hooks/useUserRole";
import useAuthToken from "../../../hooks/useAuthToken";

const sections = (terms) => [
  { to: "/admin/years", title: "Управление годами", desc: "Учебные годы и текущий период." },
  { to: "/admin/organization", title: `Организации и ${terms.Units.toLowerCase()}`, desc: "Справочник организаций и их подразделений." },
  { to: "/admin/directors", title: terms.headsOfUnits, desc: "Назначение руководителей подразделений." },
  { to: "/admin/positions", title: "Должности", desc: "Справочник должностей преподавателей." },
  { to: "/admin/teacher-questions", title: "Вопросы преподавателей", desc: "Этапы, разделы и вопросы анкеты." },
  { to: "/admin/institute-questions", title: `Вопросы ${terms.unitsGen}`, desc: "Анкета для руководителей подразделений." },
  { to: "/admin/awards", title: "Награды преподавателей", desc: "Просмотр и модерация наград." },
  { to: "/admin/institute-awards", title: `Награды ${terms.unitsGen}`, desc: `Просмотр и модерация наград ${terms.unitsGen}.` },
  { to: "/admin/experts", title: "Эксперты", desc: "Назначение экспертов и их права." },
];

const usersSection = { to: "/admin/users", title: "Пользователи", desc: "Роли и заявки на связь с Bilimtrack." };

function Admin() {
  const terms = useUnitTerms();
  const { isSuperAdmin } = useUserRole(useAuthToken());
  const cards = isSuperAdmin ? [...sections(terms), usersSection] : sections(terms);
  return (
    <Page eyebrow="Рейтинг ППС" title="Панель администратора">
      <div className="rp-org-grid">
        {cards.map((sec) => (
          <Link key={sec.to} to={sec.to} className="rp-card rp-card--interactive rp-section-link">
            <div className="rp-card__body">
              <h2 className="rp-card__title">{sec.title}</h2>
              <p className="rp-card__sub">{sec.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </Page>
  );
}

export default Admin;
