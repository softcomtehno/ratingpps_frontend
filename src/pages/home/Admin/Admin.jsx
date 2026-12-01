import { Link } from "react-router-dom";
import { Page } from "../../../components/ui";

const SECTIONS = [
  { to: "/admin/years", title: "Управление годами", desc: "Учебные годы и текущий период." },
  { to: "/admin/organization", title: "Организации и институты", desc: "Справочник организаций и их институтов." },
  { to: "/admin/directors", title: "Директора институтов", desc: "Назначение директоров." },
  { to: "/admin/positions", title: "Должности", desc: "Справочник должностей преподавателей." },
  { to: "/admin/teacher-questions", title: "Вопросы преподавателей", desc: "Этапы, разделы и вопросы анкеты." },
  { to: "/admin/institute-questions", title: "Вопросы институтов", desc: "Анкета для директоров институтов." },
  { to: "/admin/awards", title: "Награды преподавателей", desc: "Просмотр и модерация наград." },
  { to: "/admin/institute-awards", title: "Награды институтов", desc: "Просмотр и модерация наград институтов." },
  { to: "/admin/experts", title: "Эксперты", desc: "Назначение экспертов и их права." },
];

function Admin() {
  return (
    <Page eyebrow="Рейтинг ППС" title="Панель администратора">
      <div className="rp-org-grid">
        {SECTIONS.map((sec) => (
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
