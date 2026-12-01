import { Link } from "react-router-dom";
import { Page } from "../components/ui";

function PageNotFound() {
  return (
    <Page narrow title="Страница не найдена" eyebrow="Ошибка 404">
      <div className="rp-card">
        <div className="rp-card__body rp-stack">
          <p className="rp-muted-text">Такой страницы нет или она была перенесена.</p>
          <div><Link to="/" className="rp-btn rp-btn--primary">На главную</Link></div>
        </div>
      </div>
    </Page>
  );
}

export default PageNotFound;
