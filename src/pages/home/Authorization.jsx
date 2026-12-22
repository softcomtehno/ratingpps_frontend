import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Page } from "../../components/ui";
import { clearToken, getToken } from "../../services/auth";

function Authorization() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!getToken());
  const navigate = useNavigate();

  const handleLogout = () => {
    clearToken();
    setIsLoggedIn(false);
    navigate("/");
  };

  return (
    <Page narrow title="Авторизация" eyebrow="Рейтинг ППС">
      <section className="rp-card">
        <div className="rp-card__body rp-stack">
          {!isLoggedIn ? (
            <>
              <p className="rp-muted-text">Преподаватели входят с аккаунтом Bilimtrack.</p>
              <Link to="/login/bilimtrack" className="rp-btn rp-btn--primary rp-btn--lg rp-btn--block">
                Войти через Bilimtrack
              </Link>
            </>
          ) : (
            <>
              <p className="rp-muted-text">Вы уже авторизованы в системе.</p>
              <button onClick={handleLogout} className="rp-btn rp-btn--outline rp-btn--lg rp-btn--block" type="button">
                Выйти
              </button>
            </>
          )}
        </div>
      </section>
    </Page>
  );
}

export default Authorization;
