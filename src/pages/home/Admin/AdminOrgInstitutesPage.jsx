import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../../../services/api";
import { Page, Alert, Modal, Field, Empty, ConfirmButton } from "../../../components/ui";
import { Link } from "react-router-dom";
import { unitTerms } from "../../../utils/terms";
import TableScroll from "../../../components/TableScroll";

export default function AdminOrgInstitutesPage() {
    const { id } = useParams(); // organization id
    const [message, setMessage] = useState(null);
    const [organization, setOrganization] = useState(null);
    const [institutes, setInstitutes] = useState([]);

    const [showModal, setShowModal] = useState(false);
    const [currentInstitute, setCurrentInstitute] = useState(null);
    const [formData, setFormData] = useState({ name: "", reduction: "", teacherTotal: "" });

    const terms = unitTerms(organization?.type);

    const fetchData = useCallback(async () => {
        try {
            const orgRes = await api.get(`/api/organizations/${id}`);
            setOrganization(orgRes.data);

            const instRes = await api.get(`/api/rating/organization/${id}/institutes`);
            setInstitutes(instRes.data.institutes || []);
        } catch (err) {
            console.error(err);
        }
    }, [id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleOpenModal = (inst = null) => {
        setCurrentInstitute(inst);
        if (inst) {
            setFormData({
                name: inst.name || "",
                reduction: inst.reduction || "",
                teacherTotal: inst.teacherTotal || ""
            });
        } else {
            setFormData({ name: "", reduction: "", teacherTotal: "" });
        }
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setCurrentInstitute(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const payload = {
            name: formData.name,
            reduction: formData.reduction || null,
            teacherTotal: formData.teacherTotal ? parseInt(formData.teacherTotal) : null
        };

        try {
            if (currentInstitute) {
                // Edit
                await api.put(`/api/admin/institutes/${currentInstitute.id}`, payload);
            } else {
                // Create
                payload.organization_id = id;
                await api.post(`/api/admin/institutes`, payload);
            }
            handleCloseModal();
            fetchData();
        } catch (err) {
            console.error(err);
            setMessage(`Ошибка при сохранении ${terms.unitGen}.`);
        }
    };

    const handleDelete = async (instId) => {
        try {
            await api.delete(`/api/admin/institutes/${instId}`);
            fetchData();
        } catch (err) {
            console.error(err);
            setMessage(`Ошибка при удалении ${terms.unitGen}.`);
        }
    };

    return (
        <Page
            eyebrow={`${terms.Units} организации`}
            title={organization?.name || "Загрузка…"}
            actions={
                <>
                    <button type="button" className="rp-btn rp-btn--primary rp-btn--sm" onClick={() => handleOpenModal()}>{`+ Добавить ${terms.unit}`}</button>
                    <Link to="/admin/organization" className="rp-btn rp-btn--outline rp-btn--sm">← К организациям</Link>
                </>
            }
        >
            {message && <Alert kind="error" onClose={() => setMessage(null)}>{message}</Alert>}

            {institutes.length === 0 ? (
                <Empty>{terms.noUnitsYet}</Empty>
            ) : (
                <section className="rp-table-card">
                    <TableScroll pin={1}>
                        <table className="rp-table">
                            <thead>
                                <tr>
                                    <th>Название</th>
                                    <th>Сокращение</th>
                                    <th className="rp-num">Кол-во ППС</th>
                                    <th aria-label="Действия" />
                                </tr>
                            </thead>
                            <tbody>
                                {institutes.map((inst) => (
                                    <tr key={inst.id}>
                                        <td data-card="title"><strong>{inst.name}</strong></td>
                                        <td data-label="Сокращение">{inst.reduction || "—"}</td>
                                        <td className="rp-num" data-label="Кол-во ППС">{inst.teacherTotal ?? "—"}</td>
                                        <td className="rp-num" data-card="actions">
                                            <div className="rp-inline-form" style={{ justifyContent: "flex-end" }}>
                                                <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" onClick={() => handleOpenModal(inst)}>Изменить</button>
                                                <ConfirmButton label="Удалить" title={`Удаляет ${terms.unit} со всеми данными`} onConfirm={() => handleDelete(inst.id)} />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </TableScroll>
                </section>
            )}

            {showModal && (
                <Modal
                    title={currentInstitute ? `Редактировать ${terms.unit}` : terms.newUnit}
                    onClose={handleCloseModal}
                    footer={
                        <>
                            <button type="button" className="rp-btn rp-btn--outline" onClick={handleCloseModal}>Отмена</button>
                            <button type="submit" form="inst-form" className="rp-btn rp-btn--primary">Сохранить</button>
                        </>
                    }
                >
                    <form id="inst-form" onSubmit={handleSubmit} className="rp-stack">
                        <Field label={`Название ${terms.unitGen}`} id="inst-name" required>
                            <input id="inst-name" name="name" type="text" className="rp-input" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                        </Field>
                        <Field label="Сокращение" id="inst-reduction" hint="Необязательно">
                            <input id="inst-reduction" name="reduction" type="text" className="rp-input" value={formData.reduction} onChange={(e) => setFormData({ ...formData, reduction: e.target.value })} />
                        </Field>
                        <Field label="Количество ППС" id="inst-teacher-total" hint="Необязательно">
                            <input id="inst-teacher-total" name="teacherTotal" type="number" min="0" className="rp-input" value={formData.teacherTotal} onChange={(e) => setFormData({ ...formData, teacherTotal: e.target.value })} />
                        </Field>
                    </form>
                </Modal>
            )}
        </Page>
    );
}
