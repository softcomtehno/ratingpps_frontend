import { useNavigate, useLocation } from "react-router-dom";
import useUnitTerms from "../hooks/useUnitTerms";

const tabs = (terms) => [
    { to: "/director/institute", label: terms.myUnit },
    { to: "/director/teachers", label: "Сотрудники" },
    { to: "/director/answers", label: `Вопросы ${terms.unitGen}` },
    { to: "/director/institute-awards", label: `Награды ${terms.unitGen}` },
];

const DirectorStageNav = () => {
    const terms = useUnitTerms();
    const navigate = useNavigate();
    const { pathname } = useLocation();

    return (
        <nav className="rp-stagenav" aria-label={`Разделы: ${terms.headCabinet}`}>
            <div className="rp-stagenav__group">
                {tabs(terms).map((tab) => (
                    <button
                        key={tab.to}
                        type="button"
                        className="rp-chip"
                        aria-pressed={pathname === tab.to}
                        aria-current={pathname === tab.to ? "page" : undefined}
                        onClick={() => navigate(tab.to)}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>
        </nav>
    );
};

export default DirectorStageNav;
