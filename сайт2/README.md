# SPACE/CAMP — Beyond Earth

Многостраничный адаптивный сайт вымышленного космического лагеря (RU / EN / ҚАЗ).
Это **статический сайт**: HTML + CSS + JavaScript, без сервера и сборки — он работает на GitHub Pages.

## Публикация на GitHub Pages
1. Создайте репозиторий и загрузите в него **содержимое этой папки** (файл `index.html` должен лежать в корне репозитория).
2. Репозиторий → **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main`, папка `/ (root)` → Save.
3. Через 1–2 минуты сайт откроется по адресу `https://ВАШ-ЛОГИН.github.io/ИМЯ-РЕПОЗИТОРИЯ/`.

Локально сайт можно открыть двойным кликом по `index.html`.

## Письма при регистрации (EmailJS)
GitHub Pages не умеет запускать серверный код, поэтому письма отправляет сервис [EmailJS](https://www.emailjs.com)
прямо из браузера. Бесплатный тариф — 200 писем в месяц.

1. Зарегистрируйтесь на emailjs.com.
2. **Email Services → Add New Service** → подключите Gmail (или другую почту). Запомните **Service ID**.
3. **Email Templates → Create New Template**. Скопируйте содержимое `emailjs/participant.html`
   (режим Edit Code), в Settings укажите параметры, написанные в комментарии вверху файла.
   Запомните **Template ID**.
4. *(необязательно)* Второй шаблон по инструкции `emailjs/organizer.txt` — уведомление вам о каждой заявке.
5. **Account → General** → скопируйте **Public Key**.
6. Впишите четыре значения в `assets/config.js`, закоммитьте и дождитесь обновления сайта.

Пока `assets/config.js` не заполнен, форма сообщит, что отправка писем не настроена.
Public Key предназначен для публичного использования — его безопасно хранить в репозитории,
но **Private Key и пароли от почты в репозиторий не кладите**.
В настройках EmailJS (Account → Security) можно ограничить использование ключа вашим доменом.

## Структура
```
index.html, about.html, program.html, gallery.html, faq.html, registration.html
404.html
assets/   style.css, script.js (логика), i18n.js (тексты на 3 языках), mail.js, config.js
emailjs/  шаблоны писем
.nojekyll отключает Jekyll на GitHub Pages
```
Тексты сайта правьте в `assets/i18n.js`.
