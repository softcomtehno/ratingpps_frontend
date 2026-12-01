import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Page, Alert } from "../../components/ui";
import api from "../../services/api";

function Registration() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    setError(null);
    api.post("/pps/sign-up", { username: name, password })
      .then((response) => {
        if (response.status >= 200 && response.status <= 204) navigate(-1);
      })
      .catch(() => setError("Не удалось зарегистрироваться. Попробуйте ещё раз."));
  }, [name, navigate, password]);

  return (
    <Page narrow title="Регистрация" eyebrow="Рейтинг ППС">
      <form onSubmit={handleSubmit} className="rp-card">
        <div className="rp-card__body rp-stack">
          <div className="rp-form-group">
            <label className="rp-label" htmlFor="reg-login">Логин</label>
            <input id="reg-login" type="text" className="rp-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Логин" autoComplete="username" />
          </div>
          <div className="rp-form-group">
            <label className="rp-label" htmlFor="reg-pass">Пароль</label>
            <input id="reg-pass" type={showPassword ? "text" : "password"} className="rp-input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Пароль" autoComplete="new-password" />
          </div>
          <label className="rp-checkbox">
            <input type="checkbox" checked={showPassword} onChange={() => setShowPassword((v) => !v)} />
            <span className="rp-checkbox__box" />
            Показать пароль
          </label>
          {error && <Alert kind="error">{error}</Alert>}
        </div>
        <div className="rp-card__foot">
          <button type="submit" className="rp-btn rp-btn--primary">Зарегистрироваться</button>
        </div>
      </form>
    </Page>
  );
}

export default Registration;
