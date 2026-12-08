# Архитектура

- `src/api` — запросы к Supabase и инициализация клиента.
- `src/assets` — картинки, шрифты.
- `src/components` — переиспользуемые UI-элементы (кнопки, инпуты). Внутри `ui` лежат компоненты shadcn.
- `src/constants` — тексты, перечисления (например, названия этапов конкурса).
- `src/modules` — бизнес-логика (auth, storyEditor, voting).
- `src/pages` — страницы (loginPage, dashboardPage, adminPage).
- `src/styles` — глобальные стили (globals.css).
- `src/types` — TypeScript-типы.
- `src/utils` — вспомогательные функции (дебаунс, форматирование дат).
