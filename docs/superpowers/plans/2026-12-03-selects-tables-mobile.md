# Селекты, таблицы и телефон — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** свой выпадающий список, таблицы с прокруткой в окне, удобный телефон.

**Architecture:** `Select` повторяет интерфейс `<select>`, поэтому страницы меняются минимально. Обёртка `TableScroll` заменяет `div.rp-table-wrap`. Карточки на телефоне делаются CSS из той же таблицы по атрибутам `data-card` / `data-label`, без второй разметки.

**Tech Stack:** React 18, CSS на токенах, vitest + testing-library. Новых зависимостей нет.

**Spec:** `docs/superpowers/specs/2026-12-03-selects-tables-mobile-design.md`

## Global Constraints

- Телефон: `max-width: 640px`. Поиск в списке: больше 8 пунктов.
- Касания не меньше 44px; шрифт полей не меньше 16px.
- Цвета только из `tokens.css`; сам `tokens.css` не править.
- Бэкенд не менять, на проде ничего не изменять.

## Review Focus

- `value` числом при строковых `option` — выбранный пункт всё равно отмечен (Task 1).
- Пункты пришли после первого рендера — подпись обновляется (Task 1).
- Esc в списке внутри `Modal` не закрывает окно (Task 1).
- Список закрыт, когда поле стало `disabled` (Task 1).
- Короткая таблица без переполнения — кнопок ◀ ▶ нет (Task 2).

### Task 1: Select

**Files:** Create `src/components/Select.jsx`, `src/components/Select.test.jsx`, `src/test/chooseOption.js`; modify `src/components/ui.jsx` (реэкспорт), `components.css`, `TeacherStep2.jsx`, `PrivateOffice.jsx`, `DirectorPrivateOffice.jsx`, существующие тесты.

**Interfaces — Produces:**
- `Select({value, onChange, children, id, name, required, disabled, className, "aria-label"})`; `onChange({target:{value:string, name}})`. Кнопка `role="combobox"` с `id` и `value`; пункты `role="option"` с `data-value`; рядом скрытый `<select tabIndex={-1} aria-hidden>` для `required`.
- `chooseOption(trigger, value)` — открыть и нажать пункт.

- [ ] Тесты: выбор отдаёт строку и `name`; `value={2}` отмечает `option value="2"`; клавиатура (ArrowDown, End, Enter; Esc); поиск появляется при 9 пунктах и не появляется при 8, «Ничего не найдено»; `required` с пустым значением: `form.checkValidity() === false`, после `invalid` кнопка получает `aria-invalid`; `disabled` не открывается; rerender с новыми пунктами меняет подпись; Esc внутри `Modal` не вызывает `onClose`.
- [ ] `npx vitest run src/components/Select.test.jsx` — FAIL.
- [ ] Реализация: список порталом в `document.body`, `position: fixed`, вверх при нехватке места; на телефоне панель снизу с затемнением и блокировкой прокрутки, поиск без автофокуса.
- [ ] Заменить все нативные `<select>`, переписать тесты на `chooseOption`; `npm test` — PASS.
- [ ] Commit `feat: custom dropdown instead of native selects`.

### Task 2: TableScroll

**Files:** Create `src/components/TableScroll.jsx`, `TableScroll.test.jsx`; modify `components.css`, все 9 страниц с `rp-table-wrap`.

**Interfaces — Produces:** `TableScroll({children, pin = 2})` — `pin` число закреплённых левых колонок (1 или 2). Кнопки с именами «Прокрутить таблицу влево» / «вправо», только при переполнении, на краю `disabled`.

- [ ] Тесты (размеры через `Object.defineProperty` на `.rp-table-wrap` + событие `scroll`): без переполнения кнопок нет; при `scrollWidth 1500, clientWidth 700` левая `disabled`, правая вызывает `scrollBy` с положительным `left`; в конце правая `disabled`.
- [ ] Запуск — FAIL.
- [ ] Реализация: `ResizeObserver` (если есть) + `scroll`; CSS `max-height: calc(100dvh - 88px)`, sticky шапка и колонки, постоянная полоса, перенос заголовков этапов.
- [ ] Подключить на всех страницах (`pin={1}`, где первой колонки «№» нет); `npm test` — PASS.
- [ ] Commit `feat: tables scroll inside a screen-high window`.

### Task 3: Карточки на телефоне

**Files:** Create `src/components/CardToggle.jsx`, `src/components/SortSelect.jsx`, тест `src/pages/OrganizationTeachersPage.test.jsx`; modify 9 страниц, `components.css`.

**Interfaces — Produces:**
- Атрибуты ячеек: `data-card="place|title|total|extra|actions|wide"`; без `data-card` — пара «подпись — значение» из `data-label`.
- `CardToggle()` — ячейка `<td data-card="toggle">` с кнопкой «Подробнее»/«Свернуть», ставит `data-open` на свою строку, `aria-expanded`.
- `SortSelect({options:[{key,label}], sortKey, direction, onChange(key, direction)})` — виден только на телефоне.

- [ ] Тест рейтинга: у ячейки этапа `data-label` = название этапа и `data-card="extra"`; «Подробнее» ставит `data-open` на строку; выбор «Этап 2 — по убыванию» в «Сортировка» меняет порядок строк.
- [ ] FAIL → реализация → PASS.
- [ ] Разметить все 9 таблиц (`extra` только в рейтинге и институтах).
- [ ] Commit `feat: tables become cards on phones`.

### Task 4: Все страницы на телефоне

**Files:** `components.css`, `page.css`, страницы по итогам осмотра; скрипт осмотра в scratchpad (не в репозитории).

- [ ] Скрипт Playwright: dev-сервер, подставные ответы на все `/api/**` (на прод запросы не идут), обход всех маршрутов на 360/390/768/1280, обе темы; отчёт: ширина страницы больше окна, элементы касания ниже 44px, поля со шрифтом меньше 16px; скриншоты. Отдельно открытые список и модальное окно.
- [ ] Исправить найденное: 44px, 16px, формы в колонку, кнопки отправки во всю ширину, модальные окна с прокруткой, шапка и переключатели.
- [ ] Повторный прогон: переполнений нет; скриншоты просмотрены глазами.
- [ ] `npm test`, `npm run build` — PASS. Commit `feat: comfortable layout on phones`.
