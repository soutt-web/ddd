/* SPACE/CAMP — кнопка-помощник с вопросами и ответами (RU / EN / KK).
   Вопросы и ответы берутся из assets/i18n.js (ключи q.1…q.10 и a.1…a.10),
   поэтому правятся в одном месте вместе с FAQ.
   Чтобы убрать или добавить вопрос — меняйте массив ITEMS ниже. */
(function () {
  "use strict";

  /* Какие вопросы показывать и куда вести ссылкой под ответом (необязательно). */
  var ITEMS = [
    { id: 3 },
    { id: 1 },
    { id: 9, link: "registration.html", linkKey: "toReg" },
    { id: 5, link: "program.html", linkKey: "toProgram" },
    { id: 4, link: "program.html", linkKey: "toProgram" },
    { id: 8 },
    { id: 6 },
    { id: 2 },
    { id: 7 },
    { id: 10 }
  ];

  var UI = {
    ru: {
      title: "Помощник", sub: "Выберите вопрос — отвечу сразу",
      open: "Открыть помощника", close: "Закрыть помощника",
      greet: "Привет! Я помощник SPACE/CAMP. Выбери вопрос, и я отвечу.",
      back: "← Все вопросы", toReg: "Перейти к регистрации ↗", toProgram: "Смотреть программу ↗",
      more: "Не нашли ответ? <a href=\"mailto:spacecamp@example.com\">Напишите нам</a>"
    },
    en: {
      title: "Helper", sub: "Pick a question and get an answer",
      open: "Open the helper", close: "Close the helper",
      greet: "Hi! I'm the SPACE/CAMP helper. Pick a question and I'll answer.",
      back: "← All questions", toReg: "Go to registration ↗", toProgram: "See the program ↗",
      more: "Didn't find it? <a href=\"mailto:spacecamp@example.com\">Write to us</a>"
    },
    kk: {
      title: "Көмекші", sub: "Сұрақты таңдаңыз — бірден жауап беремін",
      open: "Көмекшіні ашу", close: "Көмекшіні жабу",
      greet: "Сәлем! Мен SPACE/CAMP көмекшісімін. Сұрақты таңдаңыз, мен жауап беремін.",
      back: "← Барлық сұрақтар", toReg: "Тіркелуге өту ↗", toProgram: "Бағдарламаны көру ↗",
      more: "Жауап таппадыңыз ба? <a href=\"mailto:spacecamp@example.com\">Бізге жазыңыз</a>"
    }
  };

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var current = null;      // id открытого вопроса или null (список)
  var timer = null;        // «печатает…»
  var els = {};

  function lang() {
    var l = (document.documentElement.lang || "ru").slice(0, 2);
    return UI[l] ? l : "ru";
  }
  function ui(key) { return UI[lang()][key]; }
  function tr(key) {
    var d = window.I18N || {};
    var v = (d[lang()] || {})[key];
    return v !== undefined ? v : (d.ru || {})[key] || "";
  }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  function text(tag, cls, str) {
    var e = el(tag, cls); e.textContent = str; return e;
  }

  /* ---------- Каркас ---------- */
  function build() {
    var root = el("div", "sc-help");

    var toggle = el("button", "sc-help-toggle");
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "sc-help-panel");
    toggle.innerHTML =
      '<svg class="ic-chat" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="currentColor"/><circle cx="8" cy="11" r="1.3" fill="var(--sc-help-btn)"/><circle cx="12" cy="11" r="1.3" fill="var(--sc-help-btn)"/><circle cx="16" cy="11" r="1.3" fill="var(--sc-help-btn)"/></svg>' +
      '<svg class="ic-close" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>';

    var panel = el("section", "sc-help-panel");
    panel.id = "sc-help-panel";
    panel.setAttribute("role", "dialog");
    panel.hidden = true;

    var head = el("header", "sc-help-head");
    var titles = el("div");
    els.title = text("strong", "sc-help-title", "");
    els.sub = text("span", "sc-help-sub", "");
    titles.appendChild(els.title); titles.appendChild(els.sub);
    var closeBtn = el("button", "sc-help-close", "×");
    closeBtn.type = "button";
    head.appendChild(titles); head.appendChild(closeBtn);

    var body = el("div", "sc-help-body");
    body.setAttribute("aria-live", "polite");

    panel.appendChild(head); panel.appendChild(body);
    root.appendChild(panel); root.appendChild(toggle);
    document.body.appendChild(root);

    els.root = root; els.toggle = toggle; els.panel = panel; els.body = body; els.closeBtn = closeBtn;

    toggle.addEventListener("click", function () { setOpen(panel.hidden); });
    closeBtn.addEventListener("click", function () { setOpen(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) setOpen(false);
    });
  }

  function setOpen(open) {
    els.panel.hidden = !open;
    els.root.classList.toggle("open", open);
    els.toggle.setAttribute("aria-expanded", String(open));
    els.toggle.setAttribute("aria-label", open ? ui("close") : ui("open"));
    if (open) { render(); els.closeBtn.focus({ preventScroll: true }); }
    else { clearTimeout(timer); els.toggle.focus({ preventScroll: true }); }
  }

  /* ---------- Содержимое ---------- */
  function showList() {
    clearTimeout(timer);
    current = null;
    els.body.innerHTML = "";
    els.body.appendChild(text("div", "sc-msg bot", ui("greet")));

    var list = el("div", "sc-q-list");
    ITEMS.forEach(function (it) {
      var b = text("button", "sc-q", tr("q." + it.id));
      b.type = "button";
      b.addEventListener("click", function () { showAnswer(it); });
      list.appendChild(b);
    });
    els.body.appendChild(list);
    els.body.appendChild(el("p", "sc-more", ui("more")));
    els.body.scrollTop = 0;
  }

  function showAnswer(it) {
    clearTimeout(timer);
    current = it.id;
    els.body.innerHTML = "";

    els.body.appendChild(text("div", "sc-msg user", tr("q." + it.id)));

    var bot = el("div", "sc-msg bot");
    els.body.appendChild(bot);

    function fill() {
      bot.innerHTML = tr("a." + it.id);
      if (it.link) {
        var a = text("a", "sc-link", ui(it.linkKey));
        a.href = it.link;
        bot.appendChild(a);
      }
      var back = text("button", "sc-back", ui("back"));
      back.type = "button";
      back.addEventListener("click", showList);
      els.body.appendChild(back);
      els.body.appendChild(el("p", "sc-more", ui("more")));
      back.focus({ preventScroll: true });
      els.body.scrollTop = 0;
    }

    if (reduce) { fill(); return; }
    bot.classList.add("typing");
    bot.innerHTML = "<i></i><i></i><i></i>";
    timer = setTimeout(function () { bot.classList.remove("typing"); fill(); }, 450);
  }

  function render() {
    els.panel.setAttribute("aria-label", ui("title"));
    els.title.textContent = ui("title");
    els.sub.textContent = ui("sub");
    els.closeBtn.setAttribute("aria-label", ui("close"));
    els.toggle.setAttribute("aria-label", els.panel.hidden ? ui("open") : ui("close"));
    if (els.panel.hidden) return;
    var it = null;
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === current) it = ITEMS[i];
    if (it) {
      // тот же вопрос на новом языке — без «печатает…»
      var keep = reduce; reduce = true; showAnswer(it); reduce = keep;
    } else showList();
  }

  function init() {
    build();
    render();
    // следим за переключателем языка сайта (меняет <html lang>)
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
