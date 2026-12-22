import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getToken } from "../services/auth";
import { finishBilimtrackLogin, restartBilimtrackLogin } from "../services/bilimtrack";
import { Alert, Loading } from "../components/ui";

export default function OAuthSuccess() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    const code = searchParams.get("code");
    let result;

    if (code) {
      result = finishBilimtrackLogin(code, searchParams.get("state"));
    } else {
      result = Promise.resolve(getToken() ? "/private_office" : "/");
    }

    result
      .then((path) => { if (active) navigate(path, { replace: true }); })
      .catch((err) => { if (active) setError(err); });

    return () => { active = false; };
  }, [searchParams, navigate]);

  const retry = () => {
    try {
      restartBilimtrackLogin();
    } catch (err) {
      setError(err);
    }
  };

  return (
    <div className="rp-page rp-root rp-center">
      <div className="rp-card">
        <div className="rp-card__body rp-stack">
          <h1 className="rp-card__title">{error ? "Не удалось войти" : "Выполняется вход"}</h1>
          {error ? (
            <>
              <Alert kind="error">{error.message}</Alert>
              {searchParams.get("code") && (
                <button type="button" className="rp-btn rp-btn--primary rp-btn--block" onClick={retry}>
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
