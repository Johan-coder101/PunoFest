import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import fs from "node:fs";
import { OAuth2Client } from "google-auth-library";
import mail from "nodemailer";
if (fs.existsSync(".env")) process.loadEnvFile();
const env = process.env,
  gid = env.GOOGLE_CLIENT_ID,
  google = new OAuth2Client(gid),
  resets = new Map();
const db = new DatabaseSync("puno.sqlite"),
  sessions = new Map(),
  rand = () => randomBytes(24).toString("hex");
db.exec(
  "CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,salt TEXT,hash BLOB,role TEXT);CREATE TABLE IF NOT EXISTS items(id TEXT PRIMARY KEY,owner TEXT,data TEXT,active INTEGER)",
);
function add(email, pw, role = "usuario") {
  let salt = rand();
  db.prepare("INSERT OR IGNORE INTO users VALUES(?,?,?,?)").run(
    email,
    salt,
    scryptSync(pw, salt, 32),
    role,
  );
}
if (env.DEMO_PASSWORD?.length >= 8) for (let role of ["admin", "proveedor", "usuario"])
  add(role + "@demo.pe", env.DEMO_PASSWORD, role);
db.exec(
  "CREATE TABLE IF NOT EXISTS identities(subject TEXT PRIMARY KEY,account TEXT UNIQUE); CREATE TABLE IF NOT EXISTS names(email TEXT PRIMARY KEY,name TEXT)",
);
createServer(async (req, res) => {
  res.setHeader("Referrer-Policy", "no-referrer-when-downgrade");
  res.setHeader("Cache-Control", "no-store");
  if (req.url === "/" && req.method === "GET") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.end(fs.readFileSync("www/index.html"));
  }
  try {
    if (
      !["localhost:4174", "127.0.0.1:4174"].includes(req.headers.host) ||
      (req.headers.origin &&
        req.headers.origin !== "http://" + req.headers.host) ||
      req.headers["content-type"] !== "application/json" ||
      req.method !== "POST"
    )
      throw Error();
    let body = "";
    for await (let part of req) {
      body += part;
      if (body.length > 16000) throw Error();
    }
    let {
        email,
        pw,
        title,
        place,
        phone,
        id,
        token,
        credential,
        name,
        code,
        remember,
      } = JSON.parse(body),
      u = sessions.get(token);
    function reply(data) {
      res.end(JSON.stringify(data));
    }
    email = String(email || "")
      .trim()
      .toLowerCase();
    if (u && u.until < Date.now()) {
      sessions.delete(token);
      u = null;
    }
    function issue(account, profile = {}) {
      let row = db.prepare("SELECT role FROM users WHERE email=?").get(account);
      let session = {
        email: account,
        role: row.role,
        token: rand(),
        until: Date.now() + (remember ? 604800000 : 28800000),
        name: db.prepare("SELECT name FROM names WHERE email=?").get(account)
          ?.name,
        ...profile,
      };
      sessions.set(session.token, session);
      return reply(session);
    }
    if (req.url === "/config") return reply({ gid: gid || "" });
    if (req.url === "/resume")
      return reply(u || { error: "Vuelve a iniciar sesión." });
    if (req.url === "/google") {
      if (!gid) return reply({ error: "Google aún no está configurado." });
      let ticket = await google.verifyIdToken({
          idToken: credential,
          audience: gid,
        }),
        g = ticket.getPayload();
      if (!g.email_verified || !g.sub || !g.email) throw Error();
      let account = g.email.toLowerCase(),
        link = db
          .prepare("SELECT account FROM identities WHERE subject=?")
          .get(g.sub);
      if (link) account = link.account;
      else {
        if (db.prepare("SELECT email FROM users WHERE email=?").get(account))
          return reply({
            error: "Ya hay una cuenta con ese correo. Usa tu contraseña.",
          });
        add(account, rand());
        db.prepare("INSERT INTO identities VALUES(?,?)").run(g.sub, account);
      }
      return issue(account, { picture: g.picture, name: g.name, google: true });
    }
    if (req.url === "/forgot") {
      if (!/^[a-z0-9._+-]+@[a-z0-9.-]+[.][a-z]{2,}$/.test(email))
        return reply({ error: "Revisa tu correo." });
      let old = resets.get(email);
      if (old && old.until > Date.now() + 540000)
        return reply({ error: "Espera un minuto para solicitar otro código." });
      if (
        db.prepare("SELECT email FROM users WHERE email=?").get(email) &&
        !email.endsWith("@demo.pe") &&
        !db.prepare("SELECT subject FROM identities WHERE account=?").get(email)
      ) {
        let key = rand().slice(0, 12);
        resets.set(email, { key, until: Date.now() + 600000 });
        if (!env.SMTP_HOST) {
          console.log(
            "PRUEBA LOCAL - " + email + " - Codigo: " + key + " (10 min)",
          );
        } else
          try {
            await mail
              .createTransport({
                host: env.SMTP_HOST,
                port: 465,
                secure: true,
                auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
              })
              .sendMail({
                from: env.SMTP_USER,
                to: { address: email },
                subject: "PunoFest · Recuperar acceso",
                text: "Código válido por diez minutos: " + key,
              });
          } catch {
            resets.delete(email);
            return reply({
              error:
                "No se pudo enviar el correo. Revisa Gmail, la clave de aplicación y la conexión.",
            });
          }
      }
      return reply({ step: "reset", demo: !env.SMTP_HOST });
    }
    if (req.url === "/reset") {
      let r = resets.get(email);
      if (
        !r ||
        r.until < Date.now() ||
        String(code).trim() !== r.key ||
        typeof pw !== "string" ||
        pw.length < 8
      )
        return reply({
          error: "Código inválido o contraseña demasiado corta.",
        });
      resets.delete(email);
      let salt = rand();
      db.prepare("UPDATE users SET salt=?,hash=? WHERE email=?").run(
        salt,
        scryptSync(pw, salt, 32),
        email,
      );
      for (let [k, v] of sessions) if (v.email === email) sessions.delete(k);
      return reply({ step: "login" });
    }
    if (req.url === "/login" || req.url === "/register") {
      if (
        !/^\S+@\S+\.\S+$/.test(email) ||
        typeof pw !== "string" ||
        pw.length < 8
      )
        return reply({
          error: "Revisa el correo y la clave de al menos 8 caracteres.",
        });
      if (req.url === "/register") {
        if (db.prepare("SELECT email FROM users WHERE email=?").get(email))
          return reply({ error: "El correo ya existe." });
        add(email, pw);
        db.prepare("INSERT INTO names VALUES(?,?)").run(
          email,
          String(name || "")
            .trim()
            .slice(0, 80),
        );
      }
      let x = db.prepare("SELECT * FROM users WHERE email=?").get(email);
      if (!x || !timingSafeEqual(x.hash, scryptSync(pw, x.salt, 32)))
        throw Error();
      return issue(email);
    }
    if (req.url === "/logout") {
      sessions.delete(token);
      return reply([]);
    }
    if (req.url === "/save") {
      if (
        !["admin", "proveedor"].includes(u?.role) ||
        !title?.trim() ||
        !place?.trim() ||
        !/^\d{9}$/.test(phone)
      )
        throw Error();
      db.prepare("INSERT INTO items VALUES(?,?,?,?)").run(
        rand(),
        u.email,
        JSON.stringify({ title, place, phone }),
        Number(u.role === "admin"),
      );
    }
    if (req.url === "/toggle") {
      if (u?.role !== "admin") throw Error();
      db.prepare("UPDATE items SET active=1-active WHERE id=?").run(id);
    }
    reply(
      db
        .prepare("SELECT * FROM items WHERE active=1 OR owner=? OR ?=1")
        .all(u?.email || "", Number(u?.role === "admin"))
        .map((x) => ({ ...JSON.parse(x.data), id: x.id, active: x.active })),
    );
  } catch {
    res.writeHead(403);
    res.end(JSON.stringify({ error: "Comprueba los datos y permisos." }));
  }
}).listen(4174, "127.0.0.1", () =>
  console.log(
    "Abre http://localhost:4174 | Google: " +
      (gid ? "configurado" : "sin ID") +
      " | Recuperacion: " +
      (env.SMTP_HOST ? "SMTP" : "consola local"),
  ),
);
