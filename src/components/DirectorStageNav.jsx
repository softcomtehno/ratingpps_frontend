import { useNavigate, useLocation } from "react-router-dom";

const TABS = [
    { to: "/director/institute", label: "Мой институт" },
    { to: "/director/teachers", label: "Сотрудники" },
    { to: "/director/answers", label: "Вопросы института" },
    { to: "/director/institute-awards", label: "Награды института" },
];

const DirectorStageNav = () => {
    const navigate = useNavigate();
    const { pathname } = useLocation();

    return (
        <nav className="rp-stagenav" aria-label="Разделы кабинета директора">
            <div className="rp-stagenav__group">
                {TABS.map((tab) => (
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
