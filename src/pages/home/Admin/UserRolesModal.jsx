import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import api from "../../../services/api";
import { Alert, Field, Modal, Select } from "../../../components/ui";
import { unitTerms } from "../../../utils/terms";

const toggle = (ids, id) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);

function Check({ label, checked, disabled, onChange }) {
  return (
    <label className="rp-checkbox">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={onChange} />
      <span className="rp-checkbox__box" />
      {label}
    </label>
  );
}
Check.propTypes = {
  label: PropTypes.node.isRequired,
  checked: PropTypes.bool.isRequired,
  disabled: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
};

// Все роли человека сохраняются одним запросом.
export default function UserRolesModal({ user, organizations, isSelf, onClose, onSaved }) {
  const [isSuperAdmin, setIsSuperAdmin] = useState(user.isSuperAdmin);
  const [adminIds, setAdminIds] = useState(user.adminOrganizationIds);
  const [directorIds, setDirectorIds] = useState(user.directorInstituteIds);
  const [expertOrg, setExpertOrg] = useState(String(user.expert?.organizationId ?? ""));
  const [jobTitle, setJobTitle] = useState(user.expert?.jobTitle ?? "");
  const [institutes, setInstitutes] = useState(null); // { orgId: [inst] }
  const [outside, setOutside] = useState({}); // { id: название } вне мест работы
  const [attempt, setAttempt] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoadError("");
    Promise.all(
      user.organizations.map((org) =>
        api.get(`/api/organizations/${org.id}/institutes`, { skipOrganization: true })
          .then((res) => [org.id, Array.isArray(res.data) ? res.data : []])
      )
    )
      .then((entries) => { if (active) setInstitutes(Object.fromEntries(entries)); })
      .catch((err) => { if (active) setLoadError(err.response?.data?.message ?? "Не удалось загрузить подразделения"); });
    return () => { active = false; };
  }, [user, attempt]);

  const find = (id) => organizations.find((org) => org.id === id);
  const named = (id) =>
    user.organizations.find((org) => org.id === id) ?? find(id) ?? { id, name: `Организация №${id}` };
  const ownIds = user.organizations.map((org) => org.id);
  // Уже назначенное показывается, даже если человек там больше не работает.
  const adminChoices = [...new Set([...organizations.map((org) => org.id), ...user.adminOrganizationIds])].map(named);
  const expertChoices = [...new Set([...ownIds, ...(user.expert ? [user.expert.organizationId] : [])])].map(named);
  const known = Object.values(institutes ?? {}).flat().map((inst) => inst.id);
  const orphans = institutes ? user.directorInstituteIds.filter((id) => !known.includes(id)) : [];
  const hasOrphans = orphans.length > 0;

  // Названия назначенного вне мест работы ищутся в остальных организациях.
  useEffect(() => {
    if (!hasOrphans) return undefined;
    let active = true;
    organizations
      .filter((org) => !user.organizations.some((own) => own.id === org.id))
      .forEach((org) => {
        api.get(`/api/organizations/${org.id}/institutes`, { skipOrganization: true })
          .then((res) => {
            if (!active) return;
            const names = Object.fromEntries((res.data ?? []).map((inst) => [inst.id, `${inst.name} · ${org.name}`]));
            setOutside((prev) => ({ ...prev, ...names }));
          })
          // Без названия остаётся номер.
          .catch(() => {});
      });
    return () => { active = false; };
  }, [hasOrphans, organizations, user]);

  const save = async () => {
    if (expertOrg && !jobTitle.trim()) {
      setError("Укажите название роли эксперта");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await api.put(`/api/admin/users/${user.id}/roles`, {
        isSuperAdmin,
        adminOrganizationIds: adminIds,
        directorInstituteIds: directorIds,
        expert: expertOrg ? { organizationId: Number(expertOrg), jobTitle: jobTitle.trim() } : null,
      }, { skipOrganization: true });
      onSaved(res.data);
    } catch (err) {
      setError(err.response?.data?.message ?? "Не удалось сохранить роли");
      setSaving(false);
    }
  };

  return (
    <Modal
      title={user.fullName}
      // Пока идёт сохранение, окно не закрыть: ответ относится к этому человеку.
      onClose={saving ? () => {} : onClose}
      footer={
        <>
          <button type="button" className="rp-btn rp-btn--outline" onClick={onClose} disabled={saving}>Отмена</button>
          <button type="button" className="rp-btn rp-btn--primary" onClick={save} disabled={saving} aria-busy={saving}>
            {saving ? "Сохранение…" : "Сохранить"}
          </button>
        </>
      }
    >
      <div>
        <Check
          label="Суперадминистратор"
          checked={isSuperAdmin}
          disabled={isSelf && user.isSuperAdmin}
          onChange={() => setIsSuperAdmin((v) => !v)}
        />
        {isSelf && user.isSuperAdmin && <div className="rp-hint">Снять суперадмина с себя нельзя.</div>}
      </div>

      <div className="rp-section-label">Админ организации</div>
      {adminChoices.map((org) => (
        <Check key={org.id} label={org.name} checked={adminIds.includes(org.id)} onChange={() => setAdminIds((ids) => toggle(ids, org.id))} />
      ))}

      <div className="rp-section-label">Руководитель подразделения</div>
      {user.organizations.length === 0 && <span className="rp-hint">У человека нет мест работы.</span>}
      {!institutes && !loadError && <span className="rp-hint" role="status">Загрузка подразделений…</span>}
      {loadError && (
        <>
          <Alert kind="error">{loadError}</Alert>
          <button type="button" className="rp-btn rp-btn--outline rp-btn--sm" onClick={() => setAttempt((n) => n + 1)}>Повторить</button>
        </>
      )}
      {institutes && user.organizations.map((org) => (
        <div key={org.id} className="rp-stack">
          <span className="rp-hint">{org.name} · {unitTerms(find(org.id)?.type).Units.toLowerCase()}</span>
          {institutes[org.id].map((inst) => (
            <Check key={inst.id} label={inst.name} checked={directorIds.includes(inst.id)} onChange={() => setDirectorIds((ids) => toggle(ids, inst.id))} />
          ))}
        </div>
      ))}
      {orphans.map((id) => (
        <Check key={id} label={`${outside[id] ?? `Подразделение №${id}`} (нет места работы)`} checked={directorIds.includes(id)} onChange={() => setDirectorIds((ids) => toggle(ids, id))} />
      ))}

      <Field label="Эксперт в организации" id="user-expert-org">
        <Select id="user-expert-org" value={expertOrg} onChange={(e) => setExpertOrg(e.target.value)}>
          <option value="">Не эксперт</option>
          {expertChoices.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
        </Select>
      </Field>
      {expertOrg && (
        <Field label="Название роли" id="user-expert-title" hint="Например: Библиотекарь">
          <input id="user-expert-title" className="rp-input" type="text" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
        </Field>
      )}
      {error && <Alert kind="error">{error}</Alert>}
    </Modal>
  );
}

UserRolesModal.propTypes = {
  user: PropTypes.shape({
    id: PropTypes.number.isRequired,
    fullName: PropTypes.string,
    organizations: PropTypes.array.isRequired,
    isSuperAdmin: PropTypes.bool.isRequired,
    adminOrganizationIds: PropTypes.array.isRequired,
    directorInstituteIds: PropTypes.array.isRequired,
    expert: PropTypes.shape({ organizationId: PropTypes.number, jobTitle: PropTypes.string }),
  }).isRequired,
  organizations: PropTypes.array.isRequired,
  isSelf: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSaved: PropTypes.func.isRequired,
};
