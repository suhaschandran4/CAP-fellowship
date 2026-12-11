/* CAP Fellowship Hub V5.3: interface. Built from the parts in /ui; edit those, not this file. */
(function () {
  "use strict";
  const W = globalThis.CAP,
    T = globalThis.CAP_TOOLS,
    PUBLISHED = globalThis.CAP_PROGRAMME;
  const MODE = globalThis.CAP_DEPLOYMENT || "pages";
  const LIVE = MODE === "institutional";
  const STORE = "cap-hub-5.3-preview";
  const app = document.getElementById("app");
  const dialog = document.getElementById("dialog");
  const dialogBody = document.getElementById("dialogBody");
  const toastEl = document.getElementById("toast");
  const printArea = document.getElementById("print-area");

  // ------------------------------------------------------------ state
  let state = null; // preview only: the whole fictional workspace in this browser
  let S = null; // the current view (what the signed-in role may see)
  let csrf = "";
  let actorId = "d";
  let route = { space: LIVE ? "hub" : "programme", page: LIVE ? "today" : "week", tab: "", fellow: "" };
  let filters = {};
  let formHandler = null;
  let previewNotice = "";
  let publishedBase = "";
  let publicState = null;

  // ------------------------------------------------------------ small helpers
  const h = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const dObj = (d) => new Date(d + "T00:00:00Z");
  const fmt = (d) => (d && W.isDay(d) ? DAYS[dObj(d).getUTCDay()] + " " + +d.slice(8) + " " + MON[+d.slice(5, 7) - 1] + " " + d.slice(0, 4) : "Not set");
  const fmtDate = (d) => (d && W.isDay(d) ? +d.slice(8) + " " + MON[+d.slice(5, 7) - 1] + " " + d.slice(0, 4) : "Not set");
  const fmtRange = (a, b) => (a && b && a.slice(0, 4) === b.slice(0, 4) ? fmtShort(a) + " to " + fmtDate(b) : fmtDate(a) + " to " + fmtDate(b));
  const fmtShort = (d) => (d && W.isDay(d) ? +d.slice(8) + " " + MON[+d.slice(5, 7) - 1] : "Not set");
  const fmtLong = (d) => (d && W.isDay(d) ? ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][dObj(d).getUTCDay()] + " " + +d.slice(8) + " " + W.MONTHS[+d.slice(5, 7) - 1] + " " + d.slice(0, 4) : "Not set");
  const dbox = (d) => `<div class="datebox"><small>${DAYS[dObj(d).getUTCDay()]}</small><b>${+d.slice(8)}</b><small>${MON[+d.slice(5, 7) - 1]}</small></div>`;
  const TONE = {
    Planned: "gray",
    Delivered: "good",
    Held: "good",
    Past: "gray",
    "Awaiting confirmation": "warn",
    Cancelled: "bad",
    "Holiday / replaced": "gold",
    "No teaching / shadowing": "gray",
    Completed: "good",
    Reviewed: "good",
    Verified: "good",
    Achieved: "good",
    Approved: "good",
    Published: "good",
    Acknowledged: "good",
    Attended: "good",
    Requested: "teal",
    Submitted: "teal",
    Scheduled: "teal",
    "Due now": "warn",
    Overdue: "bad",
    Upcoming: "gray",
    Draft: "gray",
    Logged: "gray",
    Suggested: "gold",
    "Revision requested": "warn",
    Returned: "warn",
    Declined: "bad",
    Withdrawn: "gray",
    "Not attended": "bad",
    "On leave": "gold",
    Excused: "gold",
    "Awaiting fellow acknowledgement": "warn",
    "Action open": "warn",
    "Awaiting follow-up": "teal",
    Open: "teal",
    Required: "teal",
    Suggested_: "gold",
    Optional: "gray",
  };
  const statusLabel = (s) => (s === "Delivered" ? "Held" : s);
  const tag = (t, tone) => `<span class="tag ${tone || TONE[t] || ""}">${h(statusLabel(t))}</span>`;
  const btn = (label, actName, data = {}, cls = "small") =>
    `<button type="button" class="btn ${cls}" data-act="${actName}"${Object.entries(data)
      .map(([k, v]) => ` data-${k}="${h(v)}"`)
      .join("")}>${label}</button>`;
  const link = (label, url, cls = "btn small") => (url ? `<a class="${cls}" href="${h(url)}" target="_blank" rel="noopener">${label}</a>` : "");
  const empty = (t) => `<div class="empty">${t}</div>`;
  const card = (title, body, extra = "", cls = "") =>
    `<section class="card ${cls}">${title || extra ? `<div class="card-head"><h2>${title}</h2><div class="btn-row">${extra}</div></div>` : ""}${body}</section>`;
  const metric = (num, label, sub = "") => `<div class="card metric"><div class="num">${h(num)}</div><div class="label">${label}</div>${sub ? `<small>${sub}</small>` : ""}</div>`;
  const table = (head, rows, emptyText = "Nothing yet.") =>
    rows.length
      ? `<div class="table-wrap"><table><thead><tr>${head.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${rows
          .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)
          .join("")}</tbody></table></div>`
      : empty(emptyText);
  const bar = (pct) => `<div class="bar"><i class="w${Math.round(Math.max(0, Math.min(100, pct || 0)))}"></i></div>`;
  const levels = (n, target) =>
    `<div class="levels" title="Level ${n || 0} of 5">${[1, 2, 3, 4, 5].map((i) => `<span class="${i <= n ? "on" : ""} ${i === target ? "target" : ""}"></span>`).join("")}</div>`;
  const pageHead = (eyebrow, title, sub = "", actions = "") =>
    `<div class="page-head"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1>${sub ? `<p class="muted">${sub}</p>` : ""}</div><div class="btn-row">${actions}</div></div>`;
  const tabs = (list, current) =>
    `<div class="tabs" role="tablist">${list.map(([id, label]) => `<button type="button" class="tab ${id === current ? "active" : ""}" data-act="tab" data-tab="${id}" role="tab" aria-selected="${id === current}">${label}</button>`).join("")}</div>`;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => toastEl.classList.remove("show"), 2800);
  }

  // ------------------------------------------------------------ who and what
  const P = () => S.programme;
  const me = () => S.actor;
  const role = () => (S && S.actor ? S.actor.role : "public");
  const is = (...r) => r.includes(role());
  const admin = () => is("director", "deputy");
  const teach = () => is("faculty", "assessor", "deputy", "director");
  const staff = () => is("faculty", "assessor", "coordinator", "deputy", "director");
  const user = (id) => (S.users || []).find((u) => u.id === id);
  const nameOf = (id) => user(id)?.name || (id ? "Former account" : "Not assigned");
  const today = () => S.today;
  const batch = (id) => W.batchById(S, id || (S.actor && S.actor.role === "fellow" ? S.actor.batchId : S.programme.currentBatch));
  const quarterNow = (b = batch()) => W.quarterOf(b, today());
  const fellows = () => (S.users || []).filter((u) => u.role === "fellow" && u.active && (!S.actor || u.batchId === batch().id || role() === "fellow"));
  const myMentees = () => fellows().filter((u) => u.mentorId === me().id);
  const canReviewFellow = (fid) => admin() || (is("faculty") && user(fid)?.mentorId === me().id);
  const teachers = () => (S.users || []).filter((u) => u.active && W.TEACH.includes(u.role));
  const sessionById = (id) => (S.sessions || []).find((x) => x.id === id);
  const moduleTitle = (id) => P().modules.find((m) => m.id === Number(id))?.title || "";
  const epaTitle = (id) => (id === null || id === undefined || id === "" ? "" : P().epas.find((e) => e.id === Number(id))?.title || "");

  // ------------------------------------------------------------ forms
  const opt = (o) => (Array.isArray(o) ? o : [o, o]);
  const attrs = (a = {}) =>
    Object.entries(a)
      .filter(([, v]) => v !== undefined && v !== false && v !== null)
      .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${h(v)}"`))
      .join("");
  const fText = (label, name, value = "", o = {}) =>
    `<label class="field ${o.full ? "full" : ""}"><span>${label}</span><input name="${name}" type="${o.type || "text"}" value="${h(value)}"${attrs({ maxlength: o.max, placeholder: o.placeholder, required: o.required, min: o.min, max: o.maxv, step: o.step })}>${o.help ? `<small>${o.help}</small>` : ""}</label>`;
  const fArea = (label, name, value = "", o = {}) =>
    `<label class="field ${o.half ? "" : "full"}"><span>${label}</span><textarea name="${name}"${attrs({ maxlength: o.max, rows: o.rows || 3, placeholder: o.placeholder })}>${h(value)}</textarea>${o.help ? `<small>${o.help}</small>` : ""}</label>`;
  const fSelect = (label, name, options, value = "", o = {}) =>
    `<label class="field ${o.full ? "full" : ""}"><span>${label}</span><select name="${name}">${options
      .map(opt)
      .map(([v, l]) => `<option value="${h(v)}"${String(v) === String(value) ? " selected" : ""}>${h(l)}</option>`)
      .join("")}</select>${o.help ? `<small>${o.help}</small>` : ""}</label>`;
  const fDate = (label, name, value = "", o = {}) => fText(label, name, value, { ...o, type: "date" });
  const fChecks = (label, name, options, values = [], o = {}) =>
    `<div class="field ${o.half ? "" : "full"}"><span>${label}</span><div class="checks">${options
      .map(opt)
      .map(([v, l]) => `<label><input type="checkbox" name="${name}" value="${h(v)}" data-multi="1"${(values || []).map(String).includes(String(v)) ? " checked" : ""}>${h(l)}</label>`)
      .join("")}</div>${o.help ? `<small>${o.help}</small>` : ""}</div>`;
  const fHidden = (name, value) => `<input type="hidden" name="${name}" value="${h(value)}">`;
  const fNote = (html, cls = "") => `<div class="field full"><div class="notice ${cls}">${html}</div></div>`;
  const fMore = (summary, fields) => `<details class="more"><summary class="btn small ghost">${summary}</summary><div class="form-grid mt10">${fields.join("")}</div></details>`;
  function collect(f) {
    const out = {};
    for (const el of f.elements) {
      if (!el.name) continue;
      if (el.type === "checkbox") {
        if (el.dataset.multi) {
          if (!out[el.name]) out[el.name] = [];
          if (el.checked) out[el.name].push(el.value);
        } else out[el.name] = el.checked;
      } else if (el.type === "radio") {
        if (el.checked) out[el.name] = el.value;
      } else if (el.type === "file") out[el.name] = el.files[0] || null;
      else out[el.name] = el.value;
    }
    return out;
  }
  function form({ title, intro = "", fields = [], submit = "Save", danger = false, onSubmit }) {
    dialogBody.innerHTML = `<form id="dlg-form" novalidate>
      <div class="dialog-head"><h2 id="dialog-title">${h(title)}</h2><button type="button" class="btn small ghost" data-close>Close</button></div>
      <div class="dialog-body">${intro ? `<p class="muted">${intro}</p>` : ""}<div class="form-grid">${fields.join("")}</div><div class="form-error" role="alert"></div></div>
      <div class="dialog-foot"><button type="button" class="btn" data-close>Cancel</button><button class="btn ${danger ? "danger" : "primary"}" type="submit">${h(submit)}</button></div></form>`;
    formHandler = onSubmit;
    dialog.showModal();
    const first = dialogBody.querySelector("input:not([type=hidden]),select,textarea");
    if (first && window.innerWidth > 860) first.focus();
  }
  function show(title, html, buttons = "") {
    formHandler = null;
    dialogBody.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${h(title)}</h2><button type="button" class="btn small ghost" data-close>Close</button></div><div class="dialog-body">${html}</div>${buttons ? `<div class="dialog-foot">${buttons}</div>` : ""}`;
    dialog.showModal();
  }
  function closeDialog() {
    if (dialog.open) dialog.close();
    formHandler = null;
  }
  dialog.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) closeDialog();
  });
  dialog.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!formHandler) return;
    const f = e.target,
      err = f.querySelector(".form-error"),
      sub = f.querySelector("[type=submit]");
    err.classList.remove("show");
    sub.disabled = true;
    try {
      const msg = await formHandler(collect(f), f);
      closeDialog();
      if (typeof msg === "function") msg();
      else if (msg !== false) toast(typeof msg === "string" ? msg : "Saved.");
    } catch (x) {
      err.textContent = x.message || "That did not work.";
      err.classList.add("show");
      if (x.status === 409 && LIVE) err.textContent += " Close this box and press Refresh to load the latest records; copy your text first.";
    } finally {
      sub.disabled = false;
    }
  });

  // ------------------------------------------------------------ changes
  async function act(op, p) {
    if (LIVE) {
      const r = await fetch("/api/action", {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": csrf },
        credentials: "same-origin",
        body: JSON.stringify({ op, p }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        const e = new Error(j.error || "The server could not save that.");
        e.status = r.status;
        throw e;
      }
      S = j.view;
    } else {
      const copy = W.clone(state);
      W.apply(copy, actorId, op, p, true);
      state = copy;
      persist();
      S = W.view(state, actorId, true);
    }
    render();
  }
  function persist() {
    try {
      localStorage.setItem(STORE, JSON.stringify({ v: 3, base: publishedBase, actorId, state }));
    } catch (e) {
      toast("This browser could not save the preview (storage full).");
    }
  }
  function hash(str) {
    let x = 5381;
    for (let i = 0; i < str.length; i++) x = ((x << 5) + x + str.charCodeAt(i)) | 0;
    return (x >>> 0).toString(36);
  }
  async function readFile(file) {
    if (!file) return null;
    const buf = new Uint8Array(await file.arrayBuffer());
    let bin = "";
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return { filename: file.name, data: btoa(bin) };
  }
  // ------------------------------------------------------------ navigation
  const NAV = {
    programme: [
      ["week", "This week", "◷"],
      ["calendar", "Calendar", "▦"],
      ["reading", "Reading", "▤"],
      ["plan", "Year plan", "◇"],
      ["curriculum", "Curriculum", "☰"],
      ["about", "About", "ⓘ"],
    ],
    fellow: [
      ["today", "Today", "⌂"],
      ["calendar", "Calendar", "▦"],
      ["log", "Log", "✎"],
      ["progress", "Progress", "◇"],
      ["supervision", "Supervision", "◉"],
    ],
    faculty: [
      ["today", "Today", "⌂"],
      ["calendar", "Calendar", "▦"],
      ["fellows", "Fellows", "◇"],
      ["teaching", "Teaching", "✓"],
      ["supervision", "Supervision", "◉"],
    ],
    assessor: [
      ["today", "Today", "⌂"],
      ["calendar", "Calendar", "▦"],
      ["fellows", "Fellows", "◇"],
      ["teaching", "Teaching", "✓"],
    ],
    coordinator: [
      ["today", "Today", "⌂"],
      ["calendar", "Calendar", "▦"],
      ["teaching", "Attendance", "✓"],
      ["programme", "Programme", "⚙"],
      ["reports", "Reports", "▥"],
    ],
    director: [
      ["today", "Today", "⌂"],
      ["calendar", "Calendar", "▦"],
      ["fellows", "Fellows", "◇"],
      ["teaching", "Teaching", "✓"],
      ["programme", "Programme", "⚙"],
      ["reports", "Reports", "▥"],
    ],
  };
  NAV.deputy = NAV.director;
  const navFor = () => (route.space === "programme" ? NAV.programme : NAV[role()] || NAV.fellow);

  function go(page, tab = "", extra = {}) {
    route = { ...route, page, tab, ...extra };
    const hashText = "#" + route.space + "/" + page + (tab ? "/" + tab : "") + (route.fellow ? "?f=" + route.fellow : "");
    if (location.hash !== hashText) history.replaceState(null, "", hashText);
    render();
    window.scrollTo(0, 0);
  }
  function fromHash() {
    const m = location.hash.match(/^#(programme|hub)\/([a-z]+)(?:\/([a-z]+))?(?:\?f=([\w-]+))?/);
    if (!m) return;
    if (LIVE && m[1] === "programme") return;
    route = { space: m[1], page: m[2], tab: m[3] || "", fellow: m[4] || "" };
  }

  // ------------------------------------------------------------ shell
  function render() {
    if (route.space === "programme") S = publicSnapshot();
    else if (!LIVE) S = W.view(state, actorId, true);
    const nav = navFor();
    if (!nav.some(([id]) => id === route.page) && !["help", "fellow"].includes(route.page)) route.page = nav[0][0];
    const waiting = route.space === "hub" ? waitingCount() : 0;
    const navHtml = nav
      .map(
        ([id, label, icon]) =>
          `<button type="button" class="nav-btn ${route.page === id || (route.page === "fellow" && id === "fellows") ? "active" : ""}" data-act="nav" data-page="${id}"><span class="nav-icon" aria-hidden="true">${icon}</span><span>${label}</span>${id === "today" && waiting ? `<span class="nav-count">${waiting}</span>` : ""}</button>`,
      )
      .join("");
    const P_ = S.programme;
    const b = batch();
    const pageHtml = renderPage();
    app.innerHTML = `<div class="shell">
      <aside class="sidebar" aria-label="Main menu">
        <div class="logo-frame"><img src="logo.png" alt="St. John's Medical College"></div>
        <div class="brand"><strong>${h(P_.shortName)}</strong><small>${h(P_.unit)}</small><small>${h(b.label)} · ${h(P_.university.replace(/ \(RGUHS\)/, ""))}</small></div>
        <nav class="nav">${navHtml}</nav>
        <div class="sidebar-foot">${sideFoot()}</div>
      </aside>
      <div class="main">
        <header class="top">
          <div class="mobile-brand"><img src="favicon.png" alt=""><strong>${h(P_.shortName)}</strong></div>
          <div class="crumb">${route.space === "programme" ? "Programme" : "Hub"} / <b>${h((nav.find(([id]) => id === route.page) || ["", route.page === "help" ? "Help" : "Fellow"])[1])}</b></div>
          <div class="spacer"></div>
          ${topActions()}
        </header>
        ${banner()}
        <main class="content" id="content">${pageHtml}</main>
        <footer class="footer">CAP Fellowship Hub V${W.VERSION} · ${h(P_.unit)}, ${h(P_.institution)} · ${h(P_.university)} · <a href="#" data-act="privacy">Privacy and data</a>${route.space === "hub" ? ` · <a href="#" data-act="nav" data-page="help">Help</a>` : ""}</footer>
      </div>
      <nav class="tabbar" aria-label="Menu">${nav
        .map(
          ([id, label, icon]) =>
            `<button type="button" class="${route.page === id || (route.page === "fellow" && id === "fellows") ? "active" : ""}" data-act="nav" data-page="${id}"><span class="nav-icon" aria-hidden="true">${icon}</span>${label}</button>`,
        )
        .join("")}</nav>
      ${route.space === "hub" && is("fellow") ? `<button type="button" class="btn primary fab" data-act="quickLog">+ Log</button>` : ""}
    </div>`;
  }
  function sideFoot() {
    if (LIVE) return `Signed in as<br><b>${h(me().name)}</b><br>${h(W.ROLE_LABEL[role()])}<br><button type="button" class="btn small ghost" data-act="signout">Sign out</button>`;
    if (route.space === "programme")
      return `This page shows the published programme.<br><button type="button" class="btn small ghost" data-act="space" data-space="hub">Open the hub preview</button>`;
    return `Preview with fictional data.<br><button type="button" class="btn small ghost" data-act="space" data-space="programme">Back to the programme page</button>`;
  }
  function topActions() {
    if (route.space === "programme")
      return `<button type="button" class="btn small primary" data-act="space" data-space="hub">Open the hub</button>`;
    if (LIVE)
      return `<span class="role-switch">${h(me().name)} · ${h(W.ROLE_LABEL[role()])}</span><button type="button" class="btn small" data-act="refresh">Refresh</button>`;
    const opts = state.users
      .filter((u) => u.active)
      .map((u) => `<option value="${h(u.id)}"${u.id === actorId ? " selected" : ""}>${h(u.name)}</option>`)
      .join("");
    return `<label class="role-switch">Try as <select data-act-change="role" aria-label="Try the hub as">${opts}</select></label><button type="button" class="btn small ghost" data-act="space" data-space="programme">Programme page</button>`;
  }
  function banner() {
    if (route.space === "programme") return "";
    let out = "";
    if (!LIVE)
      out += `<div class="banner">Preview: fictional fellows and records, kept only in this browser, with the date set to ${h(fmtLong(S.today))}. The calendar, reading library and year plan are your real programme; changes to those can be published from Programme.${previewNotice ? " " + previewNotice : ""}</div>`;
    if (me() && !me().attestedAt && is("fellow", "faculty", "assessor", "deputy", "director"))
      out += `<div class="banner info">Before you log or assess: please confirm the privacy rule once. ${btn("Read and confirm", "attest", {}, "small primary")}</div>`;
    return out;
  }
  function renderPage() {
    try {
      const fn = route.space === "programme" ? PUBLIC_PAGES[route.page] : PAGES[route.page];
      return fn ? fn() : empty("Page not found.");
    } catch (e) {
      console.error(e);
      return `<div class="notice warn">This page could not be shown: ${h(e.message)}</div>`;
    }
  }
  function publicSnapshot() {
    if (!publicState) publicState = W.initial(null, false, PUBLISHED);
    return W.publicView(publicState, W.today());
  }
  // ------------------------------------------------------------ shared: calendar
  const readingsFor = (sid) => (S.materials || []).filter((r) => r.sessionId === sid && r.status === "Published" && !r.withdrawn);
  function sessionRow(x) {
    const status = x.status || x.state;
    const reads = readingsFor(x.id);
    const acts = [btn("Details", "session", { id: x.id })];
    if (route.space === "hub") {
      if (is("director", "deputy", "coordinator") && x.state !== "Cancelled") acts.push(btn("Edit", "sessionEdit", { id: x.id }));
      if (x.canTeach && x.state === "Planned" && x.date <= today()) acts.push(btn("Confirm held", "deliver", { id: x.id }, "small teal"));
      if (x.canTeach && x.state === "Delivered") acts.push(btn("Attendance", "attendance", { id: x.id }));
      if (is("fellow") && x.state === "Delivered" && !x.myFeedback && x.batchId === me().batchId) acts.push(btn("Feedback", "sessionFeedback", { id: x.id }));
    }
    const who = [x.lead, x.presenterNames && x.presenterNames.length ? "Presenting: " + x.presenterNames.join(", ") : x.presenter && !/^(All fellows|Faculty-led)$/.test(x.presenter) ? "Presenting: " + x.presenter : ""]
      .filter(Boolean)
      .join(" · ");
    return `<div class="row">${dbox(x.date)}<div class="grow"><h3>${h(x.title)}</h3><div class="sub">${h(x.slot)} · ${h(x.kind)}${who ? " · " + h(who) : ""}</div><div>${tag(status)}${x.optional ? tag("Optional", "gray") : ""}${reads.length ? tag(reads.length + (reads.length > 1 ? " readings" : " reading"), "teal") : ""}${x.myFeedback ? tag("Feedback given", "gray") : ""}</div></div><div class="actions">${acts.join("")}</div></div>`;
  }
  function weekOf(d) {
    const dow = dObj(d).getUTCDay();
    const start = W.addDays(d, -((dow + 6) % 7));
    return [start, W.addDays(start, 6)];
  }
  function calendarList(list) {
    if (!list.length) return empty("No sessions match.");
    let out = "",
      month = "";
    for (const x of list) {
      const m = x.date.slice(0, 7);
      if (m !== month) {
        if (month) out += `</div></section>`;
        month = m;
        out += `<section class="card mb14"><h2>${W.MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}</h2><div class="list">`;
      }
      out += sessionRow(x);
    }
    return out + `</div></section>`;
  }
  function calendarPage() {
    const f = (filters.cal ||= { show: route.space === "programme" ? "upcoming" : "all", kind: "", batch: "" });
    const b = batch(f.batch || undefined);
    let list = (S.sessions || []).filter((x) => x.batchId === b.id);
    if (f.show === "upcoming") list = list.filter((x) => x.date >= today());
    if (f.show === "past") list = list.filter((x) => x.date < today());
    if (f.kind) list = list.filter((x) => x.kind === f.kind);
    list.sort((a, z) => (a.date + a.slot).localeCompare(z.date + z.slot));
    const batches = S.programme.batches;
    const actions = [
      route.space === "hub" && is("director", "deputy", "coordinator") ? btn("Add session", "sessionEdit", {}, "primary") : "",
      btn("Calendar file", "icsDownload", {}, ""),
      route.space === "programme" ? btn("Subscribe in Outlook or Google", "icsSubscribe", {}, "") : "",
    ].join("");
    const awaiting = route.space === "hub" ? list.filter((x) => x.status === "Awaiting confirmation" && x.canTeach).length : 0;
    return (
      pageHead("Academic calendar", h(b.label), h(S.programme.rhythm), actions) +
      (route.space === "hub" ? tabs([["calendar", "Calendar"], ["reading", "Reading library"], ["coverage", "Curriculum coverage"]], "calendar") : "") +
      (awaiting ? `<div class="notice warn">${awaiting} past session${awaiting > 1 ? "s are" : " is"} still waiting to be confirmed as held. Confirm them so attendance can be recorded.</div>` : "") +
      `<div class="filters">
        <select data-filter="cal.show" aria-label="Which sessions"><option value="upcoming"${f.show === "upcoming" ? " selected" : ""}>Upcoming</option><option value="past"${f.show === "past" ? " selected" : ""}>Past</option><option value="all"${f.show === "all" ? " selected" : ""}>Whole year</option></select>
        <select data-filter="cal.kind" aria-label="Session type"><option value="">All types</option>${W.KINDS.map((k) => `<option${f.kind === k ? " selected" : ""}>${h(k)}</option>`).join("")}</select>
        ${batches.length > 1 ? `<select data-filter="cal.batch" aria-label="Batch">${batches.map((x) => `<option value="${h(x.id)}"${x.id === b.id ? " selected" : ""}>${h(x.label)}</option>`).join("")}</select>` : ""}
        <span class="muted">${list.length} session${list.length === 1 ? "" : "s"}</span>
      </div>` +
      calendarList(list)
    );
  }
  function sessionDetails(id) {
    const x = sessionById(id);
    if (!x) return;
    const reads = readingsFor(x.id);
    const ed = x.education;
    const fb = x.feedbackSummary;
    const html = `<dl class="kv">
      <dt>Date</dt><dd>${h(fmtLong(x.date))}${x.actualDate && x.actualDate !== x.date ? " (held " + h(fmt(x.actualDate)) + ")" : ""}</dd>
      <dt>Time</dt><dd>${h(x.slot)}</dd><dt>Type</dt><dd>${h(x.kind)}${x.optional ? " (optional)" : ""}</dd>
      <dt>Status</dt><dd>${tag(x.status || x.state)}${x.reason && x.state !== "Planned" ? " " + h(x.reason) : ""}</dd>
      ${x.lead ? `<dt>Lead</dt><dd>${h(x.lead)}</dd>` : ""}
      ${route.space === "hub" ? `<dt>Teacher account</dt><dd>${h(x.ownerName || "Not assigned")}</dd>` : ""}
      ${x.presenter || (x.presenterNames || []).length ? `<dt>Presenting</dt><dd>${h([...(x.presenterNames || []), x.presenter].filter(Boolean).join(" · "))}</dd>` : ""}
      ${x.note ? `<dt>Notes</dt><dd>${h(x.note)}</dd>` : ""}
      ${(x.modules || []).length ? `<dt>Curriculum</dt><dd>${x.modules.map((m) => h("Module " + m + ": " + moduleTitle(m))).join("<br>")}</dd>` : ""}
      ${ed ? `<dt>Competency</dt><dd>${h(epaTitle(ed.epa))}</dd><dt>Objectives</dt><dd>${h(ed.objectives)}</dd>${ed.preparation ? `<dt>Preparation</dt><dd>${h(ed.preparation)}</dd>` : ""}${ed.location ? `<dt>Place</dt><dd>${h(ed.location)}</dd>` : ""}` : ""}
    </dl>
    <h3 class="mt14">Reading</h3>${reads.length ? `<div class="list">${reads.map(readingRow).join("")}</div>` : empty("No reading shared for this session yet.")}
    ${fb ? `<h3 class="mt14">Fellows' feedback</h3><p>${fb.count ? `${fb.count} response${fb.count > 1 ? "s" : ""}, usefulness ${fb.useful} out of 5` : "No feedback yet."}</p>${fb.comments.map((c) => `<p class="quote">${h(c)}</p>`).join("")}` : ""}`;
    const b = [btn("Add to my calendar", "icsOne", { id: x.id }, "")];
    if (route.space === "hub") {
      const presenter = is("fellow") && (x.presenterIds || []).includes(me().id);
      if ((staff() || presenter || is("fellow")) && !W.NON_TEACHING.includes(x.state)) b.push(btn(is("fellow") && !presenter ? "Suggest reading" : "Share reading", "readingAdd", { session: x.id }, ""));
      if (x.canTeach && !W.NON_TEACHING.includes(x.state)) b.push(btn("Learning details", "education", { id: x.id }, ""));
      if (is("director", "deputy", "coordinator") && x.state === "Planned") b.push(btn("Cancel session", "sessionCancel", { id: x.id }, "danger"));
      if (admin() && x.state === "Cancelled") b.push(btn("Restore", "sessionRestore", { id: x.id }, ""));
      if (admin() && x.state === "Delivered") b.push(btn("Undo held", "sessionUndeliver", { id: x.id }, ""));
    }
    show(x.title, html, b.join(""));
  }

  // ------------------------------------------------------------ shared: reading library
  function readingRow(r) {
    const acts = [];
    if (r.url) acts.push(link("Open", r.url));
    if (r.source === "file") acts.push(btn("Download", "fileDownload", { id: r.id }));
    if (route.space === "hub") {
      if (is("fellow") && r.status === "Published" && !(r.readBy || []).includes(me().id)) acts.push(btn("Mark read", "readingRead", { id: r.id }));
      if (r.status === "Suggested" && is("director", "deputy", "coordinator", "faculty")) acts.push(btn("Approve", "readingApprove", { id: r.id }, "small teal"));
      const presenter = is("fellow") && r.sessionId && (sessionById(r.sessionId)?.presenterIds || []).includes(me().id);
      if (r.canEdit || presenter) acts.push(btn(presenter && !r.canEdit ? "Add appraisal" : "Edit", "readingEdit", { id: r.id }));
      if (r.canEdit && !r.withdrawn) acts.push(btn("Withdraw", "readingWithdraw", { id: r.id }, "small danger"));
    }
    const sess = r.sessionId ? sessionById(r.sessionId) : null;
    const meta = [r.type, r.level === "Core" ? "Core" : "Further", sess ? (r.kind || "Reading") + " for " + fmtShort(sess.date) + ": " + sess.title : "", r.uploadedBy && r.uploader !== "programme" ? "Shared by " + r.uploadedBy : ""].filter(Boolean);
    return `<div class="row"><div class="grow"><h3>${r.url ? `<a href="${h(r.url)}" target="_blank" rel="noopener">${h(r.title)}</a>` : h(r.title)}</h3>
      ${r.citation ? `<div class="sub">${h(r.citation)}</div>` : ""}<div class="sub">${h(meta.join(" · "))}</div>
      <div>${r.status !== "Published" ? tag(r.status) : ""}${(r.modules || []).map((m) => tag("Module " + m, "gray")).join("")}${(r.epas || []).map((e) => tag("EPA " + (Number(e) + 1), "teal")).join("")}${route.space === "hub" && is("fellow") && (r.readBy || []).includes(me().id) ? tag("Read", "good") : ""}${route.space === "hub" && !is("fellow") && (r.readBy || []).length ? tag((r.readBy || []).length + " read", "gray") : ""}</div>
      ${r.description ? `<p class="sub">${h(r.description)}</p>` : ""}${r.appraisal ? `<p class="quote"><b>Appraisal${r.appraisalBy ? " by " + h(r.appraisalBy) : ""}:</b> ${h(r.appraisal)}</p>` : ""}</div>
      <div class="actions">${acts.join("")}</div></div>`;
  }
  function readingPage() {
    const f = (filters.read ||= { q: "", module: "", epa: "", type: "", level: "", view: "library" });
    const view = f.view === "collection" ? "collection" : "library";
    const head = pageHead(
      "Reading",
      "Reading library",
      "Papers first: there is no single textbook. Core readings are the minimum; further readings go deeper. Fellows can suggest papers, and the journal club archive grows with every batch.",
      route.space === "hub" ? btn(is("fellow") ? "Suggest a paper" : "Add reading", "readingAdd", {}, "primary") : "",
    );
    const tabRow = route.space === "hub" ? tabs([["calendar", "Calendar"], ["reading", "Reading library"], ["coverage", "Curriculum coverage"]], "reading") : "";
    const sub = `<div class="tabs subtabs">${[["library", "Library"], ["collection", "Department collection"]].map(([id, l]) => `<button type="button" class="tab ${id === view ? "active" : ""}" data-act="subtab" data-tab="${id}">${l}</button>`).join("")}</div>`;
    if (view === "collection") return head + tabRow + sub + collectionView();
    let list = (S.materials || []).filter((r) => !r.withdrawn);
    const q = f.q.trim().toLowerCase();
    if (q) list = list.filter((r) => (r.title + " " + r.citation + " " + r.description + " " + r.appraisal).toLowerCase().includes(q));
    if (f.module) list = list.filter((r) => (r.modules || []).map(String).includes(f.module) || (r.sessionId && (sessionById(r.sessionId)?.modules || []).map(String).includes(f.module)));
    if (f.epa) list = list.filter((r) => (r.epas || []).map(String).includes(f.epa));
    if (f.type) list = list.filter((r) => r.type === f.type);
    if (f.level) list = list.filter((r) => r.level === f.level);
    list.sort((a, z) => (a.status === "Suggested" ? -1 : 0) - (z.status === "Suggested" ? -1 : 0) || (z.createdAt || "").localeCompare(a.createdAt || "") || a.title.localeCompare(z.title));
    const suggested = list.filter((r) => r.status === "Suggested").length;
    return (
      head +
      tabRow +
      sub +
      `<div class="filters"><input data-filter="read.q" value="${h(f.q)}" placeholder="Search titles and appraisals" aria-label="Search">
        <select data-filter="read.module" aria-label="Module"><option value="">All modules</option>${S.programme.modules.map((m) => `<option value="${m.id}"${f.module === String(m.id) ? " selected" : ""}>${m.id}. ${h(m.title)}</option>`).join("")}</select>
        <select data-filter="read.epa" aria-label="EPA"><option value="">All EPAs</option>${S.programme.epas.map((e) => `<option value="${e.id}"${f.epa === String(e.id) ? " selected" : ""}>EPA ${e.id + 1}: ${h(e.title)}</option>`).join("")}</select>
        <select data-filter="read.type" aria-label="Type"><option value="">All types</option>${W.MATERIAL_TYPES.map((t) => `<option${f.type === t ? " selected" : ""}>${t}</option>`).join("")}</select>
        <select data-filter="read.level" aria-label="Level"><option value="">Core and further</option><option${f.level === "Core" ? " selected" : ""}>Core</option><option${f.level === "Further" ? " selected" : ""}>Further</option></select></div>` +
      (suggested && staff() ? `<div class="notice warn">${suggested} suggested reading${suggested > 1 ? "s are" : " is"} waiting for approval.</div>` : "") +
      card("", list.length ? `<div class="list">${list.map(readingRow).join("")}</div>` : empty(route.space === "programme" ? "No readings published yet." : "No readings match. Add the first one."))
    );
  }
  function collectionView() {
    const f = (filters.coll ||= { q: "" });
    const q = f.q.trim().toLowerCase();
    const inv = (S.programme.inventory || []).filter((x) => !q || (x.title + " " + (x.author || "") + " " + (x.category || "") + " " + (x.access || "")).toLowerCase().includes(q));
    const group = (type, key) => {
      const g = {};
      inv.filter((x) => x.type === type).forEach((x) => (g[x[key] || "Other"] ||= []).push(x));
      return g;
    };
    const journals = group("Journal", "access"),
      instruments = group("Instrument", "category");
    const books = inv.filter((x) => x.type === "Textbook");
    return (
      `<div class="notice">The department's journals, textbooks and instruments, from the lists prepared for the RGUHS inspection. Spellings were cleaned; check copies and access with the library.</div>
      <div class="filters"><input data-filter="coll.q" value="${h(f.q)}" placeholder="Search the collection" aria-label="Search the collection"><span class="muted">${inv.length} items</span></div>` +
      card(
        "Journals",
        Object.entries(journals)
          .map(([k, v]) => `<details class="fold"><summary>${h(k)} (${v.length})</summary><p>${v.map((x) => h(x.title)).join(" · ")}</p></details>`)
          .join("") || empty("None"),
      ) +
      `<div class="gap"></div>` +
      card("Textbooks", table(["Title", "Author", "Year", "Copies"], books.map((x) => [h(x.title), h(x.author), h(x.year || ""), x.copies || 1]))) +
      `<div class="gap"></div>` +
      card(
        "Tests, scales and equipment",
        Object.entries(instruments)
          .map(([k, v]) => `<details class="fold"><summary>${h(k)} (${v.length})</summary><p>${v.map((x) => h(x.title)).join(" · ")}</p></details>`)
          .join("") || empty("None"),
      )
    );
  }

  // ------------------------------------------------------------ shared: curriculum coverage and year plan
  function coveragePage() {
    const b = batch();
    const rows = S.programme.modules.map((m) => {
      const ses = (S.sessions || []).filter((x) => x.batchId === b.id && (x.modules || []).includes(m.id) && !W.NON_TEACHING.includes(x.state));
      const past = ses.filter((x) => x.date < today()).length;
      const reads = (S.materials || []).filter((r) => !r.withdrawn && r.status === "Published" && ((r.modules || []).includes(m.id) || (r.sessionId && (sessionById(r.sessionId)?.modules || []).includes(m.id)))).length;
      return { m, total: ses.length, past, reads };
    });
    const uncovered = rows.filter((r) => !r.total).length;
    return (
      pageHead("Curriculum", "Curriculum coverage", "Each session is tagged with the modules it covers. Modules with no sessions yet are flagged so the rest of the year can be planned around them.") +
      (route.space === "hub" ? tabs([["calendar", "Calendar"], ["reading", "Reading library"], ["coverage", "Curriculum coverage"]], "coverage") : "") +
      `<div class="grid four">${metric(S.programme.modules.length, "Curriculum modules")}${metric(rows.filter((r) => r.past).length, "Taught so far")}${metric(rows.filter((r) => r.total && !r.past).length, "Planned, not yet taught")}${metric(uncovered, "No session yet")}</div>` +
      rows
        .map(
          (r) =>
            `<details class="fold"><summary>${h(r.m.roman)}. ${h(r.m.title)} ${r.total ? tag(r.past + " taught", r.past ? "good" : "gray") + tag(r.total - r.past + " planned", "gray") : tag("No session yet", "warn")}${r.reads ? tag(r.reads + " readings", "teal") : ""}</summary><p class="muted">${h(r.m.contents)}</p>${
              (S.sessions || [])
                .filter((x) => x.batchId === b.id && (x.modules || []).includes(r.m.id) && !W.NON_TEACHING.includes(x.state))
                .map((x) => `<div class="sub">${h(fmtShort(x.date))} · ${h(x.title)}</div>`)
                .join("") || ""
            }</details>`,
        )
        .join("")
    );
  }
  function yearPlanView() {
    const b = batch();
    const qn = quarterNow(b).n;
    const quarters = `<div class="grid four">${b.quarters
      .map(
        (q) =>
          `<div class="card"><div class="eyebrow">Quarter ${q.n}${q.n === qn && today() >= b.start && today() <= b.end ? " · now" : ""}</div><h3>${h(q.label)}</h3><p class="sub">${h(fmtRange(q.start, q.end))}</p><p class="sub">${h(q.focus || "")}</p><small>Quarterly feedback from ${h(fmtShort(q.reviewFrom))}</small></div>`,
      )
      .join("")}</div>`;
    const epaRows = S.programme.epas.map((e) => [`<b>EPA ${e.id + 1}</b> ${h(e.title)}<div class="sub">${h(e.description)}</div>`, ...[1, 2, 3, 4].map((q) => (e.targets && e.targets[q] ? `Level ${e.targets[q]}` : `<span class="muted">Not set</span>`))]);
    const levelsList = S.programme.levels.map((l, i) => `<div class="sub"><b>${i}</b> ${h(l)}</div>`).join("");
    const sched = S.programme.schedule.map((r) => [h(r.method), h(r.lic), h(r.by), h(r.purpose)]);
    const ms = (b.milestones || []).slice().sort((a, z) => a.due.localeCompare(z.due));
    const research = S.programme.settings.researchRequired;
    const msRows = ms.map((m) => [h(fmtShort(m.due)), h(m.title), h(m.group), m.group === "Research" ? tag(research ? "Required" : "Optional", research ? "teal" : "gray") : tag(m.status === "Suggested" ? "Suggested" : m.status, m.status === "Suggested" ? "gold" : undefined)]);
    const exams = S.programme.exams.map((c) => [h(c), h(S.examDates?.[c]?.date ? fmt(S.examDates[c].date) : "Not set"), h(S.examDates?.[c]?.note || "")]);
    return (
      quarters +
      `<div class="grid two">${card("Competency targets (EPAs)", table(["Activity", "Q1", "Q2", "Q3", "Q4"], epaRows) + `<details class="fold mt10"><summary>What the levels mean</summary>${levelsList}</details>`)}${card(
        "Assessment schedule (from the LIC curriculum)",
        table(["Method", "How often", "By", "Covers"], sched) + `<small>Each fellow's own schedule, with what is done and what is due, is under Progress.</small>`,
      )}</div>` +
      card("Milestones for the year", table(["Due", "Milestone", "Area", "Status"], msRows)) +
      `<div class="gap"></div><div class="grid two">${card("Fellowship committee", `<p>${h(S.programme.committee?.note || "")}</p><ul>${(S.programme.committee?.members || []).map((m) => `<li>${h(m)}</li>`).join("")}</ul>`)}${card("Exit examination", table(["Component", "Date", "Note"], exams))}</div>` +
      card("Alongside the timetable", (S.programme.commitments || []).map((c) => `<div class="row"><div class="grow"><h3>${h(c.name)}</h3><div class="sub">${h(c.when)}</div><p class="sub">${h(c.task)}</p></div></div>`).join(""))
    );
  }

  // ------------------------------------------------------------ public programme pages (GitHub)
  function weekPage() {
    const t = today(),
      b = batch(),
      q = quarterNow(b);
    const [ws, we] = weekOf(t);
    const [ns, ne] = weekOf(W.addDays(we, 1));
    const inRange = (a, z) => (S.sessions || []).filter((x) => x.batchId === b.id && x.date >= a && x.date <= z).sort((a1, z1) => (a1.date + a1.slot).localeCompare(z1.date + z1.slot));
    const L = S.programme.links || {};
    const started = t >= b.start;
    return (
      `<section class="hero"><div><div class="eyebrow">${h(S.programme.programmeName)}</div><h1>${h(b.label)}</h1><p>${h(S.programme.rhythm)}</p><div class="btn-row">${btn("Subscribe to the calendar", "icsSubscribe", {}, "secondary")}${btn("Download calendar file", "icsDownload", {}, "secondary")}${link("Logbook form", L.eLogbook, "btn secondary")}${link("Shared folder", L.sharedFolder, "btn secondary")}${link("Handbook", L.handbook, "btn secondary")}</div></div>
      <div class="hero-side"><div class="eyebrow">Today</div><div class="big">${h(fmtLong(t))}</div><p>${started ? (t <= b.end ? "Quarter " + q.n + ": " + h(q.label) : "This batch has finished.") : "The batch starts on " + h(fmt(b.start)) + "."}</p></div></section>` +
      `<div class="grid two">${card("This week", `<div class="list">${inRange(ws, we).map(sessionRow).join("") || empty("No sessions this week.")}</div>`)}${card("Next week", `<div class="list">${inRange(ns, ne).map(sessionRow).join("") || empty("No sessions next week.")}</div>`)}</div>` +
      card(
        "How to use this page",
        `<p>This is the public programme page: calendar, reading and year plan. Logbooks, assessments and feedback live in the hub, which needs a St. John's sign-in once it is hosted by the institution. Until then, ${btn("open the hub preview", "space", { space: "hub" }, "small")} to try every workflow with fictional data.</p>`,
      )
    );
  }
  function aboutPage() {
    const L = S.programme.links || {};
    const links = [["Logbook form", L.eLogbook], ["Shared folder", L.sharedFolder], ["Handbook", L.handbook], ["Parent feedback form", L.parentFeedbackForm]].filter(([, u]) => u);
    return (
      pageHead("About", h(S.programme.programmeName), h(S.programme.institution + " · " + S.programme.university)) +
      `<div class="grid two">${card("Weekly rhythm", `<p>${h(S.programme.rhythm)}</p>`)}${card("Links", links.length ? links.map(([l, u]) => `<p>${link(l, u)}</p>`).join("") : empty("No links added yet."))}</div>` +
      card("Privacy and data", `<p>${h(S.programme.privacy)}</p>`) +
      `<div class="gap"></div>` +
      card(
        "Add the calendar to your phone",
        `<p>In Outlook: Add calendar, then Subscribe from web, and paste the address below. In Google Calendar: Other calendars, then From URL. Your calendar app refreshes it every few hours.</p><p><code id="ics-url">${h(icsUrl())}</code></p>${btn("Copy the address", "copyIcs", {}, "")}`,
      ) +
      `<div class="gap"></div>` +
      card(
        "For programme staff: updating this page",
        `<ol><li>Open the hub preview and switch to the programme director or coordinator.</li><li>Change the calendar, reading library or year plan.</li><li>Go to Programme, then Publish, and download <b>programme.js</b> and <b>calendar.ics</b>.</li><li>On GitHub, open the repository, choose Add file, then Upload files, drop both files in and commit. The page updates within a few minutes.</li></ol>`,
      )
    );
  }
  function icsUrl() {
    return location.href.split("#")[0].replace(/[^/]*$/, "") + "calendar.ics";
  }
  const PUBLIC_PAGES = {
    week: weekPage,
    calendar: calendarPage,
    reading: readingPage,
    plan: () => pageHead("Year plan", "Year plan", "Quarters, competency targets, the assessment schedule and milestones for the batch.") + yearPlanView(),
    curriculum: coveragePage,
    about: aboutPage,
  };
  // ------------------------------------------------------------ hub: fellow pages
  const mineOnly = (arr, fid) => (S[arr] || []).filter((x) => x.fellowId === fid);
  function waitingFellow(f) {
    const t = today();
    return [
      ...mineOnly("observations", f.id).filter((o) => o.status === "Awaiting fellow acknowledgement").map((o) => ({ text: "Read and acknowledge your " + o.method + " feedback", act: btn("Open", "obsView", { id: o.id }, "small primary") })),
      ...mineOnly("feedback", f.id).filter((x) => !x.acknowledgedAt).map((x) => ({ text: "Quarter " + x.quarter + " feedback from " + x.reviewer, act: btn("Read", "fbView", { id: x.id }, "small primary") })),
      ...mineOnly("logs", f.id).filter((x) => x.status === "Revision requested").map((x) => ({ text: "Log entry returned for changes (" + fmtShort(x.date) + ")", act: btn("Edit", "logEdit", { id: x.id }, "small primary") })),
      ...mineOnly("supervision", f.id).filter((x) => x.status === "Action open" && ["Fellow", "Both"].includes(x.owner)).map((x) => ({ text: "Supervision action: " + x.action, act: btn("Update", "supProgress", { id: x.id }, "small primary") })),
      ...mineOnly("requests", f.id).filter((x) => x.status === "Returned").map((x) => ({ text: x.label + " request returned: " + (x.returnNote || ""), act: btn("Request again", "requestSlot", { slot: x.slotId }, "small") })),
      ...(S.sessions || []).filter((x) => x.state === "Delivered" && !x.myFeedback && x.batchId === f.batchId && x.actualDate >= W.addDays(t, -14) && !(S.attendance || []).some((a) => a.sessionId === x.id && a.fellowId === f.id && a.status !== "Attended")).map((x) => ({ text: "Two questions on " + x.title, act: btn("Feedback", "sessionFeedback", { id: x.id }, "small") })),
    ];
  }
  function todayFellow() {
    const f = me(),
      b = batch(),
      q = quarterNow(b),
      t = today();
    const slots = W.slotsFor(S, f, t);
    const due = slots.filter((x) => x.type === "observation" && ["Due now", "Overdue"].includes(x.status)).slice(0, 6);
    const att = W.attendanceFor(S, f);
    const [ws, we] = weekOf(t);
    const week = (S.sessions || []).filter((x) => x.batchId === b.id && x.date >= ws && x.date <= we).sort((a, z) => (a.date + a.slot).localeCompare(z.date + z.slot));
    const ms = (b.milestones || []).filter((m) => m.due >= t && m.due <= W.addDays(t, 45) && !(S.milestones || []).some((x) => x.milestoneId === m.id && x.fellowId === f.id && x.status !== "Returned"));
    const waiting = waitingFellow(f);
    const pass = W.passportFor(S, f, t).filter((p) => p.target);
    const completed = slots.filter((x) => x.status === "Completed").length;
    return (
      `<section class="hero"><div><div class="eyebrow">${h(b.label)} · Quarter ${q.n}: ${h(q.label)}</div><h1>${h(f.name)}</h1><p>${h(q.focus || "")}</p><div class="btn-row">${btn("Log a case", "quickLog", {}, "secondary")}${btn("Request an assessment", "nav", { page: "progress", tab: "assessments" }, "secondary")}${link("Open the logbook form", P().links.eLogbook, "btn secondary")}</div></div>
      <div class="hero-side"><div class="eyebrow">${h(fmtLong(t))}</div><div class="big">${att.pct === null ? "No attendance yet" : att.pct + "% attendance"}</div><p>${completed} of ${slots.length} scheduled assessments done</p></div></section>` +
      `<div class="grid two">${card("Waiting for you", waiting.length ? `<div class="list">${waiting.map((w) => `<div class="row"><div class="grow">${h(w.text)}</div><div class="actions">${w.act}</div></div>`).join("")}</div>` : empty("Nothing waiting. Well done."))}
       ${card("Assessments due now", due.length ? `<div class="list">${due.map(slotRow).join("")}</div>` : empty("Nothing due right now."), btn("All assessments", "nav", { page: "progress", tab: "assessments" }))}</div>` +
      `<div class="grid two">${card("This week", `<div class="list">${week.map(sessionRow).join("") || empty("No sessions this week.")}</div>`)}${card(
        "Coming up in your year plan",
        ms.length ? `<div class="list">${ms.map((m) => `<div class="row">${dbox(m.due)}<div class="grow"><h3>${h(m.title)}</h3><div class="sub">${h(m.group)}</div></div><div class="actions">${btn("Submit", "msSubmit", { id: m.id })}</div></div>`).join("")}</div>` : empty("No milestones due in the next six weeks."),
      )}</div>` +
      (pass.length ? card("Competency targets this quarter", passportTable(f, pass, true), btn("Full passport", "nav", { page: "progress", tab: "passport" })) : "")
    );
  }

  // ------------------------------------------------------------ log
  function logPage() {
    const f = me();
    const logs = mineOnly("logs", f.id).sort((a, z) => z.date.localeCompare(a.date));
    const tab = route.tab || "entries";
    const cases = logs.filter((x) => x.status !== "Draft").reduce((n, x) => n + (x.count || 1), 0);
    const head =
      pageHead(
        "Logbook",
        "My learning log",
        "One entry per case or group of similar cases. Four fields are enough; add detail when it helps. No names, numbers or stories that could identify a child.",
        btn("Log a case", "quickLog", {}, "primary") + link("Microsoft Forms logbook", P().links.eLogbook, "btn"),
      ) +
      `<div class="grid four">${metric(logs.filter((x) => x.status !== "Draft").length, "Entries")}${metric(cases, "Cases counted")}${metric(logs.filter((x) => x.status === "Reviewed").length, "Reviewed by mentor")}${metric(logs.filter((x) => x.status === "Submitted").length, "Awaiting review")}</div>` +
      tabs([["entries", "Entries"], ["totals", "Totals for the RGUHS logbook"]], tab);
    if (tab === "totals") return head + logTotals(logs.filter((x) => x.status !== "Draft"), f);
    return head + card("", logs.length ? `<div class="list">${logs.map(logRow).join("")}</div>` : empty("No entries yet. Use Log a case after your next clinic."));
  }
  function logRow(x) {
    const acts = [btn("Details", "logView", { id: x.id })];
    if (is("fellow") && ["Draft", "Revision requested", "Logged"].includes(x.status)) acts.push(btn("Edit", "logEdit", { id: x.id }));
    if (is("fellow") && x.status === "Draft") acts.push(btn("Delete", "logDelete", { id: x.id }, "small danger"));
    if (!is("fellow") && x.status === "Submitted" && canReviewFellow(x.fellowId)) acts.push(btn("Review", "logReview", { id: x.id }, "small primary"));
    return `<div class="row">${dbox(x.date)}<div class="grow"><h3>${h(x.category)} · ${h(x.setting)}${x.count > 1 ? " · " + x.count + " cases" : ""}</h3><div class="sub">${h(x.learningRole)}${x.age && x.age !== "Not recorded" ? " · " + h(x.age) : ""}${x.epa !== null && x.epa !== undefined ? " · " + h(epaTitle(x.epa)) : ""}</div><p class="sub">${h(x.summary)}</p>${tag(x.status)}</div><div class="actions">${acts.join("")}</div></div>`;
  }
  function logTotals(logs, f) {
    const sum = (key) => {
      const m = {};
      logs.forEach((x) => (m[x[key]] = (m[x[key]] || 0) + (x.count || 1)));
      return m;
    };
    const cat = sum("category"),
      set = sum("setting"),
      age = sum("age"),
      roleS = sum("learningRole");
    const settings = W.SETTINGS.filter((s) => set[s]);
    const rows = W.CATEGORIES.filter((c) => cat[c]).map((c) => [h(c), ...settings.map((s) => logs.filter((x) => x.category === c && x.setting === s).reduce((n, x) => n + (x.count || 1), 0) || ""), `<b>${cat[c]}</b>`]);
    return (
      `<div class="notice">Counts use the number of similar cases in each entry. Print this page for the RGUHS logbook or for your quarterly logbook review.</div>` +
      card("Cases by category and setting", table(["Category", ...settings.map(h), "Total"], rows, "No cases logged yet."), btn("Print", "printLogbook", { id: f.id })) +
      `<div class="gap"></div><div class="grid two">${card("By age band", table(["Age band", "Cases"], Object.entries(age).map(([k, v]) => [h(k), v])))}${card("By your role", table(["Role", "Cases"], Object.entries(roleS).map(([k, v]) => [h(k), v])))}</div>`
    );
  }

  // ------------------------------------------------------------ progress (fellow's own, or a fellow seen by staff)
  function slotRow(x) {
    const f = route.page === "fellow" ? user(route.fellow) : me();
    const acts = [];
    if (x.status === "Completed") {
      if (x.type === "observation") acts.push(btn("View", "obsView", { id: x.ref }));
    } else if (is("fellow")) {
      if (x.type === "observation" && x.status !== "Requested") acts.push(btn("Request", "requestSlot", { slot: x.id }, "small primary"));
      if (x.status === "Requested") acts.push(btn("Withdraw", "requestWithdraw", { id: x.ref }, "small"));
      if (x.type === "reflection") acts.push(btn("Reflect", "reflect", { q: x.quarter }, "small"));
    } else {
      if (x.type === "observation" && teach()) acts.push(btn("Record", "obsAdd", { fellow: f.id, slot: x.id, request: x.status === "Requested" ? x.ref : "" }, "small primary"));
      if (x.status === "Requested" && (x.assessorId === me().id || canReviewFellow(f.id))) acts.push(btn("Return", "requestReturn", { id: x.ref }));
      if (x.type === "review" && canReviewFellow(f.id)) acts.push(btn("Mark done", "slotDone", { fellow: f.id, slot: x.id }, "small"));
      if (x.type === "gated" && admin()) acts.push(btn("Mark collected", "slotDone", { fellow: f.id, slot: x.id }, "small"));
      if (x.type === "parent" && canReviewFellow(f.id)) acts.push(btn("Add summary", "parentAdd", { fellow: f.id }, "small"));
    }
    const who = x.status === "Requested" ? (x.assessorId ? "Asked: " + nameOf(x.assessorId) : "Any assessor") : x.doneBy ? "By " + x.doneBy + ", " + fmtShort(x.doneOn) : x.by;
    return `<div class="row"><div class="grow"><h3>${h(x.label)}</h3><div class="sub">${h(fmtShort(x.from))} to ${h(fmtShort(x.to))} · ${h(who || "")}${x.type === "gated" ? " · collected outside the hub" : ""}</div>${x.focus ? `<div class="sub">Focus: ${h(x.focus)}</div>` : ""}</div><div>${tag(x.status)}</div><div class="actions">${acts.join("")}</div></div>`;
  }
  function assessmentsTab(f) {
    const b = batch(f.batchId),
      t = today();
    const slots = W.slotsFor(S, f, t);
    const done = slots.filter((x) => x.status === "Completed").length;
    const overdue = slots.filter((x) => x.status === "Overdue").length;
    const byQ = b.quarters.map((q) => ({ q, list: slots.filter((x) => x.from >= q.start && x.from <= q.end) }));
    const extra = mineOnly("observations", f.id).filter((o) => !o.slotId);
    const head = `<div class="grid four">${metric(done + " / " + slots.length, "Scheduled assessments done")}${metric(slots.filter((x) => x.status === "Requested").length, "Requested")}${metric(slots.filter((x) => x.status === "Due now").length, "Due now")}${metric(overdue, "Overdue")}</div>`;
    const acts = teach() && !is("fellow") ? btn("Record an assessment", "obsAdd", { fellow: f.id }, "primary") : "";
    return (
      head +
      (acts ? `<div class="btn-row mb12">${acts}</div>` : "") +
      byQ.map(({ q, list }) => `<details class="fold" ${today() >= q.start && today() <= W.addDays(q.end, 30) ? "open" : ""}><summary>Quarter ${q.n}: ${h(q.label)} ${tag(list.filter((x) => x.status === "Completed").length + " of " + list.length + " done", "gray")}${list.some((x) => x.status === "Overdue") ? tag("Overdue items", "bad") : ""}</summary><div class="list">${list.map(slotRow).join("") || empty("Nothing scheduled.")}</div></details>`).join("") +
      (extra.length ? card("Other assessments", `<div class="list">${extra.map(obsRow).join("")}</div>`) : "")
    );
  }
  function obsRow(o) {
    const acts = [btn("View", "obsView", { id: o.id })];
    return `<div class="row">${dbox(o.date)}<div class="grow"><h3>${h(o.method)} · ${h(epaTitle(o.epa))}</h3><div class="sub">${h(o.reviewer)} · observed at level ${o.level}</div>${tag(o.status === "Acknowledged" ? "Acknowledged" : "Awaiting fellow acknowledgement")}</div><div class="actions">${acts.join("")}</div></div>`;
  }
  function passportTable(f, rows, compact = false) {
    return table(
      compact ? ["Activity", "Target", "Evidence", "Current"] : ["Activity", "Target now", "Evidence", "Supervisor", "Committee", "Self", ""],
      rows.map((p) => {
        const cur = p.committee ? p.committee.level : p.judgement ? p.judgement.level : 0;
        const ev = p.observations ? `${p.observations} assessment${p.observations > 1 ? "s" : ""}, ${p.assessors} assessor${p.assessors > 1 ? "s" : ""}, up to level ${p.maxObserved}` : `<span class="muted">None yet</span>`;
        if (compact) return [`EPA ${p.epa.id + 1}: ${h(p.epa.title)}`, p.target ? "Level " + p.target : "", ev, levels(cur, p.target) + (cur ? `<small>Level ${cur}${p.committee ? " (committee)" : ""}</small>` : "")];
        const acts = is("fellow") ? btn("Self-rate", "selfRate", { epa: p.epa.id }) : teach() ? btn("Record", "obsAdd", { fellow: f.id, epa: p.epa.id }) : "";
        return [
          `<b>EPA ${p.epa.id + 1}</b> ${h(p.epa.title)}<div class="sub">${h(p.epa.evidence || "")}</div>`,
          p.target ? "Level " + p.target : `<span class="muted">Not set</span>`,
          ev,
          p.judgement ? `${levels(p.judgement.level, p.target)}<small>Level ${p.judgement.level}, ${h(fmtShort(p.judgement.date))}</small>` : `<span class="muted">None</span>`,
          p.committee ? `${levels(p.committee.level, p.target)}<small>Level ${p.committee.level}, ${h(p.committee.period)}</small>` : `<span class="muted">None</span>`,
          p.self ? `Level ${p.self.level}<small> ${h(fmtShort(p.self.date))}</small>` : `<span class="muted">None</span>`,
          acts,
        ];
      }),
    );
  }
  function passportTab(f) {
    const rows = W.passportFor(S, f, today());
    const obs = mineOnly("observations", f.id).sort((a, z) => z.date.localeCompare(a.date));
    const com = mineOnly("committee", f.id).sort((a, z) => z.date.localeCompare(a.date));
    return (
      `<div class="notice">A level shows only with its evidence. Supervisor judgements must sit within one level of what was observed and come after the fellow has read the feedback. Decisions that count are made by the fellowship committee twice a year.</div>` +
      card("Competency passport", passportTable(f, rows), admin() && !is("fellow") ? btn("Committee review", "committeeAdd", { fellow: f.id }, "small primary") : "") +
      `<div class="gap"></div>` +
      card("Assessments with feedback", obs.length ? `<div class="list">${obs.map(obsRow).join("")}</div>` : empty("No assessments recorded yet.")) +
      (com.length
        ? `<div class="gap"></div>` +
          card(
            "Committee reviews",
            com
              .map((c) => `<details class="fold"><summary>${h(c.period)} review, ${h(fmt(c.date))}</summary><p>${h(c.summary)}</p><p><b>Next:</b> ${h(c.next)}</p>${table(["EPA", "Level", "Rationale"], c.decisions.map((d) => [h("EPA " + (d.epa + 1) + ": " + epaTitle(d.epa)), d.level, h(d.rationale)]))}</details>`)
              .join(""),
          )
        : "")
    );
  }
  function feedbackTab(f) {
    const fb = mineOnly("feedback", f.id).sort((a, z) => a.quarter - z.quarter);
    const refl = mineOnly("reflections", f.id).sort((a, z) => a.quarter - z.quarter);
    const parent = mineOnly("parentFeedback", f.id).sort((a, z) => z.date.localeCompare(a.date));
    const b = batch(f.batchId);
    const fbActs = !is("fellow") && canReviewFellow(f.id) ? btn("Add quarterly feedback", "fbAdd", { fellow: f.id }, "small primary") : "";
    return (
      `<div class="grid two">${card(
        "Quarterly feedback from your mentor",
        fb.length
          ? fb.map((x) => `<div class="row"><div class="grow"><h3>Quarter ${x.quarter} · ${h(fmt(x.date))}</h3><p class="sub"><b>Going well:</b> ${h(x.strength)}</p><p class="sub"><b>To develop:</b> ${h(x.growth)}</p><p class="sub"><b>Agreed action:</b> ${h(x.action)} (by ${h(fmtShort(x.due))})</p>${x.acknowledgedAt ? tag("Acknowledged") : tag("Not yet acknowledged", "warn")}</div><div class="actions">${is("fellow") && !x.acknowledgedAt ? btn("Acknowledge", "fbAck", { id: x.id }, "small primary") : ""}</div></div>`).join("")
          : empty("None yet. Quarter " + quarterNow(b).n + " feedback opens on " + fmtShort(quarterNow(b).reviewFrom) + "."),
        fbActs,
      )}
      ${card(
        "Quarterly reflections",
        refl.length ? refl.map((x) => `<div class="row"><div class="grow"><h3>Quarter ${x.quarter} · ${h(fmt(x.date))}</h3><p class="sub"><b>Went well:</b> ${h(x.strength)}</p><p class="sub"><b>To learn:</b> ${h(x.growth)}</p><p class="sub"><b>Next:</b> ${h(x.action)}</p></div></div>`).join("") : empty("No reflections yet."),
        is("fellow") ? btn("Add reflection", "reflect", { q: quarterNow(b).n }, "small primary") : "",
      )}</div>` +
      card(
        "What families said (pooled, anonymous)",
        parent.length
          ? table(["Period", "Responses", "Listened", "Explained clearly", "Respected our views", "Themes"], parent.map((x) => [h(x.period), x.responses, x.listened, x.explained, x.respected, h(x.themes)]))
          : empty("No parent feedback summary yet. Cards with a QR code for families are under Reports."),
        !is("fellow") && canReviewFellow(f.id) ? btn("Add summary", "parentAdd", { fellow: f.id }) : "",
      )
    );
  }
  function planTab(f) {
    const b = batch(f.batchId),
      t = today();
    const subs = mineOnly("milestones", f.id);
    const research = P().settings.researchRequired;
    const ms = (b.milestones || []).slice().sort((a, z) => a.due.localeCompare(z.due));
    const msRows = ms.map((m) => {
      const s = subs.filter((x) => x.milestoneId === m.id).sort((a, z) => (z.createdAt || "").localeCompare(a.createdAt || ""))[0];
      const st = s ? s.status : m.due < t ? "Overdue" : "Upcoming";
      const req = m.group === "Research" ? (research ? "Required" : "Optional") : m.status;
      let a = "";
      if (is("fellow") && (!s || s.status === "Returned")) a = btn("Submit", "msSubmit", { id: m.id });
      if (s && s.status === "Submitted" && !is("fellow") && canReviewFellow(f.id)) a = btn("Review", "msReview", { id: s.id }, "small primary");
      return [h(fmtShort(m.due)), `${h(m.title)}${s && s.note ? `<div class="sub">${h(s.note)}</div>` : ""}${s && s.feedback ? `<div class="sub">Mentor: ${h(s.feedback)}</div>` : ""}`, tag(req, req === "Suggested" ? "gold" : undefined), tag(st), a];
    });
    const goals = mineOnly("goals", f.id);
    const pl = mineOnly("placements", f.id);
    const ex = mineOnly("examPractice", f.id);
    const mentor = !is("fellow") && canReviewFellow(f.id);
    return (
      card("Milestones", table(["Due", "Milestone", "Status", "Progress", ""], msRows)) +
      `<div class="gap"></div><div class="grid two">${card(
        "Learning goals",
        goals.length
          ? goals.map((g) => `<div class="row"><div class="grow"><h3>${h(g.title)}</h3><div class="sub">${h(g.kind)} · by ${h(fmtShort(g.due))}</div><p class="sub">${h(g.action)}</p>${g.progress ? `<p class="sub">Progress: ${h(g.progress)}</p>` : ""}${g.feedback ? `<p class="sub">Mentor: ${h(g.feedback)}</p>` : ""}${tag(g.status)}</div><div class="actions">${is("fellow") && g.status === "Open" ? btn("Update", "goalSubmit", { id: g.id }) : ""}${mentor && g.status === "Submitted" ? btn("Review", "goalReview", { id: g.id }, "small primary") : ""}</div></div>`).join("")
          : empty("No goals yet."),
        is("fellow") || mentor ? btn("Add goal", "goalAdd", { fellow: f.id }) : "",
      )}
      ${card(
        "Postings and visits",
        pl.length
          ? pl.map((x) => `<div class="row"><div class="grow"><h3>${h(x.service)} · ${h(x.kind)}</h3><div class="sub">${h(x.site)} · ${h(fmtShort(x.start))} to ${h(fmtShort(x.end))}</div><p class="sub">${h(x.focus)}</p>${x.reflection ? `<p class="sub">Reflection: ${h(x.reflection)}</p>` : ""}${tag(x.status)}</div><div class="actions">${is("fellow") && x.status === "Planned" ? btn("Complete", "plComplete", { id: x.id }) : ""}${mentor && x.status === "Submitted" ? btn("Verify", "plReview", { id: x.id }, "small primary") : ""}${mentor && x.status === "Planned" ? btn("Cancel", "plCancel", { id: x.id }, "small danger") : ""}</div></div>`).join("")
          : empty("None planned. Suggested: " + P().settings.visitTarget + " centre visits in the year."),
        mentor ? btn("Plan posting or visit", "plAdd", { fellow: f.id }) : "",
      )}</div>` +
      card(
        "Exit examination",
        table(["Component", "Date", "Note"], P().exams.map((c) => [h(c), h(S.examDates?.[c]?.date ? fmt(S.examDates[c].date) : "Not set"), h(S.examDates?.[c]?.note || "")])) +
          `<h3 class="mt12">Practice</h3>` +
          (ex.length ? ex.map((x) => `<div class="row"><div class="grow"><h3>${h(x.component)}: ${h(x.topic)}</h3><p class="sub">${h(x.reflection)}</p>${x.feedback ? `<p class="sub">Mentor: ${h(x.feedback)}</p>` : ""}${tag(x.status)}</div><div class="actions">${mentor && x.status === "Submitted" ? btn("Review", "exReview", { id: x.id }, "small primary") : ""}</div></div>`).join("") : empty("No practice logged.")),
        is("fellow") ? btn("Log practice", "exAdd", {}) : "",
      )
    );
  }
  function attendanceTab(f) {
    const att = W.attendanceFor(S, f);
    const target = P().settings.attendanceTarget;
    const delivered = (S.sessions || []).filter((x) => x.batchId === f.batchId && x.state === "Delivered").sort((a, z) => z.date.localeCompare(a.date));
    const rec = (S.attendance || []).filter((a) => a.fellowId === f.id);
    const leave = mineOnly("leave", f.id).sort((a, z) => z.from.localeCompare(a.from));
    return (
      `<div class="grid four">${metric(att.pct === null ? "None" : att.pct + "%", "Attendance", "Target " + target + "%")}${metric(att.attended, "Sessions attended")}${metric(att.absent, "Missed")}${metric(att.leave, "On leave or excused")}</div>` +
      (att.pct !== null && att.pct < target ? `<div class="notice warn">Attendance is below the programme target of ${target}%.</div>` : "") +
      `<div class="grid two">${card(
        "Leave",
        leave.length ? leave.map((x) => `<div class="row"><div class="grow"><h3>${h(fmtShort(x.from))} to ${h(fmtShort(x.to))} · ${h(x.type)}</h3>${x.note ? `<p class="sub">${h(x.note)}</p>` : ""}${tag(x.status)}</div><div class="actions">${is("fellow") && x.status === "Requested" ? btn("Withdraw", "leaveWithdraw", { id: x.id }) : ""}${!is("fellow") && canReviewFellow(f.id) && x.status === "Requested" ? btn("Decide", "leaveDecide", { id: x.id }, "small primary") : ""}</div></div>`).join("") : empty("No leave recorded."),
        is("fellow") ? btn("Request leave", "leaveAdd", {}) : "",
      )}${card(
        "Sessions held",
        delivered.length
          ? `<div class="list">${delivered.map((x) => {
              const r = rec.find((a) => a.sessionId === x.id);
              return `<div class="row"><div class="grow"><h3>${h(fmtShort(x.date))} · ${h(x.title)}</h3>${r && (r.history || []).length ? `<div class="sub">Corrected: ${h(r.history.map((c) => c.from + " to " + c.to + " (" + c.reason + ")").join("; "))}</div>` : ""}</div><div>${r ? tag(r.status) : x.optional ? tag("Optional", "gray") : tag("Not recorded", "gray")}</div></div>`;
            }).join("")}</div>`
          : empty("No sessions held yet."),
      )}</div>`
    );
  }
  function portfolioTab(f) {
    return `<div class="notice">A one-page summary of the year so far: attendance, assessments, competency passport, logbook totals, milestones and feedback. Print it or save it as PDF for your mentor, the committee or the RGUHS file.</div>${btn("Print the portfolio", "printPortfolio", { id: f.id }, "primary")}`;
  }
  function progressPage(f, self) {
    const tab = route.tab || "assessments";
    const list = [
      ["assessments", "Assessments"],
      ["passport", "EPA passport"],
      ["feedback", "Feedback"],
      ["plan", "Year plan"],
      ["attendance", "Attendance and leave"],
      ["portfolio", "Portfolio"],
    ];
    if (!self && !canReviewFellow(f.id)) list.splice(2, 4);
    const body = { assessments: assessmentsTab, passport: passportTab, feedback: feedbackTab, plan: planTab, attendance: attendanceTab, portfolio: portfolioTab }[tab] || assessmentsTab;
    const mentor = nameOf(f.mentorId);
    return (
      pageHead(self ? "My progress" : "Fellow", h(f.name), "Mentor: " + h(mentor) + " · " + h(batch(f.batchId).label), self ? "" : btn("All fellows", "nav", { page: "fellows" })) +
      tabs(list, tab) +
      body(f)
    );
  }

  // ------------------------------------------------------------ supervision
  function supervisionPage() {
    const fellowView = is("fellow");
    const list = (S.supervision || []).filter((x) => (fellowView ? x.fellowId === me().id : canReviewFellow(x.fellowId))).sort((a, z) => (z.date || "").localeCompare(a.date || ""));
    const row = (x) => {
      const acts = [];
      const mentor = !fellowView && canReviewFellow(x.fellowId);
      if (mentor && x.status === "Requested") acts.push(btn("Schedule", "supSchedule", { id: x.id }, "small primary"));
      if (mentor && x.status === "Scheduled") acts.push(btn("Record meeting", "supComplete", { id: x.id }, "small primary"));
      if (x.status === "Action open" && (fellowView || mentor)) acts.push(btn("Update progress", "supProgress", { id: x.id }));
      if (mentor && x.status === "Awaiting follow-up") acts.push(btn("Follow up", "supClose", { id: x.id }, "small primary"));
      return `<div class="row">${dbox(x.actualDate || x.date)}<div class="grow"><h3>${fellowView ? "Meeting with your mentor" : h(nameOf(x.fellowId))}${x.slot ? " · " + h(x.slot) : ""}</h3><p class="sub"><b>Agenda:</b> ${h(x.agenda)}</p>${x.summary ? `<p class="sub"><b>Summary:</b> ${h(x.summary)}</p><p class="sub"><b>Action (${h(x.owner)}):</b> ${h(x.action)}, by ${h(fmtShort(x.due))}</p>` : ""}${x.progress ? `<p class="sub"><b>Progress:</b> ${h(x.progress)}</p>` : ""}${x.followUp ? `<p class="sub"><b>Follow-up:</b> ${h(x.followUp)}</p>` : ""}${tag(x.status)}</div><div class="actions">${acts.join("")}</div></div>`;
    };
    return (
      pageHead(
        "Supervision",
        fellowView ? "Supervision with your mentor" : "Supervision with your mentees",
        "Monthly 30 minutes with your mentor, plus the weekly hour with the posting consultant. Agree one action and check it next time.",
        fellowView ? btn("Request a meeting", "supRequest", {}, "primary") : myMentees().length || admin() ? btn("Plan a meeting", "supPlan", {}, "primary") : "",
      ) + card("", list.length ? `<div class="list">${list.map(row).join("")}</div>` : empty("No supervision meetings yet."))
    );
  }
  // ------------------------------------------------------------ hub: staff pages
  function queue() {
    const items = [];
    const add = (group, text, action) => items.push({ group, text, action });
    const t = today();
    if (teach())
      for (const r of (S.requests || []).filter((x) => x.status === "Requested" && (x.assessorId === me().id || !x.assessorId)))
        add("Assessments requested", `${nameOf(r.fellowId)}: ${r.label}${r.note ? " (" + r.note + ")" : ""}${r.assessorId ? "" : " · open to any assessor"}`, btn("Record", "obsAdd", { fellow: r.fellowId, slot: r.slotId, request: r.id }, "small primary"));
    for (const o of (S.observations || []).filter((o) => o.status === "Acknowledged" && (o.reviewerId === me().id || canReviewFellow(o.fellowId)) && !(S.ratings || []).some((r) => r.evidence === o.id)))
      add("EPA judgements to consider", `${nameOf(o.fellowId)}: ${o.method}, ${fmtShort(o.date)} (observed level ${o.level})`, btn("Judge", "judge", { id: o.id }));
    for (const x of (S.logs || []).filter((x) => x.status === "Submitted" && canReviewFellow(x.fellowId)))
      add("Log entries to review", `${nameOf(x.fellowId)}: ${x.category}, ${fmtShort(x.date)}${x.question ? " · question: " + x.question : ""}`, btn("Review", "logReview", { id: x.id }, "small primary"));
    for (const x of (S.milestones || []).filter((x) => x.status === "Submitted" && canReviewFellow(x.fellowId))) add("Milestones to review", `${nameOf(x.fellowId)}: ${x.title}`, btn("Review", "msReview", { id: x.id }));
    for (const x of (S.goals || []).filter((x) => x.status === "Submitted" && canReviewFellow(x.fellowId))) add("Goals to review", `${nameOf(x.fellowId)}: ${x.title}`, btn("Review", "goalReview", { id: x.id }));
    for (const x of (S.placements || []).filter((x) => x.status === "Submitted" && canReviewFellow(x.fellowId))) add("Postings to verify", `${nameOf(x.fellowId)}: ${x.service}`, btn("Verify", "plReview", { id: x.id }));
    for (const x of (S.examPractice || []).filter((x) => x.status === "Submitted" && canReviewFellow(x.fellowId))) add("Exam practice to review", `${nameOf(x.fellowId)}: ${x.topic}`, btn("Review", "exReview", { id: x.id }));
    for (const x of (S.leave || []).filter((x) => x.status === "Requested" && canReviewFellow(x.fellowId))) add("Leave requests", `${nameOf(x.fellowId)}: ${fmtShort(x.from)} to ${fmtShort(x.to)} (${x.type})`, btn("Decide", "leaveDecide", { id: x.id }, "small primary"));
    for (const x of (S.supervision || []).filter((x) => canReviewFellow(x.fellowId) && ["Requested", "Awaiting follow-up"].includes(x.status)))
      add("Supervision", `${nameOf(x.fellowId)}: ${x.status === "Requested" ? "meeting requested for " + fmtShort(x.date) : "action ready for follow-up"}`, x.status === "Requested" ? btn("Schedule", "supSchedule", { id: x.id }) : btn("Follow up", "supClose", { id: x.id }));
    const mine = (S.sessions || []).filter((x) => x.canTeach && (is("director", "deputy", "coordinator") || x.ownerId === me().id));
    for (const x of mine.filter((x) => x.status === "Awaiting confirmation")) add("Sessions to confirm", `${fmtShort(x.date)}: ${x.title}`, btn("Confirm held", "deliver", { id: x.id }, "small teal"));
    for (const x of mine.filter((x) => x.state === "Delivered" && !x.optional && missingAttendance(x).length)) add("Attendance to record", `${fmtShort(x.date)}: ${x.title} (${missingAttendance(x).length} not recorded)`, btn("Attendance", "attendance", { id: x.id }));
    if (is("director", "deputy", "coordinator", "faculty")) for (const r of (S.materials || []).filter((r) => r.status === "Suggested")) add("Suggested readings", `${r.title} (from ${r.uploadedBy})`, btn("Approve", "readingApprove", { id: r.id }));
    if (is("director", "deputy", "coordinator")) {
      const b = batch();
      for (const it of (b.induction || []).filter((i) => i.due <= t && !(S.readiness || []).some((r) => r.itemId === i.id && r.batchId === b.id && r.status === "Ready")))
        add("Induction checklist", `${it.title} (due ${fmtShort(it.due)}, ${it.owner})`, btn("Update", "readiness", { id: it.id }));
    }
    return items;
  }
  function missingAttendance(x) {
    return fellows().filter((f) => f.batchId === x.batchId && !(S.attendance || []).some((a) => a.sessionId === x.id && a.fellowId === f.id));
  }
  function waitingCount() {
    if (!S || !S.actor) return 0;
    return is("fellow") ? waitingFellow(me()).length : queue().length;
  }
  function fellowSummary(f) {
    const t = today();
    const slots = W.slotsFor(S, f, t);
    const pass = W.passportFor(S, f, t);
    const att = W.attendanceFor(S, f);
    const logs = (S.logs || []).filter((x) => x.fellowId === f.id && x.status !== "Draft");
    return {
      f,
      done: slots.filter((x) => x.status === "Completed").length,
      total: slots.length,
      overdue: slots.filter((x) => x.status === "Overdue").length,
      atTarget: pass.filter((p) => p.target && (p.committee?.level || p.judgement?.level || 0) >= p.target).length,
      targets: pass.filter((p) => p.target).length,
      att,
      lastLog: logs.map((x) => x.date).sort().pop() || "",
      cases: logs.reduce((n, x) => n + (x.count || 1), 0),
    };
  }
  function todayStaff() {
    const items = queue();
    const groups = {};
    items.forEach((i) => (groups[i.group] ||= []).push(i));
    const t = today();
    const b = batch();
    const q = quarterNow(b);
    const upcoming = (S.sessions || []).filter((x) => x.date >= t && x.date <= W.addDays(t, 14) && (x.ownerId === me().id || is("coordinator", "director", "deputy")) && !W.NON_TEACHING.includes(x.state)).sort((a, z) => (a.date + a.slot).localeCompare(z.date + z.slot));
    const health = admin() || is("faculty") ? (admin() ? fellows() : myMentees()).map(fellowSummary) : [];
    return (
      `<section class="hero"><div><div class="eyebrow">${h(b.label)} · Quarter ${q.n}: ${h(q.label)}</div><h1>${h(me().name)}</h1><p>${items.length ? items.length + " thing" + (items.length > 1 ? "s" : "") + " waiting for you." : "Nothing waiting for you."}</p><div class="btn-row">${teach() ? btn("Record an assessment", "obsAdd", {}, "secondary") : ""}${btn("Calendar", "nav", { page: "calendar" }, "secondary")}</div></div><div class="hero-side"><div class="eyebrow">Today</div><div class="big">${h(fmtLong(t))}</div></div></section>` +
      (items.length
        ? Object.entries(groups)
            .map(([g, list]) => card(h(g) + ` <span class="tag gray">${list.length}</span>`, `<div class="list">${list.map((i) => `<div class="row"><div class="grow">${h(i.text)}</div><div class="actions">${i.action}</div></div>`).join("")}</div>`))
            .join(`<div class="gap"></div>`)
        : card("Waiting for you", empty("All clear."))) +
      `<div class="gap"></div>` +
      (health.length
        ? card(
            admin() ? "Fellows at a glance" : "Your mentees",
            table(
              ["Fellow", "Attendance", "Assessments", "EPAs at this quarter's target", "Cases logged", "Last log", ""],
              health.map((x) => [
                h(x.f.name),
                x.att.pct === null ? "None yet" : x.att.pct + "%",
                `${x.done} of ${x.total}${x.overdue ? " " + tag(x.overdue + " overdue", "bad") : ""}`,
                `${x.atTarget} of ${x.targets}`,
                x.cases,
                h(x.lastLog ? fmtShort(x.lastLog) : "None"),
                btn("Open", "openFellow", { id: x.f.id }),
              ]),
            ),
          ) + `<div class="gap"></div>`
        : "") +
      card("Your teaching in the next two weeks", `<div class="list">${upcoming.map(sessionRow).join("") || empty("Nothing scheduled.")}</div>`)
    );
  }
  function fellowsPage() {
    const list = fellows().sort((a, z) => (a.mentorId === me().id ? -1 : 0) - (z.mentorId === me().id ? -1 : 0) || a.name.localeCompare(z.name));
    return (
      pageHead("Fellows", "Fellows in " + h(batch().label), "Open a fellow to see their schedule, passport, feedback and year plan. Any faculty member or assessor can record an assessment for any fellow; reviews stay with the mentor.", teach() ? btn("Record an assessment", "obsAdd", {}, "primary") : "") +
      card(
        "",
        table(
          ["Fellow", "Mentor", "Attendance", "Assessments", ""],
          list.map((f) => {
            const s = canReviewFellow(f.id) ? fellowSummary(f) : null;
            return [`<b>${h(f.name)}</b>${f.mentorId === me().id ? " " + tag("Your mentee", "teal") : ""}`, h(nameOf(f.mentorId)), s ? (s.att.pct === null ? "None yet" : s.att.pct + "%") : "", s ? `${s.done} of ${s.total}${s.overdue ? " " + tag(s.overdue + " overdue", "bad") : ""}` : "", btn("Open", "openFellow", { id: f.id }) + (teach() ? " " + btn("Record", "obsAdd", { fellow: f.id }) : "")];
          }),
          "No fellows registered yet.",
        ),
      )
    );
  }
  function fellowPage() {
    const f = user(route.fellow);
    if (!f) return empty("Fellow not found.") + btn("All fellows", "nav", { page: "fellows" });
    if (canReviewFellow(f.id)) return progressPage(f, false);
    const reqs = (S.requests || []).filter((r) => r.fellowId === f.id && r.status === "Requested");
    const mineObs = (S.observations || []).filter((o) => o.fellowId === f.id && o.reviewerId === me().id);
    return (
      pageHead("Fellow", h(f.name), "Mentor: " + h(nameOf(f.mentorId)) + ". You can record assessments for this fellow; their wider record stays with the mentor.", btn("Record an assessment", "obsAdd", { fellow: f.id }, "primary") + btn("All fellows", "nav", { page: "fellows" })) +
      card("Open requests", reqs.length ? `<div class="list">${reqs.map((r) => `<div class="row"><div class="grow"><h3>${h(r.label)}</h3><div class="sub">${r.assessorId ? "Asked: " + h(nameOf(r.assessorId)) : "Open to any assessor"}${r.note ? " · " + h(r.note) : ""}</div></div><div class="actions">${btn("Record", "obsAdd", { fellow: f.id, slot: r.slotId, request: r.id }, "small primary")}${r.assessorId === me().id ? btn("Return", "requestReturn", { id: r.id }) : ""}</div></div>`).join("")}</div>` : empty("No open requests.")) +
      `<div class="gap"></div>` +
      card("Assessments you recorded", mineObs.length ? `<div class="list">${mineObs.map(obsRow).join("")}</div>` : empty("None yet."))
    );
  }

  // ------------------------------------------------------------ teaching
  function teachingPage() {
    const all = is("director", "deputy", "coordinator");
    const b = batch();
    const mine = (S.sessions || []).filter((x) => x.batchId === b.id && (all || x.ownerId === me().id) && !W.NON_TEACHING.includes(x.state));
    const awaiting = mine.filter((x) => x.status === "Awaiting confirmation");
    const noAtt = mine.filter((x) => x.state === "Delivered" && !x.optional && missingAttendance(x).length);
    const upcoming = mine.filter((x) => x.state === "Planned" && x.date >= today()).slice(0, 12);
    const held = mine.filter((x) => x.state === "Delivered").sort((a, z) => z.date.localeCompare(a.date));
    const fbRow = (x) => {
      const fb = x.feedbackSummary;
      return [h(fmtShort(x.date)), h(x.title), fb && fb.count ? `${fb.useful} / 5 (${fb.count})` : `<span class="muted">None</span>`, fb && fb.comments.length ? fb.comments.map(h).join("<br>") : "", btn("Details", "session", { id: x.id })];
    };
    return (
      pageHead(all ? "Teaching and attendance" : "Your teaching", all ? "Sessions and attendance" : "Your sessions", "Confirm each session once it is held, then mark attendance for all fellows on one screen. Mistakes can be corrected by the programme director, with a reason.") +
      `<div class="grid four">${metric(awaiting.length, "Waiting to be confirmed")}${metric(noAtt.length, "Held, attendance missing")}${metric(held.length, "Held this year")}${metric(upcoming.length, "Coming up")}</div>` +
      card("Waiting to be confirmed", `<div class="list">${awaiting.map(sessionRow).join("") || empty("None.")}</div>`) +
      `<div class="gap"></div>` +
      card("Attendance still to record", `<div class="list">${noAtt.map(sessionRow).join("") || empty("None.")}</div>`) +
      `<div class="gap"></div>` +
      card("What fellows said (two-question feedback, anonymous)", table(["Date", "Session", "Usefulness", "Suggestions", ""], held.map(fbRow), "No sessions held yet.")) +
      `<div class="gap"></div>` +
      card("Coming up", `<div class="list">${upcoming.map(sessionRow).join("") || empty("Nothing scheduled.")}</div>`)
    );
  }
  // ------------------------------------------------------------ programme administration
  let publishedExport = null;
  function baseExport() {
    if (!publishedExport) publishedExport = W.exportProgramme(W.initial(null, false, PUBLISHED), PUBLISHED.updated);
    return publishedExport;
  }
  function programmeDiff() {
    if (LIVE) return null;
    const now = W.exportProgramme(state, PUBLISHED.updated),
      base = baseExport();
    const byId = (arr) => new Map(arr.map((x) => [x.id, JSON.stringify(x)]));
    const cmp = (a, b) => {
      const A = byId(a),
        B = byId(b);
      let added = 0,
        changed = 0,
        removed = 0;
      for (const [k, v] of A) if (!B.has(k)) added++;
      else if (B.get(k) !== v) changed++;
      for (const k of B.keys()) if (!A.has(k)) removed++;
      return { added, changed, removed };
    };
    const sections = ["settings", "links", "rhythm", "privacy", "committee", "batches", "epas", "currentBatch"].filter((k) => JSON.stringify(now[k]) !== JSON.stringify(base[k]));
    return { sessions: cmp(now.sessions, base.sessions), library: cmp(now.library, base.library), sections, now };
  }
  function publishTab() {
    if (LIVE)
      return card(
        "Publish the public programme page",
        `<p>The public GitHub page shows the calendar, reading library and year plan. To update it from the live hub, download both files and upload them to the GitHub repository (Add file, then Upload files).</p><div class="btn-row"><a class="btn primary" href="/api/programme-file" download="programme.js">Download programme.js</a>${btn("Download calendar.ics", "icsDownload", {}, "")}${admin() ? `<a class="btn" href="/api/export" download="cap records export.json">Export all records (restricted)</a>` : ""}</div>`,
      );
    const d = programmeDiff();
    const describe = (x, what) => {
      const parts = [x.added && x.added + " added", x.changed && x.changed + " changed", x.removed && x.removed + " removed"].filter(Boolean);
      return parts.length ? what + ": " + parts.join(", ") : "";
    };
    const changes = [describe(d.sessions, "Sessions"), describe(d.library, "Readings"), d.sections.length ? "Year plan: " + d.sections.join(", ") : ""].filter(Boolean);
    const lib = d.now.library;
    return (
      card(
        "Publish to GitHub",
        `${changes.length ? `<div class="notice warn"><b>Not yet published:</b> ${h(changes.join("; "))}.</div>` : `<div class="notice good">Everything here matches the published programme file.</div>`}
        <ol><li>Download the two files below.</li><li>On GitHub, open the repository for this site and choose <b>Add file</b>, then <b>Upload files</b>.</li><li>Drop in <b>programme.js</b> and <b>calendar.ics</b>, replacing the old ones, and press <b>Commit changes</b>.</li><li>The public page and every subscribed calendar update within a few minutes.</li></ol>
        <div class="btn-row">${btn("Download programme.js", "downloadProgramme", {}, "primary")}${btn("Download calendar.ics", "icsDownload", {}, "")}${btn("Download both as a zip", "downloadBoth", {}, "")}</div>
        <p class="sub mt10">Only the calendar, readings shared with everyone, and the year plan go into the file. Fictional fellows, attendance and records never leave this browser. ${lib.length} reading${lib.length === 1 ? "" : "s"} will be published.</p>`,
      ) +
      `<div class="gap"></div>` +
      card("Start the preview again", `<p>Throws away fictional records and any unpublished changes in this browser, then reloads the published programme.</p>${btn("Reset the preview", "resetPreview", {}, "danger")}`)
    );
  }
  function planTabAdmin() {
    const b = batch(),
      A = admin();
    const L = P().links;
    const edit = (act, data = {}) => btn("Edit", act, data);
    const ms = (b.milestones || []).slice().sort((a, z) => a.due.localeCompare(z.due));
    return (
      `<div class="grid two">${card(
        "Batch and quarters",
        `<p><b>${h(b.label)}</b>: ${h(fmtRange(b.start, b.end))}</p>${table(["Quarter", "Dates", "Feedback opens"], b.quarters.map((q) => [h(q.n + ". " + q.label), h(fmtShort(q.start) + " to " + fmtShort(q.end)), h(fmtShort(q.reviewFrom))]))}`,
        A ? edit("batchEdit") : "",
      )}${card(
        "Settings",
        `<dl class="kv"><dt>Research project</dt><dd>${P().settings.researchRequired ? "Required for every fellow" : "Optional"}${!P().settings.researchRequired ? `<div class="sub">The LIC curriculum lists at least one manuscript and one presentation. Make research required to match it.</div>` : ""}</dd><dt>Attendance target</dt><dd>${P().settings.attendanceTarget}%</dd><dt>Centre visits</dt><dd>${P().settings.visitTarget} suggested</dd></dl>`,
        A ? edit("settingsEdit") : "",
      )}</div>` +
      `<div class="grid two">${card(
        "Links and weekly rhythm",
        `<dl class="kv"><dt>Logbook form</dt><dd>${L.eLogbook ? link("Open", L.eLogbook) : "Not set"}</dd><dt>Shared folder</dt><dd>${L.sharedFolder ? link("Open", L.sharedFolder) : "Not set"}</dd><dt>Handbook</dt><dd>${L.handbook ? link("Open", L.handbook) : "Not set"}</dd><dt>Parent feedback form</dt><dd>${L.parentFeedbackForm ? link("Open", L.parentFeedbackForm) : "Not set"}</dd><dt>Rhythm</dt><dd>${h(P().rhythm)}</dd></dl>`,
        edit("linksEdit"),
      )}${card("Exit examination dates", table(["Component", "Date", "Note"], P().exams.map((c) => [h(c), h(S.examDates?.[c]?.date ? fmt(S.examDates[c].date) : "Not set"), h(S.examDates?.[c]?.note || "")])), edit("examEdit"))}</div>` +
      (A
        ? card("Competency targets by quarter", table(["EPA", "Q1", "Q2", "Q3", "Q4"], P().epas.map((e) => [h("EPA " + (e.id + 1) + ": " + e.title), ...[1, 2, 3, 4].map((q) => (e.targets?.[q] ? "Level " + e.targets[q] : "Not set"))])), edit("targetsEdit")) +
          `<div class="gap"></div>` +
          card(
            "Milestones",
            table(["Due", "Milestone", "Area", "Status", ""], ms.map((m) => [h(fmtShort(m.due)), h(m.title), h(m.group), tag(m.status, m.status === "Suggested" ? "gold" : undefined), btn("Edit", "msEdit", { id: m.id }) + " " + btn("Remove", "msRemove", { id: m.id }, "small danger")])),
            btn("Add milestone", "msEdit", {}),
          ) +
          `<div class="gap"></div>` +
          card("Focus notes for assessments", `<p class="sub">Short notes shown to fellows next to each scheduled assessment, such as "Risk case" for a CBD.</p>${table(["Item", "Focus"], Object.entries(b.slotFocus || {}).map(([k, v]) => [h(k), h(v)]), "No focus notes.")}`, edit("focusEdit")) +
          `<div class="gap"></div><div class="grid two">${card("Fellowship committee", `<p>${h(P().committee?.note || "")}</p><ul>${(P().committee?.members || []).map((m) => `<li>${h(m)}</li>`).join("")}</ul>`, edit("committeeEdit"))}${card("Privacy notice", `<p class="sub">${h(P().privacy)}</p>`, edit("privacyEdit"))}</div>`
        : "")
    );
  }
  function checklistTab() {
    const b = batch();
    const rows = (b.induction || []).map((i) => {
      const r = (S.readiness || []).find((x) => x.itemId === i.id && x.batchId === b.id);
      return [h(fmtShort(i.due)), h(i.title), h(i.owner), r ? tag(r.status, r.status === "Ready" ? "good" : r.status === "Needs follow-up" ? "bad" : "warn") + (r.note ? `<div class="sub">${h(r.note)}</div>` : "") : tag("Not started", "gray"), btn("Update", "readiness", { id: i.id }) + " " + btn("Edit", "indEdit", { id: i.id }) + " " + btn("Remove", "indRemove", { id: i.id }, "small danger")];
    });
    return card("Induction and readiness checklist", table(["Due", "Item", "Owner", "Status", ""], rows), btn("Add item", "indEdit", {}));
  }
  function accountsTab() {
    const users = (S.users || []).slice().sort((a, z) => W.ROLES.indexOf(z.role) - W.ROLES.indexOf(a.role) || a.name.localeCompare(z.name));
    const bs = P().batches;
    return (
      card(
        "Accounts",
        (LIVE ? `<p class="sub">Each person signs in with their St. John's Microsoft account. Register them with the Entra object ID from IT; an email address alone is not enough.</p>` : `<p class="sub">Fictional accounts for the preview. In the live hub, each person signs in with their St. John's Microsoft account.</p>`) +
          table(
            ["Name", "Role", "Batch", "Mentor", "Status", ""],
            users.map((u) => [h(u.name), h(W.ROLE_LABEL[u.role]), h(u.role === "fellow" ? W.batchById(S, u.batchId).label : ""), h(u.role === "fellow" ? nameOf(u.mentorId) : ""), u.active ? tag("Active", "good") : tag("Inactive", "gray"), u.role === "director" ? "" : btn("Edit", "userEdit", { id: u.id })]),
          ),
        btn("Add account", "userEdit", {}, "small primary"),
      ) +
      `<div class="gap"></div>` +
      card(
        "Batches",
        table(["Batch", "Dates", "Fellows", ""], bs.map((b) => [h(b.label) + (b.id === P().currentBatch ? " " + tag("Current", "teal") : ""), h(fmtRange(b.start, b.end)), (S.users || []).filter((u) => u.role === "fellow" && u.batchId === b.id).length, b.id === P().currentBatch ? "" : btn("Make current", "batchActivate", { id: b.id })])),
        btn("Start a new batch", "batchCreate", {}),
      )
    );
  }
  function alumniTab() {
    const formers = (S.users || []).filter((u) => u.role === "fellow");
    const rows = (S.alumni || []).slice().sort((a, z) => z.date.localeCompare(a.date)).map((x) => [h(nameOf(x.userId)), h(x.checkpoint), h(fmtShort(x.date)), h(x.workplace), h(x.role), h(x.services), h(x.papers)]);
    return card(
      "Alumni outcomes",
      `<p class="sub">Where former fellows work, the services they started and what they published, recorded at exit, one year and three years. Admins only.</p>` + table(["Fellow", "When", "Date", "Workplace", "Role", "Services started", "Papers and talks"], rows, "No alumni records yet."),
      formers.length ? btn("Add record", "alumniAdd", {}) : "",
    );
  }
  function auditTab() {
    return card("Audit trail (latest 150)", table(["When", "Who", "Action"], (S.audit || []).map((a) => [h(a.when.slice(0, 16).replace("T", " ")), h(a.actor + " (" + W.ROLE_LABEL[a.role] + ")"), h(a.description || a.op)])));
  }
  function programmePage() {
    const A = admin();
    const list = [["publish", LIVE ? "Publish and export" : "Publish"], ["plan", "Year plan"], ["checklist", "Checklist"], ...(A ? [["accounts", "Accounts and batches"], ["alumni", "Alumni"], ["audit", "Audit"]] : [])];
    const tab = list.some(([id]) => id === route.tab) ? route.tab : "publish";
    const body = { publish: publishTab, plan: planTabAdmin, checklist: checklistTab, accounts: accountsTab, alumni: alumniTab, audit: auditTab }[tab];
    return pageHead("Programme", "Run the programme", "Year plan, checklists, accounts and publishing. Calendar sessions are edited from the calendar.") + tabs(list, tab) + body();
  }

  // ------------------------------------------------------------ reports
  function monthsSoFar(b) {
    return W.monthsOf(b).filter((m) => m.from <= today());
  }
  function inspectionHtml() {
    const b = batch();
    const fs = fellows();
    const showFellows = admin();
    const months = monthsSoFar(b);
    const ses = (S.sessions || []).filter((x) => x.batchId === b.id);
    const held = (x) => x.state === "Delivered" || (x.state === "Planned" && x.date < today());
    const acad = P().licAcademic || [];
    const monthRows = months.map((m) => [h(m.label), ...acad.map((a) => {
      const n = ses.filter((x) => x.kind === a.kind && x.date >= m.from && x.date <= m.to && held(x)).length;
      return n >= a.perMonth ? String(n) : `<b class="bad-text">${n}</b>`;
    })]);
    const flags = [];
    if (!P().settings.researchRequired) flags.push("Research is set as optional, but the LIC curriculum lists at least one manuscript and one presentation.");
    acad.forEach((a) => {
      const short = months.filter((m) => ses.filter((x) => x.kind === a.kind && x.date >= m.from && x.date <= m.to && held(x)).length < a.perMonth).map((m) => m.label);
      if (short.length) flags.push(a.kind + " below the LIC frequency (" + a.lic.toLowerCase() + ") in: " + short.join(", ") + ".");
    });
    const uncovered = P().modules.filter((m) => !ses.some((x) => (x.modules || []).includes(m.id) && !W.NON_TEACHING.includes(x.state)));
    if (uncovered.length) flags.push(uncovered.length + " curriculum modules have no session yet: " + uncovered.map((m) => m.id).join(", ") + ".");
    const fellowRows = showFellows
      ? fs.map((f) => {
          const s = fellowSummary(f);
          if (s.att.pct !== null && s.att.pct < P().settings.attendanceTarget) flags.push(f.name + ": attendance " + s.att.pct + "%, below the " + P().settings.attendanceTarget + "% target.");
          if (s.overdue) flags.push(f.name + ": " + s.overdue + " overdue assessment" + (s.overdue > 1 ? "s" : "") + ".");
          const subs = (S.milestones || []).filter((x) => x.fellowId === f.id && x.status === "Reviewed").length;
          return [h(f.name), s.att.pct === null ? "None" : s.att.pct + "%", `${s.done} of ${s.total}`, String(s.overdue), String(s.cases), `${subs} of ${(b.milestones || []).filter((m) => m.status === "Required" || (m.group === "Research" && P().settings.researchRequired)).length}`, `${s.atTarget} of ${s.targets}`];
        })
      : [];
    const byKind = W.KINDS.map((k) => [k, ses.filter((x) => x.kind === k && held(x)).length, ses.filter((x) => x.kind === k && !W.NON_TEACHING.includes(x.state)).length]).filter(([, a, z]) => z);
    return `<h1>${h(P().programmeName)}</h1><p>${h(P().institution)} · ${h(P().university)} · ${h(b.label)} · report date ${h(fmt(today()))}</p>
      <div class="grid four">${metric(fs.length, "Fellows")}${metric(ses.filter(held).length, "Sessions held")}${metric(ses.filter((x) => x.state === "Planned" && x.date >= today()).length, "Sessions planned")}${metric((S.materials || []).filter((r) => r.status === "Published" && !r.withdrawn).length, "Readings in the library")}</div>
      ${card("Points to note", flags.length ? `<ul>${flags.map((f) => `<li>${h(f)}</li>`).join("")}</ul>` : empty("Nothing flagged."))}
      <div class="gap"></div>${card("Academic activities by month against the LIC curriculum", table(["Month", ...acad.map((a) => h(a.kind + " (" + a.lic + ")"))], monthRows, "The batch has not started."))}
      <div class="gap"></div>${card("Teaching by type", table(["Type", "Held so far", "Planned for the year"], byKind.map(([k, a, z]) => [h(k), a, z])))}
      ${showFellows ? `<div class="gap"></div>${card("Fellows", table(["Fellow", "Attendance", "Assessments done", "Overdue", "Cases logged", "Required milestones reviewed", "EPAs at target"], fellowRows))}` : ""}
      <div class="gap"></div>${card("Curriculum coverage", table(["Module", "Sessions"], P().modules.map((m) => [h(m.id + ". " + m.title), ses.filter((x) => (x.modules || []).includes(m.id) && !W.NON_TEACHING.includes(x.state)).length || `<b class="bad-text">0</b>`])))}`;
  }
  function digestText() {
    const t = today(),
      b = batch();
    const [ws, we] = weekOf(t);
    const [ns, ne] = weekOf(W.addDays(we, 1));
    const sessions = (S.sessions || []).filter((x) => x.batchId === b.id && x.date >= ns && x.date <= ne && !W.NON_TEACHING.includes(x.state)).sort((a, z) => (a.date + a.slot).localeCompare(z.date + z.slot));
    const lines = ["CAP Fellowship: the week of " + fmtLong(ns), ""];
    if (!sessions.length) lines.push("No sessions next week.");
    for (const x of sessions) {
      lines.push(fmt(x.date) + ", " + x.slot + ": " + x.title + (x.lead ? " (" + x.lead + ")" : "") + (x.presenter && !/^(All fellows|Faculty-led)$/.test(x.presenter) ? ". Presenting: " + x.presenter : ""));
      for (const r of readingsFor(x.id)) lines.push("   Reading: " + r.title + (r.url ? " " + r.url : ""));
    }
    lines.push("", "Full calendar and reading library: " + location.href.split("#")[0]);
    if (P().links.eLogbook) lines.push("Logbook form: " + P().links.eLogbook);
    return lines.join("\n");
  }
  function cardsHtml() {
    const url = P().links.parentFeedbackForm;
    const fs = fellows();
    if (!url) return `<div class="notice warn">Add the parent feedback form link first (Programme, Year plan, Links). A three-question Microsoft Form inside the St. John's account keeps responses in the institution.</div>`;
    return `<div class="grid two">${fs
      .map((f, i) => `<div class="qr-card">${T.qrSvg(url)}<div><div class="eyebrow">St. John's Medical College · Child and Adolescent Psychiatry</div><h3>How did today's doctor do?</h3><p class="sub">Scan to answer three questions. It takes two minutes and you do not give your name.</p><p><b>Doctor code: F${i + 1}</b></p><small>${h(f.name)}</small></div></div>`)
      .join("")}</div>`;
  }
  function reportsPage() {
    const list = [["inspection", "Inspection report"], ["digest", "Weekly email"], ["cards", "Parent feedback cards"]];
    const tab = list.some(([id]) => id === route.tab) ? route.tab : "inspection";
    let body = "";
    if (tab === "inspection")
      body = `<div class="notice">One page for an RGUHS or LIC inspection: what the curriculum asks for against what has happened. ${admin() ? "Fellow-level figures are included because you are signed in as the director." : "Fellow-level figures are shown to the programme director only."}</div><div class="btn-row mb14">${btn("Print or save as PDF", "printReport", {}, "primary")}</div>` + inspectionHtml();
    if (tab === "digest")
      body = card(
        "Next week, ready to send",
        `<p class="sub">Copy this into an email or WhatsApp message to fellows and faculty, or open it straight in your email app.</p><textarea id="digest-text" class="digest-box" rows="14">${h(digestText())}</textarea><div class="btn-row mt8">${btn("Copy", "copyDigest", {}, "primary")}${btn("Open in email", "mailDigest", {}, "")}</div>`,
      );
    if (tab === "cards") body = `<div class="notice">Print these cards for the OPD. Families scan the code after a consultation; the form asks three questions and the doctor code. Enter each quarter's pooled results under the fellow's Feedback tab.</div><div class="btn-row mb14">${btn("Print cards", "printCards", {}, "primary")}</div>` + cardsHtml();
    return pageHead("Reports", "Reports", "") + tabs(list, tab) + body;
  }

  // ------------------------------------------------------------ help
  function helpPage() {
    const r = role();
    const guide = {
      fellow: ["Log each case or group of similar cases with Log a case (four fields).", "Request assessments from your schedule under Progress; any faculty member or assessor can complete them.", "Read and acknowledge feedback when it arrives; then your assessor can record an EPA judgement.", "Give two-question feedback after sessions, request leave and supervision meetings here."],
      faculty: ["Today lists everything waiting for you: requested assessments, mentees' entries to review, sessions to confirm.", "Record an assessment for any fellow; reviews of logs, goals and milestones stay with the mentor.", "Confirm each session you teach, then mark attendance for all fellows at once."],
      assessor: ["Record observed therapy, DOPS or other assessments for any fellow from Fellows or from a request on Today.", "You see the assessments you recorded; the rest of a fellow's record stays with their mentor."],
      coordinator: ["Keep the calendar current, confirm sessions and record attendance.", "Use Programme to publish the calendar and reading list to the public page, and to keep the checklist moving.", "Reports has the weekly email and the inspection report."],
    };
    const g = guide[r] || ["Everything a faculty member can do, plus accounts, the year plan, committee reviews, corrections and the inspection report."];
    return (
      pageHead("Help", "How the hub works for you", "") +
      card("Your main tasks", `<ul>${g.map((x) => `<li>${h(x)}</li>`).join("")}</ul>`) +
      `<div class="gap"></div>` +
      card("The privacy rule", `<p>${h(P().privacy)}</p><p class="sub">The hub checks for common identifiers (phone numbers, hospital numbers, dates of birth, titles with names). It cannot catch everything, so mentors can remove text that slipped through.</p>`) +
      `<div class="gap"></div>` +
      card("On your phone", `<p>Open the hub in your phone's browser and choose Add to Home Screen. It then opens like an app, with the menu at the bottom.</p>`)
    );
  }

  const PAGES = {
    today: () => (is("fellow") ? todayFellow() : todayStaff()),
    calendar: () => (route.tab === "reading" ? readingPage() : route.tab === "coverage" ? coveragePage() : calendarPage()),
    log: logPage,
    progress: () => progressPage(me(), true),
    supervision: supervisionPage,
    fellows: fellowsPage,
    fellow: fellowPage,
    teaching: teachingPage,
    programme: programmePage,
    reports: reportsPage,
    help: helpPage,
  };

  // ------------------------------------------------------------ printing
  function printHtml(title, html) {
    printArea.innerHTML = `<div class="content">${html}</div>`;
    document.title = title;
    window.print();
    setTimeout(() => {
      document.title = "CAP Fellowship";
    }, 800);
  }
  function portfolioHtml(f) {
    const t = today();
    const s = fellowSummary(f);
    const pass = W.passportFor(S, f, t);
    const logs = (S.logs || []).filter((x) => x.fellowId === f.id && x.status !== "Draft");
    const cat = {};
    logs.forEach((x) => (cat[x.category] = (cat[x.category] || 0) + (x.count || 1)));
    const obs = (S.observations || []).filter((o) => o.fellowId === f.id).sort((a, z) => a.date.localeCompare(z.date));
    const fb = (S.feedback || []).filter((x) => x.fellowId === f.id);
    return `<h1>Portfolio: ${h(f.name)}</h1><p>${h(P().programmeName)} · ${h(P().institution)} · ${h(batch(f.batchId).label)} · printed ${h(fmt(t))}</p>
      <div class="grid four">${metric(s.att.pct === null ? "None" : s.att.pct + "%", "Attendance")}${metric(s.done + " of " + s.total, "Scheduled assessments")}${metric(s.cases, "Cases logged")}${metric(s.atTarget + " of " + s.targets, "EPAs at this quarter's target")}</div>
      ${card("Competency passport", passportTable(f, pass, true))}<div class="gap sm"></div>
      ${card("Assessments", table(["Date", "Method", "EPA", "Assessor", "Level observed"], obs.map((o) => [h(fmtShort(o.date)), h(o.method), h(epaTitle(o.epa)), h(o.reviewer), o.level])))}<div class="gap sm"></div>
      ${card("Logbook totals", table(["Category", "Cases"], Object.entries(cat).map(([k, v]) => [h(k), v])))}<div class="gap sm"></div>
      ${card("Quarterly feedback", table(["Quarter", "Going well", "To develop", "Action"], fb.map((x) => [x.quarter, h(x.strength), h(x.growth), h(x.action)])))}`;
  }
  // ------------------------------------------------------------ actions
  const LEVEL_OPTS = () => P().levels.slice(1).map((l, i) => [String(i + 1), i + 1 + ". " + l]);
  const fellowOpts = () => fellows().map((f) => [f.id, f.name]);
  const teacherOpts = () => teachers().map((u) => [u.id, u.name + " (" + W.ROLE_LABEL[u.role] + ")"]);
  const moduleOpts = () => P().modules.map((m) => [String(m.id), m.id + ". " + m.title]);
  const epaOpts = () => P().epas.map((e) => [String(e.id), "EPA " + (e.id + 1) + ": " + e.title]);
  const confirmField = () => (me().attestedAt ? "" : fSelect("Privacy", "confirm", [["", "Choose"], ["yes", "This contains no identifying information"]], "", { full: true }));
  const find = (arr, id) => (S[arr] || []).find((x) => x.id === id);
  // Only readings that are published to everyone ever go into a calendar file (it may be uploaded to GitHub).
  const publicReadings = (list) => (list || []).filter((r) => r.status === "Published" && !r.withdrawn && !r.demo && r.audience === "all" && r.source === "link");
  function confirmBox(title, text, label, fn, danger = true) {
    form({ title, intro: text, fields: [], submit: label, danger, onSubmit: fn });
  }
  function redactButtons(coll, x, fields) {
    if (!x || !canReviewFellow(x.fellowId) || is("fellow")) return "";
    return `<div class="btn-row mt10"><span class="sub">Remove text that could identify a child:</span>${fields.filter((f) => x[f]).map((f) => btn(f, "redact", { coll, id: x.id, field: f }, "small danger")).join("")}</div>`;
  }

  const ACTIONS = {
    nav: (d) => go(d.page, d.tab || "", { fellow: "" }),
    tab: (d) => go(route.page, d.tab),
    subtab: (d) => {
      (filters.read ||= {}).view = d.tab;
      render();
    },
    space: (d) => {
      route = { space: d.space, page: d.space === "programme" ? "week" : "today", tab: "", fellow: "" };
      go(route.page);
    },
    openFellow: (d) => go("fellow", "", { fellow: d.id }),
    refresh: async () => {
      await refreshLive();
      toast("Up to date.");
    },
    signout: async () => {
      await fetch("/api/logout", { method: "POST", headers: { "content-type": "application/json", "x-csrf-token": csrf }, body: "{}" });
      location.href = "/";
    },
    privacy: () => show("Privacy and data", `<p>${h(S.programme.privacy)}</p>`),
    attest: () =>
      form({
        title: "The privacy rule",
        intro: h(P().privacy),
        fields: [fNote("Confirm once. After this, logs and assessments no longer ask on every entry; the hub still checks for common identifiers.")],
        submit: "I will follow this rule",
        onSubmit: () => act("privacy.attest", {}).then(() => "Thank you."),
      }),

    // ---------------- calendar
    session: (d) => sessionDetails(d.id),
    sessionEdit: (d) => {
      const x = d.id ? sessionById(d.id) : null;
      const bs = P().batches;
      form({
        title: x ? "Edit session" : "Add a session",
        fields: [
          fDate("Date", "date", x?.date || today()),
          fText("Time", "slot", x?.slot || "09:00 to 10:00", { max: 80 }),
          fText("Title", "title", x?.title || "", { full: true, max: 200 }),
          fSelect("Type", "kind", W.KINDS, x?.kind || "Faculty teaching"),
          fText("Lead (as shown)", "lead", x?.lead || "", { max: 120 }),
          fSelect("Teacher account (confirms it and marks attendance)", "ownerId", [["", "Not assigned"], ...teacherOpts()], x?.ownerId || ""),
          fText("Presenter (as shown)", "presenter", x?.presenter || "All fellows", { max: 100 }),
          fChecks("Presenting fellows (can share the paper)", "presenterIds", fellowOpts(), x?.presenterIds || [], { half: true }),
          fChecks("Curriculum modules covered", "modules", moduleOpts(), (x?.modules || []).map(String)),
          fArea("Notes", "note", x?.note || "", { max: 400 }),
          `<label class="field"><span>Optional session</span><select name="optional"><option value="no">No</option><option value="yes"${x?.optional ? " selected" : ""}>Yes, attendance not counted</option></select></label>`,
          !x ? fSelect("Kind of entry", "state", [["Planned", "Teaching session"], ["Holiday / replaced", "Holiday or replaced"], ["No teaching / shadowing", "No teaching"]], "Planned") : "",
          bs.length > 1 ? fSelect("Batch", "batchId", bs.map((b) => [b.id, b.label]), x?.batchId || P().currentBatch) : "",
          x ? fText("Reason for the change", "reason", "", { full: true, max: 160, help: "Kept in the audit trail." }) : "",
        ],
        onSubmit: (p) => act("session.save", { ...p, id: x?.id, version: x?.version, optional: p.optional === "yes" }).then(() => (x ? "Session updated." : "Session added.")),
      });
    },
    deliver: (d) => {
      const x = sessionById(d.id);
      form({
        title: "Confirm the session was held",
        intro: h(x.title),
        fields: [fDate("Held on", "date", x.date <= today() ? x.date : today()), fText("Note (optional)", "reason", "", { max: 160 })],
        submit: "Confirm held",
        onSubmit: (p) => act("session.deliver", { id: x.id, version: x.version, ...p }).then(() => () => ACTIONS.attendance({ id: x.id })),
      });
    },
    attendance: (d) => {
      const x = sessionById(d.id);
      const fs = fellows().filter((f) => f.batchId === x.batchId);
      const rec = (S.attendance || []).filter((a) => a.sessionId === x.id);
      const onLeave = (f) => (S.leave || []).some((l) => l.fellowId === f.id && l.status === "Approved" && l.from <= x.date && l.to >= x.date);
      const fields = fs.map((f) => {
        const r = rec.find((a) => a.fellowId === f.id);
        if (r) return `<div class="field"><span>${h(f.name)}</span><div>${tag(r.status)} ${admin() ? btn("Correct", "attCorrect", { session: x.id, fellow: f.id }) : ""}</div></div>`;
        return fSelect(f.name, "att_" + f.id, W.ATTEND, onLeave(f) ? "On leave" : "Attended");
      });
      form({
        title: "Attendance",
        intro: h(fmtLong(x.date) + " · " + x.title),
        fields: fields.length ? fields : [fNote("No fellows in this batch.")],
        submit: "Save attendance",
        onSubmit: (p) => {
          const entries = Object.entries(p)
            .filter(([k]) => k.startsWith("att_"))
            .map(([k, v]) => ({ fellowId: k.slice(4), status: v }));
          if (!entries.length) return "Nothing new to save.";
          return act("attendance.bulk", { sessionId: x.id, entries }).then(() => "Attendance saved.");
        },
      });
    },
    attCorrect: (d) => {
      const x = sessionById(d.session);
      const r = (S.attendance || []).find((a) => a.sessionId === x.id && a.fellowId === d.fellow);
      form({
        title: "Correct attendance",
        intro: h(nameOf(d.fellow) + ", " + x.title + ". Currently: " + (r ? r.status : "not recorded") + "."),
        fields: [fSelect("Correct status", "status", W.ATTEND, r?.status === "Attended" ? "Not attended" : "Attended"), fText("Reason", "reason", "", { full: true, max: 160 })],
        onSubmit: (p) => act("attendance.correct", { sessionId: x.id, fellowId: d.fellow, ...p }).then(() => "Corrected; the change is kept in the record."),
      });
    },
    sessionFeedback: (d) => {
      const x = sessionById(d.id);
      form({
        title: "Two questions",
        intro: h(x.title) + ". Your teacher sees the answers without your name.",
        fields: [fSelect("How useful was it?", "useful", [["5", "5, very useful"], ["4", "4"], ["3", "3"], ["2", "2"], ["1", "1, not useful"]], "4", { full: true }), fArea("One thing to change", "improve", "", { max: 200 })],
        submit: "Send",
        onSubmit: (p) => act("session.feedback", { sessionId: x.id, ...p }).then(() => "Thank you."),
      });
    },
    sessionCancel: (d) => {
      const x = sessionById(d.id);
      form({ title: "Cancel session", intro: h(x.title), fields: [fText("Reason", "reason", "", { full: true, max: 160 })], submit: "Cancel session", danger: true, onSubmit: (p) => act("session.cancel", { id: x.id, version: x.version, ...p }).then(() => "Session cancelled.") });
    },
    sessionRestore: (d) => form({ title: "Restore session", fields: [fText("Reason", "reason", "", { full: true, max: 160 })], onSubmit: (p) => act("session.restore", { id: d.id, ...p }).then(() => "Restored.") }),
    sessionUndeliver: (d) => form({ title: "Mark as not held", intro: "Only possible before attendance is recorded.", fields: [fText("Reason", "reason", "", { full: true, max: 160 })], danger: true, onSubmit: (p) => act("session.undeliver", { id: d.id, ...p }).then(() => "Returned to planned.") }),
    education: (d) => {
      const x = sessionById(d.id),
        e = x.education || {};
      form({
        title: "Learning details",
        intro: h(x.title),
        fields: [fSelect("Main competency", "epa", epaOpts(), e.epa ?? 0, { full: true }), fText("Place", "location", e.location || "", { max: 100 }), fText("Group", "group", e.group || "All fellows", { max: 80 }), fArea("Learning objectives", "objectives", e.objectives || "", { max: 400 }), fArea("Preparation", "preparation", e.preparation || "", { max: 300 })],
        onSubmit: (p) => act("session.education", { id: x.id, ...p }).then(() => "Saved."),
      });
    },
    icsDownload: () => {
      const b = batch();
      T.download("calendar.ics", T.ics((S.sessions || []).filter((x) => x.batchId === b.id), { name: P().shortName + " " + b.label, readings: publicReadings(S.materials), site: location.href.split("#")[0] }), "text/calendar");
    },
    icsOne: (d) => {
      const x = sessionById(d.id);
      T.download("session.ics", T.ics([x], { name: P().shortName, readings: publicReadings(S.materials) }), "text/calendar");
    },
    icsSubscribe: () =>
      show(
        "Subscribe to the calendar",
        `<p>Your calendar app keeps this up to date by itself.</p><ol><li><b>Outlook:</b> Add calendar, Subscribe from web, paste the address.</li><li><b>Google Calendar</b> (on a computer): Other calendars, From URL, paste the address.</li><li><b>iPhone:</b> Settings, Calendar, Accounts, Add subscribed calendar.</li></ol><p><code>${h(icsUrl())}</code></p>`,
        btn("Copy the address", "copyIcs", {}, "primary"),
      ),
    copyIcs: () => navigator.clipboard.writeText(icsUrl()).then(() => toast("Address copied.")),

    // ---------------- reading
    readingAdd: (d) => {
      const presenterOf = (sid) => is("fellow") && (sessionById(sid)?.presenterIds || []).includes(me().id);
      const upcoming = (S.sessions || []).filter((x) => x.batchId === batch().id && !W.NON_TEACHING.includes(x.state)).sort((a, z) => a.date.localeCompare(z.date));
      const fileOk = LIVE && S.uploadsApproved && staff();
      const suggest = is("fellow") && !(d.session && presenterOf(d.session));
      form({
        title: suggest ? "Suggest a reading" : "Add a reading",
        intro: suggest ? "Your suggestion goes to faculty for approval. Presenting fellows publish directly for their own session." : "Links work best: DOI, PubMed, a guideline page, or a SharePoint or OneDrive link with St. John's permissions.",
        fields: [
          fText("Title", "title", "", { full: true, max: 200 }),
          fText("Link (https://)", "url", "", { full: true, max: 1800, placeholder: "https://doi.org/..." }),
          fileOk ? `<label class="field full"><span>Or upload a file (PDF, PPTX, DOCX, TXT; 5 MB)</span><input type="file" name="file" accept=".pdf,.pptx,.docx,.txt"></label>` : "",
          fSelect("Type", "type", W.MATERIAL_TYPES, "Paper"),
          fSelect("Level", "level", [["Core", "Core (everyone reads it)"], ["Further", "Further reading"]], "Core"),
          fText("Citation (optional)", "citation", "", { full: true, max: 400, placeholder: "Authors. Title. Journal. Year;Volume:Pages." }),
          fSelect("For a session", "sessionId", [["", "No, add to the library"], ...upcoming.map((x) => [x.id, fmtShort(x.date) + ": " + x.title])], d.session || ""),
          fSelect("When to read it", "kind", W.MATERIAL_ROLES.slice(0, 3), "Pre-reading"),
          staff() ? fSelect("Who sees it", "audience", [["all", "Everyone"], ...fellowOpts()], "all") : "",
          fChecks("Curriculum modules", "modules", moduleOpts(), []),
          fChecks("EPAs it supports", "epas", epaOpts(), []),
          fArea("Note for readers (optional)", "description", "", { max: 300 }),
          fArea("Appraisal (optional, for journal club papers)", "appraisal", "", { max: 1000 }),
        ],
        submit: suggest ? "Suggest" : "Share",
        onSubmit: async (p) => {
          const payload = { ...p, sessionId: p.sessionId || "", source: "link" };
          if (p.file) {
            Object.assign(payload, await readFile(p.file), { source: "file" });
            delete payload.url;
          }
          delete payload.file;
          return act("material.add", payload).then(() => (suggest ? "Suggested; faculty will review it." : "Shared."));
        },
      });
    },
    readingEdit: (d) => {
      const r = find("materials", d.id);
      if (!r.canEdit)
        return form({ title: "Appraisal", intro: h(r.title), fields: [fArea("Your appraisal (what the paper shows, how strong it is, what changes in practice)", "appraisal", r.appraisal || "", { max: 1000 })], onSubmit: (p) => act("material.update", { id: r.id, version: r.version, ...p }).then(() => "Saved.") });
      form({
        title: "Edit reading",
        fields: [
          fText("Title", "title", r.title, { full: true, max: 200 }),
          r.source === "link" ? fText("Link", "url", r.url, { full: true, max: 1800 }) : "",
          fSelect("Type", "type", W.MATERIAL_TYPES, r.type),
          fSelect("Level", "level", ["Core", "Further"], r.level),
          fText("Citation", "citation", r.citation || "", { full: true, max: 400 }),
          fChecks("Curriculum modules", "modules", moduleOpts(), (r.modules || []).map(String)),
          fChecks("EPAs", "epas", epaOpts(), (r.epas || []).map(String)),
          fArea("Note", "description", r.description || "", { max: 300 }),
          fArea("Appraisal", "appraisal", r.appraisal || "", { max: 1000 }),
        ],
        onSubmit: (p) => act("material.update", { id: r.id, version: r.version, ...p }).then(() => "Saved."),
      });
    },
    readingApprove: (d) => {
      const r = find("materials", d.id);
      form({ title: "Suggested reading", intro: `<b>${h(r.title)}</b><br>${h(r.citation || "")}<br>${r.url ? link("Open the link", r.url) : ""}<br>Suggested by ${h(r.uploadedBy)}`, fields: [fSelect("Decision", "decision", [["Published", "Publish to everyone"], ["Declined", "Decline"]], "Published"), fText("Note (optional)", "note", "", { max: 200 })], onSubmit: (p) => act("material.approve", { id: r.id, ...p }).then(() => "Done.") });
    },
    readingWithdraw: (d) => confirmBox("Withdraw reading", "It disappears from the library; copies already downloaded are not affected.", "Withdraw", () => act("material.withdraw", { id: d.id }).then(() => "Withdrawn.")),
    readingRead: (d) => act("material.read", { id: d.id }).then(() => toast("Marked as read.")),
    fileDownload: (d) => {
      if (LIVE) location.href = "/api/material/" + d.id;
      else toast("Files are available in the live hub.");
    },

    // ---------------- log
    quickLog: () => ACTIONS.logEdit({}),
    logEdit: (d) => {
      const x = d.id ? find("logs", d.id) : null;
      const last = (S.logs || []).filter((l) => l.fellowId === me().id).sort((a, z) => (z.createdAt || "").localeCompare(a.createdAt || ""))[0] || {};
      const v = x || { category: last.category || "Autism", setting: last.setting || "CAP OPD", learningRole: last.learningRole || "Assisted", count: 1 };
      form({
        title: x ? "Edit log entry" : "Log a case",
        intro: x && x.feedback ? "Mentor's note: " + h(x.feedback) : "Four fields are enough. Group similar cases in one entry with a count.",
        fields: [
          fSelect("What was it?", "category", W.CATEGORIES, v.category),
          fSelect("Where?", "setting", W.SETTINGS, v.setting),
          fSelect("Your role", "learningRole", W.LEARN_ROLES, v.learningRole),
          fText("Number of similar cases", "count", v.count || 1, { type: "number", min: 1, maxv: 50 }),
          fArea("One learning point", "summary", x?.summary || "", { max: 250, help: "No names, numbers, schools or places." }),
          fMore("More detail (optional)", [
            fDate("Date", "date", x?.date || today()),
            fSelect("Age band", "age", W.AGES, x?.age || "Not recorded"),
            fSelect("Encounter", "activity", W.ACTIVITIES, x?.activity || "New assessment"),
            fSelect("EPA", "epa", [["", "None"], ...epaOpts()], x?.epa ?? ""),
            fSelect("Curriculum module", "module", [["", "None"], ...moduleOpts()], x?.module ?? ""),
            fSelect("Who else was involved", "involvement", W.INVOLVEMENT, x?.involvement || "None / not applicable"),
            fArea("A question for your mentor", "question", x?.question || "", { max: 200 }),
          ]),
          fSelect("Save as", "status", [["Submitted", "Send to my mentor"], ["Logged", "Keep in my log only"], ["Draft", "Draft"]], x && x.status !== "Revision requested" ? x.status : "Submitted"),
          confirmField(),
        ],
        submit: "Save",
        onSubmit: (p) => act("clinical.save", { ...p, date: p.date || today(), id: x?.id, version: x?.version }).then(() => "Logged."),
      });
    },
    logDelete: (d) => confirmBox("Delete draft", "This removes the draft.", "Delete", () => act("clinical.delete", { id: d.id }).then(() => "Deleted.")),
    logView: (d) => {
      const x = find("logs", d.id);
      show(
        x.category + " · " + fmt(x.date),
        `<dl class="kv"><dt>Setting</dt><dd>${h(x.setting)}</dd><dt>Role</dt><dd>${h(x.learningRole)}</dd><dt>Cases</dt><dd>${x.count || 1}</dd><dt>Age band</dt><dd>${h(x.age)}</dd><dt>EPA</dt><dd>${h(epaTitle(x.epa) || "None")}</dd><dt>Learning point</dt><dd>${h(x.summary)}</dd>${x.question ? `<dt>Question</dt><dd>${h(x.question)}</dd>` : ""}${x.reviewer ? `<dt>Mentor</dt><dd>${h(x.reviewer)}</dd><dt>Strength</dt><dd>${h(x.strength)}</dd><dt>To develop</dt><dd>${h(x.feedback)}</dd><dt>Next step</dt><dd>${h(x.next)}</dd>` : ""}<dt>Status</dt><dd>${tag(x.status)}</dd></dl>${redactButtons("logs", x, ["summary", "question"])}`,
      );
    },
    logReview: (d) => {
      const x = find("logs", d.id);
      form({
        title: "Review log entry",
        intro: `<b>${h(nameOf(x.fellowId))}</b> · ${h(x.category)}, ${h(x.setting)}, ${h(fmt(x.date))}<br>${h(x.summary)}${x.question ? "<br><b>Question:</b> " + h(x.question) : ""}`,
        fields: [fArea("What went well", "strength", "", { max: 250 }), fArea("What to develop", "feedback", "", { max: 350 }), fArea("Next step", "next", "", { max: 250 }), fSelect("Outcome", "decision", [["Reviewed", "Reviewed"], ["Revision requested", "Return for changes"]], "Reviewed")],
        onSubmit: (p) => act("clinical.review", { id: x.id, ...p }).then(() => "Feedback sent."),
      });
    },

    // ---------------- assessments
    requestSlot: (d) => {
      const slot = W.slotsFor(S, me(), today()).find((x) => x.id === d.slot);
      form({
        title: "Request: " + slot.label,
        intro: `${h(slot.purpose)}. Window ${h(fmtShort(slot.from))} to ${h(fmtShort(slot.to))}.${slot.focus ? " Focus: " + h(slot.focus) + "." : ""} The request appears on the assessor's Today page.`,
        fields: [fSelect("Ask", "assessorId", [["", "Any faculty member or assessor"], ...teacherOpts()], ""), fArea("What you want feedback on (optional)", "note", "", { max: 200 })],
        submit: "Send request",
        onSubmit: (p) => act("assessment.request", { slotId: slot.id, date: today(), ...p }).then(() => "Requested."),
      });
    },
    requestWithdraw: (d) => confirmBox("Withdraw request", "", "Withdraw", () => act("assessment.withdraw", { id: d.id }).then(() => "Withdrawn.")),
    requestReturn: (d) => form({ title: "Return request", fields: [fArea("Note to the fellow", "note", "", { max: 200 })], submit: "Return", onSubmit: (p) => act("assessment.return", { id: d.id, ...p }).then(() => "Returned.") }),
    obsAdd: (d) => {
      if (!d.fellow)
        return form({ title: "Record an assessment", fields: [fSelect("Fellow", "fellow", fellowOpts(), "", { full: true })], submit: "Next", onSubmit: (p) => () => ACTIONS.obsAdd({ ...d, fellow: p.fellow }) });
      const f = user(d.fellow);
      const slots = W.slotsFor(S, f, today()).filter((x) => x.type === "observation" && x.status !== "Completed");
      const req = d.request ? find("requests", d.request) : null;
      const slot = slots.find((x) => x.id === (req ? req.slotId : d.slot));
      const slotOpts = [`<option value="" data-sync="">Not linked to the schedule</option>`, ...slots.map((x) => `<option value="${h(x.id)}" data-sync="${h(x.method)}"${slot && slot.id === x.id ? " selected" : ""}>${h(x.label + " (" + x.status + ")")}</option>`)].join("");
      form({
        title: "Record an assessment",
        intro: `<b>${h(f.name)}</b>${req ? " · requested: " + h(req.label) + (req.note ? " (" + h(req.note) + ")" : "") : ""}. Write what you saw, one strength, one thing to develop and one next step.`,
        fields: [
          req ? fHidden("requestId", req.id) : `<label class="field full"><span>Schedule item</span><select name="slotId" data-sync="method">${slotOpts}</select></label>`,
          fSelect("Method", "method", W.METHODS, slot ? slot.method : "Mini-CEX"),
          fSelect("Evidence basis", "basis", W.BASES, slot && /Case-based/.test(slot.method) ? "Case discussion" : "Direct clinical observation"),
          fSelect("EPA", "epa", epaOpts(), d.epa ?? 0, { full: true }),
          fDate("Date", "date", today()),
          fSelect("Supervision level observed", "level", LEVEL_OPTS(), "2", { full: true }),
          fText("Task and context", "context", "", { full: true, max: 160, placeholder: "First visit, nine-year-old with tantrums, mother present" }),
          fArea("What you observed", "observed", "", { max: 350 }),
          fArea("One strength", "strength", "", { max: 250, half: true }),
          fArea("One thing to develop", "growth", "", { max: 250, half: true }),
          fArea("Next step", "next", "", { max: 250 }),
          fDate("Follow up by (optional)", "followUp", ""),
          confirmField(),
        ],
        submit: "Save assessment",
        onSubmit: (p) => act("observation.add", { ...p, fellowId: f.id, slotId: p.slotId || undefined }).then(() => "Saved. The fellow will be asked to read it."),
      });
    },
    obsView: (d) => {
      const o = find("observations", d.id);
      if (!o) return toast("Not visible to your account.");
      const judged = (S.ratings || []).find((r) => r.evidence === o.id);
      const canJudge = !is("fellow") && o.status === "Acknowledged" && !judged && (o.reviewerId === me().id || canReviewFellow(o.fellowId));
      show(
        o.method + " · " + fmt(o.date),
        `<dl class="kv"><dt>Fellow</dt><dd>${h(nameOf(o.fellowId))}</dd><dt>Assessor</dt><dd>${h(o.reviewer)}</dd><dt>EPA</dt><dd>${h(epaTitle(o.epa))}</dd><dt>Basis</dt><dd>${h(o.basis)}</dd><dt>Level observed</dt><dd>${o.level}: ${h(P().levels[o.level])}</dd><dt>Context</dt><dd>${h(o.context)}</dd><dt>Observed</dt><dd>${h(o.observed)}</dd><dt>Strength</dt><dd>${h(o.strength)}</dd><dt>To develop</dt><dd>${h(o.growth)}</dd><dt>Next step</dt><dd>${h(o.next)}</dd>${o.followUp ? `<dt>Follow up by</dt><dd>${h(fmt(o.followUp))}</dd>` : ""}${o.reflection ? `<dt>Fellow's reflection</dt><dd>${h(o.reflection)}</dd>` : ""}${judged ? `<dt>EPA judgement</dt><dd>Level ${judged.level} by ${h(judged.reviewer)}: ${h(judged.note)}</dd>` : ""}<dt>Status</dt><dd>${tag(o.status)}</dd></dl>${redactButtons("observations", o, ["context", "observed", "strength", "growth", "next"])}`,
        (is("fellow") && o.status !== "Acknowledged" ? btn("I have read this", "obsAck", { id: o.id }, "primary") : "") + (canJudge ? btn("Record EPA judgement", "judge", { id: o.id }, "primary") : ""),
      );
    },
    obsAck: (d) => {
      closeDialog();
      form({ title: "Acknowledge feedback", fields: [fArea("Your reflection (optional)", "reflection", "", { max: 250 })], submit: "Acknowledge", onSubmit: (p) => act("observation.ack", { id: d.id, ...p }).then(() => "Acknowledged.") });
    },
    judge: (d) => {
      closeDialog();
      const o = find("observations", d.id);
      form({
        title: "EPA judgement",
        intro: `${h(nameOf(o.fellowId))} · ${h(o.method)} on ${h(fmt(o.date))} · ${h(epaTitle(o.epa))}. Observed at level ${o.level}; a judgement can be at most one level higher.`,
        fields: [fSelect("Level", "level", LEVEL_OPTS().filter(([v]) => Number(v) <= o.level + 1), String(o.level), { full: true }), fDate("Date", "date", today()), fArea("Reason", "note", "", { max: 250 })],
        onSubmit: (p) => act("epa.judge", { id: o.id, ...p }).then(() => "Judgement recorded."),
      });
    },
    selfRate: (d) =>
      form({
        title: "Rate yourself",
        intro: h(epaTitle(d.epa)),
        fields: [fSelect("Where you are now", "level", LEVEL_OPTS(), "2", { full: true }), fArea("Why, and what next", "note", "", { max: 250 })],
        onSubmit: (p) => act("epa.rate", { epa: d.epa, date: today(), ...p }).then(() => "Saved."),
      }),
    committeeAdd: (d) => {
      const f = user(d.fellow);
      const pass = W.passportFor(S, f, today());
      form({
        title: "Fellowship committee review",
        intro: `${h(f.name)}. Record a level only where the evidence supports it; leave the rest blank.`,
        fields: [
          fSelect("Review", "period", W.PERIODS, "Mid-year"),
          fDate("Date", "date", today()),
          ...pass.flatMap((p) => [fSelect(`EPA ${p.epa.id + 1}: ${p.epa.title} (evidence: ${p.observations} assessments, up to level ${p.maxObserved})`, "lvl_" + p.epa.id, [["", "No decision"], ...LEVEL_OPTS()], "", { full: true }), fText("Rationale", "why_" + p.epa.id, "", { full: true, max: 300 })]),
          fArea("Summary", "summary", "", { max: 500 }),
          fArea("Next steps", "next", "", { max: 300 }),
          fText("Members present", "members", (P().committee?.members || []).join(", "), { full: true, max: 200 }),
        ],
        onSubmit: (p) => {
          const decisions = pass.filter((x) => p["lvl_" + x.epa.id]).map((x) => ({ epa: x.epa.id, level: p["lvl_" + x.epa.id], rationale: p["why_" + x.epa.id] }));
          return act("committee.review", { fellowId: f.id, period: p.period, date: p.date, summary: p.summary, next: p.next, members: p.members, decisions }).then(() => "Committee review saved.");
        },
      });
    },
    slotDone: (d) => {
      const slot = W.slotsFor(S, user(d.fellow), today()).find((x) => x.id === d.slot);
      form({ title: slot.label, intro: h(nameOf(d.fellow)), fields: [fDate("Date", "date", today()), fArea("Note", "note", "", { max: 300 })], submit: "Mark done", onSubmit: (p) => act("slot.complete", { fellowId: d.fellow, slotId: d.slot, ...p }).then(() => "Done.") });
    },
    parentAdd: (d) =>
      form({
        title: "Parent feedback summary",
        intro: h(nameOf(d.fellow)) + ". Enter pooled results from the feedback cards (scores out of 5).",
        fields: [fText("Period", "period", "Quarter " + quarterNow().n, { max: 30 }), fDate("Date", "date", today()), fText("Responses", "responses", "", { type: "number", min: 1, maxv: 500 }), fText("Listened to us", "listened", "", { type: "number", min: 1, maxv: 5, step: "0.1" }), fText("Explained clearly", "explained", "", { type: "number", min: 1, maxv: 5, step: "0.1" }), fText("Respected our views", "respected", "", { type: "number", min: 1, maxv: 5, step: "0.1" }), fArea("Themes", "themes", "", { max: 400 })],
        onSubmit: (p) => act("parentFeedback.add", { fellowId: d.fellow, ...p }).then(() => "Saved."),
      }),

    // ---------------- feedback, reflection, year plan
    fbAdd: (d) =>
      form({
        title: "Quarterly feedback",
        intro: h(nameOf(d.fellow)),
        fields: [fSelect("Quarter", "quarter", [["1", "Quarter 1"], ["2", "Quarter 2"], ["3", "Quarter 3"], ["4", "Quarter 4"]], String(quarterNow().n)), fDate("Date", "date", today()), fArea("Going well", "strength", "", { max: 300 }), fArea("Priority to develop", "growth", "", { max: 300 }), fArea("Agreed action", "action", "", { max: 250 }), fDate("Check by", "due", W.addDays(today(), 14))],
        onSubmit: (p) => act("feedback.add", { fellowId: d.fellow, ...p }).then(() => "Feedback saved."),
      }),
    fbView: (d) => {
      const x = find("feedback", d.id);
      show("Quarter " + x.quarter + " feedback", `<dl class="kv"><dt>From</dt><dd>${h(x.reviewer)}</dd><dt>Going well</dt><dd>${h(x.strength)}</dd><dt>To develop</dt><dd>${h(x.growth)}</dd><dt>Agreed action</dt><dd>${h(x.action)}, by ${h(fmt(x.due))}</dd></dl>`, is("fellow") && !x.acknowledgedAt ? btn("Acknowledge", "fbAck", { id: x.id }, "primary") : "");
    },
    fbAck: (d) => act("feedback.ack", { id: d.id }).then(() => (closeDialog(), toast("Acknowledged."))),
    reflect: (d) =>
      form({
        title: "Quarterly reflection",
        fields: [fSelect("Quarter", "quarter", [["1", "Quarter 1"], ["2", "Quarter 2"], ["3", "Quarter 3"], ["4", "Quarter 4"]], String(d.q || quarterNow().n)), fDate("Date", "date", today()), fArea("What went well", "strength", "", { max: 300 }), fArea("What I need to learn", "growth", "", { max: 300 }), fArea("Next steps", "action", "", { max: 250 })],
        onSubmit: (p) => act("reflection.add", p).then(() => "Reflection saved."),
      }),
    msSubmit: (d) => {
      const m = (batch().milestones || []).find((x) => x.id === d.id);
      form({ title: m.title, fields: [fDate("Date", "date", today()), fArea("Evidence or progress", "note", "", { max: 300 })], submit: "Submit", onSubmit: (p) => act("milestone.submit", { milestoneId: m.id, ...p }).then(() => "Submitted to your mentor.") });
    },
    msReview: (d) => {
      const x = find("milestones", d.id);
      form({ title: x.title, intro: h(nameOf(x.fellowId) + ": " + x.note), fields: [fArea("Feedback", "feedback", "", { max: 250 }), fSelect("Outcome", "decision", [["Reviewed", "Accept"], ["Returned", "Return"]], "Reviewed")], onSubmit: (p) => act("milestone.review", { id: x.id, ...p }).then(() => "Saved.") });
    },
    msEdit: (d) => {
      const b = batch();
      const list = (b.milestones || []).slice();
      const m = d.id ? list.find((x) => x.id === d.id) : null;
      form({
        title: m ? "Edit milestone" : "Add milestone",
        fields: [fText("Milestone", "title", m?.title || "", { full: true, max: 160 }), fDate("Due", "due", m?.due || today()), fText("Area", "group", m?.group || "Mentoring", { max: 40 }), fSelect("Status", "status", ["Required", "Suggested", "Optional"], m?.status || "Required")],
        onSubmit: (p) => {
          if (m) Object.assign(list[list.indexOf(m)], p);
          else list.push({ ...p });
          return act("programme.save", { section: "milestones", version: P().versions.milestones || 0, value: list }).then(() => "Saved.");
        },
      });
    },
    msRemove: (d) =>
      confirmBox("Remove milestone", "Fellows' submissions for it stay in their records.", "Remove", () => {
        const list = (batch().milestones || []).filter((x) => x.id !== d.id);
        return act("programme.save", { section: "milestones", version: P().versions.milestones || 0, value: list }).then(() => "Removed.");
      }),
    goalAdd: (d) =>
      form({
        title: "Learning goal",
        fields: [fSelect("Type", "kind", W.GOAL_KINDS, "Clinical competency"), fDate("By", "due", W.addDays(today(), 60)), fText("Goal", "title", "", { full: true, max: 150 }), fArea("How", "action", "", { max: 250 })],
        onSubmit: (p) => act("goal.add", { fellowId: d.fellow, ...p }).then(() => "Goal added."),
      }),
    goalSubmit: (d) => form({ title: "Goal progress", fields: [fArea("Progress and evidence", "progress", "", { max: 250 })], onSubmit: (p) => act("goal.submit", { id: d.id, ...p }).then(() => "Sent to your mentor.") }),
    goalReview: (d) => form({ title: "Review goal", fields: [fArea("Feedback", "feedback", "", { max: 250 }), fSelect("Outcome", "decision", [["Achieved", "Achieved"], ["Open", "Keep open"]], "Achieved")], onSubmit: (p) => act("goal.review", { id: d.id, ...p }).then(() => "Saved.") }),
    plAdd: (d) =>
      form({
        title: "Plan a posting or visit",
        intro: h(nameOf(d.fellow)),
        fields: [fSelect("Kind", "kind", W.PLACEMENT_KINDS, "Peripheral posting"), fSelect("Service or centre", "service", [...P().services.map((x) => [x, "Posting: " + x]), ...P().visits.map((x) => [x, "Visit: " + x])], P().services[0]), fText("Place", "site", "", { full: true, max: 100 }), fDate("From", "start", today()), fDate("To", "end", W.addDays(today(), 30)), fArea("Learning objective", "focus", "", { max: 250 })],
        onSubmit: (p) => act("placement.plan", { fellowId: d.fellow, ...p }).then(() => "Planned."),
      }),
    plComplete: (d) => form({ title: "Posting completed", fields: [fDate("Finished on", "date", today()), fArea("What you learned", "reflection", "", { max: 300 })], onSubmit: (p) => act("placement.complete", { id: d.id, ...p }).then(() => "Sent for verification.") }),
    plReview: (d) => form({ title: "Verify posting", fields: [fArea("Feedback", "feedback", "", { max: 300 })], submit: "Verify", onSubmit: (p) => act("placement.review", { id: d.id, ...p }).then(() => "Verified.") }),
    plCancel: (d) => form({ title: "Cancel posting", fields: [fText("Reason", "reason", "", { full: true, max: 200 })], danger: true, onSubmit: (p) => act("placement.cancel", { id: d.id, ...p }).then(() => "Cancelled.") }),
    exAdd: () => form({ title: "Exam practice", fields: [fSelect("Component", "component", P().exams, P().exams[0]), fDate("Date", "date", today()), fText("Topic", "topic", "", { full: true, max: 140 }), fArea("What to work on", "reflection", "", { max: 250 })], onSubmit: (p) => act("exam.practice", p).then(() => "Logged.") }),
    exReview: (d) => form({ title: "Exam practice", fields: [fArea("Feedback", "feedback", "", { max: 250 })], onSubmit: (p) => act("exam.review", { id: d.id, ...p }).then(() => "Saved.") }),
    examEdit: () =>
      form({
        title: "Exit examination dates",
        fields: P().exams.flatMap((c, i) => [fDate(c, "d" + i, S.examDates?.[c]?.date || ""), fText("Note", "n" + i, S.examDates?.[c]?.note || "", { max: 200 })]),
        onSubmit: async (p) => {
          for (const [i, c] of P().exams.entries()) await act("exam.date", { component: c, date: p["d" + i], note: p["n" + i] });
          return "Saved.";
        },
      }),

    // ---------------- leave and supervision
    leaveAdd: () => form({ title: "Request leave", fields: [fDate("From", "from", today()), fDate("To", "to", today()), fSelect("Type", "type", W.LEAVE_TYPES, "Casual"), fArea("Note (optional)", "note", "", { max: 200 })], onSubmit: (p) => act("leave.request", p).then(() => "Sent to your mentor.") }),
    leaveDecide: (d) => {
      const x = find("leave", d.id);
      form({ title: "Leave request", intro: h(nameOf(x.fellowId) + ": " + fmtRange(x.from, x.to) + " (" + x.type + ")" + (x.note ? ". " + x.note : "")), fields: [fSelect("Decision", "decision", ["Approved", "Declined"], "Approved"), fText("Note", "note", "", { max: 200 })], onSubmit: (p) => act("leave.decide", { id: x.id, ...p }).then(() => "Decision saved.") });
    },
    leaveWithdraw: (d) => confirmBox("Withdraw leave request", "", "Withdraw", () => act("leave.withdraw", { id: d.id }).then(() => "Withdrawn.")),
    supRequest: () => form({ title: "Request a supervision meeting", fields: [fDate("Preferred date", "date", W.addDays(today(), 3)), fArea("Agenda", "agenda", "", { max: 300 })], onSubmit: (p) => act("supervision.request", p).then(() => "Requested.") }),
    supPlan: () =>
      form({
        title: "Plan a supervision meeting",
        fields: [fSelect("Fellow", "fellowId", (admin() ? fellows() : myMentees()).map((f) => [f.id, f.name]), ""), fDate("Date", "date", W.addDays(today(), 3)), fText("Time and place", "slot", "", { max: 80 }), fArea("Agenda", "agenda", "", { max: 300 })],
        onSubmit: (p) => act("supervision.plan", p).then(() => "Planned."),
      }),
    supSchedule: (d) => form({ title: "Schedule meeting", fields: [fDate("Date", "date", find("supervision", d.id).date), fText("Time and place", "slot", "", { max: 80 })], onSubmit: (p) => act("supervision.schedule", { id: d.id, ...p }).then(() => "Scheduled.") }),
    supComplete: (d) =>
      form({
        title: "Record the meeting",
        fields: [fDate("Held on", "date", today()), fArea("Summary", "summary", "", { max: 350 }), fArea("Agreed action", "action", "", { max: 250 }), fSelect("Action owner", "owner", ["Fellow", "Supervisor", "Both"], "Fellow"), fDate("Review by", "due", W.addDays(today(), 28))],
        onSubmit: (p) => act("supervision.complete", { id: d.id, ...p }).then(() => "Recorded."),
      }),
    supProgress: (d) => form({ title: "Progress on the action", intro: h(find("supervision", d.id).action), fields: [fArea("Progress", "progress", "", { max: 250 })], onSubmit: (p) => act("supervision.progress", { id: d.id, ...p }).then(() => "Saved.") }),
    supClose: (d) => form({ title: "Follow up", fields: [fArea("Follow-up", "feedback", "", { max: 250 }), fSelect("Outcome", "decision", [["Completed", "Action complete"], ["Action open", "Keep the action open"]], "Completed")], onSubmit: (p) => act("supervision.close", { id: d.id, ...p }).then(() => "Saved.") }),

    // ---------------- programme administration
    readiness: (d) => {
      const it = (batch().induction || []).find((x) => x.id === d.id);
      const r = (S.readiness || []).find((x) => x.itemId === d.id && x.batchId === batch().id);
      form({ title: it.title, fields: [fSelect("Status", "status", ["Ready", "In progress", "Needs follow-up"], r?.status || "In progress"), fText("Note", "note", r?.note || "", { max: 180 })], onSubmit: (p) => act("readiness.mark", { itemId: it.id, ...p }).then(() => "Updated.") });
    },
    indEdit: (d) => {
      const list = (batch().induction || []).slice();
      const it = d.id ? list.find((x) => x.id === d.id) : null;
      form({
        title: it ? "Edit checklist item" : "Add checklist item",
        fields: [fText("Item", "title", it?.title || "", { full: true, max: 160 }), fDate("Due", "due", it?.due || today()), fText("Owner", "owner", it?.owner || "Coordinator", { max: 60 })],
        onSubmit: (p) => {
          if (it) Object.assign(list[list.indexOf(it)], p);
          else list.push(p);
          return act("programme.save", { section: "induction", version: P().versions.induction || 0, value: list }).then(() => "Saved.");
        },
      });
    },
    indRemove: (d) => confirmBox("Remove checklist item", "", "Remove", () => act("programme.save", { section: "induction", version: P().versions.induction || 0, value: (batch().induction || []).filter((x) => x.id !== d.id) }).then(() => "Removed.")),
    batchEdit: () => {
      const b = batch();
      form({
        title: "Batch and quarters",
        intro: "Quarter 1 starts on the batch start date and Quarter 4 ends on the batch end date. Quarterly feedback can be recorded from the date given.",
        fields: [
          fText("Batch name", "label", b.label, { max: 60 }),
          fDate("Starts", "start", b.start),
          fDate("Ends", "end", b.end),
          ...b.quarters.flatMap((q) => [fText(`Quarter ${q.n} name`, "q" + q.n + "label", q.label, { max: 60 }), fDate(`Quarter ${q.n} starts`, "q" + q.n + "start", q.start), fDate(`Quarter ${q.n} ends`, "q" + q.n + "end", q.end), fDate(`Quarter ${q.n} feedback from`, "q" + q.n + "reviewFrom", q.reviewFrom), fText(`Quarter ${q.n} focus`, "q" + q.n + "focus", q.focus || "", { full: true, max: 200 })]),
        ],
        onSubmit: (p) =>
          act("programme.save", {
            section: "batch",
            batchId: b.id,
            version: P().versions.batch || 0,
            value: { label: p.label, start: p.start, end: p.end, quarters: [1, 2, 3, 4].map((n) => ({ label: p["q" + n + "label"], start: p["q" + n + "start"], end: p["q" + n + "end"], reviewFrom: p["q" + n + "reviewFrom"], focus: p["q" + n + "focus"] })) },
          }).then(() => "Saved."),
      });
    },
    settingsEdit: () => {
      const s = P().settings;
      form({
        title: "Settings",
        fields: [fSelect("Research project", "research", [["no", "Optional"], ["yes", "Required for every fellow (matches the LIC curriculum)"]], s.researchRequired ? "yes" : "no", { full: true }), fText("Attendance target (%)", "attendanceTarget", s.attendanceTarget, { type: "number", min: 50, maxv: 100 }), fText("Centre visits suggested", "visitTarget", s.visitTarget, { type: "number", min: 0, maxv: 20 })],
        onSubmit: (p) => act("programme.save", { section: "settings", version: P().versions.settings || 0, value: { researchRequired: p.research === "yes", attendanceTarget: Number(p.attendanceTarget), visitTarget: Number(p.visitTarget) } }).then(() => "Saved."),
      });
    },
    linksEdit: () => {
      const L = P().links;
      form({
        title: "Links and weekly rhythm",
        intro: "Use St. John's Microsoft 365 links for the logbook form, folder and parent feedback form, so the data stays inside the institution.",
        fields: [fText("Logbook form (Microsoft Forms)", "eLogbook", L.eLogbook, { full: true }), fText("Shared folder (SharePoint or OneDrive)", "sharedFolder", L.sharedFolder, { full: true }), fText("Handbook", "handbook", L.handbook, { full: true }), fText("Parent feedback form", "parentFeedbackForm", L.parentFeedbackForm, { full: true }), fArea("Weekly rhythm", "rhythm", P().rhythm, { max: 400 })],
        onSubmit: async (p) => {
          const { rhythm, ...links } = p;
          await act("programme.save", { section: "links", version: P().versions.links || 0, value: links });
          if (rhythm !== P().rhythm) await act("programme.save", { section: "rhythm", version: P().versions.rhythm || 0, value: rhythm });
          return "Saved.";
        },
      });
    },
    targetsEdit: () =>
      form({
        title: "Competency targets by quarter",
        fields: P().epas.flatMap((e) => [1, 2, 3, 4].map((q) => fSelect(`EPA ${e.id + 1} · Q${q}`, `t_${e.id}_${q}`, [["", "Not set"], "1", "2", "3", "4", "5"], e.targets?.[q] ?? ""))),
        onSubmit: (p) => {
          const value = {};
          P().epas.forEach((e) => (value[e.id] = Object.fromEntries([1, 2, 3, 4].map((q) => [q, p[`t_${e.id}_${q}`] || null]))));
          return act("programme.save", { section: "epaTargets", version: P().versions.epaTargets || 0, value }).then(() => "Saved.");
        },
      }),
    focusEdit: () => {
      const b = batch();
      const ids = [...new Set(W.slotsFor(S, { id: "_", batchId: b.id }, today()).filter((x) => x.type === "observation").map((x) => x.id))];
      form({
        title: "Focus notes for assessments",
        intro: "One line each, as <b>item: note</b>. Items available: " + h(ids.join(", ")),
        fields: [fArea("Notes", "text", Object.entries(b.slotFocus || {}).map(([k, v]) => k + ": " + v).join("\n"), { rows: 10 })],
        onSubmit: (p) => {
          const value = {};
          p.text.split(/\n/).map((l) => l.trim()).filter(Boolean).forEach((l) => {
            const i = l.indexOf(":");
            if (i > 0) value[l.slice(0, i).trim()] = l.slice(i + 1).trim();
          });
          return act("programme.save", { section: "slotFocus", batchId: b.id, version: P().versions.slotFocus || 0, value }).then(() => "Saved.");
        },
      });
    },
    committeeEdit: () =>
      form({
        title: "Fellowship committee",
        fields: [fArea("Members (one per line)", "members", (P().committee?.members || []).join("\n"), { rows: 6 }), fArea("How it works", "note", P().committee?.note || "", { max: 300 })],
        onSubmit: (p) => act("programme.save", { section: "committee", version: P().versions.committee || 0, value: { members: p.members.split(/\n/).map((x) => x.trim()).filter(Boolean), note: p.note } }).then(() => "Saved."),
      }),
    privacyEdit: () => form({ title: "Privacy notice", fields: [fArea("Notice", "text", P().privacy, { rows: 8, max: 1500 })], onSubmit: (p) => act("programme.save", { section: "privacy", version: P().versions.privacy || 0, value: p.text }).then(() => "Saved.") }),
    userEdit: (d) => {
      const u = d.id ? (S.users || []).find((x) => x.id === d.id) : null;
      const roles = (role() === "director" ? ["fellow", "faculty", "assessor", "coordinator", "deputy"] : ["fellow", "faculty", "assessor", "coordinator"]).map((r) => [r, W.ROLE_LABEL[r]]);
      const mentors = (S.users || []).filter((x) => x.active && ["faculty", "deputy", "director"].includes(x.role)).map((x) => [x.id, x.name]);
      form({
        title: u ? "Edit account" : "Add account",
        fields: [
          fText("Name", "name", u?.name || "", { max: 80 }),
          u ? "" : fSelect("Role", "role", roles, "fellow"),
          fText("Email (optional)", "email", u?.email || "", { max: 120 }),
          !u && LIVE ? fText("Microsoft Entra object ID (from IT)", "oid", "", { full: true, max: 36 }) : "",
          !u || u.role === "fellow" ? fSelect("Mentor (fellows)", "mentorId", [["", "None yet"], ...mentors], u?.mentorId || "") : "",
          !u || u.role === "fellow" ? fSelect("Batch (fellows)", "batchId", P().batches.map((b) => [b.id, b.label]), u?.batchId || P().currentBatch) : "",
          u ? fSelect("Access", "active", [["yes", "Active"], ["no", "Inactive (cannot sign in)"]], u.active ? "yes" : "no") : "",
        ],
        onSubmit: (p) => {
          if (u) return act("user.update", { id: u.id, name: p.name, email: p.email, active: p.active === "yes", ...(u.role === "fellow" ? { mentorId: p.mentorId, batchId: p.batchId } : {}) }).then(() => "Saved.");
          return act("user.create", p).then(() => "Account added.");
        },
      });
    },
    batchCreate: () =>
      form({
        title: "Start a new batch",
        intro: "Milestones and the checklist are copied with dates moved to the new year (weekdays kept). Optionally copy the calendar to edit.",
        fields: [fText("Batch code", "id", "", { max: 20, placeholder: "2027-28" }), fText("Name", "label", "", { max: 60, placeholder: "Batch 2027-28" }), fDate("Starts", "start", ""), fDate("Ends", "end", ""), fSelect("Copy this year's calendar", "copy", [["no", "No"], ["yes", "Yes, as a starting point"]], "yes"), fSelect("Make it the current batch now", "activate", [["no", "No, later"], ["yes", "Yes"]], "no")],
        onSubmit: (p) => act("batch.create", { id: p.id, label: p.label, start: p.start, end: p.end, copyCalendar: p.copy === "yes", activate: p.activate === "yes" }).then(() => "Batch created."),
      }),
    batchActivate: (d) => confirmBox("Make this the current batch", "Calendar, year plan and staff views switch to it. Earlier batches stay in the record.", "Make current", () => act("batch.activate", { id: d.id }).then(() => "Done."), false),
    alumniAdd: () =>
      form({
        title: "Alumni record",
        fields: [fSelect("Former fellow", "userId", (S.users || []).filter((u) => u.role === "fellow").map((u) => [u.id, u.name]), ""), fSelect("When", "checkpoint", ["At exit", "1 year", "3 years", "Other"], "1 year"), fDate("Date", "date", today()), fText("Workplace", "workplace", "", { max: 120 }), fText("Role", "role", "", { max: 80 }), fArea("Services started", "services", "", { max: 250 }), fArea("Papers and presentations", "papers", "", { max: 250 })],
        onSubmit: (p) => act("alumni.update", p).then(() => "Saved."),
      }),
    redact: (d) => {
      closeDialog();
      form({ title: "Remove text", intro: "The " + h(d.field) + " text is replaced with a note that it was removed. This cannot be undone.", fields: [fText("Reason", "reason", "Possible identifier", { full: true, max: 160 })], danger: true, submit: "Remove", onSubmit: (p) => act("record.redact", { collection: d.coll, id: d.id, field: d.field, ...p }).then(() => "Removed.") });
    },

    // ---------------- publishing, printing, reports
    downloadProgramme: () => T.download("programme.js", W.programmeFile(state, W.today()), "application/javascript"),
    downloadBoth: () => {
      const b = batch();
      T.download("cap hub update.zip", T.zip([{ name: "programme.js", data: W.programmeFile(state, W.today()) }, { name: "calendar.ics", data: T.ics(state.sessions.filter((x) => x.batchId === b.id), { name: P().shortName + " " + b.label, readings: publicReadings(state.materials), site: location.href.split("#")[0] }) }]));
    },
    resetPreview: () =>
      confirmBox("Reset the preview", "Fictional records and unpublished changes in this browser will be lost.", "Reset", () => {
        localStorage.removeItem(STORE);
        state = W.seedPreview(W.initial(null, true, PUBLISHED));
        previewNotice = "";
        persist();
        render();
        return "Preview reset.";
      }),
    printLogbook: (d) => {
      const f = user(d.id);
      const logs = (S.logs || []).filter((x) => x.fellowId === f.id && x.status !== "Draft");
      printHtml("Logbook " + f.name, `<h1>Logbook totals: ${h(f.name)}</h1><p>${h(P().programmeName)} · ${h(P().institution)} · printed ${h(fmt(today()))}</p>` + logTotals(logs, f).replace(/<button[^>]*>.*?<\/button>/g, ""));
    },
    printPortfolio: (d) => printHtml("Portfolio " + user(d.id).name, portfolioHtml(user(d.id))),
    printReport: () => printHtml("Inspection report", inspectionHtml()),
    printCards: () => printHtml("Parent feedback cards", cardsHtml()),
    copyDigest: () => navigator.clipboard.writeText(document.getElementById("digest-text").value).then(() => toast("Copied.")),
    mailDigest: () => {
      const text = document.getElementById("digest-text").value;
      location.href = "mailto:?subject=" + encodeURIComponent(text.split("\n")[0]) + "&body=" + encodeURIComponent(text);
    },
  };

  // ------------------------------------------------------------ events
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b || b.tagName === "SELECT") return;
    e.preventDefault();
    const fn = ACTIONS[b.dataset.act];
    if (!fn) return;
    Promise.resolve()
      .then(() => fn({ ...b.dataset }, b))
      .catch((x) => toast(x.message || "That did not work."));
  });
  function setFilter(path, value) {
    const [group, key] = path.split(".");
    (filters[group] ||= {})[key] = value;
  }
  let typing = null;
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (!t.dataset.filter || t.tagName !== "INPUT") return;
    setFilter(t.dataset.filter, t.value);
    clearTimeout(typing);
    typing = setTimeout(() => {
      const key = t.dataset.filter;
      render();
      const again = document.querySelector(`[data-filter="${key}"]`);
      if (again) {
        again.focus();
        again.setSelectionRange(again.value.length, again.value.length);
      }
    }, 250);
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.actChange === "role") {
      actorId = t.value;
      persist();
      route = { ...route, page: "today", tab: "", fellow: "" };
      go("today");
    } else if (t.dataset.filter && t.tagName === "SELECT") {
      setFilter(t.dataset.filter, t.value);
      render();
    } else if (t.dataset.sync && t.form) {
      const o = t.selectedOptions[0];
      const target = t.form.elements[t.dataset.sync];
      if (o && o.dataset.sync && target) target.value = o.dataset.sync;
    }
  });
  window.addEventListener("hashchange", () => {
    fromHash();
    render();
  });

  // ------------------------------------------------------------ start
  let signedOut = false;
  function signedOutPage() {
    signedOut = true;
    if (dialog.open) dialog.close();
    const test = globalThis.CAP_LOOPBACK_TEST === true;
    const accounts = [["d", "Director"], ["c", "Coordinator"], ["t1", "Faculty 1"], ["t2", "Faculty 2"], ["a1", "Assessor"], ["f1", "Fellow 1"], ["f2", "Fellow 2"], ["f3", "Fellow 3"], ["f4", "Fellow 4"]];
    app.innerHTML = `<main class="loading"><img src="logo.png" alt="St. John's Medical College"><h1>CAP Fellowship</h1><p>You are signed out.</p>${
      test
        ? `<p class="sub">Fictional test server. Choose an account:</p><div class="btn-row">${accounts.map(([id, n]) => `<a class="btn" href="/test/login?account=${id}">${n}</a>`).join("")}</div>`
        : `<a class="btn primary" href="/auth/login">Sign in with your St. John's Microsoft account</a>`
    }</main>`;
  }
  async function refreshLive() {
    if (signedOut) return;
    const r = await fetch("/api/session", { credentials: "same-origin" });
    if (r.status === 401) {
      signedOutPage();
      return;
    }
    const j = await r.json();
    csrf = j.csrf;
    S = j.view;
    render();
  }
  function loadPreview() {
    publishedBase = hash(JSON.stringify(PUBLISHED));
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(STORE) || "null");
    } catch {}
    if (saved && saved.v === 3 && saved.state) {
      try {
        state = W.ensure(saved.state);
        actorId = state.users.some((u) => u.id === saved.actorId && u.active) ? saved.actorId : "d";
        if (saved.base !== publishedBase) {
          if (JSON.stringify(W.exportProgramme(state, PUBLISHED.updated)) === JSON.stringify(baseExport())) persist();
          else previewNotice = "A newer programme file has been published since this preview started. To see it, reset the preview under Programme, Publish (unpublished changes here will be lost).";
        }
        return;
      } catch (e) {
        console.warn("Saved preview could not be read; starting again.", e);
      }
    }
    state = W.seedPreview(W.initial(null, true, PUBLISHED));
    persist();
  }
  async function boot() {
    fromHash();
    if (LIVE) {
      route.space = "hub";
      await refreshLive();
      setInterval(() => {
        if (document.visibilityState === "visible" && !dialog.open) refreshLive().catch(() => {});
      }, 60000);
    } else {
      loadPreview();
      render();
    }
  }
  boot().catch((e) => {
    console.error(e);
    app.innerHTML = `<main class="loading"><img src="logo.png" alt="St. John's Medical College"><h1>CAP Fellowship</h1><p>The hub could not start: ${h(e.message)}</p></main>`;
  });
})();
