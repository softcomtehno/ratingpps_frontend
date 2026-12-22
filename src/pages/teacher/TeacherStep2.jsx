import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import NavBar from '../../components/NavBar';
import useOrganizationLists from '../../hooks/useOrganizationLists';
import { Alert, Loading } from '../../components/ui';
import { unitTerms } from '../../utils/terms';
import Select from "../../components/Select";

export default function TeacherStep2() {
  const navigate = useNavigate();

  // Справочники
  const [organizations, setOrganizations] = useState([]);
  const [institutes, setInstitutes] = useState({}); // { orgId: [inst] }

  // Поля формы
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [middleName, setMiddleName] = useState('');
  // workplaces - каждый элемент: { organizationId, instituteId, positionId, regular }
  const [workplaces, setWorkplaces] = useState([
    { organizationId: '', instituteId: '', positionId: '', regular: true }
  ]);
  // profile: null, пока /api/me не загружен. Без него сохранять нельзя:
  // список мест работы заменяется целиком.
  const [profile, setProfile] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const positions = useOrganizationLists('positions', workplaces.map(w => w.organizationId));
  const typeOf = (organizationId) => organizations.find(o => String(o.id) === String(organizationId))?.type;
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState(null);

  // Загрузка справочников
  useEffect(() => {
    let mounted = true;

    api.get('/api/organizations')
      .then(r => mounted && setOrganizations(r.data));

    api.get('/api/me')
      .then(({ data }) => {
        if (!mounted) return;
        const existing = (data.teacherOrganizations || []).map(w => ({
          organizationId: String(w.organization?.id ?? ''),
          instituteId: String(w.institute?.id ?? ''),
          positionId: String(w.position?.id ?? ''),
          regular: Boolean(w.regular)
        }));
        const offered = (data.pendingWorkplaces || []).map(w => ({
          organizationId: String(w.organizationId),
          instituteId: String(w.instituteId ?? ''),
          positionId: '',
          regular: true
        }));
        const prefilled = [...existing, ...offered];
        setFirstName(data.firstName || '');
        setLastName(data.lastName || '');
        setMiddleName(data.middleName || '');
        if (prefilled.length) setWorkplaces(prefilled);
        setProfile(data);
        loadInstitutes(prefilled);
      })
      .catch(() => mounted && setLoadError(true));

    return () => { mounted = false };
  }, []);

  // Подгрузка институтов для выбранных организаций
  const loadInstitutes = async (wps) => {
    const orgIds = [...new Set(wps.map(w => w.organizationId).filter(Boolean))];
    if (orgIds.length === 0) {
      setInstitutes({});
      return;
    }
    const data = await Promise.all(
      orgIds.map(orgId =>
        api.get(`/api/organizations/${orgId}/institutes`)
          .then(r => ({ orgId, list: r.data }))
      )
    );
    const map = {};
    data.forEach(({ orgId, list }) => map[orgId] = list);
    setInstitutes(map);
  };

  // Управление workplaces
  const addWorkplace = () => {
    setWorkplaces([
      ...workplaces,
      { organizationId: '', instituteId: '', positionId: '', regular: true }
    ]);
  };

  const removeWorkplace = (idx) => {
    if (workplaces.length === 1) return;
    setWorkplaces(workplaces.filter((_, i) => i !== idx));
  };

  const changeWP = (idx, field, val) => {
    const w = [...workplaces];
    w[idx] = { ...w[idx], [field]: val };

    if (field === 'organizationId') {
      w[idx].instituteId = '';
      w[idx].positionId = '';
      loadInstitutes(w);
    }
    setWorkplaces(w);
  };

  // Валидация
  const isValidWorkplaces = () =>
    workplaces.length > 0 &&
    workplaces.every(w =>
      w.organizationId && w.instituteId && typeof w.regular === 'boolean'
    );

  // Отправка
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!firstName.trim() || !lastName.trim()) {
      setError('Проверьте, что все обязательные поля (Имя, Фамилия) заполнены.');
      return;
    }
    if (!isValidWorkplaces()) {
      setError('Проверьте, что для каждого места работы выбраны организация, подразделение и тип занятости.');
      return;
    }
    if (workplaces.some(w => !w.positionId && positions[w.organizationId]?.length > 0)) {
      setError('Укажите должность для каждого места работы.');
      return;
    }
    setSubmitLoading(true);
    try {
      await api.put('/api/me/registration-step2', {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        middleName: middleName.trim(),
        workplaces: workplaces.map(w => ({
          organizationId: Number(w.organizationId),
          instituteId: Number(w.instituteId),
          regular: Boolean(w.regular),
          positionId: Number(w.positionId) || null
        }))
      });
      navigate('/private_office');
    } catch (err) {
      const msg = err.response?.data?.violations
        ? err.response.data.violations.map(v => v.message).join('; ')
        : err.response?.data?.message || 'Ошибка сохранения';
      setError(msg);
    } finally {
      setSubmitLoading(false);
    }
  };

  const linked = Boolean(profile?.linked);
  // Пустые имя и фамилию оставляем доступными, иначе форму не отправить.
  const nameLocked = (field) => linked && Boolean(profile[field]);

  const select = (id, value, onChange, children, extra = {}) => (
    <Select id={id} value={value} onChange={onChange} {...extra}>
      {children}
    </Select>
  );

  return (
    <div className="rp-page rp-root">
      <NavBar />

      <main className="rp-container rp-container--narrow">
        <header className="rp-page-head">
          <div>
            <p className="rp-page-head__eyebrow">Добро пожаловать! Заполните основные данные, чтобы продолжить.</p>
            <h1 className="rp-page-head__title">Заполните профиль</h1>
          </div>
        </header>

        {loadError && <Alert kind="error">Не удалось загрузить профиль. Обновите страницу.</Alert>}
        {!loadError && !profile && <Loading />}

        {profile && (
        <form onSubmit={handleSubmit} className="rp-card">
          <div className="rp-card__body">
            <div className="rp-section-label">Личные данные</div>
            <div className="rp-form-grid">
              <div className="rp-form-group">
                <label className="rp-label" htmlFor="s2-last">Фамилия<span className="rp-required">*</span></label>
                <input id="s2-last" type="text" className="rp-input" value={lastName} onChange={e => setLastName(e.target.value)} readOnly={nameLocked('lastName')} placeholder="Иванов" required />
              </div>
              <div className="rp-form-group">
                <label className="rp-label" htmlFor="s2-first">Имя<span className="rp-required">*</span></label>
                <input id="s2-first" type="text" className="rp-input" value={firstName} onChange={e => setFirstName(e.target.value)} readOnly={nameLocked('firstName')} placeholder="Иван" required />
              </div>
              <div className="rp-form-group">
                <label className="rp-label" htmlFor="s2-middle">Отчество</label>
                <input id="s2-middle" type="text" className="rp-input" value={middleName} onChange={e => setMiddleName(e.target.value)} readOnly={linked} placeholder="Иванович" />
              </div>
              {linked && <span className="rp-hint rp-form-group--full">Меняется в Bilimtrack</span>}
            </div>

            <div className="rp-section-label">Места работы</div>

            <div className="rp-stack">
              {workplaces.map((wp, idx) => (
                <div className="rp-list-card rp-institute-edit" key={idx}>
                  <div className="rp-institute-edit__head">
                    <span className="rp-badge rp-badge--brand">Место работы {idx + 1}</span>
                    {workplaces.length > 1 && (
                      <button type="button" onClick={() => removeWorkplace(idx)} className="rp-icon-btn" aria-label={`Удалить место работы ${idx + 1}`} title="Удалить место работы">✕</button>
                    )}
                  </div>
                  <div className="rp-form-grid">
                    <div className="rp-form-group">
                      <label className="rp-label" htmlFor={`s2-org-${idx}`}>Учреждение<span className="rp-required">*</span></label>
                      {select(`s2-org-${idx}`, wp.organizationId, e => changeWP(idx, 'organizationId', e.target.value), (
                        <>
                          <option value="">Выберите организацию</option>
                          {organizations.map(o => (<option key={o.id} value={o.id}>{o.name}</option>))}
                        </>
                      ), { required: true })}
                    </div>
                    <div className="rp-form-group">
                      <label className="rp-label" htmlFor={`s2-inst-${idx}`}>{unitTerms(typeOf(wp.organizationId)).Unit}<span className="rp-required">*</span></label>
                      {select(`s2-inst-${idx}`, wp.instituteId, e => changeWP(idx, 'instituteId', e.target.value), (
                        <>
                          <option value="">{unitTerms(typeOf(wp.organizationId)).chooseUnit}</option>
                          {(institutes[wp.organizationId] || []).map(ins => (<option key={ins.id} value={ins.id}>{ins.name}</option>))}
                        </>
                      ), { required: true, disabled: !wp.organizationId })}
                    </div>
                    <div className="rp-form-group rp-form-group--full">
                      <label className="rp-label" htmlFor={`s2-position-${idx}`}>Должность<span className="rp-required">*</span></label>
                      {select(`s2-position-${idx}`, wp.positionId, e => changeWP(idx, 'positionId', e.target.value), (
                        <>
                          <option value="">Выберите должность</option>
                          {(positions[wp.organizationId] || []).map(p => (<option key={p.id} value={p.id}>{p.name}{p.reduction ? ` (${p.reduction})` : ''}</option>))}
                        </>
                      ), { disabled: !wp.organizationId })}
                    </div>
                  </div>
                  <label className="rp-checkbox">
                    <input type="checkbox" checked={wp.regular === true} onChange={() => changeWP(idx, 'regular', !wp.regular)} />
                    <span className="rp-checkbox__box" />
                    Штатный (основное место работы)
                  </label>
                </div>
              ))}

              <button type="button" className="rp-btn rp-btn--dashed" onClick={addWorkplace}>+ Добавить место работы</button>
            </div>

            {error && (
              <div className="rp-alert rp-alert--error" role="alert" style={{ marginTop: 'var(--space-4)' }}>
                <div className="rp-alert__body"><span className="rp-alert__text">{error}</span></div>
              </div>
            )}
          </div>

          <div className="rp-card__foot">
            {profile.teacherOrganizations?.length > 0 && (
              <button type="button" className="rp-btn rp-btn--outline" onClick={() => navigate('/private_office')}>Позже</button>
            )}
            <button type="submit" className="rp-btn rp-btn--primary" disabled={submitLoading} aria-busy={submitLoading}>
              {submitLoading ? 'Сохранение…' : 'Сохранить и продолжить'}
            </button>
          </div>
        </form>
        )}
      </main>
    </div>
  );
}
