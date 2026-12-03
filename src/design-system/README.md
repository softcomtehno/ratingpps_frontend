# Дизайн-система «Рейтинг ППС»

Стили сайта на CSS-переменных. Они подключены глобально в `src/main.jsx` до старых стилей.

| Файл | Что внутри |
|---|---|
| `tokens.css` | токены: цвета и тени для светлой и тёмной темы, отступы, радиусы, шрифт. Сгенерирован из `tokens.json` дизайн-системы, руками не править. |
| `components.css` | компоненты с префиксом `rp-`: NavBar, Button, Badge, Card, OrgCard, Input, Checkbox / Radio / Switch, Alert / Toast, RatingTable, StageTabs, YearSelector. |
| `page.css` | каркас страницы: `rp-page`, `rp-container`, `rp-page-head`. |
| `mobile.css` | уточнения для телефона (до 640px), подключается последним. |

## Как пользоваться

- Корень страницы: `<div className="rp-page rp-root">`, контент в `<main className="rp-container">`.
- Цвета только через токены: `var(--brand-ink)`, `var(--surface)`, `var(--ink-muted)`. Не пиши hex прямо в CSS и JSX.
- Синий текст — `--brand-ink`, синяя заливка — `--navy-700`. Главная кнопка — `rp-btn rp-btn--primary` (`--cta`).
- Тёмная тема: `document.documentElement.dataset.theme = "dark"`. Переключателя в интерфейсе пока нет.
- Описание компонентов и примеры разметки — в артефакте дизайн-системы (README каждого компонента).

## Что уже переведено

- `components/NavBar.jsx` — на всех страницах.
- `components/YearSelector.jsx` — на всех страницах рейтинга.
- `pages/Home.jsx` — главная.
- `pages/OrganizationTeachersPage.jsx` — рейтинг преподавателей организации.

Остальные страницы пока на старых стилях из `src/css/`. Классы `rp-` с ними не пересекаются, поэтому страницы можно переводить по одной.
