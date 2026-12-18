import { translate as tr, langs, codes } from "./idiomas.js";
import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Sunrise,
  House,
  Search,
  CalendarDays,
  MapPin,
  Bookmark,
  BookOpen,
  Settings,
  User,
  Moon,
  Sun,
  Sparkles,
  Bed,
  Music,
  Volume2,
  ArrowRight,
  Send,
  Heart,
  SlidersHorizontal,
  Map as MapIcon,
  ArrowLeft,
} from "lucide-react";
const base = [
  [
    "Música en la plaza",
    "09:00",
    "Plaza de Armas",
    0,
    "Eventos",
    "Encuentro de zampoñas y sikuris al aire libre.",
  ],
  [
    "Feria de sabores",
    "13:00",
    "Parque Pino",
    25,
    "Gastronomía",
    "Conoce la cocina del altiplano con una degustación de trucha.",
  ],
  [
    "Plaza de Armas",
    "15:00",
    "Catedral de Puno",
    0,
    "Cultura",
    "Descubre el centro histórico y la fachada tallada de la catedral.",
  ],
  [
    "Paseo en bote",
    "11:00",
    "Puerto de Puno",
    35,
    "Eventos",
    "Recorrido por la bahía del lago Titicaca.",
  ],
  [
    "Casa del Lago",
    "18:00",
    "Centro de Puno",
    120,
    "Hospedaje",
    "Habitación doble con desayuno. Tarifa por noche de ejemplo.",
  ],
  [
    "La Candelaria",
    "16:00",
    "Parque Pino",
    0,
    "Cultura",
    "Explora las danzas, bordados y bandas que acompañan la festividad.",
  ],
].map(([title, time, place, cost, type, desc], id) => ({
  title,
  time,
  place,
  cost,
  type,
  desc,
  id,
  pic: id === 5 ? 6 : id,
}));
const nav = {
  Inicio: House,
  Explorar: Search,
  Calendario: CalendarDays,
  Mapa: MapIcon,
  "Mi plan": Bookmark,
  Favoritos: Heart,
  Pasaporte: BookOpen,
  "Modo simple": SlidersHorizontal,
  Ajustes: Settings,
  Perfil: User,
};
const cats = {
  Eventos: CalendarDays,
  Mapa: MapPin,
  Hospedaje: Bed,
  Cultura: Music,
};
function Pic({ n }) {
  return <div className={"pic p" + n} />;
}
function useStore(k, d) {
  let [v, set] = state(
    () => JSON.parse(localStorage.getItem(k) ?? "null") ?? d,
  );
  return [
    v,
    (v) => {
      localStorage.setItem(k, JSON.stringify(v));
      set(v);
    },
  ];
}
function h(type, props, ...children) {
  const translate = (x) => (typeof x === "string" ? tr(x) : x);
  if (props) {
    for (const a of ["placeholder", "aria-label", "title"])
      if (props[a]) props[a] = translate(props[a]);
  }
  return React.createElement(type, props, ...children.map(translate));
}
function App() {
  let [p, page] = state("Inicio"),
    [q, query] = state(""),
    [item, detail] = state(null),
    [theme, mode] = useStore("tema", "Claro"),
    [size, font] = useStore("size", 16),
    [user, login] = state(null),
    [data, save] = useStore("datos", {}),
    [extra, list] = state([]),
    [msg, notice] = state(""),
    [answer, say] = state(""),
    [reg, register] = state(false);
  let key = user?.email || "visitante",
    d = data[key] || {},
    all = [
      ...base,
      ...extra
        .filter((x) => x.active)
        .map((x) => ({
          ...x,
          type: "Hospedaje",
          time: "Consultar",
          cost: 0,
          pic: 4,
          desc: "Consulta la disponibilidad y la tarifa directamente.",
        })),
    ],
    plan = all
      .filter((x) => d.plan?.includes(x.id))
      .sort((a, b) => a.time.localeCompare(b.time));
  function toggle(k, x) {
    let ids = d[k] || [];
    save({
      ...data,
      [key]: {
        ...d,
        [k]: ids.includes(x.id)
          ? ids.filter((i) => i !== x.id)
          : [...ids, x.id],
      },
    });
  }
  function go(t) {
    page(t);
    detail(null);
    query("");
    notice("");
    window.scrollTo(0, 0);
  }
  async function api(route, body = {}) {
    if (location.port !== "4174") {
      if (route !== "list")
        notice("Para usar cuentas abre el servidor local. Consulta la guía.");
      return false;
    }
    try {
      let r = await fetch("/" + route, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: user?.token, remember, ...body }),
      });
      let a = await r.json();
      if (a.error) {
        if (route === "resume") clear();
        notice(a.error);
      } else if (a.step) {
        move(a.step);
        notice(
          a.demo
            ? "Prueba local: consulta el código en la ventana de INICIAR.cmd. Solo para cuentas registradas aquí, excepto @demo.pe y Google."
            : a.step === "reset"
              ? "Si tu cuenta admite recuperación, revisa tu correo."
              : "Contraseña actualizada.",
        );
      } else if (route === "google") {
        confirm(a);
        move("connected");
      } else if (route === "logout") return true;
      else if (route === "resume") {
        login(a);
        move("");
        go(
          a.role === "usuario" ? (simple ? "Modo simple" : "Inicio") : "Panel",
        );
      } else if (Array.isArray(a)) list(a);
      else {
        enter(a);
      }
      return !a.error;
    } catch {
      if (route !== "list")
        notice("El acceso requiere el servidor local. Consulta la guía.");
      return false;
    }
  }
  useEffect(() => {
    api("list");
  }, [user, p]);
  let dark =
    theme === "Oscuro" ||
    (theme === "Automático" &&
      matchMedia("(prefers-color-scheme:dark)").matches);
  function speak(txt) {
    if (!window.speechSynthesis)
      return notice("Voz no disponible en este dispositivo.");
    speechSynthesis.cancel();
    let s = new SpeechSynthesisUtterance(txt);
    s.lang = codes[langs.indexOf(lang)] || "es";
    speechSynthesis.speak(s);
  }
  function menu(t) {
    let I = nav[t];
    return (
      <button key={t} className={p === t ? "active" : ""} onClick={() => go(t)}>
        <I />
        {t}
      </button>
    );
  }
  function row(x) {
    return (
      <article key={x.id}>
        <button
          onClick={() => {
            detail(x);
            window.scrollTo(0, 0);
          }}
        >
          <Pic n={x.pic} />
          <span>
            <small>{x.time}</small>
            <br />
            {x.title}
          </span>
        </button>
        <button
          aria-label={"Guardar " + x.title}
          aria-pressed={!!d.plan?.includes(x.id)}
          onClick={() => toggle("plan", x)}
        >
          <Bookmark fill={d.plan?.includes(x.id) ? "currentColor" : "none"} />
        </button>
      </article>
    );
  }
  const logo = (
    <button className="logo" onClick={() => go("Inicio")}>
      <Sunrise /> PunoFest
    </button>
  );
  const ask = (
    <section className="ask">
      <h2>
        <Sparkles /> Pregunta a Killa
      </h2>
      <Pic n={5} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          let v = e.target.elements.question.value.toLowerCase();
          let matches = all.filter((x) =>
            v
              .split(/\W+/)
              .some(
                (w) =>
                  w.length > 3 &&
                  (x.title + x.type + x.place + tr(x.title) + tr(x.type))
                    .toLowerCase()
                    .includes(w),
              ),
          );
          say(
            /plan/.test(v)
              ? plan.map((x) => x.title).join(", ") ||
                  "Aún no guardaste actividades."
              : (/hoy|agenda|today|heute|oggi|hoje|今日|今天/.test(v)
                  ? all
                  : matches
                )
                  .map((x) => tr(x.title) + " · " + x.time + " · " + x.place)
                  .join(" / ") ||
                  "Prueba con “agenda”, “hospedaje” o “mi plan”.",
          );
        }}
      >
        <input required name="question" placeholder="Escribe tu pregunta" />
        <button aria-label="Enviar">
          <Send />
        </button>
      </form>
      <div aria-live="polite">{answer}</div>
    </section>
  );
  const tools = (
    <div className="flex">
      <button
        aria-label="Cambiar tema"
        onClick={() => mode(dark ? "Claro" : "Oscuro")}
      >
        {dark ? <Sun /> : <Moon />}
      </button>
      <button aria-label="Abrir perfil" onClick={() => go("Perfil")}>
        <User />
      </button>
    </div>
  );
  let filtered = all.filter(
    (x) =>
      (!["Eventos", "Cultura", "Gastronomía", "Hospedaje"].includes(p) ||
        x.type === p) &&
      (p !== "Favoritos" || d.fav?.includes(x.id)) &&
      (p !== "Pasaporte" || d.seen?.includes(x.id)) &&
      [x.title, x.type, x.place, tr(x.title), tr(x.type)]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const sizing = (
    <div className="flex">
      <button onClick={() => font(Math.max(15, size - 1))}>A−</button>
      {size}
      <button onClick={() => font(Math.min(22, size + 1))}>A+</button>
    </div>
  );
  const search = (
    <form className="search" onSubmit={(e) => e.preventDefault()}>
      <Search />
      <input
        type="search"
        placeholder="Buscar en Puno"
        value={q}
        onChange={(e) => {
          page("Explorar");
          detail(null);
          query(e.target.value);
        }}
      />
    </form>
  );
  const [step, set] = state(localStorage.done ? "login" : "lang"),
    [lang, language] = useStore("language", "Español"),
    [simple, easy] = useStore("simple", false),
    [show, reveal] = state(false),
    [remember, keep] = state(false),
    [gid, config] = state(""),
    [mail, address] = state(""),
    [connected, confirm] = state(null);
  useEffect(() => {
    document.documentElement.lang = codes[langs.indexOf(lang)] || "es";
  }, [lang]);
  const local = location.port === "4174";
  function move(s) {
    set(s);
    notice("");
    reveal(false);
    window.scrollTo(0, 0);
  }
  function enter(a) {
    localStorage.done = 1;
    if (a) {
      login(a);
      if (remember) localStorage.token = a.token;
      else sessionStorage.token = a.token;
    }
    move("");
    go(a && a.role !== "usuario" ? "Panel" : simple ? "Modo simple" : "Inicio");
  }
  function clear() {
    delete localStorage.token;
    delete sessionStorage.token;
  }
  useEffect(() => {
    if (!local) return;
    fetch("/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    })
      .then((r) => r.json())
      .then((a) => config(a.gid))
      .catch(() => {});
    let token = localStorage.token || sessionStorage.token;
    if (token) api("resume", { token });
  }, []);
  const target = React.useRef(null),
    latest = React.useRef();
  latest.current = (credential) => api("google", { credential });
  useEffect(() => {
    if (!gid || !target.current) return;
    let alive = true;
    function init() {
      if (!alive || !target.current) return;
      const g = window.google.accounts.id;
      g.initialize({
        client_id: gid,
        callback: (r) => latest.current(r.credential),
        auto_select: false,
      });
      g.renderButton(target.current, {
        type: "standard",
        text: "continue_with",
        locale: codes[langs.indexOf(lang)] || "es",
        size: "large",
        width: Math.min(340, target.current.clientWidth),
      });
    }
    if (window.google?.accounts) init();
    else {
      let tag = document.createElement("script");
      tag.src = "https://accounts.google.com/gsi/client";
      tag.onload = init;
      tag.onerror = () =>
        notice("No se pudo cargar Google. Revisa la conexión.");
      document.head.append(tag);
    }
    return () => {
      alive = false;
    };
  }, [gid, step, lang]);
  const pref = (
    <>
      <p>Tamaño de letra</p>
      {sizing}
      <div className="flex">
        {["Claro", "Oscuro"].map((t) => (
          <button
            key={t}
            className={theme === t ? "active" : ""}
            onClick={() => mode(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <label>
        <input
          type="checkbox"
          checked={simple}
          onChange={(e) => easy(e.target.checked)}
        />{" "}
        Iniciar en modo simple
      </label>
    </>
  );
  const titles = {
    lang: "Elige tu idioma",
    intro: "Descubre Puno",
    prefs: "Hazla cómoda para ti",
    login: "Te damos la bienvenida",
    register: "Crea tu cuenta",
    forgot: "Recupera tu acceso",
    reset: "Cambia tu contraseña",
    connected: "Cuenta conectada",
  };
  const normal = ["login", "register"].includes(step);
  if (step)
    return (
      <div
        className={"app welcome " + (dark ? "dark" : "")}
        style={{ fontSize: size }}
      >
        <div className="gate">
          <div className="scene">
            <Pic n={6} />
            <div>
              <strong>Puno, Perú</strong>
              <br />
              Danzas, sabores y rutas del altiplano
            </div>
          </div>
          <section className="auth">
            <div className="brand">
              <Sunrise /> PunoFest{" "}
              <button
                aria-label="Cambiar tema"
                onClick={() => mode(dark ? "Claro" : "Oscuro")}
              >
                {dark ? <Sun /> : <Moon />}
              </button>
            </div>
            <h1>{titles[step]}</h1>
            {step === "lang" ? (
              <>
                <p>Idioma preferido</p>
                {[
                  "Español",
                  "English",
                  "Quechua",
                  "Aimara",
                  "Français",
                  "Deutsch",
                  "Português",
                  "Italiano",
                  "日本語",
                  "中文",
                ].map((t) => (
                  <button
                    className={"lang " + (lang === t ? "selected" : "")}
                    key={t}
                    onClick={() => language(t)}
                  >
                    {t}
                  </button>
                ))}
                <button className="active wide" onClick={() => move("intro")}>
                  Siguiente <ArrowRight />
                </button>
              </>
            ) : step === "intro" ? (
              <>
                <p>🎶 Encuentra danzas y eventos.</p>
                <p>📍 Consulta lugares y hospedajes.</p>
                <p>📅 Guarda tu itinerario en Mi plan.</p>
                <button className="active wide" onClick={() => move("prefs")}>
                  Siguiente
                </button>
              </>
            ) : step === "prefs" ? (
              <>
                {pref}
                <button
                  className="active wide"
                  onClick={() => {
                    localStorage.done = 1;
                    move("login");
                  }}
                >
                  Empezar
                </button>
              </>
            ) : step === "connected" ? (
              <>
                {connected.picture && (
                  <img
                    width="64"
                    referrerPolicy="no-referrer"
                    src={connected.picture}
                  />
                )}
                <p>
                  {connected.name} · {connected.email}
                </p>
                <button
                  className="active wide"
                  onClick={() => enter(connected)}
                >
                  Entrar a PunoFest
                </button>
                <button
                  onClick={() => {
                    api("logout", { token: connected.token });
                    confirm(null);
                    move("login");
                  }}
                >
                  Cambiar de cuenta
                </button>
              </>
            ) : (
              <>
                {normal && (
                  <>
                    {gid ? (
                      <div ref={target} />
                    ) : (
                      <button
                        className="google wide"
                        onClick={() =>
                          notice(
                            local
                              ? "Google requiere el ID de cliente. Cierra el servidor, ejecuta CONFIGURAR.cmd y vuelve a abrir INICIAR.cmd."
                              : "Para conectar Google abre la versión con servidor del ZIP y configura el ID de Google.",
                          )
                        }
                      >
                        <b>G</b> Continuar con Google
                      </button>
                    )}
                    <small>o con tu correo electrónico</small>
                  </>
                )}
                {!local && (
                  <p className="hint">
                    Vista sin servidor. Para usar cuentas, abre el ZIP y ejecuta
                    INICIAR.cmd.
                  </p>
                )}
                <form
                  key={step}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!local)
                      return notice(
                        "Abre el servidor del ZIP para utilizar cuentas.",
                      );
                    api(step, Object.fromEntries(new FormData(e.target)));
                  }}
                >
                  {step === "register" && (
                    <label>
                      Nombre completo
                      <input required name="name" autoComplete="name" />
                    </label>
                  )}
                  <label>
                    Correo electrónico
                    <input
                      type="email"
                      name="email"
                      value={mail}
                      onChange={(e) => address(e.target.value)}
                      required
                      autoComplete="email"
                      placeholder="nombre@correo.com"
                    />
                  </label>
                  {step === "reset" && (
                    <label>
                      Código recibido
                      <input name="code" required />
                    </label>
                  )}
                  {step !== "forgot" && (
                    <label>
                      {step === "reset" ? "Nueva contraseña" : "Contraseña"}
                      <div className="password">
                        <input
                          required
                          name="pw"
                          type={show ? "text" : "password"}
                          minLength={8}
                          placeholder="Mínimo 8 caracteres"
                          autoComplete={
                            step === "login"
                              ? "current-password"
                              : "new-password"
                          }
                        />
                        <button type="button" onClick={() => reveal(!show)}>
                          {show ? "Ocultar" : "Mostrar"}
                        </button>
                      </div>
                    </label>
                  )}
                  {normal && (
                    <label>
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => keep(e.target.checked)}
                      />{" "}
                      Mantener sesión iniciada
                    </label>
                  )}
                  {step === "login" && (
                    <button
                      type="button"
                      className="link"
                      onClick={() => move("forgot")}
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  )}
                  <button className="wide active" disabled={!local}>
                    {
                      {
                        login: "Iniciar sesión",
                        register: "Crear cuenta",
                        forgot: "Enviar código",
                        reset: "Guardar contraseña",
                      }[step]
                    }
                  </button>
                </form>
                {step === "login" ? (
                  <>
                    <button className="wide google" onClick={() => enter(null)}>
                      Continuar sin cuenta
                    </button>
                    <button
                      className="wide link"
                      onClick={() => move("register")}
                    >
                      Crear cuenta
                    </button>
                  </>
                ) : (
                  <button onClick={() => move("login")}>
                    Volver al inicio de sesión
                  </button>
                )}
              </>
            )}
            {["lang", "intro", "prefs"].includes(step) && (
              <button
                className="wide link"
                onClick={() => {
                  localStorage.done = 1;
                  move("login");
                }}
              >
                Ir al inicio de sesión
              </button>
            )}
            {["intro", "prefs", "login"].includes(step) && (
              <button
                className="link"
                onClick={() => move(step === "prefs" ? "intro" : "lang")}
              >
                {step === "login" ? "Idioma y accesibilidad" : "Atrás"}
              </button>
            )}
            {msg && (
              <p className="hint" role="alert">
                {msg}
              </p>
            )}
          </section>
        </div>
      </div>
    );
  return (
    <div className={dark ? "app dark" : "app"} style={{ fontSize: size }}>
      <nav>
        {logo}
        {Object.keys(nav).map(menu)}
        <Pic n={5} />
      </nav>
      <main>
        <header>
          {logo}
          {search}
          {tools}
        </header>
        <div className="grid">
          <div className="content">
            {(item || p !== "Inicio") && (
              <button onClick={() => (item ? detail(null) : go("Inicio"))}>
                <ArrowLeft /> {item ? p : "Inicio"}
              </button>
            )}
            {msg && <p role="alert">{msg}</p>}
            {item ? (
              <section>
                <Pic n={item.pic} />
                <h1>{item.title}</h1>
                <p>{item.desc}</p>
                <p>
                  {item.place} · {item.time}{" "}
                  {item.phone ? "" : "· S/ " + item.cost}
                </p>
                {item.phone && (
                  <a href={"https://wa.me/51" + item.phone}>
                    Contactar por WhatsApp
                  </a>
                )}
                <button className="active" onClick={() => toggle("plan", item)}>
                  {d.plan?.includes(item.id)
                    ? "Quitar de mi plan"
                    : "Guardar en mi plan"}
                </button>
                {[
                  ["fav", "Favorito"],
                  ["seen", "Visitado"],
                ].map(([k, t]) => (
                  <button key={k} onClick={() => toggle(k, item)}>
                    {d[k]?.includes(item.id) ? "✓ " : ""}
                    {t}
                  </button>
                ))}
                <button
                  onClick={() => speak(tr(item.title) + ". " + tr(item.desc))}
                >
                  <Volume2 /> Escuchar
                </button>
              </section>
            ) : p === "Inicio" ? (
              <>
                <div className="hero">
                  <Pic n={6} />
                  <h1>La Candelaria</h1>
                  <button onClick={() => go("Calendario")}>
                    Ver agenda <ArrowRight />
                  </button>
                </div>
                <div className="cats">
                  {Object.entries(cats).map(([t, I]) => (
                    <button key={t} onClick={() => go(t)}>
                      <I />
                      {t}
                    </button>
                  ))}
                </div>
                <h2>
                  Hoy en Puno{" "}
                  <button onClick={() => go("Explorar")}>Ver todo</button>
                </h2>
                <div className="cards">
                  {base.slice(0, 3).map((x) => (
                    <button key={x.id} onClick={() => detail(x)}>
                      <Pic n={x.pic} />
                      <span>{x.title} ›</span>
                    </button>
                  ))}
                </div>
                <div className="mobile">{ask}</div>
              </>
            ) : (
              <>
                <h1>{p}</h1>
                {p === "Mi plan" ? (
                  <section>
                    {plan.map(row)}
                    <h2>
                      Presupuesto estimado · S/{" "}
                      {plan.reduce((s, x) => s + x.cost, 0)}
                    </h2>
                    <p>Incluye solo actividades con precio conocido.</p>
                    <button className="active" onClick={() => go("Explorar")}>
                      Añadir actividad
                    </button>
                  </section>
                ) : p === "Mapa" ? (
                  <section>
                    <p>Abre cada ubicación en el mapa externo con conexión.</p>
                    {[...new Set(all.map((x) => x.place))].map((t) => (
                      <a
                        key={t}
                        href={
                          "https://www.google.com/maps/search/?api=1&query=" +
                          encodeURIComponent(t + ", Puno, Perú")
                        }
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t} ↗
                      </a>
                    ))}
                  </section>
                ) : p === "Ajustes" ? (
                  <section>
                    <label>
                      Idioma preferido
                      <select
                        value={lang}
                        onChange={(e) => language(e.target.value)}
                      >
                        {langs.map((l) => (
                          <option key={l}>{l}</option>
                        ))}
                      </select>
                    </label>
                    {["Claro", "Oscuro", "Automático"].map((t) => (
                      <button
                        key={t}
                        className={theme === t ? "active" : ""}
                        onClick={() => mode(t)}
                      >
                        {t}
                      </button>
                    ))}
                    <p>Tamaño de texto</p>
                    {sizing}
                    <button onClick={() => easy(!simple)}>
                      Modo simple al iniciar · {simple ? "Sí" : "No"}
                    </button>
                    {menu("Modo simple")}
                  </section>
                ) : p === "Modo simple" ? (
                  <section className="simple">
                    {sizing}
                    {["Eventos", "Mapa", "Mi plan", "Hospedaje", "Ayuda"].map(
                      (t) => (
                        <button key={t} onClick={() => go(t)}>
                          {t} →
                        </button>
                      ),
                    )}
                    <button
                      className="active"
                      onClick={() =>
                        speak(
                          ["Eventos", "Mapa", "Mi plan", "Hospedaje", "Ayuda"]
                            .map(tr)
                            .join(", "),
                        )
                      }
                    >
                      Escuchar opciones
                    </button>
                    <Pic n={5} />
                  </section>
                ) : p === "Ayuda" ? (
                  <section>
                    En Eventos, toca una actividad y luego Guardar en mi plan.
                    En Ajustes puedes ampliar el texto.{menu("Ajustes")}
                  </section>
                ) : p === "Perfil" ? (
                  <section>
                    {user ? (
                      <>
                        {user.picture && <img width="56" src={user.picture} />}
                        <h2>{user.name}</h2>
                        <p>{user.email}</p>
                        {user.role !== "usuario" && (
                          <button
                            className="active"
                            onClick={() => go("Panel")}
                          >
                            Abrir panel
                          </button>
                        )}
                        <button
                          onClick={() => {
                            api("logout");
                            clear();
                            login(null);
                            address("");
                            move("login");
                            list([]);
                            go("Inicio");
                          }}
                        >
                          Cerrar sesión
                        </button>
                      </>
                    ) : (
                      <button className="active" onClick={() => move("login")}>
                        Iniciar sesión
                      </button>
                    )}
                    {[
                      "Ajustes",
                      "Modo simple",
                      "Calendario",
                      "Favoritos",
                      "Pasaporte",
                    ].map(menu)}
                  </section>
                ) : p === "Panel" ? (
                  <section>
                    <h2>{user.role} · Hospedajes</h2>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        let f = e.target;
                        if (
                          await api("save", Object.fromEntries(new FormData(f)))
                        ) {
                          f.reset();
                          notice("Registro guardado");
                        }
                      }}
                    >
                      <input
                        required
                        name="title"
                        placeholder="Establecimiento"
                      />
                      <input required name="place" placeholder="Dirección" />
                      <input
                        required
                        name="phone"
                        pattern="[0-9]{9}"
                        placeholder="WhatsApp · 9 dígitos"
                      />
                      <button className="active">Registrar</button>
                    </form>
                    {extra.map((x) => (
                      <article key={x.id}>
                        {x.title} · {x.active ? "Publicado" : "Pendiente"}
                        {user.role === "admin" && (
                          <button onClick={() => api("toggle", { id: x.id })}>
                            {x.active ? "Ocultar" : "Aprobar"}
                          </button>
                        )}
                      </article>
                    ))}
                  </section>
                ) : (
                  <>
                    {p === "Explorar" && <div className="mobile">{search}</div>}
                    {p === "Calendario" && <p>Agenda del día · Ejemplo</p>}
                    {p === "Pasaporte" && (
                      <p>
                        Marca lugares como visitados para coleccionar tus
                        recuerdos.
                      </p>
                    )}
                    {filtered.length ? (
                      filtered
                        .sort((a, b) => a.time.localeCompare(b.time))
                        .map(row)
                    ) : (
                      <p>
                        Sin elementos.{" "}
                        <button onClick={() => go("Explorar")}>
                          Explorar todo
                        </button>
                      </p>
                    )}
                  </>
                )}
              </>
            )}
            <footer>
              PunoFest · Puno, Perú · Agenda y tarifas de demostración
            </footer>
          </div>
          <aside>
            <section>
              <h2>
                <Bookmark /> Mi plan
              </h2>
              {plan.length ? (
                plan.slice(0, 3).map(row)
              ) : (
                <p>Guarda tus actividades favoritas para organizar el día.</p>
              )}
              <button className="active" onClick={() => go("Mi plan")}>
                Ver itinerario <ArrowRight />
              </button>
            </section>
            {ask}
          </aside>
        </div>
      </main>
      <div className="bottom">
        {["Inicio", "Explorar", "Mapa", "Mi plan", "Perfil"].map(menu)}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
