import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../services/api";
import { getToken, setToken } from "../services/auth";
import { setOrganizationId } from "../services/organization";
import { cabinetPath } from "../services/profile";
import { finishBilimtrackLogin, restartBilimtrackLogin } from "../services/bilimtrack";
import { Alert, Loading } from "../components/ui";

// Вход по токену в адресе (Google).
async function finishTokenLogin(token) {
  setOrganizationId(null);
  setToken(token);
  try {
    const { data } = await api.get("/api/me");
    return cabinetPath(data);
  } catch (err) {
    throw new Error(`Ошибка /api/me: ${err.response?.status} ${err.response?.data?.message}`);
  }
}

export default function OAuthSuccess() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    const token = searchParams.get("token");
    const code = searchParams.get("code");
    let result;

    if (code) {
      // Одноразовый код не должен оставаться в адресе и истории.
      window.history.replaceState(window.history.state, "", window.location.pathname);
      result = finishBilimtrackLogin(code, searchParams.get("state"));
    } else if (token) {
      result = finishTokenLogin(token);
    } else {
      result = Promise.resolve(getToken() ? "/private_office" : "/");
    }

    result
      .then((path) => { if (active) navigate(path, { replace: true }); })
      .catch((err) => { if (active) setError(err); });

    return () => { active = false; };
  }, [searchParams, navigate]);

  return (
    <div className="rp-page rp-root rp-center">
      <div className="rp-card">
        <div className="rp-card__body rp-stack">
          <h1 className="rp-card__title">{error ? "Не удалось войти" : "Выполняется вход"}</h1>
          {error ? (
            <>
              <Alert kind="error">{error.message}</Alert>
              {searchParams.get("code") && (
                <button type="button" className="rp-btn rp-btn--primary rp-btn--block" onClick={restartBilimtrackLogin}>
                  {error.restart ? "Войти заново" : "Повторить"}
                </button>
              )}
            </>
          ) : (
            <Loading>Обрабатываем вход…</Loading>
          )}
        </div>
      </div>
    </div>
  );
}
