/* SPACE/CAMP — отправка писем из браузера через EmailJS (сервер не нужен, работает на GitHub Pages) */
(function () {
  "use strict";
  var ENDPOINT = "https://api.emailjs.com/api/v1.0/email/send";

  var TEXTS = {
    ru: {
      subject: "SPACE/CAMP: заявка получена 🚀",
      greeting: function (n) { return "Привет, " + n + "!"; },
      body: "Мы получили твою заявку на космический лагерь SPACE/CAMP. Спасибо, что хочешь отправиться с нами в миссию!",
      details: "Твоя заявка",
      age: "Возраст", track: "Направление", role: "Роль в экипаже",
      next: "Что дальше: мы свяжемся с тобой по этой почте и расскажем, как познакомиться со своей командой.",
      when: "Алматы, Казахстан · 14–20 августа 2027",
      bye: "До встречи на орбите!"
    },
    en: {
      subject: "SPACE/CAMP: application received 🚀",
      greeting: function (n) { return "Hi, " + n + "!"; },
      body: "We have received your application to the SPACE/CAMP space camp. Thank you for wanting to join the mission!",
      details: "Your application",
      age: "Age", track: "Track", role: "Crew role",
      next: "What's next: we will contact you at this address and tell you how to meet your team.",
      when: "Almaty, Kazakhstan · 14–20 August 2027",
      bye: "See you in orbit!"
    },
    kk: {
      subject: "SPACE/CAMP: өтінім қабылданды 🚀",
      greeting: function (n) { return "Сәлем, " + n + "!"; },
      body: "SPACE/CAMP ғарыш лагеріне жіберген өтініміңді алдық. Миссияға қосылғың келгеніне рақмет!",
      details: "Сенің өтінімің",
      age: "Жасы", track: "Бағыт", role: "Экипаждағы рөл",
      next: "Келесі қадам: осы пошта арқылы хабарласып, командаңмен қалай танысуға болатынын айтамыз.",
      when: "Алматы, Қазақстан · 2027 жылғы 14–20 тамыз",
      bye: "Орбитада кездескенше!"
    }
  };

  function cfg() { return window.SPACECAMP_MAIL || {}; }
  function configured() { var c = cfg(); return !!(c.publicKey && c.serviceId && c.templateUser); }

  function post(templateId, params) {
    var c = cfg();
    return fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: c.serviceId,
        template_id: templateId,
        user_id: c.publicKey,
        template_params: params
      })
    }).then(function (r) {
      if (!r.ok) throw new Error("send");
    });
  }

  /* d: {name, age, email, track, role, lang}. Возвращает Promise; ошибка с message "nomail" | "send" */
  function send(d) {
    if (!configured()) return Promise.reject(new Error("nomail"));
    var T = TEXTS[d.lang] || TEXTS.ru;
    var c = cfg();
    var userParams = {
      to_email: d.email, to_name: d.name, reply_to: d.email,
      subject: T.subject, greeting: T.greeting(d.name), body: T.body,
      details_title: T.details,
      age_label: T.age, age: String(d.age),
      track_label: T.track, track: d.track,
      role_label: T.role, role: d.role,
      next: T.next, when: T.when, bye: T.bye
    };
    return post(c.templateUser, userParams).then(function () {
      // уведомление организатору: если не получилось, участнику об этом знать не нужно
      if (c.templateOrg) {
        return post(c.templateOrg, {
          name: d.name, age: String(d.age), email: d.email, track: d.track, role: d.role, lang: d.lang
        }).catch(function () {});
      }
    });
  }

  window.SpaceMail = { send: send, configured: configured };
})();
