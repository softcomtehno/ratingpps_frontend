import { useEffect, useState } from "react";
import api, { API_BASE_URL } from "../../services/api";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Page } from "../../components/ui";
import { clearToken, getToken, setToken } from "../../services/auth";
import { setOrganizationId } from "../../services/organization";
import { cabinetPath } from "../../services/profile";

function Authorization() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!getToken());
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) return;

    setOrganizationId(null);
    setToken(token);
    setIsLoggedIn(true);

    api
      .get("/api/me")
      .then((res) => {
        navigate(cabinetPath(res.data));
      })
      .catch(() => navigate("/"));
  }, [searchParams, navigate]);

  const handleLogout = () => {
    clearToken();
    setIsLoggedIn(false);
    navigate("/");
  };

  const googleLogin = () => {
    window.location.href = `${API_BASE_URL}/api/auth/google`;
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
              <button onClick={googleLogin} className="rp-btn rp-btn--google rp-btn--lg rp-btn--block" type="button">
                Войти через Google
              </button>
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
