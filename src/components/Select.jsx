import { Children, Fragment, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PropTypes from "prop-types";
import { isPhone } from "../utils/screen";

// Поиск появляется, когда пунктов больше этого числа.
const SEARCH_FROM = 8;

const textOf = (node) =>
  Children.toArray(node).map((child) => (isValidElement(child) ? textOf(child.props.children) : String(child))).join("");

// Пункты могут быть обёрнуты во фрагменты (<>…</>).
const elementsOf = (children) =>
  Children.toArray(children).filter(isValidElement).flatMap((child) => (child.type === Fragment ? elementsOf(child.props.children) : [child]));

const optionsOf = (children) =>
  elementsOf(children).map((child) => {
    const label = textOf(child.props.children);
    return { value: String(child.props.value ?? label), label, disabled: Boolean(child.props.disabled) };
  });

// Где показать список на широком экране: под полем, а если там тесно — над ним.
function placeNear(trigger) {
  const rect = trigger.getBoundingClientRect();
  const below = window.innerHeight - rect.bottom - 14;
  const above = rect.top - 14;
  const up = below < 280 && above > below;
  const width = Math.min(Math.max(rect.width, 220), window.innerWidth - 16);
  return {
    width,
    left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)),
    maxHeight: Math.max(120, Math.min(340, up ? above : below)),
    ...(up ? { bottom: window.innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }),
  };
}

