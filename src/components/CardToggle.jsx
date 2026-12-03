import { useEffect, useRef, useState } from "react";

// Последняя ячейка строки: на телефоне раскрывает остальные значения карточки.
// На широком экране скрыта.
function CardToggle() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => { ref.current.closest("tr").toggleAttribute("data-open", open); }, [open]);

  return (
    <td data-card="toggle" ref={ref}>
      <button type="button" className="rp-btn rp-btn--outline rp-btn--block" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? "Свернуть" : "Подробнее"}
      </button>
    </td>
  );
}

export default CardToggle;
