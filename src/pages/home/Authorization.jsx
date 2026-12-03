import { useEffect, useState } from "react";
import api, { API_BASE_URL } from "../../services/api";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Page } from "../../components/ui";
import { clearToken, getToken, setToken } from "../../services/auth";

function Authorization() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!getToken());
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) return;

    setToken(token);
    setIsLoggedIn(true);

    api
      .get("/api/me")
      .then((res) => {
        const t = res.data;
        if (!t.firstName || !t.teacherOrganizations?.length) navigate("/teacher/step2");
        else navigate("/private_office");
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
              <p className="rp-muted-text">Вход в систему осуществляется через Google-аккаунт.</p>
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
