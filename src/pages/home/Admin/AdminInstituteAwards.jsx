import { useEffect, useState } from "react";
import api from '../../../services/api';
import { AdminPage, Loading, Empty } from "../../../components/ui";
import useAuthToken from "../../../hooks/useAuthToken";
import useUnitTerms from "../../../hooks/useUnitTerms";

function AdminInstituteAwards() {
    const terms = useUnitTerms();
    const token = useAuthToken();

    const [institutes, setInstitutes] = useState([]);
    const [selectedInstitute, setSelectedInstitute] = useState(null);

    const [answers, setAnswers] = useState([]);
    const [loadingAnswers, setLoadingAnswers] = useState(false);

    // Selection for bulk freeze/unfreeze
    const [selectedItems, setSelectedItems] = useState([]);
    const [actionStatus, setActionStatus] = useState(null);
    const [actionMsg, setActionMsg] = useState("");

    const [searchQuery, setSearchQuery] = useState("");

    // Load all institutes (we can reuse the rating endpoint for simplicity)
    useEffect(() => {
        api
            .get("/api/rating/institutes")
            .then((res) => {
                setInstitutes(res.data.institutes || []);
            })
            .catch((err) => console.error(err));
    }, []);

    // Load answers when institute selected
    useEffect(() => {
        if (!selectedInstitute) return;
        setLoadingAnswers(true);
        setAnswers([]);
        setSelectedItems([]);

        api
            .get(`/api/admin/institute/awards/${selectedInstitute.id}`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then((res) => setAnswers(res.data))
            .catch((err) => console.error(err))
            .finally(() => setLoadingAnswers(false));
    }, [selectedInstitute, token]);

    const toggleItem = (itemId) => {
        setSelectedItems((prev) =>
            prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
        );
    };

    const handleAction = async (action) => {
        if (selectedItems.length === 0) return;
        setActionStatus("loading");
        setActionMsg("");

        try {
            const body = { idBag: selectedItems.map(id => ({ id })) };

            await api.put(`/api/admin/institute/awards/${action}`, body, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setActionStatus("success");
            setActionMsg(action === "freeze" ? "Успешно заморожено" : "Успешно разморожено");

            // Refresh answers
            const res = await api.get(`/api/admin/institute/awards/${selectedInstitute.id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setAnswers(res.data);
            setSelectedItems([]);
        } catch (err) {
            setActionStatus("error");
            setActionMsg(err.response?.data?.message ?? "Ошибка при выполнении действия");
        }
    };

    const filteredInstitutes = institutes.filter((inst) =>
        (inst.name ?? "").toLowerCase().includes(searchQuery.toLowerCase())
    );

    const hasAnyAwards = answers.length > 0;

    return (
        <AdminPage title={`Награды ${terms.unitsGen}`} eyebrow={`Модерация ответов ${terms.unitsGen}`}>
            <div className="rp-split">
                <aside className="rp-card rp-split__side">
                    <div className="rp-card__head"><h2 className="rp-card__title">{terms.Units}</h2></div>
                    <div className="rp-card__body rp-stack">
                        <input
                            className="rp-input"
                            type="search"
                            placeholder="Поиск по названию…"
                            aria-label="Поиск по названию"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        <div className="rp-pick">
                            {filteredInstitutes.length === 0 ? (
                                <p className="rp-muted-text">Ничего не найдено</p>
                            ) : (
                                filteredInstitutes.map((inst) => (
                                    <button
                                        key={inst.id}
                                        type="button"
                                        className="rp-pick__item"
                                        aria-pressed={selectedInstitute?.id === inst.id}
                                        onClick={() => setSelectedInstitute(inst)}
                                    >
                                        {inst.name} ({inst.organization})
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                </aside>

                <div className="rp-stack rp-split__main">
                    {!selectedInstitute && <Empty>{terms.chooseUnit} слева</Empty>}
                    {selectedInstitute && loadingAnswers && <Loading>Загрузка данных…</Loading>}

                    {selectedInstitute && !loadingAnswers && (
                        <>
                            <section className="rp-card">
                                <div className="rp-card__body">
                                    <div className="rp-profile">
                                        <div className="rp-profile__avatar" aria-hidden="true">{(selectedInstitute.name ?? "?")[0]?.toUpperCase()}</div>
                                        <div>
                                            <h2 className="rp-profile__name">{selectedInstitute.name}</h2>
                                            <div className="rp-list-card__sub">{selectedInstitute.organization} · Баллы: {selectedInstitute.points}</div>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {!hasAnyAwards ? (
                                <Empty>Ответов пока нет</Empty>
                            ) : (
                                <>
                                    <section className="rp-card">
                                        <div className="rp-card__head">
                                            <h2 className="rp-card__title">Ответы на вопросы</h2>
                                            <span className="rp-badge rp-badge--brand">{answers.length}</span>
                                        </div>
                                        <div className="rp-card__body">
                                            <div className="rp-list">
                                                {answers.map((item) => {
                                                    const frozen = item.status === "freeze";
                                                    return (
                                                        <div key={item.id} className={`rp-list-card${frozen ? " rp-award is-frozen" : ""}`}>
                                                            <label className="rp-checkbox">
                                                                <input type="checkbox" checked={selectedItems.includes(item.id)} onChange={() => toggleItem(item.id)} aria-label={`Выбрать: ${item.subtitleName}`} />
                                                                <span className="rp-checkbox__box" />
                                                            </label>
                                                            <div className="rp-list-card__main">
                                                                <div className="rp-list-card__title">{item.subtitleName}</div>
                                                                <div className="rp-list-card__sub">{item.titleName}</div>
                                                            </div>
                                                            <div className="rp-list-card__aside">
                                                                {frozen && <span className="rp-badge rp-badge--warning">Заморожено</span>}
                                                                {item.link
                                                                    ? <a href={item.link} target="_blank" rel="noreferrer" className="rp-award__link">Ссылка ↗</a>
                                                                    : <span className="rp-muted">Нет ссылки</span>}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </section>

                                    <div className="rp-sticky-bar">
                                        <span className="rp-muted-text">Выбрано: {selectedItems.length}</span>
                                        {actionStatus === "success" && <span className="rp-hint rp-hint--ok" role="status">{actionMsg}</span>}
                                        {actionStatus === "error" && <span className="rp-hint rp-hint--err" role="alert">{actionMsg}</span>}
                                        <span className="rp-sticky-bar__spacer" />
                                        <button type="button" className="rp-btn rp-btn--outline" disabled={selectedItems.length === 0 || actionStatus === "loading"} onClick={() => handleAction("freeze")}>Заморозить</button>
                                        <button type="button" className="rp-btn rp-btn--primary" disabled={selectedItems.length === 0 || actionStatus === "loading"} onClick={() => handleAction("active")}>Разморозить</button>
                                    </div>
                                </>
                            )}
                        </>
                    )}
                </div>
            </div>
        </AdminPage>
    );
}

export default AdminInstituteAwards;
