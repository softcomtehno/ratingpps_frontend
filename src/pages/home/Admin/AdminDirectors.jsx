import { useEffect, useState, useCallback } from "react";
import api from '../../../services/api';
import { AdminPage, Alert, Loading, Empty, Modal, Field, Select, ConfirmButton } from "../../../components/ui";
import useAuthToken from "../../../hooks/useAuthToken";
import useUnitTerms from "../../../hooks/useUnitTerms";

export default function AdminDirectors() {
    const terms = useUnitTerms();
    const token = useAuthToken();

    // Directors list from /api/director
    const [directors, setDirectors] = useState([]);
    const [loadingDirectors, setLoadingDirectors] = useState(true);

    // All institutes from /api/institute (for the add modal dropdown)
    const [institutes, setInstitutes] = useState([]);

    // All teachers list from /api/teacher
    const [teachers, setTeachers] = useState([]);

    // Add director modal state
    const [showModal, setShowModal] = useState(false);
    const [selectedInstituteId, setSelectedInstituteId] = useState("");
    const [selectedTeacherId, setSelectedTeacherId] = useState("");
    const [addLoading, setAddLoading] = useState(false);
    const [addError, setAddError] = useState("");
    const [addSuccess, setAddSuccess] = useState("");

    // Delete state
    const [deletingId, setDeletingId] = useState(null);
    const [deleteError, setDeleteError] = useState("");

    const fetchDirectors = useCallback(() => {
        setLoadingDirectors(true);
        api
            .get("/api/director")
            .then((res) => setDirectors(Array.isArray(res.data) ? res.data : []))
            .catch((err) => console.error(err))
            .finally(() => setLoadingDirectors(false));
    }, []);

    useEffect(() => {
        fetchDirectors();

        // Load all institutes for the modal dropdown
        api
            .get("/api/institute/")
            .then((res) => setInstitutes(Array.isArray(res.data) ? res.data : []))
            .catch((err) => console.error(err));

        // Load teachers
        api
            .get("/api/teacher/")
            .then((res) => setTeachers(Array.isArray(res.data) ? res.data : []))
            .catch((err) => console.error(err));
    }, [fetchDirectors]);

    // Group directors by institute (from /api/director response)
    const byInstitute = directors.reduce((acc, director) => {
        const key = director.instituteId ?? director.institute?.id ?? "unknown";
        const label =
            director.instituteName ??
            director.institute?.name ??
            `№ ${key}`;
        if (!acc[key]) acc[key] = { id: key, name: label, directors: [] };
        acc[key].directors.push(director);
        return acc;
    }, {});

    const instituteGroups = Object.values(byInstitute);

    // Open modal (optionally pre-select an institute)
    const openAddModal = (instId = "") => {
        setSelectedInstituteId(String(instId));
        setSelectedTeacherId("");
        setAddError("");
        setAddSuccess("");
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setSelectedInstituteId("");
        setSelectedTeacherId("");
        setAddError("");
        setAddSuccess("");
    };

    const handleAddDirector = async () => {
        if (!selectedInstituteId) {
            setAddError(terms.chooseUnit);
            return;
        }
        if (!selectedTeacherId) {
            setAddError("Выберите преподавателя");
            return;
        }
        setAddLoading(true);
        setAddError("");
        setAddSuccess("");
        try {
            const res = await api.post(
                "/api/admin/director",
                {
                    teacherId: Number(selectedTeacherId),
                    instituteId: Number(selectedInstituteId),
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            if (res.data === true || res.status === 200 || res.status === 201) {
                setAddSuccess(terms.headAdded);
                fetchDirectors();
                setTimeout(() => closeModal(), 1200);
            } else {
                setAddError("Не удалось выполнить назначение");
            }
        } catch (err) {
            setAddError(err.response?.data?.message ?? "Ошибка при добавлении");
        } finally {
            setAddLoading(false);
        }
    };

    const handleDelete = async (directorId) => {
        setDeletingId(directorId);
        setDeleteError("");
        try {
            const res = await api.delete(`/api/admin/director/${directorId}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.data === true || res.status === 200 || res.status === 204) {
                setDirectors((prev) =>
                    prev.filter((d) => (d.directorId ?? d.id) !== directorId)
                );
            } else {
                setDeleteError("Не удалось снять с должности руководителя");
            }
        } catch (err) {
            setDeleteError(err.response?.data?.message ?? "Ошибка при удалении");
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <AdminPage
            title={terms.headsOfUnits}
            eyebrow="Назначение руководителей подразделений"
            actions={<button type="button" className="rp-btn rp-btn--primary rp-btn--sm" onClick={() => openAddModal()}>{`+ Назначить ${terms.headAcc}`}</button>}
        >
            {deleteError && <Alert kind="error" onClose={() => setDeleteError("")}>{deleteError}</Alert>}

            {loadingDirectors ? (
                <Loading />
            ) : instituteGroups.length === 0 ? (
                <Empty>Руководители пока не назначены</Empty>
            ) : (
                instituteGroups.map((inst) => (
                    <section key={inst.id} className="rp-card">
                        <div className="rp-card__head">
                            <div>
                                <h2 className="rp-card__title">{inst.name}</h2>
                                <p className="rp-card__sub">
                                    {terms.Head}: {inst.directors.length}
                                </p>
                            </div>
                            <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" onClick={() => openAddModal(inst.id)}>+ Назначить ещё</button>
                        </div>
                        <div className="rp-card__body">
                            <div className="rp-list">
                                {inst.directors.map((d) => {
                                    const dId = d.directorId ?? d.id;
                                    return (
                                        <div key={dId} className="rp-list-card">
                                            <div className="rp-list-card__icon">{(d.name ?? "?")[0].toUpperCase()}</div>
                                            <div className="rp-list-card__main">
                                                <div className="rp-list-card__title">{d.name ?? "—"}</div>
                                                {d.email && <div className="rp-list-card__sub">{d.email}</div>}
                                            </div>
                                            <div className="rp-list-card__aside">
                                                <ConfirmButton label="Удалить" busy={deletingId === dId} onConfirm={() => handleDelete(dId)} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </section>
                ))
            )}

            {showModal && (
                <Modal
                    title={`Назначить ${terms.headAcc}`}
                    onClose={closeModal}
                    footer={
                        <>
                            <button type="button" className="rp-btn rp-btn--outline" onClick={closeModal} disabled={addLoading}>Отмена</button>
                            <button type="button" className="rp-btn rp-btn--primary" onClick={handleAddDirector} disabled={addLoading} aria-busy={addLoading}>
                                {addLoading ? "Добавление…" : "Назначить"}
                            </button>
                        </>
                    }
                >
                    <Field label={terms.Unit} id="ad-inst-select">
                        <Select id="ad-inst-select" value={selectedInstituteId} onChange={(e) => setSelectedInstituteId(e.target.value)}>
                            <option value="">— {terms.chooseUnit} —</option>
                            {institutes.map((inst) => {
                                const instId = inst.instituteId ?? inst.id;
                                return <option key={instId} value={instId}>{inst.name}</option>;
                            })}
                        </Select>
                    </Field>
                    <Field label="Преподаватель" id="ad-teacher-select">
                        <Select id="ad-teacher-select" value={selectedTeacherId} onChange={(e) => setSelectedTeacherId(e.target.value)}>
                            <option value="">— Выберите преподавателя —</option>
                            {teachers.map((t) => <option key={t.teacherId} value={t.teacherId}>{t.name}</option>)}
                        </Select>
                    </Field>
                    {addError && <Alert kind="error">{addError}</Alert>}
                    {addSuccess && <Alert kind="success">{addSuccess}</Alert>}
                </Modal>
            )}
        </AdminPage>
    );
}
