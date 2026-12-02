import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { API_BASE_URL } from "../../../services/api";
import { AdminPage, Alert, Modal, Field, Empty, ConfirmButton, Select } from "../../../components/ui";
import useAuthToken from "../../../hooks/useAuthToken";
import useUserRole from "../../../hooks/useUserRole";
import { unitTerms } from "../../../utils/terms";

export default function AdminOrganization() {
  const [organizations, setOrganizations] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [currentOrg, setCurrentOrg] = useState(null); // null means "create mode", object means "edit mode"
  const [formData, setFormData] = useState({ name: "", type: "college", photoFile: null });
  const [message, setMessage] = useState(null);

  const token = useAuthToken();
  const { organization, isSuperAdmin } = useUserRole(token);

  // /api/organizations is not filtered by organization — the organization is
  // the tenant, not something owned by one — so an admin bound to a single
  // organization is narrowed down here. Creating and deleting are super admin
  // only, and the backend refuses them either way.
  const fetchOrganizations = useCallback(() => {
    api.get("/api/organizations")
      .then(res => {
        const all = res.data ?? [];
        setOrganizations(
          isSuperAdmin || !organization
            ? all
            : all.filter(org => org.id === organization.id)
        );
      })
      .catch(err => console.error(err));
  }, [organization, isSuperAdmin]);

  useEffect(() => {
    fetchOrganizations();
  }, [fetchOrganizations]);

  const handleOpenModal = (org = null) => {
    setCurrentOrg(org);
    if (org) {
      setFormData({ name: org.name, type: org.type ?? "college", photoFile: null });
    } else {
      setFormData({ name: "", type: "college", photoFile: null });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setCurrentOrg(null);
  };

  const handleFileChange = (e) => {
    setFormData({ ...formData, photoFile: e.target.files[0] });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = new FormData();
    data.append("name", formData.name);
    data.append("type", formData.type);
    if (formData.photoFile) {
      data.append("photoFile", formData.photoFile);
    }

    try {
      if (currentOrg) {
        // Edit mode
        await api.post(`/api/admin/organizations/${currentOrg.id}`, data, {
          headers: { "Content-Type": "multipart/form-data" }
        });
      } else {
        // Create mode
        await api.post("/api/admin/organizations", data, {
          headers: { "Content-Type": "multipart/form-data" }
        });
      }
      handleCloseModal();
      fetchOrganizations();
    } catch (err) {
      console.error(err);
      setMessage("Ошибка при сохранении организации.");
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/admin/organizations/${id}`);
      fetchOrganizations();
    } catch (err) {
      console.error(err);
      setMessage(`Ошибка при удалении организации: ${err.response?.data?.message || err.message}`);
    }
  };

  const getImageUrl = (url) => {
    if (!url) return null;
    return `${API_BASE_URL}${url}`;
  };

  return (
    <AdminPage
      title="Организации"
      eyebrow="Управление организациями"
      actions={isSuperAdmin && <button type="button" className="rp-btn rp-btn--primary rp-btn--sm" onClick={() => handleOpenModal()}>+ Добавить</button>}
    >
      {message && <Alert kind="error" onClose={() => setMessage(null)}>{message}</Alert>}

      {organizations.length === 0 && <Empty>Организаций пока нет</Empty>}

      <div className="rp-org-grid">
        {organizations.map((org) => {
          const img = getImageUrl(org.photoUrl);
          return (
            <div key={org.id} className="rp-org-card">
              <Link to={`/admin/organization/${org.id}/institutes`} className="rp-org-card__media" aria-label={`${unitTerms(org.type).Units}: ${org.name}`}>
                {img ? (
                  <img className="rp-org-card__img" src={img} alt="" loading="lazy" />
                ) : (
                  <div className="rp-org-card__img rp-org-card__placeholder">{org.name?.slice(0, 2) ?? "—"}</div>
                )}
              </Link>
              <div className="rp-org-card__body">
                <div className="rp-org-card__main">
                  <div className="rp-org-card__text">{org.name}</div>
                </div>
                <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" onClick={() => handleOpenModal(org)}>Изменить</button>
                {isSuperAdmin && (
                  <ConfirmButton label="Удалить" title="Удаляет организацию и все связанные данные" onConfirm={() => handleDelete(org.id)} />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {showModal && (
        <Modal
          title={currentOrg ? "Редактировать организацию" : "Новая организация"}
          onClose={handleCloseModal}
          footer={
            <>
              <button type="button" className="rp-btn rp-btn--outline" onClick={handleCloseModal}>Отмена</button>
              <button type="submit" form="org-form" className="rp-btn rp-btn--primary">Сохранить</button>
            </>
          }
        >
          <form id="org-form" onSubmit={handleSubmit} className="rp-stack">
            <Field label="Название" id="org-name" required>
              <input id="org-name" name="name" type="text" className="rp-input" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
            </Field>
            <Field label="Тип" id="org-type" hint="От него зависят названия: институты и директора или отделения и зав. отделением">
              <Select id="org-type" value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })}>
                <option value="college">Колледж</option>
                <option value="university">Университет</option>
              </Select>
            </Field>
            <Field label="Фотография" id="org-photo" hint={formData.photoFile ? `Выбран файл: ${formData.photoFile.name}` : undefined}>
              <input id="org-photo" name="photoFile" type="file" accept="image/*" className="rp-input" onChange={handleFileChange} />
            </Field>
          </form>
        </Modal>
      )}
    </AdminPage>
  );
}