// Выпадающий список в стиле сайта. Интерфейс как у <select>: дети <option>,
// onChange получает { target: { value, name } }.
function Select({ children, value, onChange, id, name, required, disabled, className = "", "aria-label": ariaLabel }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [position, setPosition] = useState(null);
  const [title, setTitle] = useState("");
  const [invalid, setInvalid] = useState(false);
  const triggerRef = useRef(null);
  const layerRef = useRef(null);
  const searchRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();

  const current = String(value ?? "");
  const options = optionsOf(children);
  const selected = options.find((o) => o.value === current);
  const searchable = options.length > SEARCH_FROM;
  const needle = query.trim().toLowerCase();
  const shown = needle ? options.filter((o) => o.label.toLowerCase().includes(needle)) : options;
  const isOpen = open && !disabled;
  const sheet = isOpen && isPhone();
  const showError = invalid && current === "";

  const openList = () => {
    if (disabled) return;
    const label = triggerRef.current.labels?.[0]?.textContent.replace("*", "").trim();
    setTitle(ariaLabel || label || "Выберите значение");
    setQuery("");
    setActive(Math.max(0, options.findIndex((o) => o.value === current)));
    setPosition(placeNear(triggerRef.current));
    setOpen(true);
  };

  const close = useCallback((refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }, []);

  const choose = (option) => {
    if (!option || option.disabled) return;
    close();
    if (option.value !== current) onChange?.({ target: { value: option.value, name } });
  };

  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    // На телефоне поиск не фокусируется сам, чтобы клавиатура не закрывала список.
    (searchRef.current && !isPhone() ? searchRef.current : listRef.current)?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) listRef.current?.querySelector(".is-active")?.scrollIntoView?.({ block: "nearest" });
  }, [isOpen, active]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const outside = (e) => {
      if (!layerRef.current?.contains(e.target) && !triggerRef.current?.contains(e.target)) close(false);
    };
    const follow = () => setPosition(placeNear(triggerRef.current));
    document.addEventListener("mousedown", outside);
    window.addEventListener("resize", follow);
    window.addEventListener("scroll", follow, true);
    return () => {
      document.removeEventListener("mousedown", outside);
      window.removeEventListener("resize", follow);
      window.removeEventListener("scroll", follow, true);
    };
  }, [isOpen, close]);

  useEffect(() => {
    if (!sheet) return undefined;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = before; };
  }, [sheet]);

  const move = (to) => setActive(Math.max(0, Math.min(shown.length - 1, to)));

  const onListKey = (e) => {
    const keys = {
      ArrowDown: () => move(active + 1),
      ArrowUp: () => move(active - 1),
      Home: () => move(0),
      End: () => move(shown.length - 1),
      Enter: () => choose(shown[active]),
      Escape: () => close(),
    };
    if (e.key === " " && e.target !== searchRef.current) keys[" "] = keys.Enter;
    if (e.key === "Tab") { close(); return; }
    if (!keys[e.key]) return;
    e.preventDefault();
    // Иначе Escape дошёл бы до модального окна вокруг списка и закрыл бы его.
    e.stopPropagation();
    keys[e.key]();
  };

  const onTriggerKey = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      openList();
    }
  };

  const onInvalid = (e) => {
    e.preventDefault();
    setInvalid(true);
    const first = [...(e.target.form?.elements ?? [])].find((el) => el.willValidate && !el.validity.valid);
    if (first === e.target) {
      triggerRef.current.focus();
      triggerRef.current.scrollIntoView?.({ block: "center" });
    }
  };

  const activeId = shown[active] ? `${listId}-${active}` : undefined;

  return (
    <div className="rp-select-field">
      <div className="rp-control rp-control--select">
        <button
          ref={triggerRef}
          type="button"
          role="combobox"
          id={id}
          className={`rp-input rp-select rp-select__trigger ${className}`.trim()}
          value={current}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-controls={isOpen ? listId : undefined}
          aria-required={required || undefined}
          aria-invalid={showError || undefined}
          onClick={() => (isOpen ? close() : openList())}
          onKeyDown={onTriggerKey}
        >
          <span className={`rp-select__value${current === "" ? " is-placeholder" : ""}`}>{selected?.label ?? "Выберите"}</span>
        </button>
        {/* Скрытый системный список: только для проверки required при отправке формы. */}
        <select
          className="rp-select-native"
          aria-hidden="true"
          tabIndex={-1}
          name={name}
          value={current}
          required={required}
          disabled={disabled}
          onChange={() => {}}
          onInvalid={onInvalid}
        >
          {!selected && <option value={current} />}
          {children}
        </select>
      </div>
      {showError && <span className="rp-hint rp-hint--err" role="alert">Выберите значение из списка</span>}

      {isOpen && createPortal(
        <div ref={layerRef} className={`rp-dropdown rp-root${sheet ? " rp-dropdown--sheet" : ""}`}>
          {sheet && <div className="rp-dropdown__backdrop" onClick={() => close()} />}
          <div className="rp-dropdown__panel" style={sheet ? undefined : position} onKeyDown={onListKey}>
            {sheet && (
              <div className="rp-dropdown__head">
                <span>{title}</span>
                <button type="button" className="rp-icon-btn" aria-label="Закрыть список" onClick={() => close()}>✕</button>
              </div>
            )}
            {searchable && (
              <input
                ref={searchRef}
                type="search"
                className="rp-input rp-dropdown__search"
                placeholder="Поиск…"
                aria-label="Поиск по списку"
                aria-controls={listId}
                aria-activedescendant={activeId}
                value={query}
                onChange={(e) => { setQuery(e.target.value); setActive(0); }}
              />
            )}
            <ul ref={listRef} id={listId} className="rp-dropdown__list" role="listbox" tabIndex={-1} aria-label={title} aria-activedescendant={activeId}>
              {shown.map((option, index) => (
                <li
                  key={`${option.value}-${index}`}
                  id={`${listId}-${index}`}
                  role="option"
                  data-value={option.value}
                  aria-selected={option.value === current}
                  aria-disabled={option.disabled || undefined}
                  className={`rp-dropdown__option${index === active ? " is-active" : ""}`}
                  onMouseMove={() => setActive(index)}
                  onClick={() => choose(option)}
                >
                  <span>{option.label}</span>
                  {option.value === current && <span className="rp-dropdown__check" aria-hidden="true">✓</span>}
                </li>
              ))}
            </ul>
            {shown.length === 0 && <div className="rp-dropdown__none">Ничего не найдено</div>}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

Select.propTypes = {
  children: PropTypes.node,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onChange: PropTypes.func,
  id: PropTypes.string,
  name: PropTypes.string,
  required: PropTypes.bool,
  disabled: PropTypes.bool,
  className: PropTypes.string,
  "aria-label": PropTypes.string,
};

export default Select;
