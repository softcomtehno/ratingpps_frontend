import { useEffect, useState, useCallback } from "react";
import api from '../../../services/api';
import { Link } from "react-router-dom";
import { AdminPage, Loading, Empty } from "../../../components/ui";

function AdminAwards() {
    // Step 1 — организация, за которую действует админ (выбирается в шапке)
    const [selectedOrg, setSelectedOrg] = useState(null);
    const [orgResolved, setOrgResolved] = useState(false);

    // Step 2 — teachers in org
    const [teachers, setTeachers] = useState([]);
    const [loadingTeachers, setLoadingTeachers] = useState(false);
    const [selectedTeacher, setSelectedTeacher] = useState(null);

    // Step 3 — teacher awards
    const [userData, setUserData] = useState(null);
    const [loadingAwards, setLoadingAwards] = useState(false);

    // Selection for bulk freeze/unfreeze
    const [selectedItems, setSelectedItems] = useState([]);
    const [actionStatus, setActionStatus] = useState(null); // null | 'loading' | 'success' | 'error'
    const [actionMsg, setActionMsg] = useState("");

    // Search inside teachers list
    const [searchQuery, setSearchQuery] = useState("");

    // ── Current organization ────────────────────────────────────────────
    useEffect(() => {
        api
            .get("/api/get/role")
            .then((res) => setSelectedOrg(res.data?.organization ?? null))
            .catch((err) => console.error(err))
            .finally(() => setOrgResolved(true));
    }, []);

    // ── Load teachers when org selected ────────────────────────────────────
    useEffect(() => {
        if (!selectedOrg) return;
        setLoadingTeachers(true);
        setTeachers([]);
        setSelectedTeacher(null);
        setUserData(null);
        setSelectedItems([]);

        api
            .get(`/api/rating/users?orgId=${selectedOrg.id}`)
            .then((res) => {
                const data = res.data;
                setTeachers(Array.isArray(data) ? data : data.users ?? []);
            })
            .catch((err) => console.error(err))
            .finally(() => setLoadingTeachers(false));
    }, [selectedOrg]);

    // ── Load awards when teacher selected ──────────────────────────────────
    useEffect(() => {
        if (!selectedTeacher) return;
        setLoadingAwards(true);
        setUserData(null);
        setSelectedItems([]);

        api
            .get(`/api/organizations/${selectedOrg.id}/user/account/${selectedTeacher.id}`)
            .then((res) => setUserData(res.data))
            .catch((err) => console.error(err))
            .finally(() => setLoadingAwards(false));
    }, [selectedOrg, selectedTeacher]);

    // ── Selection helpers ───────────────────────────────────────────────────
    const toggleItem = useCallback((itemId) => {
        setSelectedItems((prev) =>
            prev.includes(itemId) ? prev.filter((k) => k !== itemId) : [...prev, itemId]
        );
    }, []);

    // ── Freeze / unfreeze ───────────────────────────────────────────────────
    const handleAction = async (active) => {
        if (selectedItems.length === 0) return;
        setActionStatus("loading");
        setActionMsg("");

        try {
            for (const id of selectedItems) {
                await api.patch(`/api/admin/teacher/answers/${id}`, { active });
            }

            setActionStatus("success");
            setActionMsg(active ? "Успешно разморожено" : "Успешно заморожено");

            const res = await api.get(`/api/organizations/${selectedOrg.id}/user/account/${selectedTeacher.id}`);
            setUserData(res.data);
            setSelectedItems([]);
        } catch (err) {
            setActionStatus("error");
            setActionMsg(err.response?.data?.error ?? "Ошибка при выполнении действия");
        }
    };

    const filteredTeachers = teachers.filter((t) =>
        (t.name ?? "").toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Этапы у каждой организации свои, поэтому группируем по тому, что пришло.
    const stageGroups = [...(userData?.userAwards ?? []).reduce((acc, item) => {
        const key = String(item.stage);
        if (!acc.has(key)) acc.set(key, { name: item.stageName || "Этап", items: [] });
        acc.get(key).items.push(item);
        return acc;
    }, new Map()).values()];
    const hasAnyAwards = stageGroups.length > 0;

    return (
        <AdminPage title="Награды преподавателей" eyebrow={selectedOrg ? selectedOrg.name : "Модерация наград"}>
            {orgResolved && !selectedOrg && <Empty>Выберите организацию в шапке сайта</Empty>}

            {selectedOrg && (
                <div className="rp-split">
                    <aside className="rp-card rp-split__side">
                        <div className="rp-card__head"><h2 className="rp-card__title">Преподаватели</h2></div>
                        <div className="rp-card__body rp-stack">
                            <input
                                className="rp-input"
                                type="search"
                                placeholder="Поиск по ФИО…"
                                aria-label="Поиск по ФИО"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                            <div className="rp-pick">
                                {loadingTeachers ? (
                                    <p className="rp-muted-text">Загрузка…</p>
                                ) : filteredTeachers.length === 0 ? (
                                    <p className="rp-muted-text">Преподаватели не найдены</p>
                                ) : (
                                    filteredTeachers.map((t) => (
                                        <button
                                            key={t.id}
                                            type="button"
                                            className="rp-pick__item"
                                            aria-pressed={selectedTeacher?.id === t.id}
                                            onClick={() => setSelectedTeacher(t)}
                                        >
                                            {t.name}
                                        </button>
                                    ))
                                )}
                            </div>
                        </div>
                    </aside>

                    <div className="rp-stack rp-split__main">
                        {!selectedTeacher && <Empty>Выберите преподавателя из списка</Empty>}
                        {selectedTeacher && loadingAwards && <Loading>Загрузка наград…</Loading>}

                        {selectedTeacher && !loadingAwards && userData && (
                            <>
                                <section className="rp-card">
                                    <div className="rp-card__body">
                                        <div className="rp-profile">
                                            <div className="rp-profile__avatar" aria-hidden="true">{(userData.userInfo?.name ?? "?")[0]?.toUpperCase()}</div>
                                            <div>
                                                <h2 className="rp-profile__name">{userData.userInfo?.name}</h2>
                                                <div className="rp-list-card__sub">
                                                    {[userData.userInfo?.institute, userData.userInfo?.position, userData.userInfo?.email].filter(Boolean).join(" · ")}
                                                </div>
                                            </div>
                                            <Link to={`/user/${selectedTeacher.id}?orgId=${selectedOrg.id}`} className="rp-btn rp-btn--outline rp-btn--sm" style={{ marginLeft: "auto" }}>
                                                Полная карточка ↗
                                            </Link>
                                        </div>
                                    </div>
                                </section>

                                {!hasAnyAwards ? (
                                    <Empty>У этого преподавателя нет наград</Empty>
                                ) : (
                                    <>
                                        {stageGroups.map((group) => (
                                            <section className="rp-card" key={group.name}>
                                                <div className="rp-card__head">
                                                    <h2 className="rp-card__title">{group.name}</h2>
                                                    <span className="rp-badge rp-badge--brand">{group.items.length}</span>
                                                </div>
                                                <div className="rp-card__body">
                                                    <div className="rp-list">
                                                        {group.items.map((item) => {
                                                            const frozen = item.status === "freeze";
                                                            return (
                                                                <div key={item.id} className={`rp-list-card${frozen ? " rp-award is-frozen" : ""}`}>
                                                                    <label className="rp-checkbox">
                                                                        <input type="checkbox" checked={selectedItems.includes(item.id)} onChange={() => toggleItem(item.id)} aria-label={`Выбрать: ${item.name}`} />
                                                                        <span className="rp-checkbox__box" />
                                                                    </label>
                                                                    <div className="rp-list-card__main"><div className="rp-list-card__title">{item.name}</div></div>
                                                                    <div className="rp-list-card__aside">
                                                                        {frozen && <span className="rp-badge rp-badge--warning">Заморожено</span>}
                                                                        {item.link && <a href={item.link} target="_blank" rel="noopener noreferrer" className="rp-award__link">Ссылка ↗</a>}
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </section>
                                        ))}

                                        <div className="rp-sticky-bar">
                                            <span className="rp-muted-text">Выбрано: {selectedItems.length}</span>
                                            {actionStatus === "success" && <span className="rp-hint rp-hint--ok" role="status">{actionMsg}</span>}
                                            {actionStatus === "error" && <span className="rp-hint rp-hint--err" role="alert">{actionMsg}</span>}
                                            <span className="rp-sticky-bar__spacer" />
                                            <button type="button" className="rp-btn rp-btn--outline" disabled={selectedItems.length === 0 || actionStatus === "loading"} onClick={() => handleAction(false)}>Заморозить</button>
                                            <button type="button" className="rp-btn rp-btn--primary" disabled={selectedItems.length === 0 || actionStatus === "loading"} onClick={() => handleAction(true)}>Разморозить</button>
                                        </div>
                                    </>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}
        </AdminPage>
    );
}

export default AdminAwards;
