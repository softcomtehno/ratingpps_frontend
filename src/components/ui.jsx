import PropTypes from "prop-types";
import NavBar from "./NavBar";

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

// Выпадающий список на дизайн-системе.
export function Select({ children, className = "", ...props }) {
  return (
    <div className="rp-control rp-control--select">
      <select className={`rp-input rp-select ${className}`.trim()} {...props}>{children}</select>
    </div>
  );
}
Select.propTypes = { children: PropTypes.node, className: PropTypes.string };

// Поле формы: подпись + control + подсказка.
export function Field({ label, id, required, hint, full, children }) {
  return (
    <div className={`rp-form-group${full ? " rp-form-group--full" : ""}`}>
      {label && (
        <label className="rp-label" htmlFor={id}>{label}{required && <span className="rp-required">*</span>}</label>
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
