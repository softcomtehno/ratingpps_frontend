import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../services/api";
import "../css/Awards.css";

const StageNav = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [stages, setStages] = useState([]);

    useEffect(() => {
        let mounted = true;

        const fetchStages = async () => {
            try {
                const res = await api.get("/api/award/all");
                if (mounted) setStages(res.data.stages || []);
            } catch (e) {
                // stages не загрузились
            }
        };

        fetchStages();
        return () => { mounted = false; };
    }, []);

    const isActive = (path) => location.pathname === path;
    const isStageActive = (stageId) =>
        location.pathname === `/awards/${stageId}` ||
        (location.pathname === "/awards" && stages[0]?.stageId === stageId);

    const tab = (label, to, active) => (
        <button
            key={to}
            type="button"
            className="rp-chip"
            aria-pressed={active}
            aria-current={active ? "page" : undefined}
            onClick={() => navigate(to)}
        >
            {label}
        </button>
    );

    return (
        <nav className="rp-stagenav" aria-label="Разделы кабинета">
            <div className="rp-stagenav__group">
                {tab("Личные данные", "/private_office", isActive("/private_office"))}
                {tab("Мои награды", "/my_answers", isActive("/my_answers"))}
            </div>

            {stages.length > 0 && (
                <div className="rp-stagenav__group">
                    {stages.map((stage) => tab(stage.stageName, `/awards/${stage.stageId}`, isStageActive(stage.stageId)))}
                </div>
            )}
        </nav>
    );
};

export default StageNav;
