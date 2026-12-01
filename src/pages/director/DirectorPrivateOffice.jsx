import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import NavBar from "../../components/NavBar";
import DirectorStageNav from "../../components/DirectorStageNav";
import api from "../../services/api";
import { clearToken } from "../../services/auth";
import useAuthToken from "../../hooks/useAuthToken";

function DirectorPrivateOffice() {
  const navigate = useNavigate();

  const token = useAuthToken();

  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState(null);

  const [profile, setProfile] = useState(null);
  const [editMode, setEditMode] = useState(false);

  const [editValues, setEditValues] = useState({
    firstName: "",
    lastName: "",
    middleName: "",
    email: "",
    positionId: "",
    institutes: [
      {
        organizationId: "",
        organizationName: "",
        instituteId: "",
        instituteName: "",
        isActive: false,
        isRegular: false,
      },
    ],
  });

  const [positions, setPositions] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [institutesMap, setInstitutesMap] = useState({});

  useEffect(() => {
    let mounted = true;
    const loadDictionaries = async () => {
      try {
        const [posRes, orgRes] = await Promise.all([
          api.get("/api/positions"),
          api.get("/api/organizations"),
        ]);
        if (!mounted) return;
        setPositions(Array.isArray(posRes.data) ? posRes.data : []);
        setOrganizations(Array.isArray(orgRes.data) ? orgRes.data : []);
      } catch (e) {
        // not critical
      }
    };
    loadDictionaries();
    return () => { mounted = false; };
  }, []);

  const normalizeProfile = (data) => {
    const user = Array.isArray(data) ? data[0] : data;
    if (!user) return null;
    return {
      id: user.id,
      firstName: user.firstName ?? "",
      lastName: user.lastName ?? "",
      middleName: user.middleName ?? "",
      email: user.email ?? "",
      position: user.position ?? "",
      positionId: user.positionId ?? "",
      institutes: Array.isArray(user.institutes) ? user.institutes : [],
    };
  };

  const fillEditValuesFromProfile = (p) => {
    setEditValues({
      firstName: p?.firstName ?? "",
      lastName: p?.lastName ?? "",
      middleName: p?.middleName ?? "",
      email: p?.email ?? "",
      positionId: p?.positionId ?? "",
      institutes:
        p?.institutes?.length > 0
          ? p.institutes.map((inst) => ({
            organizationId: inst.organizationId ?? "",
            organizationName: inst.organizationName ?? "",
            instituteId: inst.instituteId ?? "",
            instituteName: inst.instituteName ?? "",
            isActive: !!inst.isActive,
            isRegular: !!inst.isRegular,
          }))
          : [{ organizationId: "", organizationName: "", instituteId: "", instituteName: "", isActive: false, isRegular: false }],
    });
  };

  useEffect(() => {
    const orgIds = [...new Set((editValues.institutes || []).map((i) => i.organizationId).filter(Boolean))];
    if (orgIds.length === 0) { setInstitutesMap({}); return; }
    const load = async () => {
      try {
        const data = await Promise.all(
          orgIds.map((orgId) => api.get(`/api/organizations/${orgId}/institutes`).then((r) => ({ orgId, list: r.data })))
        );
        const map = {};
        data.forEach(({ orgId, list }) => { map[orgId] = list; });
        setInstitutesMap((prev) => ({ ...prev, ...map }));
      } catch (e) { /* ignore */ }
    };
    load();
  }, [editValues.institutes]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      if (!token) { setProfile(null); setEditMode(false); setLoading(false); return; }
      try {
        const res = await api.get("/api/teacher/name", { headers: { Authorization: `Bearer ${token}` } });
        const p = normalizeProfile(res.data);
        setProfile(p);
        fillEditValuesFromProfile(p);
        const hasBasic = (p?.firstName ?? "").trim() && (p?.lastName ?? "").trim() && (p?.email ?? "").trim() && (p?.institutes?.length ?? 0) > 0;
        setEditMode(!hasBasic);
      } catch (e) {
        setProfile(null);
        setEditMode(true);
        setError("Ошибка загрузки данных пользователя. Попробуйте снова.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token]);

  const handleBack = useCallback(() => {
    if (editMode) {
      if (profile) fillEditValuesFromProfile(profile);
      setEditMode(false);
      setError(null);
      return;
    }
    navigate(-1);
  }, [editMode, navigate, profile]);

  const handleEdit = useCallback(() => { setEditMode(true); setError(null); }, []);

  const handleInputChange = (field, value) => {
    setEditValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleInstituteChange = (idx, field, value) => {
    setEditValues((prev) => {
      const updated = prev.institutes.map((inst, i) => {
        if (i !== idx) return inst;
        if (field === "organizationId") {
          const org = organizations.find((o) => String(o.id) === String(value));
          return { ...inst, organizationId: value, organizationName: org?.name ?? "", instituteId: "", instituteName: "" };
        }
        if (field === "instituteId") {
          const list = institutesMap[inst.organizationId] || [];
          const ins = list.find((item) => String(item.id) === String(value));
          return { ...inst, instituteId: value, instituteName: ins?.name ?? "" };
        }
        return { ...inst, [field]: value };
      });
      return { ...prev, institutes: updated };
    });
  };

  const handleInstituteCheckbox = (idx, field) => {
    setEditValues((prev) => ({
      ...prev,
      institutes: prev.institutes.map((inst, i) => (i === idx ? { ...inst, [field]: !inst[field] } : inst)),
    }));
  };

  const handleAddInstitute = () => {
    setEditValues((prev) => ({
      ...prev,
      institutes: [...prev.institutes, { organizationId: "", organizationName: "", instituteId: "", instituteName: "", isActive: false, isRegular: false }],
    }));
  };

  const handleRemoveInstitute = (idx) => {
    setEditValues((prev) => ({
      ...prev,
      institutes: prev.institutes.length > 1 ? prev.institutes.filter((_, i) => i !== idx) : prev.institutes,
    }));
  };

  const validate = () => {
    if (!editValues.lastName.trim() || !editValues.firstName.trim()) return "Заполните Фамилию и Имя.";
    if (!Array.isArray(editValues.institutes) || editValues.institutes.length === 0) return "Добавьте хотя бы один институт.";
    const bad = editValues.institutes.some((i) => !String(i.organizationName ?? "").trim() || !String(i.instituteName ?? "").trim());
    if (bad) return "Заполните Учреждение и Институт для каждого места.";
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const msg = validate();
    if (msg) { setError(msg); return; }
    setSubmitLoading(true);
    try {
      const payload = {
        id: parseInt(profile?.id, 10) || 0,
        firstName: String(editValues.firstName).trim(),
        lastName: String(editValues.lastName).trim(),
        middleName: String(editValues.middleName).trim(),
        email: String(editValues.email).trim(),
        positionId: parseInt(editValues.positionId, 10) || 0,
        institutes: editValues.institutes.map((i) => ({
          organizationId: parseInt(i.organizationId, 10) || 0,
          organizationName: String(i.organizationName ?? "").trim(),
          instituteId: parseInt(i.instituteId, 10) || 0,
          instituteName: String(i.instituteName ?? "").trim(),
          isRegular: i.isRegular === true,
        })),
      };
      await api.post("/api/teacher/profile/update", payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      const res = await api.get("/api/teacher/name", { headers: { Authorization: `Bearer ${token}` } });
      const p = normalizeProfile(res.data);
      setProfile(p);
      fillEditValuesFromProfile(p);
      setEditMode(false);
    } catch (e2) {
      const msg2 = e2.response?.data?.message || (Array.isArray(e2.response?.data?.violations) ? e2.response.data.violations.map((v) => v.message).join("; ") : null) || "Ошибка при сохранении данных. Попробуйте еще раз.";
      setError(msg2);
    } finally {
      setSubmitLoading(false);
    }
  };

  const initials = `${(profile?.lastName ?? "").trim().charAt(0)}${(profile?.firstName ?? "").trim().charAt(0)}`.toUpperCase() || "?";
  const fullName = [profile?.lastName, profile?.firstName, profile?.middleName].filter((v) => (v ?? "").trim()).join(" ");
  const positionName = positions.find((p) => String(p.id) === String(profile?.positionId))?.name || profile?.position || "";

  const field = (label, value, full = false) => (
    <div className={`rp-field${full ? " rp-field--full" : ""}`}>
      <span className="rp-field__label">{label}</span>
      <span className={`rp-field__value${value ? "" : " rp-field__value--empty"}`}>{value || "Не указано"}</span>
    </div>
  );

  return (
    <div className="rp-page rp-root">
      <NavBar />

      <main className="rp-container">
        <header className="rp-page-head">
          <div>
            <p className="rp-page-head__eyebrow">Кабинет директора</p>
            <h1 className="rp-page-head__title">Личные данные</h1>
          </div>
        </header>

        <div className="rp-stack">
          <DirectorStageNav />

          {loading ? (
            <div className="rp-card">
              <div className="rp-loading" role="status">
                <span className="rp-spinner" aria-hidden="true" />
                Загрузка данных…
              </div>
            </div>
          ) : error && !editMode ? (
            <div className="rp-alert rp-alert--error" role="alert">
              <div className="rp-alert__body"><span className="rp-alert__text">{error}</span></div>
            </div>
          ) : profile && !editMode ? (
            /* ======== VIEW MODE ======== */
            <section className="rp-card">
              <div className="rp-card__body">
                <div className="rp-profile">
                  <div className="rp-profile__avatar" aria-hidden="true">{initials}</div>
                  <div>
                    <h2 className="rp-profile__name">{fullName || "Без имени"}</h2>
                    <div className="rp-profile__meta">
                      {positionName && <span className="rp-badge rp-badge--brand">{positionName}</span>}
                    </div>
                  </div>
                </div>

                <div className="rp-section-label">Контакты</div>
                <div className="rp-field-grid">
                  {field("Фамилия", profile.lastName)}
                  {field("Имя", profile.firstName)}
                  {field("Отчество", profile.middleName)}
                  {field("Email", profile.email)}
                  {field("Должность", positionName, true)}
                </div>

                <div className="rp-section-label">Институты</div>
                {profile.institutes?.length > 0 ? (
                  <div className="rp-list">
                    {profile.institutes.map((inst, idx) => (
                      <div className="rp-list-card" key={inst.instituteId ?? idx}>
                        <div className="rp-list-card__main">
                          <div className="rp-list-card__title">{inst.instituteName || "—"}</div>
                          <div className="rp-list-card__sub">{inst.organizationName || "—"}</div>
                        </div>
                        <div className="rp-list-card__aside">
                          <span className={`rp-badge ${inst.isRegular ? "rp-badge--regular" : "rp-badge--inactive"}`}>
                            {inst.isRegular ? "Штатный" : "Внештатный"}
                          </span>
                          <span className="rp-badge rp-badge--brand">Директор</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rp-empty">Нет информации об институтах.</div>
                )}
              </div>
              <div className="rp-card__foot">
                {profile.id && (
                  <Link to={`/user/${profile.id}`} className="rp-btn rp-btn--outline">Моя учётная запись</Link>
                )}
                <Link to="/Authorization" onClick={clearToken} className="rp-btn rp-btn--outline">Выйти</Link>
                <button type="button" onClick={handleBack} className="rp-btn rp-btn--outline">Назад</button>
                <button type="button" onClick={handleEdit} className="rp-btn rp-btn--primary">Редактировать</button>
              </div>
            </section>
          ) : (
            /* ======== EDIT MODE ======== */
            <form onSubmit={handleSubmit} className="rp-card">
              <div className="rp-card__body">
                <div className="rp-form-grid">
                  <div className="rp-form-group">
                    <label className="rp-label" htmlFor="po-last">Фамилия<span className="rp-required">*</span></label>
                    <input id="po-last" type="text" className="rp-input" value={editValues.lastName} onChange={(e) => handleInputChange("lastName", e.target.value)} placeholder="Введите фамилию" required />
                  </div>
                  <div className="rp-form-group">
                    <label className="rp-label" htmlFor="po-first">Имя<span className="rp-required">*</span></label>
                    <input id="po-first" type="text" className="rp-input" value={editValues.firstName} onChange={(e) => handleInputChange("firstName", e.target.value)} placeholder="Введите имя" required />
                  </div>
                  <div className="rp-form-group">
                    <label className="rp-label" htmlFor="po-middle">Отчество</label>
                    <input id="po-middle" type="text" className="rp-input" value={editValues.middleName} onChange={(e) => handleInputChange("middleName", e.target.value)} placeholder="Введите отчество" />
                  </div>
                  <div className="rp-form-group">
                    <label className="rp-label" htmlFor="po-email">Email</label>
                    <input id="po-email" type="email" className="rp-input" value={editValues.email} readOnly disabled />
                    <span className="rp-hint">Email нельзя изменить</span>
                  </div>
                  <div className="rp-form-group rp-form-group--full">
                    <label className="rp-label" htmlFor="po-position">Должность</label>
                    <div className="rp-control rp-control--select">
                      <select id="po-position" className="rp-input rp-select" value={editValues.positionId} onChange={(e) => handleInputChange("positionId", e.target.value)}>
                        <option value="">Выберите должность</option>
                        {positions.map((p) => (
                          <option key={p.id} value={p.id}>{p.name} {p.reduction ? `(${p.reduction})` : ""}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="rp-section-label">Институты</div>

                <div className="rp-stack">
                  {editValues.institutes.map((inst, idx) => (
                    <div className="rp-list-card rp-institute-edit" key={idx}>
                      <div className="rp-institute-edit__head">
                        <span className="rp-badge rp-badge--brand">Место работы {idx + 1}</span>
                        {editValues.institutes.length > 1 && (
                          <button type="button" onClick={() => handleRemoveInstitute(idx)} className="rp-icon-btn" aria-label={`Удалить место работы ${idx + 1}`} title="Удалить">✕</button>
                        )}
                      </div>
                      <div className="rp-form-grid">
                        <div className="rp-form-group">
                          <label className="rp-label" htmlFor={`po-org-${idx}`}>Учреждение<span className="rp-required">*</span></label>
                          <div className="rp-control rp-control--select">
                            <select id={`po-org-${idx}`} className="rp-input rp-select" value={inst.organizationId} onChange={(e) => handleInstituteChange(idx, "organizationId", e.target.value)} required>
                              <option value="">Выберите организацию</option>
                              {organizations.map((o) => (<option key={o.id} value={o.id}>{o.name}</option>))}
                            </select>
                          </div>
                        </div>
                        <div className="rp-form-group">
                          <label className="rp-label" htmlFor={`po-inst-${idx}`}>Институт<span className="rp-required">*</span></label>
                          <div className="rp-control rp-control--select">
                            <select id={`po-inst-${idx}`} className="rp-input rp-select" value={inst.instituteId} onChange={(e) => handleInstituteChange(idx, "instituteId", e.target.value)} required disabled={!inst.organizationId}>
                              <option value="">Выберите институт</option>
                              {(institutesMap[inst.organizationId] || []).map((ins) => (<option key={ins.id} value={ins.id}>{ins.name}</option>))}
                            </select>
                          </div>
                        </div>
                      </div>
                      <label className="rp-checkbox">
                        <input type="checkbox" checked={!!inst.isRegular} onChange={() => handleInstituteCheckbox(idx, "isRegular")} />
                        <span className="rp-checkbox__box" />
                        Штатный сотрудник
                      </label>
                    </div>
                  ))}

                  <button type="button" className="rp-btn rp-btn--dashed" onClick={handleAddInstitute}>+ Добавить институт</button>
                </div>

                {error && <div className="rp-alert rp-alert--error" role="alert" style={{ marginTop: "var(--space-4)" }}><div className="rp-alert__body"><span className="rp-alert__text">{error}</span></div></div>}
              </div>
              <div className="rp-card__foot">
                <button type="button" className="rp-btn rp-btn--outline" onClick={handleBack}>Отмена</button>
                <button type="submit" className="rp-btn rp-btn--primary" disabled={submitLoading} aria-busy={submitLoading}>
                  {submitLoading ? "Сохранение…" : "Сохранить"}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

export default DirectorPrivateOffice;
