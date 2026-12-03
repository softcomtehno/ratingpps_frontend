import { useCallback, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";

// Таблица в окне не выше экрана: горизонтальная полоса всегда рядом, шапка и
// левые колонки закреплены. pin — сколько левых колонок не уезжает.
function TableScroll({ children, pin = 2 }) {
  const ref = useRef(null);
  const [edges, setEdges] = useState({ overflow: false, start: true, end: true });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const next = { overflow: max > 1, start: el.scrollLeft <= 1, end: el.scrollLeft >= max - 1 };
    setEdges((prev) => (prev.overflow === next.overflow && prev.start === next.start && prev.end === next.end ? prev : next));
  }, []);

  // После каждого рендера: колонки приходят вместе с данными.
  useEffect(() => { measure(); });

  useEffect(() => {
    if (!window.ResizeObserver) return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current);
    if (ref.current.firstElementChild) observer.observe(ref.current.firstElementChild);
    return () => observer.disconnect();
  }, [measure]);

  const step = (direction) => ref.current.scrollBy({ left: direction * ref.current.clientWidth * 0.6, behavior: "smooth" });

  const classes = ["rp-scroll", `rp-scroll--pin${pin}`];
  if (edges.overflow && !edges.start) classes.push("has-left");
  if (edges.overflow && !edges.end) classes.push("has-right");

  return (
    <div className={classes.join(" ")}>
      {edges.overflow && (
        <div className="rp-scroll__bar">
          <span>Есть ещё колонки</span>
          <button type="button" className="rp-btn rp-btn--outline rp-btn--sm" aria-label="Прокрутить таблицу влево" disabled={edges.start} onClick={() => step(-1)}>◀</button>
          <button type="button" className="rp-btn rp-btn--outline rp-btn--sm" aria-label="Прокрутить таблицу вправо" disabled={edges.end} onClick={() => step(1)}>▶</button>
        </div>
      )}
      <div className="rp-table-wrap" ref={ref} onScroll={measure}>{children}</div>
    </div>
  );
}

TableScroll.propTypes = { children: PropTypes.node, pin: PropTypes.oneOf([1, 2]) };

export default TableScroll;
