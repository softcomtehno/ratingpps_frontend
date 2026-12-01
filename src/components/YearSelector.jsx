import PropTypes from "prop-types";

/**
 * YearSelector — компонент для выбора академического года на страницах рейтинга.
 *
 * Props:
 *   years        — массив годов [{ id, name, isCurrent, isLocked }]
 *   selectedYear — текущий выбранный год
 *   onChange     — callback(year) при изменении
 *   loading      — флаг загрузки
 *
 * Styles: design-system classes rp-years / rp-chip (src/design-system/components.css).
 */

// Inline icons (stroke = currentColor so they follow the chip's text colour)
const CalendarIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <rect x="3" y="4.5" width="14" height="12" rx="2" />
    <path d="M3 8.5h14M7 3v3M13 3v3" />
  </svg>
);

const LockIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <rect x="4.5" y="9" width="11" height="8" rx="2" />
    <path d="M7 9V6.5a3 3 0 016 0V9" />
  </svg>
);

function YearSelector({ years, selectedYear, onChange, loading }) {
  if (loading || !years || years.length === 0) return null;

  return (
    <div id="year-selector" className="rp-years rp-root" role="group" aria-label="Учебный год" style={{ marginBottom: 18 }}>
      <span className="rp-years__label">
        <CalendarIcon />
        Учебный год
      </span>
      <div className="rp-years__list">
        {years.map((year) => {
          const isSelected = selectedYear?.id === year.id;
          return (
            <button
              key={year.id}
              id={`year-btn-${year.id}`}
              type="button"
              className={`rp-chip${year.isLocked ? " is-archived" : ""}`}
              aria-pressed={isSelected}
              onClick={() => onChange(year)}
              title={year.isLocked ? "Год закрыт (архив)" : "Выбрать год"}
            >
              {year.isLocked && <LockIcon />}
              {year.name}
              {year.isCurrent && <span className="rp-chip__tag">текущий</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

YearSelector.propTypes = {
  years: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      name: PropTypes.string,
      isCurrent: PropTypes.bool,
      isLocked: PropTypes.bool,
    })
  ),
  selectedYear: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    name: PropTypes.string,
  }),
  onChange: PropTypes.func.isRequired,
  loading: PropTypes.bool,
};

export default YearSelector;
