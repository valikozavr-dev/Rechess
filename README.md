# Rechess — Death is not defeat

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

[English version ↓](#english)

Rechess — альтернативная разновидность шахмат со взятием короля, посмертным ходом, превращением пешки в короля и собственным шахматным движком, работающим в браузере.

**Автор идеи и создатель проекта — Valikozavr (2026).**

[Играть в Rechess — актуальная версия](https://rechess.valikozavr.chatgpt.site/) · [Скачать версии игры](https://github.com/valikozavr-dev/Rechess/releases)

## Возможности

- Пять ботов с примерным рейтингом Elo и свой бот от 400 до 2800. Рейтинг рассчитан по партиям между ботами.
- Игра вдвоём за одной доской или на двух устройствах в локальной сети по приглашению.
- Очередь премувов против бота и при игре на двух устройствах.
- Взятие короля и посмертный ход вместо привычных правил мата.
- Возможность превращения пешки в короля по правилам Rechess.
- Анализ партий, собственный движок и Web Workers.

## Как запустить игру

Откройте файл `index.html` в современном браузере. JavaScript и стили уже встроены в HTML. Некоторые функции браузера, включая локальное хранилище, могут работать иначе при открытии файла напрямую; при необходимости используйте локальный HTTP-сервер.

Ссылка на сайт ведёт к актуальной опубликованной версии. Чтобы сыграть в конкретную версию, скачайте соответствующий HTML-файл из раздела Releases.

## Сборка и проверка

В корне репозитория лежит готовый `index.html`. В каталоге [dist](dist) находятся исходные модули игры. Для сборки установите Node.js 22 или новее. Отдельные пакеты не нужны.

- `node offline.mjs index.html` собирает автономную версию.
- `node serve.mjs` запускает сайт на http://127.0.0.1:4173/.
- `node --test tests/rules.mjs tests/engine.mjs tests/board.mjs tests/premoves.mjs tests/peer.mjs tests/elo.mjs` проверяет игру и движок.
- `node tests/score.mjs` проверяет оценки на 24 позициях, а `node tests/score.mjs openings` проверяет три дебютные позиции на глубине 8.

Перед переходом с сайта на локальный файл экспортируйте партии из «Истории». Браузер хранит записи для каждого адреса отдельно.

## Участники разработки

- **[Valikozavr](https://github.com/valikozavr-dev)** — автор идеи и правил игры, создатель и руководитель проекта.
- **[ChatGPT](https://chatgpt.com/)** — ИИ-ассистент, участвовавший в технической реализации, написании кода и документации.

## Лицензия и авторство

Материалы Rechess распространяются под [GNU GPL v3.0](LICENSE) с [дополнительными условиями указания авторства согласно разделу 7(b)](ATTRIBUTION.md) в пределах прав, которыми обладает лицензиар. Разрешается использовать, изучать, изменять и распространять код, в том числе в коммерческих целях, при соблюдении условий лицензии. Указание авторства оригинального проекта необходимо сохранять в соответствующих юридических уведомлениях. Сторонние материалы регулируются собственными лицензиями.

---

# English

An alternative chess variant featuring king capture, posthumous moves, promotion to king, and a custom browser-based chess engine.

**Original concept and project by Valikozavr (2026).**

[Play Rechess — latest version](https://rechess.valikozavr.chatgpt.site/) · [Download releases](https://github.com/valikozavr-dev/Rechess/releases)

## Features

- Five bots with estimated Elo ratings and a custom bot from 400 to 2800. Ratings are relative to other bots.
- Play on a shared board or connect two devices on a local network by invitation.
- Queue premoves against a bot or in a two-device game.
- King capture and posthumous moves replace conventional checkmate rules.
- Pawns can promote to a king under the variant's rules.
- Local game analysis, custom engine and Web Workers.

## Run locally

Open `index.html` in a modern browser. The standalone HTML includes the game's JavaScript and styles. Browser storage and other browser features may behave differently when opened directly; a local HTTP server can be used if needed.

The website provides the latest published version. To play a specific version, download its HTML file from Releases.

## Build and test

The standalone `index.html` in the repository root is built from the modules in [dist](dist). Use Node.js 22 or later. No additional packages are needed.

- Run `node offline.mjs index.html` to rebuild the offline game.
- Run `node serve.mjs` to serve the web version at http://127.0.0.1:4173/.
- Run `node --test tests/rules.mjs tests/engine.mjs tests/board.mjs tests/premoves.mjs tests/peer.mjs tests/elo.mjs` for the game and engine tests.
- Run `node tests/score.mjs` for 24 positions or `node tests/score.mjs openings` for the depth-8 opening checks.

Export your history before switching between the site and an offline file. Browsers store games separately for each location.

## Development credits

- **[Valikozavr](https://github.com/valikozavr-dev)** — original concept, game rules, project creator and lead.
- **[ChatGPT](https://chatgpt.com/)** — AI development assistant; assisted with implementation, coding and repository documentation.

## License and attribution

Rechess material is released under [GNU GPL v3.0](LICENSE) with the [additional attribution terms under section 7(b)](ATTRIBUTION.md), to the extent the licensor holds the applicable rights. You may use, study, modify and redistribute the covered code, including commercially, subject to these terms. Preserve the original project attribution in the applicable legal notices. Third-party materials remain subject to their own applicable licenses.
