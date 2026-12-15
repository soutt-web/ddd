// SPACE/CAMP — сервер: отдаёт сайт и отправляет письма при регистрации.
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const nodemailer = require("nodemailer");

// --- читаем .env (без лишних зависимостей) ---
try {
  fs.readFileSync(path.join(__dirname, ".env"), "utf8").split(/\r?\n/).forEach((line) => {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  });
} catch (e) { /* .env необязателен */ }

const PORT = parseInt(process.env.PORT || "3000", 10);
const os = require("os");
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || ""; // например https://user.github.io — если сайт лежит отдельно от сервера
const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_TO } = process.env;
const configured = Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS);

const transporter = configured
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: parseInt(SMTP_PORT || "465", 10),
      secure: parseInt(SMTP_PORT || "465", 10) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    })
  : null;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// --- тексты письма участнику ---
const TEXTS = {
  ru: {
    subject: "SPACE/CAMP: заявка получена 🚀",
    hi: (n) => `Привет, ${n}!`,
    body: "Мы получили твою заявку на космический лагерь SPACE/CAMP. Спасибо, что хочешь отправиться с нами в миссию!",
    detailsH: "Твоя заявка",
    labels: { age: "Возраст", track: "Направление", role: "Роль в экипаже" },
    next: "Что дальше: мы свяжемся с тобой по этой почте и расскажем, как познакомиться со своей командой.",
    when: "Алматы, Казахстан · 14–20 августа 2027",
    bye: "До встречи на орбите!",
  },
  en: {
    subject: "SPACE/CAMP: application received 🚀",
    hi: (n) => `Hi, ${n}!`,
    body: "We have received your application to the SPACE/CAMP space camp. Thank you for wanting to join the mission!",
    detailsH: "Your application",
    labels: { age: "Age", track: "Track", role: "Crew role" },
    next: "What's next: we will contact you at this address and tell you how to meet your team.",
    when: "Almaty, Kazakhstan · 14–20 August 2027",
    bye: "See you in orbit!",
  },
  kk: {
    subject: "SPACE/CAMP: өтінім қабылданды 🚀",
    hi: (n) => `Сәлем, ${n}!`,
    body: "SPACE/CAMP ғарыш лагеріне жіберген өтініміңді алдық. Миссияға қосылғың келгеніне рақмет!",
    detailsH: "Сенің өтінімің",
    labels: { age: "Жасы", track: "Бағыт", role: "Экипаждағы рөл" },
    next: "Келесі қадам: осы пошта арқылы хабарласып, командаңмен қалай танысуға болатынын айтамыз.",
    when: "Алматы, Қазақстан · 2027 жылғы 14–20 тамыз",
    bye: "Орбитада кездескенше!",
  },
};

function validate(d) {
  const out = {
    name: String(d.name || "").trim().slice(0, 100),
    age: parseInt(d.age, 10),
    email: String(d.email || "").trim().slice(0, 150),
    track: String(d.track || "").trim().slice(0, 80),
    role: String(d.role || "").trim().slice(0, 80),
    lang: ["ru", "en", "kk"].includes(d.lang) ? d.lang : "ru",
  };
  if (out.name.length < 2) return { error: "name" };
  if (!(out.age >= 12 && out.age <= 18)) return { error: "age" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.email)) return { error: "email" };
  if (!out.track || !out.role) return { error: "fields" };
  return { data: out };
}

