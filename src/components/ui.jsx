import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import NavBar from "./NavBar";

export { default as Select } from "./Select";

// Каркас страницы на дизайн-системе: навбар, контейнер, заголовок.
export function Page({ eyebrow, title, actions, narrow, children }) {
  return (
    <div className="rp-page rp-root">
      <NavBar />
      <main className={`rp-container${narrow ? " rp-container--narrow" : ""}`}>
        {(title || eyebrow) && (
          <header className="rp-page-head">
            <div className="rp-page-head__text">
              {eyebrow && <p className="rp-page-head__eyebrow">{eyebrow}</p>}
              {title && <h1 className="rp-page-head__title">{title}</h1>}
            </div>
            {actions && <div className="rp-page-head__actions">{actions}</div>}
          </header>
        )}
        <div className="rp-stack">{children}</div>
      </main>
    </div>
  );
}
Page.propTypes = {
  eyebrow: PropTypes.node,
  title: PropTypes.node,
  actions: PropTypes.node,
  narrow: PropTypes.bool,
  children: PropTypes.node,
};

export function Alert({ kind = "info", children, onClose }) {
  return (
    <div className={`rp-alert rp-alert--${kind}`} role={kind === "error" ? "alert" : "status"}>
      <div className="rp-alert__body"><span className="rp-alert__text">{children}</span></div>
      {onClose && (
        <button type="button" className="rp-icon-btn rp-alert__close" aria-label="Закрыть" onClick={onClose}>✕</button>
      )}
    </div>
  );
}
Alert.propTypes = {
  kind: PropTypes.oneOf(["info", "success", "warning", "error"]),
  children: PropTypes.node,
  onClose: PropTypes.func,
};

export function Loading({ children = "Загрузка…" }) {
  return (
    <div className="rp-card">
      <div className="rp-loading" role="status">
        <span className="rp-spinner" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}
Loading.propTypes = { children: PropTypes.node };

export function Empty({ children }) {
  return <div className="rp-empty">{children}</div>;
}
Empty.propTypes = { children: PropTypes.node };

// Поле формы: подпись + control + подсказка.
export function Field({ label, id, required, hint, full, children }) {
  return (
    <div className={`rp-form-group${full ? " rp-form-group--full" : ""}`}>
      {label && (
        <label className="rp-label" htmlFor={id}><span>{label}{required && <span className="rp-required">*</span>}</span></label>
      )}
      {children}
      {hint && <span className="rp-hint">{hint}</span>}
    </div>
  );
}
Field.propTypes = {
  label: PropTypes.node,
  id: PropTypes.string,
  required: PropTypes.bool,
  hint: PropTypes.node,
  full: PropTypes.bool,
  children: PropTypes.node,
};

// Кнопка опасного действия: первое нажатие просит подтверждение, второе выполняет.
export function ConfirmButton({ label, confirmLabel = "Подтвердить", tone = "danger", busy, disabled, onConfirm, title }) {
  const [armed, setArmed] = useState(false);
  const click = (e) => {
    if (!armed) { setArmed(true); return; }
    // Второе нажатие двойного клика не подтверждает (у клавиатуры detail 0).
    if (e.detail > 1) return;
    setArmed(false);
    onConfirm();
  };
  return (
    <button
      type="button"
      className={`rp-btn rp-btn--sm ${tone === "danger" ? (armed ? "rp-btn--danger" : "rp-btn--danger-soft") : (armed ? "rp-btn--primary" : "rp-btn--outline")}`}
      disabled={busy || disabled}
      aria-busy={busy}
      title={armed ? "Нажмите ещё раз для подтверждения" : title}
      onClick={click}
      onBlur={() => setArmed(false)}
    >
      {busy ? "…" : armed ? confirmLabel : label}
    </button>
  );
}
ConfirmButton.propTypes = {
  label: PropTypes.node.isRequired,
  confirmLabel: PropTypes.node,
  tone: PropTypes.oneOf(["danger", "neutral"]),
  busy: PropTypes.bool,
  disabled: PropTypes.bool,
  onConfirm: PropTypes.func.isRequired,
  title: PropTypes.string,
};

// Раскрывающаяся секция внутри карточки.
export function Accordion({ title, count, open, onToggle, children }) {
  return (
    <section className="rp-card rp-accordion">
      <button className="rp-accordion__head" type="button" aria-expanded={open} onClick={onToggle}>
        <span className="rp-card__title">{title}</span>
        <span className="rp-accordion__aside">
          {count != null && <span className="rp-badge rp-badge--brand">{count}</span>}
          <svg className="rp-accordion__chevron" width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
      {open && <div className="rp-card__body rp-stack">{children}</div>}
    </section>
  );
}
Accordion.propTypes = {
  title: PropTypes.node,
  count: PropTypes.number,
  open: PropTypes.bool,
  onToggle: PropTypes.func,
  children: PropTypes.node,
};

// Страница админки: тот же каркас + ссылка обратно в панель.
export function AdminPage({ title, eyebrow = "Панель администратора", actions, children }) {
  return (
    <Page
      eyebrow={eyebrow}
      title={title}
      actions={
        <>
          {actions}
          <Link to="/admin" className="rp-btn rp-btn--outline rp-btn--sm">← В панель</Link>
        </>
      }
    >
      {children}
    </Page>
  );
}
AdminPage.propTypes = {
  title: PropTypes.node,
  eyebrow: PropTypes.node,
  actions: PropTypes.node,
  children: PropTypes.node,
};

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

// Фокус живёт в окне: переходит в него при открытии, Tab не выпускает,
// при закрытии возвращается туда, откуда окно открыли.
function useModalFocus() {
  const ref = useRef(null);
  const [opener] = useState(() => document.activeElement);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.contains(document.activeElement)) dialog.focus();

    const onKey = (e) => {
      if (e.key !== "Tab") return;
      const active = document.activeElement;
      // Выпадающий список рисуется вне окна и сам управляет фокусом.
      if (active?.closest(".rp-dropdown")) return;
      const items = [...dialog.querySelectorAll(FOCUSABLE)].filter((el) => !el.disabled && el.tabIndex !== -1);
      const first = items[0] ?? dialog;
      const last = items[items.length - 1] ?? dialog;
      let target = null;
      if (!dialog.contains(active)) target = e.shiftKey ? last : first;
      else if (e.shiftKey && (active === first || active === dialog)) target = last;
      else if (!e.shiftKey && active === last) target = first;
      if (target) {
        e.preventDefault();
        target.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (opener?.isConnected) opener.focus();
    };
  }, [opener]);

  return ref;
}

// Модальное окно: закрывается по Esc и клику на фон.
export function Modal({ title, onClose, children, footer }) {
  const dialogRef = useModalFocus();

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="rp-modal rp-root" onMouseDown={(e) => {
      if (e.target !== e.currentTarget) return;
      // Нажатие по фону не должно уводить фокус из окна.
      e.preventDefault();
      if (e.detail <= 1) onClose();
    }}>
      <div ref={dialogRef} tabIndex={-1} className="rp-modal__dialog rp-card" role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined}>
        <div className="rp-card__head">
          <h2 className="rp-card__title">{title}</h2>
          <button type="button" className="rp-icon-btn" aria-label="Закрыть" onClick={onClose}>✕</button>
        </div>
        <div className="rp-card__body rp-stack">{children}</div>
        {footer && <div className="rp-card__foot">{footer}</div>}
      </div>
    </div>
  );
}
Modal.propTypes = {
  title: PropTypes.node,
  onClose: PropTypes.func.isRequired,
  children: PropTypes.node,
  footer: PropTypes.node,
};
