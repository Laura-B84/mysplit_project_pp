# Твой сплит — исходники

Исходный код приложения (React/Tailwind, компилируется в единый файл `tvoy-split.html`). Итоговый собранный файл лежит рядом, в корне проекта — `tvoy-split.html`. Этот README — про то, как пересобрать его из исходников.

## Структура

```
mysplit_project/
├── tvoy-split.html        готовый собранный файл (уже есть)
├── tvoy-split-status.md    журнал изменений по этапам (уже есть)
├── src/
│   ├── app.jsx              канонический исходник — весь код приложения, ЕДИНСТВЕННЫЙ файл для правок
│   ├── babel.build.js       компилирует app.jsx → bundle.js (Babel: JSX + preset-env)
│   ├── input.css            вход для Tailwind (директивы @tailwind)
│   ├── tailwind.config.js   конфиг Tailwind
│   ├── package.json         зависимости
│   ├── package-lock.json
│   └── splice.py            финальный шаг: вклеивает CSS и JS обратно в tvoy-split.html
└── tests/
    ├── test_full_regression.js    постоянный регрессионный набор (Playwright)
    ├── test_persona_a_repeat.js   тест-сценарий «персона А» (зал)
    ├── test_persona_b_core.js     тест-сценарий «персона Б» (дом), кор/пресс
    └── test_persona_b_repeat.js   тест-сценарий «персона Б», стабильность длительности дней
```

## Как пересобрать после правок в app.jsx

Всегда правь только `src/app.jsx` — `tvoy-split.html` никогда не редактируется руками, он целиком генерируется из исходника.

```bash
cd src
npm install                                          # один раз
node babel.build.js                                   # app.jsx → bundle.js
npx tailwindcss -i input.css -o output.css --minify   # собрать CSS
python3 splice.py                                     # склеить всё в tvoy-split.html
```

**Важно:** пути внутри `splice.py` (какой html-файл читать/куда писать, откуда брать `output.css`/`bundle.js`) прописаны абсолютными — они настроены под облачную песочницу, где велась разработка. Перед первым запуском на своей машине открой `splice.py` и поправь пути `shell_path`, `css_path`, `js_path`, `out_path` под своё расположение файлов (или запускай из той же структуры папок, что описана выше — тогда достаточно поменять только `shell_path`/`out_path` на путь к `tvoy-split.html` в корне проекта).

## Тесты

Тесты в `tests/` написаны на Playwright и тоже используют абсолютные пути (`file:///home/claude/tvoy-split.html` и `executablePath: '/opt/pw-browsers/chromium'`) — их тоже нужно поправить под локальную машину (путь к файлу и путь к Chromium, если он не в стандартном месте) перед запуском:

```bash
npm install -D playwright
node tests/test_full_regression.js
```

## Что где искать в app.jsx (ориентиры)

- `EXERCISES` — массив всех упражнений (130 шт. на 22.08.2026).
- `MEDIA_LIBRARY` / `GENERATED_MEDIA_LIBRARY` / `JOINT_BACK_MEDIA` — фото упражнений (base64, встроены в файл).
- `EXERCISE_TECHNIQUE` — подробная методическая техника по каждому упражнению.
- `SessionScreen` — экран живой тренировки (по одному упражнению).
- `TodayScreen` / `WeekScreen` / `DayDetailScreen` — главные экраны навигации.
- `parseRequest` / `parseDuration` / `parseEquipmentHint` — локальный (не-ИИ) парсер текстового запроса на составление программы.

Полная история изменений по этапам — в `tvoy-split-status.md` рядом.
