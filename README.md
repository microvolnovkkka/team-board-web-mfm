# Доска задач команды · интерфейс

ЛР4 по DevOps. [Открыть доску](https://microvolnovkkka.github.io/team-board-web-mfm/) · [Сервер курсовой](https://github.com/microvolnovkkka/team-board-api-mfm) · [Swagger UI](https://microvolnovkkka.github.io/team-board-api-mfm/)

## Запуск у преподавателя

1. Откройте Docker Desktop в режиме Linux-контейнеров. В PowerShell на Windows или в терминале macOS выполните команду ниже. Имя публичного образа — `ghcr.io/microvolnovkkka/team-board-api-mfm:latest`.

   ```sh
   docker run -d --name board_demo_mfm -p 127.0.0.1:8084:8080 -v board_demo_data_mfm:/data ghcr.io/microvolnovkkka/team-board-api-mfm:latest
   ```

2. Проверьте http://localhost:8084/health. Откройте сайт репозитория (ссылка выше) и введите `localhost:8084`. Если Chrome/Edge запросит разрешение этому сайту на доступ к локальной сети, разрешите подключение.
3. Нажмите «Новая задача», укажите название и исполнителя. Нажмите на карточку, выберите «В работе» и сохраните. Обновите страницу. При следующем входе браузер возьмёт адрес API из localStorage. Кнопка с адресом справа вверху меняет сервер.
4. Для остановки выполните `docker stop board_demo_mfm`. Для продолжения — `docker start board_demo_mfm`. Именованный том сохранит карточки. Если порт 8084 занят другой программой, при создании укажите `127.0.0.1:8085:8080` и подключите доску к `localhost:8085`.

## Локальная разработка

При работающем API запустите в корне этого репозитория `docker compose up -d` и откройте http://localhost:5173. Команда `docker compose down` остановит локальный интерфейс. Для варианта с установленным Node.js 22.12+ и npm:

```sh
npm ci
npm test
npm run check
npm run build
npm run dev
```

Vite собирает HTML, CSS и JavaScript в `dist/`. Этот каталог workflow передаёт на GitHub Pages. В браузере работает JavaScript. Node.js нужен для сборки, тестов и локального сервера разработки.

## Проверки и исходники

На PR две отдельные проверки выполняют тесты (`node --test`) и проверяют оформление (`prettier --check`). После них Vite проверяет сборку. При изменении `main` успешная сборка публикуется в Pages.

- `src/board.js` — работа с адресом сервера, localStorage и HTTP, распределение по колонкам.
- `src/main.js` — формы подключения и редактирования, вывод карточек и обработка ошибок.
- `tests/board.test.js` — проверка принятого и отклонённого адреса, группировки, запросов на запись, сетевых ошибок и сохранения подключения.
- `.github/workflows/pipeline.yml` — события GitHub, проверки, сборка и публикация.

Код интерфейса и тестов подготовлен с помощью публичной языковой модели OpenAI.
