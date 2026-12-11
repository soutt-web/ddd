/* SPACE/CAMP — скрипт (v2): языки RU/EN/KK, анимации, галерея, форма */
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LANGS = ["ru", "en", "kk"];
  var I18N = window.I18N || {};
  var lang = "ru";

  /* ---------- Язык ---------- */
  function detectLang() {
    try {
      var saved = localStorage.getItem("spacecamp-lang");
      if (LANGS.indexOf(saved) > -1) return saved;
    } catch (e) {}
    var n = (navigator.language || "ru").slice(0, 2).toLowerCase();
    return LANGS.indexOf(n) > -1 ? n : "ru";
  }
  function t(key) {
    var d = I18N[lang] || {};
    return d[key] !== undefined ? d[key] : (I18N.ru || {})[key];
  }
  function applyI18n(root) {
    root = root || document;
    root.querySelectorAll("[data-i18n]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n"));
      if (v !== undefined) el.innerHTML = v;
    });
    root.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n-ph")); if (v !== undefined) el.placeholder = v;
    });
    root.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n-aria")); if (v !== undefined) el.setAttribute("aria-label", v);
    });
    root.querySelectorAll("[data-i18n-alt]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n-alt")); if (v !== undefined) el.alt = v;
    });
  }
  function setLang(l, persist) {
    lang = l;
    document.documentElement.lang = l;
    if (persist !== false) { try { localStorage.setItem("spacecamp-lang", l); } catch (e) {} }
    applyI18n();
    var page = document.body.dataset.page;
    if (page) {
      var tt = t(page + ".title"); if (tt) document.title = tt;
      var dd = t(page + ".desc"), m = document.querySelector('meta[name="description"]');
      if (dd && m) m.setAttribute("content", dd);
    }
    document.querySelectorAll(".lang button").forEach(function (b) {
      b.classList.toggle("active", b.dataset.lang === l);
      b.setAttribute("aria-pressed", String(b.dataset.lang === l));
    });
    var mb = document.querySelector(".menu-toggle");
    if (mb) mb.setAttribute("aria-label", t("menu.open"));
    if (typeof renderDay === "function") renderDay(currentDay, false);
    if (typeof updateLightboxCaption === "function") updateLightboxCaption();
    updateCountdown();
  }

  /* ---------- Старт ---------- */
  var currentDay = 1, renderDay, updateLightboxCaption, updateCountdown = function () {};

  document.addEventListener("DOMContentLoaded", function () {
    /* мобильное меню */
    var menuButton = document.querySelector(".menu-toggle"), nav = document.querySelector(".nav");
    if (menuButton && nav) {
      function setMenu(open) {
        nav.classList.toggle("open", open);
        menuButton.setAttribute("aria-expanded", String(open));
        menuButton.textContent = open ? "×" : "☰";
      }
      menuButton.addEventListener("click", function () {
        setMenu(!nav.classList.contains("open"));
      });
      nav.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () { setMenu(false); });
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && nav.classList.contains("open")) {
          setMenu(false);
          menuButton.focus();
        }
      });
      document.addEventListener("click", function (event) {
        if (nav.classList.contains("open") && !nav.contains(event.target) && !menuButton.contains(event.target)) {
          setMenu(false);
        }
      });
      window.addEventListener("resize", function () {
        if (window.innerWidth > 1120) setMenu(false);
      }, { passive: true });
    }

    /* переключатель языка */
    document.querySelectorAll(".lang button").forEach(function (b) {
      b.addEventListener("click", function () { setLang(b.dataset.lang); });
    });

    /* шапка при прокрутке + полоса прогресса */
    var header = document.querySelector(".site-header");
    var bar = document.querySelector(".progress i");
    function onScroll() {
      var y = window.scrollY || 0;
      if (header) header.classList.toggle("scrolled", y > 30);
      if (bar) {
        var h = document.documentElement.scrollHeight - innerHeight;
        bar.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    /* появление блоков */
    var targets = document.querySelectorAll(".section, .feature-image, .cta-band, .page-hero, .timeline, .stagger");
    targets.forEach(function (el) { if (!el.classList.contains("stagger") && !el.classList.contains("timeline")) el.classList.add("reveal"); });
    document.querySelectorAll(".stagger").forEach(function (g) {
      Array.prototype.forEach.call(g.children, function (c, i) { c.style.setProperty("--k", i); });
    });
    if ("IntersectionObserver" in window && !reduce) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
      targets.forEach(function (el) { io.observe(el); });
    } else {
      targets.forEach(function (el) { el.classList.add("visible"); });
    }

    /* счётчики */
    var counters = document.querySelectorAll("[data-count]");
    function runCounter(el) {
      var end = parseInt(el.dataset.count, 10), pad = parseInt(el.dataset.pad || "0", 10);
      var fmt = function (n) { var s = String(n); while (s.length < pad) s = "0" + s; return s; };
      if (reduce) { el.textContent = fmt(end); return; }
      var start = null, dur = 1400;
      function step(ts) {
        if (start === null) start = ts;
        var p = Math.min((ts - start) / dur, 1), eased = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(Math.round(end * eased));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    if ("IntersectionObserver" in window) {
      var co = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { runCounter(e.target); co.unobserve(e.target); } });
      }, { threshold: 0.6 });
      counters.forEach(function (c) { c.textContent = "0".repeat(parseInt(c.dataset.pad || "1", 10)); co.observe(c); });
    } else { counters.forEach(runCounter); }

    /* обратный отсчёт до старта */
    var cd = document.querySelector(".countdown");
    if (cd) {
      var target = new Date(cd.dataset.target).getTime();
      var nodes = { d: cd.querySelector("[data-cd=d]"), h: cd.querySelector("[data-cd=h]"), m: cd.querySelector("[data-cd=m]"), s: cd.querySelector("[data-cd=s]") };
      var two = function (n) { return n < 10 ? "0" + n : String(n); };
      updateCountdown = function () {
        var diff = Math.max(0, target - Date.now());
        var d = Math.floor(diff / 864e5), h = Math.floor(diff % 864e5 / 36e5), m = Math.floor(diff % 36e5 / 6e4), s = Math.floor(diff % 6e4 / 1e3);
        nodes.d.textContent = d; nodes.h.textContent = two(h); nodes.m.textContent = two(m); nodes.s.textContent = two(s);
        var lbl = document.querySelector(".cd-label");
        if (lbl) lbl.textContent = diff === 0 ? t("cd.started") : t("cd.label");
      };
      updateCountdown();
      setInterval(updateCountdown, 1000);
    }

    /* наклон карточек за курсором */
    if (!reduce && window.matchMedia("(hover:hover)").matches) {
      document.querySelectorAll(".info-card").forEach(function (card) {
        card.addEventListener("mousemove", function (e) {
          var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          card.style.setProperty("--mx", x * 100 + "%"); card.style.setProperty("--my", y * 100 + "%");
          card.style.transform = "perspective(700px) rotateX(" + ((0.5 - y) * 6) + "deg) rotateY(" + ((x - 0.5) * 8) + "deg) translateY(-6px)";
        });
        card.addEventListener("mouseleave", function () { card.style.transform = ""; });
      });
      /* лёгкий параллакс орбиты */
      var art = document.querySelector(".orbit-art");
      if (art) {
        document.addEventListener("mousemove", function (e) {
          var x = (e.clientX / innerWidth - 0.5) * 18, y = (e.clientY / innerHeight - 0.5) * 18;
          art.style.translate = x + "px " + y + "px";
        });
      }
    }

    /* ---------- Программа: дни ---------- */
    var tabs = document.querySelectorAll(".tab");
    var panel = document.querySelector(".day-panel");
    var TIMES = { std: ["09:30", "11:30", "14:00", "15:30"], last: ["09:30", "11:00", "12:30", "14:00"] };
    renderDay = function (n, animate) {
      if (!panel) return;
      currentDay = n;
      var map = { "day-label": "label", "day-title": "title", "day-description": "desc", "day-activity": "act" };
      Object.keys(map).forEach(function (id) {
        var el = document.getElementById(id); if (el) el.setAttribute("data-i18n", "day." + n + "." + map[id]);
      });
      var tm = document.getElementById("day-time"); if (tm) tm.setAttribute("data-i18n", n === 7 ? "day.time.last" : "day.time.std");
      var list = document.getElementById("day-schedule");
      if (list) {
        var times = TIMES[n === 7 ? "last" : "std"];
        list.innerHTML = times.map(function (tt, i) { return "<li><b>" + tt + "</b><span data-i18n=\"day." + n + ".i" + (i + 1) + "\"></span></li>"; }).join("");
      }
      panel.setAttribute("data-n", "0" + n);
      applyI18n(panel);
      if (animate && !reduce) {
        [panel.querySelector(".dp-text"), list].forEach(function (el) {
          if (!el) return; el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap");
        });
      }
    };
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        tabs.forEach(function (x) { x.classList.remove("active"); x.setAttribute("aria-selected", "false"); });
        tab.classList.add("active"); tab.setAttribute("aria-selected", "true");
        renderDay(parseInt(tab.dataset.day, 10), true);
      });
    });

    /* ---------- Галерея ---------- */
    var filters = document.querySelectorAll(".filter");
    var items = Array.prototype.slice.call(document.querySelectorAll(".gallery-item"));

    // Запасные иллюстрации: показываются, если фотография не загрузилась
    function makeArt(kind, seed) {
      var stars = "";
      for (var i = 0; i < 40; i++) {
        var x = (seed * 53 + i * 97) % 1000, y = (seed * 31 + i * 61) % 600, r = 0.8 + ((i * seed) % 4) * 0.5;
        stars += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" opacity="' + (0.35 + (i % 5) * 0.13) + '"/>';
      }
      var bodies = {
        space: '<circle cx="680" cy="300" r="150" fill="url(#p)"/><ellipse cx="680" cy="300" rx="260" ry="46" fill="none" stroke="#e8d3bd" stroke-width="5" opacity=".6" transform="rotate(-18 680 300)"/>',
        team: '<g stroke="#d68a55" stroke-width="3" opacity=".8"><line x1="250" y1="360" x2="450" y2="220"/><line x1="450" y1="220" x2="650" y2="330"/><line x1="650" y1="330" x2="800" y2="190"/><line x1="450" y1="220" x2="520" y2="420"/><line x1="650" y1="330" x2="520" y2="420"/></g><g fill="#f2f1ed"><circle cx="250" cy="360" r="20"/><circle cx="450" cy="220" r="26"/><circle cx="650" cy="330" r="22"/><circle cx="800" cy="190" r="18"/><circle cx="520" cy="420" r="20"/></g>',
        tech: '<g transform="translate(520 300) rotate(35)"><path d="M0-170c46 46 62 110 62 170l-31 46h-62l-31-46c0-60 16-124 62-170z" fill="#f2f1ed"/><circle cy="-70" r="24" fill="#d68a55"/><path d="M-62 10l-48 70 48 16zM62 10l48 70-48 16z" fill="#d68a55"/><path d="M-22 48h44l-22 84z" fill="#ffb36b"/></g>',
        sky: '<path d="M0 600V440l140-110 120 80 150-170 170 150 120-100 160 130 140-60v240z" fill="#0c1018"/><path d="M0 600V500l180-60 150 40 170-70 190 70 310-40v160z" fill="#07090e"/>'
      };
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1a1530"/><stop offset="1" stop-color="#0b0d12"/></linearGradient><radialGradient id="p" cx=".35" cy=".3"><stop offset="0" stop-color="#ffd2a6"/><stop offset=".5" stop-color="#c0703d"/><stop offset="1" stop-color="#3b1c10"/></radialGradient></defs><rect width="1000" height="600" fill="url(#g)"/>' + stars + (bodies[kind] || bodies.space) + "</svg>";
      return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    }
    items.forEach(function (item, idx) {
      item.style.animationDelay = (idx * 0.06) + "s";
      var img = item.querySelector("img"), cat = item.dataset.category;
      var fallback = makeArt(cat, idx + 3);
      item._fallback = fallback;
      img.addEventListener("error", function () { if (img.src !== fallback) { img.src = fallback; item.dataset.full = fallback; } });
    });

    filters.forEach(function (f) {
      f.addEventListener("click", function () {
        filters.forEach(function (x) { x.classList.remove("active"); });
        f.classList.add("active");
        var cat = f.dataset.filter, n = 0;
        items.forEach(function (item) {
          var hide = cat !== "all" && item.dataset.category !== cat;
          item.classList.toggle("hidden", hide);
          if (!hide) { item.style.animation = "none"; void item.offsetWidth; item.style.animation = ""; item.style.animationDelay = (n++ * 0.06) + "s"; }
        });
      });
    });

    var lightbox = document.querySelector(".lightbox");
    var lbImg = lightbox && lightbox.querySelector("img");
    var lbCap = lightbox && lightbox.querySelector(".lightbox-caption");
    var lbIndex = -1;
    function visibleItems() { return items.filter(function (i) { return !i.classList.contains("hidden"); }); }
    updateLightboxCaption = function () {
      if (!lbCap || lbIndex < 0) return;
      var item = items[lbIndex], em = item.querySelector("em");
      lbCap.textContent = em ? em.textContent : "";
    };
    function openAt(item) {
      lbIndex = items.indexOf(item);
      lbImg.src = item.dataset.full;
      lbImg.alt = item.querySelector("img").alt;
      lbImg.onerror = function () { lbImg.onerror = null; lbImg.src = item._fallback; };
      updateLightboxCaption();
      lightbox.classList.add("open"); lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }
    function closeLightbox() {
      if (!lightbox) return;
      lightbox.classList.remove("open"); lightbox.setAttribute("aria-hidden", "true");
      if (lbImg) lbImg.src = ""; document.body.style.overflow = ""; lbIndex = -1;
    }
    function step(dir) {
      var vis = visibleItems(); if (!vis.length || lbIndex < 0) return;
      var pos = vis.indexOf(items[lbIndex]);
      openAt(vis[(pos + dir + vis.length) % vis.length]);
    }
    if (lightbox) {
      items.forEach(function (item) { item.addEventListener("click", function () { openAt(item); }); });
      lightbox.querySelector(".lightbox-close").addEventListener("click", closeLightbox);
      lightbox.querySelector(".lb-prev").addEventListener("click", function (e) { e.stopPropagation(); step(-1); });
      lightbox.querySelector(".lb-next").addEventListener("click", function (e) { e.stopPropagation(); step(1); });
      lightbox.addEventListener("click", function (e) { if (e.target === lightbox) closeLightbox(); });
      document.addEventListener("keydown", function (e) {
        if (!lightbox.classList.contains("open")) return;
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === "ArrowRight") step(1);
      });
    }

    /* ---------- Форма регистрации: отправка на сервер, письмо участнику ---------- */
    var form = document.querySelector("#registration-form");
    if (form) {
      var sending = false;
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (sending || !form.reportValidity()) return;
        var msg = form.querySelector(".form-message");
        var btn = form.querySelector(".submit-button");
        var name = form.elements.name.value.trim();
        var payload = {
          name: name,
          age: form.elements.age.value,
          email: form.elements.email.value.trim(),
          track: form.elements.track.value,
          role: form.elements.role.options[form.elements.role.selectedIndex].text,
          website: form.elements.website ? form.elements.website.value : "",
          lang: lang
        };
        var base = (window.SPACECAMP_API || "").replace(/\/+$/, "");
        if (!base && location.protocol === "file:") { msg.textContent = t("f.nofile"); return; }
        sending = true; btn.disabled = true; msg.textContent = t("f.sending");
        fetch(base + "/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }).then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
          .then(function (res) {
            if (!res.ok) throw new Error(res.error || "send");
            msg.textContent = t("f.ok").replace("{name}", name);
            var launch = form.querySelector(".launch");
            if (launch) { launch.classList.remove("go"); void launch.offsetWidth; launch.classList.add("go"); }
            form.reset();
          })
          .catch(function (err) {
            var bad = err && (err.message === "email" || err.message === "age" || err.message === "name" || err.message === "fields");
            var limit = err && err.message === "limit";
            msg.textContent = limit ? t("f.limit") : (bad ? t("f.err") : t("f.net"));
          })
          .then(function () { sending = false; btn.disabled = false; });
      });
    }

    /* применяем язык в самом конце, когда всё готово */
    setLang(detectLang(), false);
    var firstTab = document.querySelector(".tab.active");
    if (firstTab) renderDay(parseInt(firstTab.dataset.day, 10), false);

    /* звёздное небо */
    initStars();
  });

  /* ---------- Звёздное небо на canvas ---------- */
  function initStars() {
    var c = document.getElementById("starfield");
    if (!c || !c.getContext) return;
    var ctx = c.getContext("2d"), w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), stars = [], shooting = null, running = true;
    function resize() {
      w = innerWidth; h = innerHeight;
      c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(160, (w * h) / 9000));
      stars = [];
      for (var i = 0; i < n; i++) stars.push({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.4 + 0.3, a: Math.random() * Math.PI * 2, s: Math.random() * 0.02 + 0.005, v: Math.random() * 0.05 + 0.01 });
    }
    function draw() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      stars.forEach(function (s) {
        s.a += s.s; s.y -= s.v; if (s.y < -2) { s.y = h + 2; s.x = Math.random() * w; }
        ctx.globalAlpha = 0.25 + 0.65 * Math.abs(Math.sin(s.a));
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
      });
      if (!shooting && Math.random() < 0.004) shooting = { x: Math.random() * w * 0.8 + w * 0.2, y: Math.random() * h * 0.4, l: 0, vx: -9, vy: 4.5 };
      if (shooting) {
        var s = shooting; s.x += s.vx; s.y += s.vy; s.l += 1;
        var g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 9, s.y - s.vy * 9);
        g.addColorStop(0, "rgba(255,220,180,.95)"); g.addColorStop(1, "rgba(255,220,180,0)");
        ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 9, s.y - s.vy * 9); ctx.stroke();
        if (s.l > 60 || s.x < -50 || s.y > h + 50) shooting = null;
      }
      requestAnimationFrame(draw);
    }
    resize();
    window.addEventListener("resize", resize);
    if (reduce) { draw(); running = false; return; }
    document.addEventListener("visibilitychange", function () { running = !document.hidden; if (running) draw(); });
    draw();
  }
})();
