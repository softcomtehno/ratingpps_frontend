import PropTypes from "prop-types";
import Select from "./Select";

// Сортировка на телефоне: у карточек нет шапки таблицы.
function SortSelect({ options, sortKey, direction, onChange }) {
  return (
    <div className="rp-sort-mobile">
      <span className="rp-label">Сортировка</span>
      <Select aria-label="Сортировка" value={`${sortKey}:${direction}`} onChange={(e) => onChange(...e.target.value.split(":"))}>
        {options.flatMap((o) => [
          <option key={`${o.key}:desc`} value={`${o.key}:desc`}>{o.label} — по убыванию</option>,
          <option key={`${o.key}:asc`} value={`${o.key}:asc`}>{o.label} — по возрастанию</option>,
        ])}
      </Select>
    </div>
  );
}

SortSelect.propTypes = {
  options: PropTypes.arrayOf(PropTypes.shape({ key: PropTypes.string.isRequired, label: PropTypes.string.isRequired })).isRequired,
  sortKey: PropTypes.string.isRequired,
  direction: PropTypes.oneOf(["asc", "desc"]).isRequired,
  onChange: PropTypes.func.isRequired,
};

export default SortSelect;