async function sendMails(d) {
  const T = TEXTS[d.lang];
  const from = MAIL_FROM || SMTP_USER;
  const rows = [["age", d.age], ["track", d.track], ["role", d.role]]
    .map(([k, v]) => `<tr><td style="padding:6px 16px 6px 0;color:#9a9a9a">${esc(T.labels[k])}</td><td style="padding:6px 0"><b>${esc(v)}</b></td></tr>`)
    .join("");
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;background:#0b0c0f;color:#f2f1ed;padding:32px;border-radius:14px">
    <div style="font-weight:800;letter-spacing:.08em;font-size:18px">SPACE<span style="color:#d68a55">/</span>CAMP</div>
    <h2 style="margin:24px 0 8px">${esc(T.hi(d.name))}</h2>
    <p style="line-height:1.6">${esc(T.body)}</p>
    <p style="margin:24px 0 4px;color:#d68a55;font-weight:700">${esc(T.detailsH)}</p>
    <table style="border-collapse:collapse">${rows}</table>
    <p style="line-height:1.6;margin-top:24px">${esc(T.next)}</p>
    <p style="color:#9a9a9a;margin:24px 0 4px">${esc(T.when)}</p>
    <p style="margin:0">${esc(T.bye)}</p></div>`;
  const text = [T.hi(d.name), "", T.body, "", `${T.labels.age}: ${d.age}`, `${T.labels.track}: ${d.track}`, `${T.labels.role}: ${d.role}`, "", T.next, "", T.when, T.bye].join("\n");

  // письмо участнику
  await transporter.sendMail({ from, to: d.email, subject: T.subject, text, html });

  // уведомление организатору
  const to = MAIL_TO || SMTP_USER;
  await transporter.sendMail({
    from, to, replyTo: d.email,
    subject: `Новая заявка: ${d.name}`,
    text: `Имя: ${d.name}\nВозраст: ${d.age}\nEmail: ${d.email}\nНаправление: ${d.track}\nРоль: ${d.role}\nЯзык: ${d.lang}`,
  });
}

// --- статические файлы ---
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".json": "application/json" };
const PUBLIC_FILES = /^\/(?:[a-z]+\.html|assets\/[\w.-]+)$/;

function json(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(obj));
}

// простая защита от спама: не больше 5 заявок в час с одного IP
const hits = new Map();
function limited(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter((t) => now - t < 3600e3);
  list.push(now); hits.set(ip, list);
  return list.length > 5;
}

function clientIp(req) {
  const xf = req.headers["x-forwarded-for"];
  return (xf ? String(xf).split(",")[0].trim() : req.socket.remoteAddress) || "unknown";
}

http.createServer((req, res) => {
  if (ALLOWED_ORIGIN) {
    res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  if (req.method === "GET" && req.url === "/health") return json(res, 200, { ok: true, smtp: configured });
  if (req.method === "POST" && req.url === "/api/register") {
    if (limited(clientIp(req))) return json(res, 429, { ok: false, error: "limit" });
    let raw = "";
    req.on("data", (c) => { raw += c; if (raw.length > 10e3) req.destroy(); });
    req.on("end", async () => {
      let body;
      try { body = JSON.parse(raw); } catch (e) { return json(res, 400, { ok: false, error: "json" }); }
      if (body.website) return json(res, 200, { ok: true }); // ловушка для ботов
      const v = validate(body);
      if (v.error) return json(res, 400, { ok: false, error: v.error });
      if (!configured) {
        console.error("SMTP не настроен: заполните .env (см. .env.example)");
        return json(res, 500, { ok: false, error: "smtp" });
      }
      try {
        await sendMails(v.data);
        json(res, 200, { ok: true });
      } catch (e) {
        console.error("Ошибка отправки письма:", e.message);
        json(res, 500, { ok: false, error: "send" });
      }
    });
    return;
  }

  if (req.method !== "GET") { res.writeHead(405); return res.end(); }
  let p = req.url.split("?")[0];
  if (p === "/") p = "/index.html";
  if (!PUBLIC_FILES.test(p)) { res.writeHead(404); return res.end("Not found"); }
  fs.readFile(path.join(__dirname, p), (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(p)] || "application/octet-stream" });
    res.end(data);
  });
}).listen(PORT, "0.0.0.0", () => {
  console.log(`SPACE/CAMP на этом компьютере: http://localhost:${PORT}`);
  Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === "IPv4" && !i.internal).forEach((i) =>
    console.log(`С телефона или другого ПК в той же Wi-Fi сети:  http://${i.address}:${PORT}`));
  if (!configured) console.log("⚠ SMTP не настроен — письма не отправятся. Скопируйте .env.example в .env и заполните.");
});
