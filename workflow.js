/* CAP Fellowship Hub V5.3: the rules.
   One file, used by the browser preview and by the St. John's server.
   Every change goes through apply(); every screen is built from view(). */
(function (root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const W = factory(isNode ? require("./programme.js") : root.CAP_PROGRAMME);
  if (isNode) module.exports = W;
  else root.CAP = W;
})(typeof globalThis !== "undefined" ? globalThis : this, function (PROGRAMME) {
  "use strict";
  const VERSION = "5.3";

  // ---------------------------------------------------------------- lists
  const ROLES = ["fellow", "faculty", "assessor", "coordinator", "deputy", "director"];
  const ROLE_LABEL = {
    fellow: "Fellow",
    faculty: "Faculty",
    assessor: "Assessor",
    coordinator: "Coordinator",
    deputy: "Deputy director",
    director: "Programme director",
  };
  const ADMIN = ["director", "deputy"];
  const TEACH = ["faculty", "assessor", "deputy", "director"];
  const STAFF = ["faculty", "assessor", "coordinator", "deputy", "director"];
  const KINDS = [
    "Induction",
    "Tutorial",
    "Faculty teaching",
    "Case conference",
    "Journal club",
    "Seminar",
    "Site visit",
    "Family panel",
    "Balint group",
    "Research programme",
    "Quarterly review",
    "Induction assessment",
    "Holiday",
    "Other",
  ];
  const NON_TEACHING = ["Cancelled", "Holiday / replaced", "No teaching / shadowing"];
  const STATES = ["Planned", "Delivered", ...NON_TEACHING];
  const ATTEND = ["Attended", "Not attended", "On leave", "Excused"];
  const CATEGORIES = [
    "Autism",
    "ADHD",
    "Intellectual disability",
    "Emotional disorders",
    "Behavioural problems",
    "Psychosis",
    "Eating disorders",
    "Self-harm / risk",
    "Somatic presentations",
    "Paediatric liaison",
    "Other developmental concerns",
    "Other",
  ];
  const AGES = ["0 to 5", "6 to 11", "12 to 17", "18 and above", "Not recorded", "Not applicable (simulation)"];
  const SETTINGS = [
    "CAP OPD",
    "Ward",
    "Emergency",
    "Paediatric liaison",
    "School / community",
    "CAREADD",
    "Peripheral posting",
    "Teaching / simulation",
  ];
  const LEARN_ROLES = ["Observed", "Assisted", "Led with supervision", "Led independently (self-report)"];
  const ACTIVITIES = ["New assessment", "Follow-up", "Simulation / teaching"];
  const INVOLVEMENT = ["Family", "School", "Multidisciplinary team", "Multiple", "None / not applicable"];
  const METHODS = [
    "Mini-CEX",
    "Case-based discussion",
    "DOPS / skill assessment",
    "Observed therapy",
    "Long case",
    "Short case",
    "Presentation feedback",
    "Teaching assessment",
    "Liaison rotation assessment",
    "Risk assessment",
    "Family feedback / psychoeducation",
    "Acute agitation simulation / observation",
    "OSCE (formative)",
    "Viva practice",
    "Multisource observation",
  ];
  const BASES = ["Direct clinical observation", "Case discussion", "Simulation / OSCE", "Colleague observation"];
  const BASIS_RULE = {
    "Mini-CEX": "Direct clinical observation",
    "Long case": "Direct clinical observation",
    "Short case": "Direct clinical observation",
    "Case-based discussion": "Case discussion",
    "OSCE (formative)": "Simulation / OSCE",
  };
  const MATERIAL_ROLES = ["Pre-reading", "Post-session", "Supplementary", "Library"];
  const MATERIAL_TYPES = [
    "Paper",
    "Guideline",
    "Review",
    "Book chapter",
    "Slides",
    "Video or podcast",
    "Template or form",
    "Question bank",
    "Website",
    "Other",
  ];
  const LEAVE_TYPES = ["Casual", "Academic / conference", "Medical", "Other"];
  const GOAL_KINDS = [
    "Clinical competency",
    "Research / scholarship",
    "Teaching / leadership",
    "Quality improvement",
    "Mentoring / learning plan",
    "Other",
  ];
  const PERIODS = ["Mid-year", "End of year", "Interim"];
  const PLACEMENT_KINDS = ["Peripheral posting", "Centre visit"];
  const FILE_TYPES = {
    pdf: "application/pdf",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    txt: "text/plain",
  };
  const SHORT = {
    cbd: "CBD",
    minicex: "Mini-CEX",
    dops: "DOPS",
    therapy: "Observed therapy",
    presentation: "Presentation feedback",
    longcase: "Long case",
    shortcase: "Short case",
    teaching: "Teaching assessment",
    liaison: "Liaison assessment",
    logbook: "Logbook review",
    reflection: "Reflection",
    parent: "Parent feedback",
    msf: "360-degree feedback",
  };
  const SLOT_TYPE = {
    logbook: "review",
    reflection: "reflection",
    parent: "parent",
    msf: "gated",
  };
  const MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  // ---------------------------------------------------------------- small helpers
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const isoNow = () => new Date().toISOString();
  function unique() {
    const c = globalThis.crypto;
    if (c && typeof c.randomUUID === "function") return c.randomUUID();
    const b = c.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64;
    b[8] = (b[8] & 63) | 128;
    const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }
  function today() {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  }
  function fail(message, status = 400) {
    const e = new Error(message);
    e.status = status;
    throw e;
  }
  function need(test, message, status) {
    if (!test) fail(message, status);
  }
  function text(v, max, label, required = true) {
    if (v === undefined || v === null) v = "";
    need(typeof v === "string", label + " is invalid.");
    v = v.trim();
    need(!required || v, label + " is required.");
    need(v.length <= max, label + " must have at most " + max + " characters.");
    return v;
  }
  function isDay(v) {
    return (
      typeof v === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(v) &&
      !isNaN(Date.parse(v)) &&
      new Date(v + "T00:00:00Z").toISOString().slice(0, 10) === v
    );
  }
  function day(v, label = "date") {
    need(isDay(v), "Choose a valid " + label + ".");
    return v;
  }
  function addDays(d, n) {
    const t = new Date(d + "T00:00:00Z");
    t.setUTCDate(t.getUTCDate() + n);
    return t.toISOString().slice(0, 10);
  }
  function daysBetween(a, b) {
    return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
  }
  function one(v, values, label) {
    need(values.includes(v), "Choose a valid " + label + ".");
    return v;
  }
  function found(arr, id, label) {
    const x = arr.find((y) => y.id === id);
    need(x, label + " not found.", 404);
    return x;
  }
  function list(v, max, check, label) {
    if (v === undefined || v === null || v === "") return [];
    need(Array.isArray(v) && v.length <= max, label + " list is invalid.");
    const out = [];
    for (const x of v) {
      const y = check(x);
      if (!out.includes(y)) out.push(y);
    }
    return out;
  }
  function httpsLink(v, label = "Link") {
    let u;
    try {
      u = new URL(text(v, 1800, label));
    } catch {
      fail("Enter a valid " + label.toLowerCase() + " starting with https://");
    }
    need(u.protocol === "https:" && !u.username && !u.password, "Use a secure https:// link without a password in it.");
    return u.href;
  }
  const byDate = (a, b) =>
    (a.date || "").localeCompare(b.date || "") || (a.createdAt || "").localeCompare(b.createdAt || "");

  // Identifier check: a backstop, not a guarantee.
  const IDENTIFIER_CHECKS = [
    [/[\w.+-]+@[\w-]+\.[\w.-]+/, "an email address"],
    [/(?:\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/, "a phone number"],
    [/\b\d{6,}\b/, "a long number (hospital number, PIN code or phone)"],
    [
      /\b(?:UHID|MRD|MRN|IP\s?No|OP\s?No|Reg(?:istration)?\.?\s?No|Hospital\s?No|Case\s?No|File\s?No)\b/i,
      "a hospital or file number",
    ],
    [/\b(?:DOB|D\.O\.B|date of birth|born on)\b/i, "a date of birth"],
    [/\b\d{1,2}[/.-]\d{1,2}[/.-](?:19|20)\d{2}\b/, "a full date (possibly a date of birth)"],
    [/\b(?:Master|Baby|Kumari|Smt|Shri|Mr|Mrs|Ms|Miss)\.?\s+[A-Z][a-z]{2,}/, "a name with a title"],
    [/\b(?:[SDWC]\/O|son of|daughter of|wife of|care of)\b/i, "a relation-of name (S/O, D/O, C/O)"],
    [/\bB\/O\b|\b[Bb]aby of\s+[A-Z][a-z]+/, "a baby-of name (B/O)"],
    [/\b(?:aadhaa?r|UIDAI)\b|\b\d{4}\s\d{4}\s\d{4}\b/i, "an Aadhaar number"],
    [/\b[Nn]ame\s*[:-]\s*\S+/, "a name label"],
    [/#\s?\d+|\b\d+(?:st|nd|rd|th)\s+(?:cross|main|block|stage|phase)\b/i, "an address"],
  ];
  function identifierIssue(t) {
    for (const [re, what] of IDENTIFIER_CHECKS) if (re.test(t)) return what;
    return null;
  }
  function safeText(v, max, label, required = true) {
    const t = text(v, max, label, required);
    const issue = t && identifierIssue(t);
    need(!issue, label + " seems to contain " + issue + ". Remove anything that could identify a child or family.");
    return t;
  }

  // ---------------------------------------------------------------- programme and batches
  const PROGRAMME_FIELDS = [
    "format",
    "institution",
    "unit",
    "university",
    "programmeName",
    "shortName",
    "currentBatch",
    "batches",
    "rhythm",
    "settings",
    "links",
    "privacy",
    "committee",
    "modules",
    "levels",
    "epas",
    "schedule",
    "licAcademic",
    "exams",
    "services",
    "visits",
    "commitments",
    "inventory",
  ];
  function programmeFields(P) {
    const out = {};
    for (const k of PROGRAMME_FIELDS) if (P[k] !== undefined) out[k] = clone(P[k]);
    out.settings = { researchRequired: false, attendanceTarget: 80, visitTarget: 4, ...(out.settings || {}) };
    out.links = { eLogbook: "", sharedFolder: "", handbook: "", parentFeedbackForm: "", ...(out.links || {}) };
    out.versions = {};
    return out;
  }
  function batchById(d, id) {
    const bs = d.programme.batches;
    return bs.find((b) => b.id === id) || bs.find((b) => b.id === d.programme.currentBatch) || bs[0];
  }
  function batchFor(d, u) {
    return batchById(d, u && u.role === "fellow" ? u.batchId : d.programme.currentBatch);
  }
  function windowOf(b) {
    return { from: addDays(b.start, -21), to: addDays(b.end, 90) };
  }
  function quarterOf(b, date) {
    return (
      b.quarters.find((q) => date >= q.start && date <= q.end) ||
      (date < b.start ? b.quarters[0] : b.quarters[b.quarters.length - 1])
    );
  }
  function previewDay(d) {
    return addDays(batchById(d, d.programme.currentBatch).start, 81);
  }
  function monthsOf(b) {
    const out = [];
    let y = +b.start.slice(0, 4),
      m = +b.start.slice(5, 7);
    for (let i = 0; i < 30; i++) {
      const key = y + "-" + String(m).padStart(2, "0");
      const mStart = key + "-01";
      if (mStart > b.end) break;
      const next = m === 12 ? y + 1 + "-01-01" : y + "-" + String(m + 1).padStart(2, "0") + "-01";
      const mEnd = addDays(next, -1);
      const from = mStart < b.start ? b.start : mStart,
        to = mEnd > b.end ? b.end : mEnd;
      if (daysBetween(from, to) + 1 >= 15) out.push({ key, label: MONTHS[m - 1] + " " + y, from, to });
      m++;
      if (m > 12) {
        m = 1;
        y++;
      }
    }
    return out;
  }

  // Assessment slots for one fellow, built from the LIC schedule and the batch's quarters.
  function slotsFor(d, fellow, t) {
    const b = batchById(d, fellow.batchId);
    const out = [];
    for (const r of d.programme.schedule || []) {
      const base = {
        ruleId: r.id,
        method: r.method,
        short: SHORT[r.id] || r.method,
        lic: r.lic,
        by: r.by,
        purpose: r.purpose,
        type: SLOT_TYPE[r.id] || "observation",
      };
      const add = (id, label, from, to, quarter) =>
        out.push({ ...base, id: r.id + "-" + id, label: base.short + " · " + label, from, to, quarter });
      if (r.every === "month") monthsOf(b).forEach((m) => add(m.key, m.label, m.from, m.to));
      else if (r.every === "quarter") b.quarters.forEach((q) => add("q" + q.n, "Quarter " + q.n, q.start, q.end, q.n));
      else if (r.every === "half") {
        add("h1", "first half", b.quarters[0].start, b.quarters[1].end);
        add("h2", "second half", b.quarters[2].start, b.quarters[3].end);
      } else if (r.every === "year") add("y", "year", b.quarters[2].start, b.end);
      else if (r.every === "rotation")
        (d.placements || [])
          .filter((p) => p.fellowId === fellow.id && p.kind === "Peripheral posting" && p.status !== "Cancelled")
          .forEach((p) => add(p.id, p.service, p.start, addDays(p.end, 14)));
    }
    const focus = b.slotFocus || {};
    return out
      .map((x) => ({ ...x, focus: focus[x.id] || "", ...slotState(d, fellow, x, t) }))
      .sort((a, z) => a.to.localeCompare(z.to) || a.id.localeCompare(z.id));
  }
  function slotState(d, fellow, slot, t) {
    const done = (status, x, by) => ({ status, doneOn: x.date, doneBy: by, ref: x.id });
    if (slot.type === "observation") {
      const o = (d.observations || []).find((o) => o.fellowId === fellow.id && o.slotId === slot.id);
      if (o) return done("Completed", o, o.reviewer);
    } else if (slot.type === "review" || slot.type === "gated") {
      const c = (d.checks || []).find((c) => c.fellowId === fellow.id && c.slotId === slot.id);
      if (c) return done("Completed", c, c.reviewer);
    } else if (slot.type === "reflection") {
      const r = (d.reflections || []).find((r) => r.fellowId === fellow.id && r.quarter === slot.quarter);
      if (r) return done("Completed", r, "Fellow");
    } else if (slot.type === "parent") {
      const p = (d.parentFeedback || []).find((p) => p.fellowId === fellow.id && p.date >= slot.from);
      if (p) return done("Completed", p, p.recordedBy);
    }
    const req = (d.requests || []).find((r) => r.fellowId === fellow.id && r.slotId === slot.id && r.status === "Requested");
    if (req) return { status: "Requested", ref: req.id, assessorId: req.assessorId || null };
    return { status: t > slot.to ? "Overdue" : t >= slot.from ? "Due now" : "Upcoming" };
  }

  // EPA passport: evidence counts, latest judgements by date, committee decisions.
  function passportFor(d, fellow, t) {
    const b = batchById(d, fellow.batchId),
      q = quarterOf(b, t).n;
    return d.programme.epas.map((e) => {
      const obs = (d.observations || []).filter((o) => o.fellowId === fellow.id && o.epa === e.id).sort(byDate);
      const rate = (src) =>
        (d.ratings || []).filter((r) => r.fellowId === fellow.id && r.epa === e.id && r.source === src).sort(byDate);
      const com = (d.committee || [])
        .filter((c) => c.fellowId === fellow.id)
        .flatMap((c) =>
          c.decisions
            .filter((x) => x.epa === e.id)
            .map((x) => ({ ...x, date: c.date, period: c.period, createdAt: c.createdAt })),
        )
        .sort(byDate);
      return {
        epa: e,
        quarter: q,
        target: (e.targets || {})[q] ?? null,
        observations: obs.length,
        assessors: new Set(obs.map((o) => o.reviewerId || o.reviewer)).size,
        maxObserved: obs.length ? Math.max(...obs.map((o) => o.level)) : 0,
        lastObserved: obs.length ? obs[obs.length - 1].level : 0,
        judgement: rate("Supervisor").pop() || null,
        self: rate("Self").pop() || null,
        committee: com.pop() || null,
      };
    });
  }

  function attendanceFor(d, fellow) {
    const sess = (d.sessions || []).filter(
      (x) => x.batchId === fellow.batchId && x.state === "Delivered" && !x.optional,
    );
    const rec = (d.attendance || []).filter((a) => a.fellowId === fellow.id);
    const count = (st) => sess.filter((x) => rec.some((a) => a.sessionId === x.id && a.status === st)).length;
    const attended = count("Attended"),
      absent = count("Not attended"),
      leave = count("On leave") + count("Excused");
    const base = attended + absent;
    return {
      delivered: sess.length,
      attended,
      absent,
      leave,
      unrecorded: sess.length - attended - absent - leave,
      pct: base ? Math.round((attended * 100) / base) : null,
    };
  }

  function sessionStatus(x, t) {
    return x.state === "Planned" && x.date < t ? "Awaiting confirmation" : x.state;
  }

  // ---------------------------------------------------------------- state
  const COLLECTIONS = [
    "users",
    "sessions",
    "materials",
    "logs",
    "requests",
    "observations",
    "ratings",
    "committee",
    "checks",
    "attendance",
    "leave",
    "feedback",
    "sessionFeedback",
    "parentFeedback",
    "supervision",
    "placements",
    "goals",
    "milestones",
    "examPractice",
    "reflections",
    "readiness",
    "alumni",
    "audit",
  ];
  function libraryToMaterial(x, batchId) {
    return {
      id: x.id || unique(),
      sessionId: x.sessionId || null,
      kind: x.role || x.kind || (x.sessionId ? "Pre-reading" : "Library"),
      type: x.type || "Paper",
      level: x.level || "Core",
      title: x.title,
      citation: x.citation || "",
      description: x.description || "",
      url: x.url,
      modules: x.modules || [],
      epas: x.epas || [],
      appraisal: x.appraisal || "",
      appraisalBy: x.appraisalBy || "",
      batchId: x.batchId || batchId,
      audience: "all",
      source: "link",
      status: "Published",
      uploader: "programme",
      uploadedBy: x.addedBy || "Programme",
      createdAt: x.added || "",
      readBy: [],
      withdrawn: false,
      version: 1,
    };
  }
  function ensure(s) {
    if (!s.programme) s.programme = programmeFields(PROGRAMME);
    if (!s.programme.versions) s.programme.versions = {};
    if (Array.isArray(s.assessments) && !Array.isArray(s.requests)) {
      s.requests = s.assessments.map((x) => ({ ...x, slotId: x.slotId || null }));
      delete s.assessments;
    }
    for (const k of COLLECTIONS) if (!Array.isArray(s[k])) s[k] = [];
    if (!s.examDates || typeof s.examDates !== "object") s.examDates = {};
    const cur = s.programme.currentBatch;
    for (const x of s.sessions) {
      if (!x.batchId) x.batchId = cur;
      if (!Array.isArray(x.presenterIds)) x.presenterIds = [];
      if (!Array.isArray(x.modules)) x.modules = [];
      if (!x.version) x.version = 1;
    }
    for (const u of s.users) if (u.role === "fellow" && !u.batchId) u.batchId = cur;
    s.schema = 3;
    return s;
  }
  function demoUsers(batchId) {
    return [
      { id: "d", name: "Programme director (demo)", role: "director", active: true },
      { id: "c", name: "Coordinator (demo)", role: "coordinator", active: true },
      { id: "t1", name: "Faculty 1 (demo)", role: "faculty", active: true },
      { id: "t2", name: "Faculty 2 (demo)", role: "faculty", active: true },
      { id: "a1", name: "Psychologist (demo assessor)", role: "assessor", active: true },
      ...[1, 2, 3, 4].map((i) => ({
        id: "f" + i,
        name: "Fellow " + i + " (demo)",
        role: "fellow",
        mentorId: i < 3 ? "t1" : "t2",
        batchId,
        active: true,
      })),
    ];
  }
  function initial(director = null, demo = false, P = PROGRAMME) {
    const prog = clone(P);
    const s = { schema: 3, dataset: demo ? "fictional" : "institutional", revision: 0 };
    for (const k of COLLECTIONS) s[k] = [];
    s.examDates = {};
    s.programme = programmeFields(prog);
    s.sessions = (prog.sessions || []).map((x) => ({
      presenterIds: [],
      modules: [],
      reason: "",
      ...clone(x),
      batchId: x.batchId || s.programme.currentBatch,
      ownerId: null,
      version: 1,
    }));
    s.materials = (prog.library || []).map((x) => libraryToMaterial(x, s.programme.currentBatch));
    if (director) s.users.push({ ...director });
    if (demo) {
      s.users = demoUsers(s.programme.currentBatch);
      let i = 0;
      for (const x of s.sessions) {
        if (NON_TEACHING.includes(x.state)) continue;
        const lead = x.lead || "";
        x.ownerId = /Suhas/.test(lead)
          ? "d"
          : /Vijaya|Clinical Psychology|Ashish/.test(lead)
            ? "a1"
            : i++ % 2
              ? "t2"
              : "t1";
      }
    }
    return ensure(s);
  }

  // ---------------------------------------------------------------- permissions
  const isAdmin = (a) => ADMIN.includes(a.role);
  const canReview = (s, a, fellowId) =>
    isAdmin(a) ||
    (["faculty"].includes(a.role) &&
      s.users.some((u) => u.id === fellowId && u.role === "fellow" && u.mentorId === a.id));
  const canTeach = (a, x) =>
    isAdmin(a) || a.role === "coordinator" || (TEACH.includes(a.role) && x.ownerId === a.id);
  function active(s, id) {
    const u = s.users.find((u) => u.id === id && u.active);
    need(u, "This account is not authorised for the fellowship.", 403);
    return u;
  }
  function roleIn(a, ...roles) {
    need(roles.includes(a.role), "Your account cannot do that.", 403);
  }
  function plain(u) {
    return {
      id: u.id,
      name: u.name,
      role: u.role,
      active: u.active,
      mentorId: u.mentorId || null,
      batchId: u.batchId || null,
    };
  }
  function canReadMaterial(s, a, r) {
    if (r.withdrawn || r.status === "Declined") return isAdmin(a) || r.uploader === a.id;
    if (r.status === "Suggested") return r.uploader === a.id || STAFF.includes(a.role);
    if (r.audience === "all") return true;
    return a.id === r.audience || r.uploader === a.id || canReview(s, a, r.audience);
  }

  // ---------------------------------------------------------------- views
  function sessionView(s, a, x, t) {
    const fb = s.sessionFeedback.filter((f) => f.sessionId === x.id);
    const v = {
      ...x,
      status: sessionStatus(x, t),
      canTeach: canTeach(a, x),
      ownerName: s.users.find((u) => u.id === x.ownerId)?.name || "",
      presenterNames: (x.presenterIds || []).map((id) => s.users.find((u) => u.id === id)?.name).filter(Boolean),
    };
    if (isAdmin(a) || (TEACH.includes(a.role) && x.ownerId === a.id))
      v.feedbackSummary = {
        count: fb.length,
        useful: fb.length ? Math.round((fb.reduce((n, f) => n + f.useful, 0) / fb.length) * 10) / 10 : null,
        comments: fb.map((f) => f.improve).filter(Boolean),
      };
    if (a.role === "fellow") v.myFeedback = fb.find((f) => f.fellowId === a.id) || null;
    return v;
  }
  function view(s, actorId, demo = false) {
    ensure(s);
    const a = active(s, actorId),
      t = demo ? previewDay(s) : today();
    const admin = isAdmin(a),
      coord = a.role === "coordinator",
      teach = TEACH.includes(a.role),
      fellow = a.role === "fellow";
    const mine = (f) => (fellow && f === a.id) || canReview(s, a, f);
    const owns = (sessionId) => s.sessions.some((x) => x.id === sessionId && x.ownerId === a.id);
    return {
      version: VERSION,
      today: t,
      demo: !!demo,
      revision: s.revision,
      dataset: s.dataset,
      actor: { ...plain(a), attestedAt: a.attestedAt || null },
      programme: s.programme,
      users: s.users
        .filter((u) => admin || u.active)
        .map((u) => (admin ? { ...plain(u), oid: u.oid || "", email: u.email || "" } : plain(u))),
      sessions: s.sessions.map((x) => sessionView(s, a, x, t)),
      materials: s.materials
        .filter((r) => canReadMaterial(s, a, r))
        .map((r) => {
          const { data, ...m } = r;
          m.readBy = fellow ? (r.readBy || []).filter((i) => i === a.id) : admin || r.uploader === a.id ? r.readBy || [] : [];
          m.canEdit = admin || coord || r.uploader === a.id || owns(r.sessionId);
          return m;
        }),
      logs: s.logs.filter((x) => mine(x.fellowId)),
      requests: s.requests.filter(
        (x) =>
          mine(x.fellowId) ||
          (teach && (x.assessorId === a.id || (!x.assessorId && x.status === "Requested") || x.completedBy === a.id)),
      ),
      observations: s.observations.filter((x) => mine(x.fellowId) || x.reviewerId === a.id),
      ratings: s.ratings.filter((x) => mine(x.fellowId) || x.reviewerId === a.id),
      committee: s.committee.filter((x) => mine(x.fellowId)),
      checks: s.checks.filter((x) => mine(x.fellowId)),
      attendance: s.attendance.filter(
        (x) => (fellow && x.fellowId === a.id) || admin || coord || (teach && owns(x.sessionId)),
      ),
      leave: s.leave
        .filter((x) => (fellow && x.fellowId === a.id) || canReview(s, a, x.fellowId) || coord)
        .map((x) =>
          coord ? { id: x.id, fellowId: x.fellowId, from: x.from, to: x.to, type: x.type, status: x.status } : x,
        ),
      feedback: s.feedback.filter((x) => mine(x.fellowId)),
      sessionFeedback: s.sessionFeedback.filter((x) => fellow && x.fellowId === a.id),
      parentFeedback: s.parentFeedback.filter((x) => mine(x.fellowId)),
      supervision: s.supervision.filter((x) => mine(x.fellowId)),
      placements: s.placements.filter((x) => mine(x.fellowId)),
      goals: s.goals.filter((x) => mine(x.fellowId)),
      milestones: s.milestones.filter((x) => mine(x.fellowId)),
      examPractice: s.examPractice.filter((x) => mine(x.fellowId)),
      reflections: s.reflections.filter((x) => mine(x.fellowId)),
      readiness: fellow ? [] : s.readiness,
      examDates: s.examDates,
      alumni: admin ? s.alumni : [],
      audit: admin ? s.audit.slice(-150).reverse() : [],
    };
  }
  // Read-only view for the public programme page (no accounts).
  function publicView(s, t = today()) {
    ensure(s);
    return {
      version: VERSION,
      today: t,
      public: true,
      programme: s.programme,
      users: [],
      sessions: s.sessions.map((x) => ({
        ...x,
        ownerId: null,
        status: x.state === "Planned" && x.date < t ? "Past" : x.state,
        presenterNames: [],
      })),
      materials: s.materials
        .filter((r) => !r.withdrawn && r.status === "Published" && r.audience === "all" && r.source === "link")
        .map(({ data, ...m }) => ({ ...m, readBy: [] })),
    };
  }

  // ---------------------------------------------------------------- programme export (for GitHub)
  function exportProgramme(s, updated = today()) {
    ensure(s);
    const P = { format: 3, updated };
    for (const k of PROGRAMME_FIELDS) if (k !== "format" && s.programme[k] !== undefined) P[k] = clone(s.programme[k]);
    P.sessions = s.sessions.map((x) => {
      const y = {
        id: x.id,
        batchId: x.batchId,
        date: x.date,
        slot: x.slot,
        title: x.title,
        kind: x.kind,
        phase: x.phase,
        lead: x.lead || "",
        presenter: x.presenter || "",
        note: x.note || "",
        modules: x.modules || [],
        optional: !!x.optional,
        state: x.state === "Delivered" ? "Planned" : x.state,
        presenterIds: [],
      };
      if (x.reason && NON_TEACHING.includes(x.state)) y.reason = x.reason;
      if (x.education)
        y.education = {
          epa: x.education.epa,
          location: x.education.location,
          group: x.education.group,
          objectives: x.education.objectives,
          preparation: x.education.preparation,
        };
      return y;
    });
    P.library = s.materials
      .filter(
        (r) => !r.withdrawn && !r.demo && r.status === "Published" && r.audience === "all" && r.source === "link",
      )
      .map((r) => ({
        id: r.id,
        sessionId: r.sessionId || null,
        role: r.kind,
        type: r.type,
        level: r.level,
        title: r.title,
        citation: r.citation || "",
        description: r.description || "",
        url: r.url,
        modules: r.modules || [],
        epas: r.epas || [],
        appraisal: r.appraisal || "",
        appraisalBy: /\(demo\)$/.test(r.appraisalBy || "") ? "" : r.appraisalBy || "",
        batchId: r.batchId,
        addedBy: r.uploader === "programme" ? r.uploadedBy : "",
        added: (r.createdAt || "").slice(0, 10),
      }));
    return P;
  }
  function programmeFile(s, updated) {
    const P = exportProgramme(s, updated);
    return (
      "/* CAP Fellowship Hub: programme file.\n" +
      "   This is the one file you replace on GitHub to update the calendar, reading library and year plan.\n" +
      "   Make changes inside the hub (Programme > Publish to GitHub) rather than by hand where you can. */\n" +
      "(function (root) {\n  var P = " +
      JSON.stringify(P, null, 2).replace(/\n/g, "\n  ") +
      ';\n  if (typeof module === "object" && module.exports) module.exports = P;\n  else root.CAP_PROGRAMME = P;\n})(typeof globalThis !== "undefined" ? globalThis : this);\n'
    );
  }

  // ---------------------------------------------------------------- validation of programme sections
  function checkQuarter(q, i, b) {
    need(q && typeof q === "object", "Quarter " + (i + 1) + " is invalid.");
    const out = {
      n: i + 1,
      label: text(q.label, 60, "Quarter " + (i + 1) + " name"),
      start: day(q.start, "quarter " + (i + 1) + " start"),
      end: day(q.end, "quarter " + (i + 1) + " end"),
      reviewFrom: day(q.reviewFrom, "quarter " + (i + 1) + " review date"),
      focus: text(q.focus || "", 200, "Quarter " + (i + 1) + " focus", false),
    };
    need(out.start <= out.end, "Quarter " + (i + 1) + " ends before it starts.");
    need(
      out.reviewFrom >= out.start && out.reviewFrom <= addDays(out.end, 30),
      "Quarter " + (i + 1) + " feedback date must fall in the quarter (or within 30 days after it).",
    );
    return out;
  }
  function checkBatch(v, existing) {
    need(v && typeof v === "object", "Batch details are invalid.");
    const b = {
      ...(existing || {}),
      id: existing ? existing.id : text(v.id, 20, "Batch code"),
      label: text(v.label, 60, "Batch name"),
      start: day(v.start, "batch start"),
      end: day(v.end, "batch end"),
    };
    need(/^[A-Za-z0-9-]+$/.test(b.id), "Batch code may use letters, numbers and hyphens only.");
    need(b.start < b.end && daysBetween(b.start, b.end) <= 800, "Batch dates are not a plausible fellowship year.");
    need(Array.isArray(v.quarters) && v.quarters.length === 4, "A batch has four quarters.");
    b.quarters = v.quarters.map((q, i) => checkQuarter(q, i, b));
    need(b.quarters[0].start === b.start, "Quarter 1 must start on the batch start date.");
    need(b.quarters[3].end === b.end, "Quarter 4 must end on the batch end date.");
    for (let i = 1; i < 4; i++)
      need(b.quarters[i].start > b.quarters[i - 1].end, "Quarters must follow each other without overlap.");
    return b;
  }
  function checkMilestones(v, b) {
    need(Array.isArray(v) && v.length <= 80, "Milestones list is invalid.");
    const ids = new Set();
    return v.map((m, i) => {
      const id = m.id ? text(m.id, 12, "Milestone code") : "m" + Date.now().toString(36) + i;
      need(!ids.has(id), "Milestone codes must be unique.");
      ids.add(id);
      return {
        id,
        title: text(m.title, 160, "Milestone " + (i + 1)),
        due: day(m.due, "milestone due date"),
        group: text(m.group || "Other", 40, "Milestone group"),
        status: one(m.status || "Required", ["Required", "Suggested", "Optional"], "milestone status"),
      };
    });
  }
  function checkInduction(v) {
    need(Array.isArray(v) && v.length <= 60, "Checklist is invalid.");
    return v.map((m, i) => ({
      id: m.id ? text(m.id, 12, "Item code") : "r" + Date.now().toString(36) + i,
      title: text(m.title, 160, "Checklist item " + (i + 1)),
      due: day(m.due, "checklist due date"),
      owner: text(m.owner || "Programme team", 60, "Owner"),
    }));
  }

  // ---------------------------------------------------------------- apply
  function apply(s, actorId, op, p, demo = false) {
    ensure(s);
    const a = active(s, actorId),
      now = isoNow(),
      t = demo ? previewDay(s) : today(),
      id = unique();
    p = p && typeof p === "object" && !Array.isArray(p) ? p : {};
    let ref = "",
      description = "",
      before = null,
      after = null;
    const done = (r, d) => {
      ref = r;
      description = d;
    };
    const fellowById = (fid) => {
      const u = active(s, fid);
      need(u.role === "fellow", "Choose a fellow.");
      return u;
    };
    const winFor = (u) => windowOf(batchFor(s, u));
    const inWindow = (v, u, label = "date") => {
      v = day(v, label);
      const w = winFor(u);
      need(v >= w.from && v <= w.to, "Choose a " + label + " within the fellowship year.");
      return v;
    };
    const learnDay = (v, u, label = "date") => {
      v = inWindow(v, u, label);
      need(v <= t, "The " + label + " cannot be in the future.");
      return v;
    };
    const mentorOf = (fid) =>
      need(canReview(s, a, fid), "Only the fellow's mentor or the programme director can do this.", 403);
    const selfOnly = (x) => need(a.role === "fellow" && a.id === x.fellowId, "Only the fellow can do this.", 403);
    const epaId = (v) => {
      const n = Number(v);
      need(Number.isInteger(n) && s.programme.epas.some((e) => e.id === n), "Choose a valid EPA.");
      return n;
    };
    const moduleId = (v) => {
      const n = Number(v);
      need(Number.isInteger(n) && s.programme.modules.some((m) => m.id === n), "Choose a valid curriculum module.");
      return n;
    };
    const attested = () => !!a.attestedAt || p.confirm === "yes";
    const batchOfSession = (x) => batchById(s, x.batchId);

    switch (op) {
      // ------------------------------------------------ accounts
      case "user.create": {
        roleIn(a, ...ADMIN);
        const allowed =
          a.role === "director"
            ? ["fellow", "faculty", "assessor", "coordinator", "deputy"]
            : ["fellow", "faculty", "assessor", "coordinator"];
        const role = one(p.role, allowed, "role");
        const name = text(p.name, 80, "Display name");
        const oid = demo ? "demo-" + id : text(p.oid, 36, "Microsoft (Entra) object ID").toLowerCase();
        need(demo || uuid.test(oid), "Enter the person's Microsoft Entra object ID (a GUID from IT).");
        need(!s.users.some((u) => u.oid === oid), "That identity is already registered.", 409);
        const u = { id, oid, name, role, active: true, email: text(p.email || "", 120, "Email", false) };
        if (role === "fellow") {
          if (p.mentorId) {
            const m = active(s, p.mentorId);
            need(["faculty", "deputy", "director"].includes(m.role), "Choose an active faculty mentor.");
            u.mentorId = m.id;
          } else u.mentorId = null;
          u.batchId = batchById(s, p.batchId || s.programme.currentBatch).id;
        }
        s.users.push(u);
        done(id, "Account registered: " + ROLE_LABEL[role]);
        break;
      }
      case "user.update": {
        roleIn(a, ...ADMIN);
        const u = found(s.users, p.id, "Account");
        need(u.role !== "director", "The programme director's access is managed by IT.", 403);
        need(!(a.role === "deputy" && u.role === "deputy"), "Only the programme director can change a deputy.", 403);
        if (p.active !== undefined) {
          need(typeof p.active === "boolean", "Invalid access state.");
          u.active = p.active;
        }
        if (p.name !== undefined) u.name = text(p.name, 80, "Display name");
        if (p.email !== undefined) u.email = text(p.email, 120, "Email", false);
        if (p.mentorId !== undefined) {
          need(u.role === "fellow", "Only fellows have mentors.");
          if (p.mentorId) {
            const m = active(s, p.mentorId);
            need(["faculty", "deputy", "director"].includes(m.role), "Choose an active faculty mentor.");
          }
          u.mentorId = p.mentorId || null;
        }
        if (p.batchId !== undefined) {
          need(u.role === "fellow", "Only fellows belong to a batch.");
          u.batchId = found(s.programme.batches, p.batchId, "Batch").id;
        }
        done(u.id, "Account updated");
        break;
      }
      case "privacy.attest": {
        need(!a.attestedAt, "You have already confirmed the privacy rule.", 409);
        a.attestedAt = now;
        done(a.id, "Privacy rule confirmed");
        break;
      }

      // ------------------------------------------------ programme
      case "programme.save": {
        const section = one(
          p.section,
          ["settings", "links", "rhythm", "privacy", "batch", "epaTargets", "milestones", "induction", "slotFocus", "committee"],
          "programme section",
        );
        if (["links", "rhythm", "induction"].includes(section)) roleIn(a, ...ADMIN, "coordinator");
        else roleIn(a, ...ADMIN);
        const vers = s.programme.versions;
        need(
          (p.version ?? 0) === (vers[section] || 0),
          "Someone else changed this part of the programme. Refresh and try again.",
          409,
        );
        const v = p.value;
        const b = batchById(s, p.batchId || s.programme.currentBatch);
        if (section === "settings") {
          need(v && typeof v === "object", "Settings are invalid.");
          const target = Number(v.attendanceTarget),
            visits = Number(v.visitTarget);
          need(Number.isInteger(target) && target >= 50 && target <= 100, "Attendance target must be 50 to 100.");
          need(Number.isInteger(visits) && visits >= 0 && visits <= 20, "Visit target must be 0 to 20.");
          s.programme.settings = { researchRequired: v.researchRequired === true, attendanceTarget: target, visitTarget: visits };
        } else if (section === "links") {
          need(v && typeof v === "object", "Links are invalid.");
          const out = {};
          for (const k of ["eLogbook", "sharedFolder", "handbook", "parentFeedbackForm"])
            out[k] = v[k] ? httpsLink(v[k], "Link") : "";
          s.programme.links = out;
        } else if (section === "rhythm") s.programme.rhythm = text(v, 400, "Weekly rhythm");
        else if (section === "privacy") s.programme.privacy = text(v, 1500, "Privacy notice");
        else if (section === "batch") {
          const nb = checkBatch(v, b);
          s.programme.batches[s.programme.batches.indexOf(b)] = nb;
        } else if (section === "epaTargets") {
          need(v && typeof v === "object", "Targets are invalid.");
          for (const e of s.programme.epas) {
            const row = v[e.id] || {};
            const next = {};
            for (const q of [1, 2, 3, 4]) {
              const x = row[q];
              next[q] = x === null || x === "" || x === undefined ? null : one(Number(x), [1, 2, 3, 4, 5], "target level");
            }
            e.targets = next;
          }
        } else if (section === "milestones") b.milestones = checkMilestones(v, b);
        else if (section === "induction") b.induction = checkInduction(v);
        else if (section === "slotFocus") {
          need(v && typeof v === "object" && !Array.isArray(v), "Focus notes are invalid.");
          const out = {};
          for (const [k, x] of Object.entries(v)) if (x) out[text(k, 40, "Slot")] = text(x, 160, "Focus note");
          b.slotFocus = out;
        } else if (section === "committee") {
          need(v && Array.isArray(v.members) && v.members.length <= 12, "Committee is invalid.");
          s.programme.committee = {
            members: v.members.map((m) => text(m, 80, "Committee member")).filter(Boolean),
            note: text(v.note || "", 300, "Committee note", false),
          };
        }
        vers[section] = (vers[section] || 0) + 1;
        done(section, "Programme updated: " + section);
        break;
      }
      case "batch.create": {
        roleIn(a, ...ADMIN);
        const cur = batchById(s, s.programme.currentBatch);
        const bid = text(p.id, 20, "Batch code");
        need(!s.programme.batches.some((b) => b.id === bid), "That batch code already exists.", 409);
        const start = day(p.start, "start date"),
          end = day(p.end, "end date");
        const shift = Math.round(daysBetween(cur.start, start) / 7) * 7;
        const quarters = cur.quarters.map((q) => ({
          ...q,
          start: addDays(q.start, shift),
          end: addDays(q.end, shift),
          reviewFrom: addDays(q.reviewFrom, shift),
        }));
        quarters[0].start = start;
        quarters[3].end = end;
        const nb = checkBatch({ id: bid, label: p.label, start, end, quarters }, null);
        nb.milestones = (cur.milestones || []).map((m) => ({ ...m, due: addDays(m.due, shift) }));
        nb.induction = (cur.induction || []).map((m) => ({ ...m, due: addDays(m.due, shift) }));
        nb.slotFocus = Object.fromEntries(
          Object.entries(cur.slotFocus || {}).filter(([k]) => /-(q\d|h\d|y)$/.test(k)),
        );
        s.programme.batches.push(nb);
        if (p.copyCalendar === true)
          for (const x of s.sessions.filter((x) => x.batchId === cur.id && ["Planned", "Delivered"].includes(x.state)))
            s.sessions.push({
              ...clone(x),
              id: unique(),
              batchId: bid,
              date: addDays(x.date, shift),
              state: "Planned",
              actualDate: undefined,
              presenterIds: [],
              version: 1,
              reason: "",
            });
        if (p.activate === true) s.programme.currentBatch = bid;
        done(bid, "Batch created: " + nb.label);
        break;
      }
      case "batch.activate": {
        roleIn(a, ...ADMIN);
        s.programme.currentBatch = found(s.programme.batches, p.id, "Batch").id;
        done(p.id, "Current batch set");
        break;
      }

      // ------------------------------------------------ calendar
      case "session.save": {
        roleIn(a, ...ADMIN, "coordinator");
        const old = p.id ? found(s.sessions, p.id, "Session") : null;
        if (old) {
          need(old.state !== "Cancelled", "Restore a cancelled session before editing it.");
          need(p.version === old.version, "This session has changed. Refresh and try again.", 409);
        }
        const sb = found(s.programme.batches, p.batchId || old?.batchId || s.programme.currentBatch, "Batch");
        const batchId = sb.id;
        const date = day(p.date);
        const x = {
          ...(old || {}),
          id: old?.id || id,
          batchId,
          date,
          slot: text(p.slot, 80, "Time"),
          title: text(p.title, 200, "Title"),
          kind: one(p.kind, KINDS, "session type"),
          phase: quarterOf(sb, date).n,
          lead: text(p.lead || "", 120, "Lead", false),
          presenter: text(p.presenter || "", 100, "Presenter", false),
          presenterIds: list(p.presenterIds, 4, (f) => fellowById(f).id, "Presenting fellows"),
          note: text(p.note || "", 400, "Notes", false),
          modules: list(p.modules, 8, moduleId, "Curriculum module"),
          optional: p.optional === true,
          ownerId: p.ownerId === undefined ? old?.ownerId || null : p.ownerId || null,
          state: old ? old.state : one(p.state || "Planned", ["Planned", "Holiday / replaced", "No teaching / shadowing"], "status"),
          version: (old?.version || 0) + 1,
          reason: text(p.reason || "", 160, "Reason for the change", !!old),
        };
        if (x.ownerId) {
          const u = active(s, x.ownerId);
          need(TEACH.includes(u.role), "The teacher must be a faculty, assessor or director account.");
        }
        before = old ? clone(old) : null;
        after = clone(x);
        if (old) {
          s.sessions[s.sessions.indexOf(old)] = x;
          done(x.id, "Calendar changed: " + old.date + " " + old.slot + " to " + x.date + " " + x.slot + "; " + x.reason);
        } else {
          s.sessions.push(x);
          done(x.id, "Calendar session added: " + x.title);
        }
        break;
      }
      case "session.cancel": {
        roleIn(a, ...ADMIN, "coordinator");
        const x = found(s.sessions, p.id, "Session");
        need(x.state === "Planned", "Only a planned session can be cancelled.");
        need(p.version === x.version, "This session has changed. Refresh and try again.", 409);
        before = clone(x);
        x.reason = text(p.reason, 160, "Reason");
        x.state = "Cancelled";
        x.version++;
        after = clone(x);
        done(x.id, "Session cancelled: " + x.reason);
        break;
      }
      case "session.restore": {
        roleIn(a, ...ADMIN);
        const x = found(s.sessions, p.id, "Session");
        need(x.state === "Cancelled", "Only a cancelled session can be restored.");
        before = clone(x);
        x.state = "Planned";
        x.reason = text(p.reason, 160, "Reason");
        x.version++;
        after = clone(x);
        done(x.id, "Session restored");
        break;
      }
      case "session.deliver": {
        const x = found(s.sessions, p.id, "Session");
        need(canTeach(a, x), "Only the session's teacher, the coordinator or the director can confirm it.", 403);
        need(x.state === "Planned", "Only a planned session can be confirmed.");
        need(p.version === x.version, "This session has changed. Refresh and try again.", 409);
        const d = day(p.date || x.date);
        need(d >= x.date, "A session cannot be held before its scheduled date. Move it first.");
        need(d <= t, "Confirm a session on or after the day it was held.");
        before = clone(x);
        x.state = "Delivered";
        x.actualDate = d;
        x.reason = text(p.reason || "", 160, "Note", false);
        x.version++;
        after = clone(x);
        done(x.id, "Session confirmed as held");
        break;
      }
      case "session.undeliver": {
        roleIn(a, ...ADMIN);
        const x = found(s.sessions, p.id, "Session");
        need(x.state === "Delivered", "This session is not marked as held.");
        need(!s.attendance.some((v) => v.sessionId === x.id), "Attendance is recorded for this session; correct that first.");
        before = clone(x);
        x.state = "Planned";
        delete x.actualDate;
        x.reason = text(p.reason, 160, "Reason");
        x.version++;
        after = clone(x);
        done(x.id, "Session returned to planned");
        break;
      }
      case "session.education": {
        const x = found(s.sessions, p.id, "Session");
        need(canTeach(a, x), "Only the session's teacher, the coordinator or the director can do this.", 403);
        x.education = {
          epa: epaId(p.epa),
          location: text(p.location || "", 100, "Location", false),
          group: text(p.group || "All fellows", 80, "Group"),
          objectives: safeText(p.objectives, 400, "Learning objectives"),
          preparation: safeText(p.preparation || "", 300, "Preparation", false),
          updatedBy: a.name,
          updatedAt: now,
        };
        x.version++;
        done(x.id, "Session learning details updated");
        break;
      }
      case "attendance.confirm":
      case "attendance.bulk": {
        const x = found(s.sessions, p.sessionId, "Session");
        need(canTeach(a, x), "Only the session's teacher, the coordinator or the director can record attendance.", 403);
        need(x.state === "Delivered", "Confirm the session as held before recording attendance.");
        const entries = op === "attendance.confirm" ? [{ fellowId: p.fellowId, status: p.status }] : p.entries;
        need(Array.isArray(entries) && entries.length && entries.length <= 30, "Add attendance for at least one fellow.");
        let added = 0;
        for (const e of entries) {
          const f = fellowById(e.fellowId);
          need(f.batchId === x.batchId, f.name + " is not in this session's batch.");
          const status = one(e.status, ATTEND, "attendance status");
          const rec = s.attendance.find((v) => v.sessionId === x.id && v.fellowId === f.id);
          if (rec) {
            need(rec.status === status, f.name + " is already recorded as " + rec.status + ". Use Correct attendance.", 409);
            continue;
          }
          s.attendance.push({ id: unique(), sessionId: x.id, fellowId: f.id, status, by: a.name, at: now, history: [] });
          added++;
        }
        done(x.id, "Attendance recorded for " + added + " fellow(s)");
        break;
      }
      case "attendance.correct": {
        roleIn(a, ...ADMIN);
        const x = found(s.sessions, p.sessionId, "Session");
        need(x.state === "Delivered", "The session is not marked as held.");
        const f = fellowById(p.fellowId);
        const status = one(p.status, ATTEND, "attendance status");
        const reason = text(p.reason, 160, "Reason for the correction");
        let rec = s.attendance.find((v) => v.sessionId === x.id && v.fellowId === f.id);
        if (!rec) {
          rec = { id: unique(), sessionId: x.id, fellowId: f.id, status, by: a.name, at: now, history: [] };
          s.attendance.push(rec);
        } else {
          need(rec.status !== status, "The record already says " + status + ".");
          rec.history = [...(rec.history || []), { from: rec.status, to: status, by: a.name, at: now, reason }];
          rec.status = status;
        }
        done(rec.id, "Attendance corrected: " + reason);
        break;
      }
      case "session.feedback": {
        roleIn(a, "fellow");
        const x = found(s.sessions, p.sessionId, "Session");
        need(x.state === "Delivered", "Feedback opens once the session is held.");
        need(x.batchId === a.batchId, "This session is not in your batch.");
        const rec = s.attendance.find((v) => v.sessionId === x.id && v.fellowId === a.id);
        need(!rec || rec.status === "Attended", "You were recorded as not attending this session.");
        need(!s.sessionFeedback.some((f) => f.sessionId === x.id && f.fellowId === a.id), "Feedback already given.", 409);
        s.sessionFeedback.push({
          id,
          sessionId: x.id,
          fellowId: a.id,
          useful: one(Number(p.useful), [1, 2, 3, 4, 5], "rating"),
          improve: safeText(p.improve || "", 200, "Suggestion", false),
          at: now,
        });
        done(x.id, "Session feedback given");
        break;
      }

      // ------------------------------------------------ reading library
      case "material.add": {
        const session = p.sessionId ? found(s.sessions, p.sessionId, "Session") : null;
        if (session) need(!NON_TEACHING.includes(session.state), "Choose a teaching session.");
        const staff = STAFF.includes(a.role);
        const presenter = !!session && a.role === "fellow" && (session.presenterIds || []).includes(a.id);
        const audience = p.audience && p.audience !== "all" ? fellowById(p.audience).id : "all";
        need(audience === "all" || staff, "Only staff can share with one fellow.", 403);
        const r = {
          id,
          sessionId: session?.id || null,
          kind: session ? one(p.kind || "Pre-reading", MATERIAL_ROLES.slice(0, 3), "reading type") : "Library",
          type: one(p.type || "Paper", MATERIAL_TYPES, "resource type"),
          level: one(p.level || "Core", ["Core", "Further"], "level"),
          title: text(p.title, 200, "Title"),
          citation: text(p.citation || "", 400, "Citation", false),
          description: safeText(p.description || "", 300, "Note", false),
          modules: list(p.modules, 6, moduleId, "Curriculum module"),
          epas: list(p.epas, 8, epaId, "EPA"),
          appraisal: safeText(p.appraisal || "", 1000, "Appraisal", false),
          appraisalBy: p.appraisal ? a.name : "",
          batchId: session?.batchId || batchFor(s, a).id,
          audience,
          uploader: a.id,
          uploadedBy: a.name,
          createdAt: now,
          readBy: [],
          withdrawn: false,
          status: staff || presenter ? "Published" : "Suggested",
          source: one(p.source || "link", ["link", "file"], "source"),
          version: 1,
        };
        if (demo && p.demoSeed === true) r.demo = true;
        if (r.source === "link") r.url = httpsLink(p.url);
        else {
          need(staff, "Fellows share links; files need staff upload.", 403);
          Object.assign(r, safeFile(p, demo));
          const total = s.materials.reduce((n, m) => n + (m.withdrawn ? 0 : m.size || 0), 0);
          need(
            total + r.size <= (demo ? 2 : 30) * 1024 * 1024,
            "Upload storage limit reached; share an institution-approved link instead.",
          );
        }
        s.materials.push(r);
        done(id, r.status === "Published" ? "Reading shared" : "Reading suggested for approval");
        break;
      }
      case "material.update": {
        const r = found(s.materials, p.id, "Reading");
        need(!r.withdrawn, "This reading was withdrawn.");
        need(p.version === r.version, "This reading has changed. Refresh and try again.", 409);
        const session = r.sessionId ? s.sessions.find((x) => x.id === r.sessionId) : null;
        const presenter = a.role === "fellow" && session && (session.presenterIds || []).includes(a.id);
        const editor =
          isAdmin(a) || a.role === "coordinator" || r.uploader === a.id || (session && session.ownerId === a.id);
        need(editor || presenter, "You cannot edit this reading.", 403);
        if (editor) {
          if (p.title !== undefined) r.title = text(p.title, 200, "Title");
          if (p.citation !== undefined) r.citation = text(p.citation, 400, "Citation", false);
          if (p.description !== undefined) r.description = safeText(p.description, 300, "Note", false);
          if (p.type !== undefined) r.type = one(p.type, MATERIAL_TYPES, "resource type");
          if (p.level !== undefined) r.level = one(p.level, ["Core", "Further"], "level");
          if (p.modules !== undefined) r.modules = list(p.modules, 6, moduleId, "Curriculum module");
          if (p.epas !== undefined) r.epas = list(p.epas, 8, epaId, "EPA");
          if (p.url !== undefined && r.source === "link") r.url = httpsLink(p.url);
        }
        if (p.appraisal !== undefined) {
          r.appraisal = safeText(p.appraisal, 1000, "Appraisal", false);
          r.appraisalBy = r.appraisal ? a.name : "";
        }
        r.version++;
        done(r.id, "Reading updated");
        break;
      }
      case "material.approve": {
        roleIn(a, ...ADMIN, "coordinator", "faculty");
        const r = found(s.materials, p.id, "Reading");
        need(r.status === "Suggested", "This reading is not awaiting approval.");
        r.status = one(p.decision, ["Published", "Declined"], "decision");
        r.decisionNote = text(p.note || "", 200, "Note", false);
        r.decidedBy = a.name;
        r.version++;
        done(r.id, "Suggested reading " + r.status.toLowerCase());
        break;
      }
      case "material.withdraw": {
        const r = found(s.materials, p.id, "Reading");
        need(isAdmin(a) || a.role === "coordinator" || r.uploader === a.id, "Only the person who shared it, the coordinator or the director can withdraw this.", 403);
        need(!r.withdrawn, "Already withdrawn.");
        r.withdrawn = true;
        r.withdrawnAt = now;
        delete r.data;
        r.version++;
        done(r.id, "Reading withdrawn");
        break;
      }
      case "material.read": {
        roleIn(a, "fellow");
        const r = found(s.materials, p.id, "Reading");
        need(!r.withdrawn && r.status === "Published" && canReadMaterial(s, a, r), "You cannot open this reading.", 403);
        r.readBy = r.readBy || [];
        need(!r.readBy.includes(a.id), "Already marked as read.", 409);
        r.readBy.push(a.id);
        done(r.id, "Reading marked as read");
        break;
      }

      // ------------------------------------------------ logbook
      case "clinical.save": {
        roleIn(a, "fellow");
        need(attested(), "Confirm the privacy rule (no identifying information) before logging.");
        const old = p.id ? found(s.logs, p.id, "Log entry") : null;
        if (old) {
          selfOnly(old);
          need(["Draft", "Revision requested", "Logged"].includes(old.status), "Only a draft, logged or returned entry can be edited.");
          if (p.version !== undefined) need(p.version === old.version, "This entry has changed. Refresh and try again.", 409);
        }
        const x = {
          id: old?.id || id,
          fellowId: a.id,
          date: learnDay(p.date, a),
          category: one(p.category, CATEGORIES, "category"),
          setting: one(p.setting, SETTINGS, "setting"),
          learningRole: one(p.learningRole, LEARN_ROLES, "your role"),
          summary: safeText(p.summary, 250, "Learning point"),
          count: one(Number(p.count || 1), Array.from({ length: 50 }, (_, i) => i + 1), "number of similar cases"),
          activity: one(p.activity || "New assessment", ACTIVITIES, "encounter"),
          age: one(p.age || "Not recorded", AGES, "age band"),
          module: p.module ? moduleId(p.module) : null,
          epa: p.epa === undefined || p.epa === "" || p.epa === null ? null : epaId(p.epa),
          involvement: one(p.involvement || "None / not applicable", INVOLVEMENT, "involvement"),
          question: safeText(p.question || "", 200, "Question for your supervisor", false),
          status: one(p.status || "Submitted", ["Draft", "Submitted", "Logged"], "save option"),
          createdAt: old?.createdAt || now,
          version: (old?.version || 0) + 1,
          history: old
            ? [...(old.history || []), { summary: old.summary, status: old.status, feedback: old.feedback || "", at: now }]
            : [],
        };
        if (old) s.logs[s.logs.indexOf(old)] = x;
        else s.logs.push(x);
        done(x.id, "Learning entry " + x.status.toLowerCase());
        break;
      }
      case "clinical.delete": {
        const x = found(s.logs, p.id, "Log entry");
        selfOnly(x);
        need(x.status === "Draft", "Only drafts can be deleted.");
        s.logs.splice(s.logs.indexOf(x), 1);
        done(x.id, "Draft deleted");
        break;
      }
      case "clinical.review": {
        const x = found(s.logs, p.id, "Log entry");
        mentorOf(x.fellowId);
        need(x.status === "Submitted", "This entry is not waiting for review.");
        x.strength = safeText(p.strength, 250, "Strength");
        x.feedback = safeText(p.feedback, 350, "Area to develop");
        x.next = safeText(p.next, 250, "Next step");
        x.status = one(p.decision || "Reviewed", ["Reviewed", "Revision requested"], "outcome");
        x.reviewer = a.name;
        x.reviewedAt = now;
        x.version = (x.version || 1) + 1;
        done(x.id, "Learning entry " + x.status.toLowerCase());
        break;
      }

      // ------------------------------------------------ assessments: requests, observations, judgements
      case "assessment.request": {
        roleIn(a, "fellow");
        const slot = slotsFor(s, a, t).find((x) => x.id === p.slotId);
        need(slot, "Choose an assessment from your schedule.", 404);
        need(slot.type === "observation", "This item is not requested from an assessor.");
        need(slot.status !== "Completed", "This assessment is already complete.", 409);
        need(slot.status !== "Requested", "You have already requested this assessment.", 409);
        let assessorId = null;
        if (p.assessorId) {
          const u = active(s, p.assessorId);
          need(TEACH.includes(u.role), "Choose a faculty member or assessor.");
          assessorId = u.id;
        }
        s.requests.push({
          id,
          fellowId: a.id,
          slotId: slot.id,
          method: slot.method,
          label: slot.label,
          assessorId,
          date: learnDay(p.date || t, a),
          note: safeText(p.note || "", 200, "Learning focus", false),
          status: "Requested",
          createdAt: now,
        });
        done(id, "Assessment requested: " + slot.label);
        break;
      }
      case "assessment.withdraw": {
        const x = found(s.requests, p.id, "Request");
        selfOnly(x);
        need(x.status === "Requested", "Only an open request can be withdrawn.");
        x.status = "Withdrawn";
        done(x.id, "Assessment request withdrawn");
        break;
      }
      case "assessment.return": {
        const x = found(s.requests, p.id, "Request");
        need(
          x.status === "Requested" && (x.assessorId === a.id || canReview(s, a, x.fellowId)),
          "Only the named assessor, the mentor or the director can return this request.",
          403,
        );
        x.status = "Returned";
        x.returnNote = text(p.note, 200, "Note to the fellow");
        x.returnedBy = a.name;
        done(x.id, "Assessment request returned");
        break;
      }
      case "observation.add": {
        roleIn(a, ...TEACH);
        need(attested(), "Confirm the privacy rule before recording an assessment.");
        const f = fellowById(p.fellowId);
        let slotId = null,
          request = null;
        if (p.requestId) {
          request = found(s.requests, p.requestId, "Request");
          need(request.fellowId === f.id && request.status === "Requested", "That request is not open for this fellow.");
          slotId = request.slotId;
        } else if (p.slotId) slotId = text(p.slotId, 60, "Schedule item");
        const method = one(p.method, METHODS, "assessment method");
        if (slotId) {
          const slot = slotsFor(s, f, t).find((x) => x.id === slotId);
          need(slot && slot.type === "observation", "That schedule item does not exist for this fellow.", 404);
          need(slot.status !== "Completed", "That schedule item is already complete.", 409);
          need(slot.method === method, "This schedule item needs a " + slot.method + ".");
        }
        const basis = one(p.basis, BASES, "evidence basis");
        need(!BASIS_RULE[method] || BASIS_RULE[method] === basis, method + " needs " + (BASIS_RULE[method] || "").toLowerCase() + ".");
        const date = learnDay(p.date, f);
        let logId = null;
        if (p.logId) {
          const lg = found(s.logs, p.logId, "Log entry");
          need(lg.fellowId === f.id && lg.status === "Reviewed", "Link a reviewed log entry of this fellow.");
          logId = lg.id;
        }
        const row = {
          id,
          fellowId: f.id,
          epa: epaId(p.epa),
          date,
          method,
          basis,
          context: safeText(p.context, 160, "Task and context"),
          observed: safeText(p.observed, 350, "What you observed"),
          strength: safeText(p.strength, 250, "Strength"),
          growth: safeText(p.growth, 250, "Area to develop"),
          next: safeText(p.next, 250, "Next step"),
          level: one(Number(p.level), [1, 2, 3, 4, 5], "supervision level observed"),
          followUp: p.followUp ? inWindow(p.followUp, f, "follow-up date") : "",
          slotId,
          requestId: request?.id || null,
          logId,
          reviewerId: a.id,
          reviewer: a.name,
          status: "Awaiting fellow acknowledgement",
          createdAt: now,
        };
        need(!row.followUp || row.followUp >= date, "Follow-up must come after the assessment.");
        s.observations.push(row);
        if (request) {
          request.status = "Completed";
          request.observationId = id;
          request.completedBy = a.id;
        }
        done(id, "Assessment recorded: " + method);
        break;
      }
      case "observation.ack": {
        const x = found(s.observations, p.id, "Assessment");
        selfOnly(x);
        need(x.status === "Awaiting fellow acknowledgement", "Already acknowledged.", 409);
        x.status = "Acknowledged";
        x.acknowledgedAt = now;
        x.reflection = safeText(p.reflection || "", 250, "Your reflection", false);
        done(x.id, "Assessment acknowledged");
        break;
      }
      case "epa.judge":
      case "epa.evidenceRate": {
        roleIn(a, ...TEACH);
        const x = found(s.observations, p.id, "Assessment");
        need(x.reviewerId === a.id || canReview(s, a, x.fellowId), "Only the assessor, the mentor or the director can judge this.", 403);
        need(x.status === "Acknowledged", "The fellow needs to acknowledge the feedback before an EPA judgement.");
        const level = one(Number(p.level), [1, 2, 3, 4, 5], "level");
        need(level <= x.level + 1, "A judgement can be at most one level above what was observed (level " + x.level + ").");
        need(!s.ratings.some((r) => r.evidence === x.id && r.source === "Supervisor"), "This assessment already supports a judgement.", 409);
        const date = learnDay(p.date || t, s.users.find((u) => u.id === x.fellowId));
        need(date >= x.date, "A judgement cannot come before the assessment.");
        s.ratings.push({
          id,
          fellowId: x.fellowId,
          epa: x.epa,
          level,
          date,
          source: "Supervisor",
          note: safeText(p.note, 250, "Reason"),
          evidence: x.id,
          reviewerId: a.id,
          reviewer: a.name,
          createdAt: now,
        });
        done(id, "EPA judgement recorded");
        break;
      }
      case "epa.rate": {
        roleIn(a, "fellow");
        s.ratings.push({
          id,
          fellowId: a.id,
          epa: epaId(p.epa),
          level: one(Number(p.level), [1, 2, 3, 4, 5], "level"),
          date: learnDay(p.date || t, a),
          source: "Self",
          note: safeText(p.note, 250, "Reason and next step"),
          evidence: null,
          reviewerId: a.id,
          reviewer: a.name,
          createdAt: now,
        });
        done(id, "EPA self-rating recorded");
        break;
      }
      case "committee.review": {
        roleIn(a, ...ADMIN);
        const f = fellowById(p.fellowId);
        need(Array.isArray(p.decisions) && p.decisions.length >= 1 && p.decisions.length <= 8, "Add a decision for at least one EPA.");
        const seen = new Set();
        const decisions = p.decisions.map((d) => {
          const e = epaId(d.epa);
          need(!seen.has(e), "Each EPA appears once.");
          seen.add(e);
          return { epa: e, level: one(Number(d.level), [1, 2, 3, 4, 5], "level"), rationale: safeText(d.rationale, 300, "Rationale") };
        });
        s.committee.push({
          id,
          fellowId: f.id,
          date: learnDay(p.date || t, f),
          period: one(p.period, PERIODS, "review"),
          decisions,
          summary: safeText(p.summary, 500, "Summary"),
          next: safeText(p.next, 300, "Next steps"),
          members: text(p.members || "", 200, "Members present", false),
          recordedBy: a.name,
          createdAt: now,
        });
        done(id, "Committee review recorded");
        break;
      }
      case "slot.complete": {
        const f = fellowById(p.fellowId);
        const slot = slotsFor(s, f, t).find((x) => x.id === p.slotId);
        need(slot && ["review", "gated"].includes(slot.type), "Choose a review item from the schedule.", 404);
        if (slot.type === "gated") roleIn(a, ...ADMIN);
        else mentorOf(f.id);
        need(slot.status !== "Completed", "Already completed.", 409);
        s.checks.push({
          id,
          fellowId: f.id,
          slotId: slot.id,
          date: learnDay(p.date || t, f),
          note: safeText(p.note, 300, "Note"),
          reviewer: a.name,
          createdAt: now,
        });
        done(id, "Schedule item completed: " + slot.label);
        break;
      }
      case "parentFeedback.add": {
        const f = fellowById(p.fellowId);
        mentorOf(f.id);
        const score = (v, label) => {
          const n = Math.round(Number(v) * 10) / 10;
          need(n >= 1 && n <= 5, label + " must be between 1 and 5.");
          return n;
        };
        s.parentFeedback.push({
          id,
          fellowId: f.id,
          date: learnDay(p.date || t, f),
          period: text(String(p.period || "Annual"), 30, "Period"),
          responses: one(Number(p.responses), Array.from({ length: 500 }, (_, i) => i + 1), "number of responses"),
          listened: score(p.listened, "Listened"),
          explained: score(p.explained, "Explained clearly"),
          respected: score(p.respected, "Respected our views"),
          themes: safeText(p.themes || "", 400, "Themes", false),
          recordedBy: a.name,
          createdAt: now,
        });
        done(id, "Parent feedback summary recorded");
        break;
      }

      // ------------------------------------------------ feedback and reflection
      case "feedback.add": {
        const f = fellowById(p.fellowId);
        mentorOf(f.id);
        const quarter = one(Number(p.quarter), [1, 2, 3, 4], "quarter");
        need(!s.feedback.some((x) => x.fellowId === f.id && x.quarter === quarter), "Feedback for this quarter is already recorded.", 409);
        const q = batchFor(s, f).quarters[quarter - 1];
        const date = learnDay(p.date || t, f);
        need(date >= q.reviewFrom, "Quarter " + quarter + " feedback opens on " + q.reviewFrom + ".");
        const x = {
          id,
          fellowId: f.id,
          quarter,
          date,
          strength: safeText(p.strength, 300, "Strength"),
          growth: safeText(p.growth, 300, "Priority to develop"),
          action: safeText(p.action, 250, "Agreed action"),
          due: inWindow(p.due, f, "follow-up date"),
          reviewer: a.name,
          createdAt: now,
          acknowledgedAt: null,
        };
        need(x.due >= date, "The follow-up date must be on or after the feedback date.");
        s.feedback.push(x);
        done(id, "Quarterly feedback recorded");
        break;
      }
      case "feedback.ack": {
        const x = found(s.feedback, p.id, "Feedback");
        selfOnly(x);
        need(!x.acknowledgedAt, "Already acknowledged.", 409);
        x.acknowledgedAt = now;
        done(x.id, "Feedback acknowledged");
        break;
      }
      case "reflection.add": {
        roleIn(a, "fellow");
        const quarter = one(Number(p.quarter), [1, 2, 3, 4], "quarter");
        need(!s.reflections.some((x) => x.fellowId === a.id && x.quarter === quarter), "You have already reflected on this quarter.", 409);
        const q = batchFor(s, a).quarters[quarter - 1];
        const date = learnDay(p.date || t, a);
        need(date >= q.start, "Quarter " + quarter + " has not started yet.");
        s.reflections.push({
          id,
          fellowId: a.id,
          quarter,
          date,
          strength: safeText(p.strength, 300, "What went well"),
          growth: safeText(p.growth, 300, "What I need to learn"),
          action: safeText(p.action, 250, "Next steps"),
          createdAt: now,
        });
        done(id, "Quarterly reflection added");
        break;
      }

      // ------------------------------------------------ supervision
      case "supervision.request": {
        roleIn(a, "fellow");
        s.supervision.push({
          id,
          fellowId: a.id,
          date: inWindow(p.date, a),
          agenda: safeText(p.agenda, 300, "Agenda"),
          status: "Requested",
          createdAt: now,
        });
        done(id, "Supervision requested");
        break;
      }
      case "supervision.plan": {
        const f = fellowById(p.fellowId);
        mentorOf(f.id);
        s.supervision.push({
          id,
          fellowId: f.id,
          date: inWindow(p.date, f),
          slot: text(p.slot, 80, "Time and place"),
          agenda: safeText(p.agenda, 300, "Agenda"),
          status: "Scheduled",
          createdAt: now,
        });
        done(id, "Supervision meeting planned");
        break;
      }
      case "supervision.schedule": {
        const x = found(s.supervision, p.id, "Supervision");
        mentorOf(x.fellowId);
        need(x.status === "Requested", "Only a requested meeting can be scheduled.");
        x.date = inWindow(p.date, s.users.find((u) => u.id === x.fellowId));
        x.slot = text(p.slot, 80, "Time and place");
        x.status = "Scheduled";
        done(x.id, "Supervision scheduled");
        break;
      }
      case "supervision.complete": {
        const x = found(s.supervision, p.id, "Supervision");
        mentorOf(x.fellowId);
        need(x.status === "Scheduled", "Schedule the meeting before recording it.");
        const f = s.users.find((u) => u.id === x.fellowId);
        x.actualDate = learnDay(p.date, f);
        x.summary = safeText(p.summary, 350, "Summary");
        x.action = safeText(p.action, 250, "Agreed action");
        x.owner = one(p.owner, ["Fellow", "Supervisor", "Both"], "action owner");
        x.due = inWindow(p.due, f, "review date");
        need(x.due >= x.actualDate, "The review date cannot come before the meeting.");
        x.status = "Action open";
        x.reviewer = a.name;
        done(x.id, "Supervision recorded");
        break;
      }
      case "supervision.progress": {
        const x = found(s.supervision, p.id, "Supervision");
        if (a.role === "fellow") selfOnly(x);
        else mentorOf(x.fellowId);
        need(x.status === "Action open", "No open action.");
        x.progress = safeText(p.progress, 250, "Progress");
        x.status = "Awaiting follow-up";
        done(x.id, "Supervision action progress");
        break;
      }
      case "supervision.close": {
        const x = found(s.supervision, p.id, "Supervision");
        mentorOf(x.fellowId);
        need(x.status === "Awaiting follow-up", "Record progress first.");
        x.followUp = safeText(p.feedback, 250, "Follow-up");
        x.status = one(p.decision, ["Completed", "Action open"], "outcome");
        done(x.id, "Supervision action reviewed");
        break;
      }

      // ------------------------------------------------ leave
      case "leave.request": {
        roleIn(a, "fellow");
        const from = inWindow(p.from, a, "start date"),
          to = inWindow(p.to, a, "end date");
        need(from <= to, "Leave ends before it starts.");
        need(daysBetween(from, to) <= 60, "Split leave longer than 60 days into separate requests.");
        need(
          !s.leave.some((x) => x.fellowId === a.id && ["Requested", "Approved"].includes(x.status) && x.from <= to && from <= x.to),
          "This overlaps leave you have already requested.",
          409,
        );
        s.leave.push({
          id,
          fellowId: a.id,
          from,
          to,
          type: one(p.type, LEAVE_TYPES, "leave type"),
          note: safeText(p.note || "", 200, "Note", false),
          status: "Requested",
          createdAt: now,
        });
        done(id, "Leave requested");
        break;
      }
      case "leave.decide": {
        const x = found(s.leave, p.id, "Leave");
        mentorOf(x.fellowId);
        need(x.status === "Requested", "This request has already been decided.");
        x.status = one(p.decision, ["Approved", "Declined"], "decision");
        x.decisionNote = text(p.note || "", 200, "Note", false);
        x.decidedBy = a.name;
        done(x.id, "Leave " + x.status.toLowerCase());
        break;
      }
      case "leave.withdraw": {
        const x = found(s.leave, p.id, "Leave");
        selfOnly(x);
        need(x.status === "Requested", "Only a pending request can be withdrawn.");
        x.status = "Withdrawn";
        done(x.id, "Leave request withdrawn");
        break;
      }

      // ------------------------------------------------ year plan items
      case "placement.plan": {
        roleIn(a, ...ADMIN, "faculty");
        const f = fellowById(p.fellowId);
        mentorOf(f.id);
        const kind = one(p.kind, PLACEMENT_KINDS, "placement type");
        const start = inWindow(p.start, f, "start date"),
          end = inWindow(p.end, f, "end date");
        need(start <= end, "The end date must follow the start date.");
        need(
          !s.placements.some((x) => x.fellowId === f.id && x.kind === kind && x.status !== "Cancelled" && x.start <= end && start <= x.end),
          "This overlaps another placement of the same type.",
        );
        s.placements.push({
          id,
          fellowId: f.id,
          kind,
          service: one(p.service, kind === "Peripheral posting" ? s.programme.services : s.programme.visits, "service"),
          site: text(p.site, 100, "Place"),
          start,
          end,
          focus: safeText(p.focus, 250, "Learning objective"),
          status: "Planned",
          createdAt: now,
        });
        done(id, "Placement planned");
        break;
      }
      case "placement.complete": {
        const x = found(s.placements, p.id, "Placement");
        selfOnly(x);
        need(x.status === "Planned", "This placement is not waiting for completion.");
        const d = learnDay(p.date, a);
        need(d >= x.start, "Completion cannot come before the start.");
        x.actualDate = d;
        x.reflection = safeText(p.reflection, 300, "Reflection");
        x.status = "Submitted";
        done(x.id, "Placement evidence submitted");
        break;
      }
      case "placement.review": {
        const x = found(s.placements, p.id, "Placement");
        mentorOf(x.fellowId);
        need(x.status === "Submitted", "This placement is not waiting for review.");
        x.feedback = safeText(p.feedback, 300, "Feedback");
        x.status = "Verified";
        x.reviewer = a.name;
        done(x.id, "Placement verified");
        break;
      }
      case "placement.cancel": {
        const x = found(s.placements, p.id, "Placement");
        mentorOf(x.fellowId);
        need(x.status === "Planned", "Only a planned placement can be cancelled.");
        x.status = "Cancelled";
        x.reason = text(p.reason, 200, "Reason");
        done(x.id, "Placement cancelled");
        break;
      }
      case "goal.add": {
        const f = a.role === "fellow" ? a : fellowById(p.fellowId);
        if (a.role !== "fellow") mentorOf(f.id);
        s.goals.push({
          id,
          fellowId: f.id,
          kind: one(p.kind, GOAL_KINDS, "goal type"),
          title: safeText(p.title, 150, "Goal"),
          due: inWindow(p.due, f, "due date"),
          action: safeText(p.action, 250, "Agreed action"),
          status: "Open",
          createdBy: a.name,
          createdAt: now,
        });
        done(id, "Learning goal added");
        break;
      }
      case "goal.submit": {
        const x = found(s.goals, p.id, "Goal");
        selfOnly(x);
        need(x.status === "Open", "This goal is not open.");
        x.progress = safeText(p.progress, 250, "Progress and evidence");
        x.status = "Submitted";
        done(x.id, "Goal progress submitted");
        break;
      }
      case "goal.review": {
        const x = found(s.goals, p.id, "Goal");
        mentorOf(x.fellowId);
        need(x.status === "Submitted", "This goal is not waiting for review.");
        x.feedback = safeText(p.feedback, 250, "Feedback");
        x.status = one(p.decision || "Achieved", ["Achieved", "Open"], "outcome");
        done(x.id, "Goal reviewed");
        break;
      }
      case "milestone.submit": {
        roleIn(a, "fellow");
        const b = batchFor(s, a);
        const m = (b.milestones || []).find((x) => x.id === p.milestoneId);
        need(m, "Choose a milestone from your year plan.", 404);
        need(!s.milestones.some((x) => x.fellowId === a.id && x.milestoneId === m.id && x.status !== "Returned"), "Already submitted.", 409);
        s.milestones.push({
          id,
          fellowId: a.id,
          milestoneId: m.id,
          title: m.title,
          date: learnDay(p.date || t, a),
          note: safeText(p.note, 300, "Evidence or progress"),
          status: "Submitted",
          createdAt: now,
        });
        done(id, "Milestone submitted: " + m.title);
        break;
      }
      case "milestone.review": {
        const x = found(s.milestones, p.id, "Milestone");
        mentorOf(x.fellowId);
        need(x.status === "Submitted", "This milestone is not waiting for review.");
        x.feedback = safeText(p.feedback, 250, "Feedback");
        x.status = one(p.decision || "Reviewed", ["Reviewed", "Returned"], "outcome");
        x.reviewer = a.name;
        done(x.id, "Milestone " + x.status.toLowerCase());
        break;
      }
      case "readiness.mark": {
        roleIn(a, ...ADMIN, "coordinator", "faculty");
        const b = batchById(s, s.programme.currentBatch);
        const item = (b.induction || []).find((x) => x.id === p.itemId);
        need(item, "Choose a checklist item.", 404);
        const status = one(p.status, ["Ready", "In progress", "Needs follow-up"], "status");
        let x = s.readiness.find((r) => r.itemId === item.id && r.batchId === b.id);
        if (!x) {
          x = { id, itemId: item.id, batchId: b.id };
          s.readiness.push(x);
        }
        Object.assign(x, { status, note: text(p.note || "", 180, "Note", false), updatedBy: a.name, updatedAt: now });
        done(x.id, "Checklist updated: " + item.title);
        break;
      }
      case "exam.date": {
        roleIn(a, ...ADMIN, "coordinator");
        const c = one(p.component, s.programme.exams, "exam component");
        s.examDates[c] = { date: p.date ? day(p.date) : "", note: text(p.note || "", 200, "Note", false) };
        done(c, "Exam date updated");
        break;
      }
      case "exam.practice": {
        roleIn(a, "fellow");
        s.examPractice.push({
          id,
          fellowId: a.id,
          component: one(p.component, s.programme.exams, "exam component"),
          date: learnDay(p.date || t, a),
          topic: safeText(p.topic, 140, "Topic"),
          reflection: safeText(p.reflection, 250, "Reflection"),
          status: "Submitted",
          createdAt: now,
        });
        done(id, "Exam practice logged");
        break;
      }
      case "exam.review": {
        const x = found(s.examPractice, p.id, "Practice");
        mentorOf(x.fellowId);
        need(x.status === "Submitted", "Not waiting for review.");
        x.feedback = safeText(p.feedback, 250, "Feedback");
        x.status = "Reviewed";
        done(x.id, "Exam practice reviewed");
        break;
      }

      // ------------------------------------------------ privacy and alumni
      case "record.redact": {
        const fields = {
          logs: ["summary", "question", "strength", "feedback", "next"],
          observations: ["context", "observed", "strength", "growth", "next", "reflection"],
          supervision: ["agenda", "summary", "action", "progress", "followUp"],
          reflections: ["strength", "growth", "action"],
          placements: ["focus", "reflection", "feedback"],
          goals: ["title", "action", "progress", "feedback"],
          milestones: ["note", "feedback"],
          examPractice: ["topic", "reflection", "feedback"],
          feedback: ["strength", "growth", "action"],
        };
        const coll = one(p.collection, Object.keys(fields), "record type");
        const x = found(s[coll], p.id, "Record");
        mentorOf(x.fellowId);
        const field = one(p.field, fields[coll], "field");
        x[field] = "[Removed by " + ROLE_LABEL[a.role].toLowerCase() + ": possible identifier]";
        x.redactions = [...(x.redactions || []), { field, by: a.name, at: now, reason: text(p.reason, 160, "Reason") }];
        done(x.id, "Text removed from " + coll + " (" + field + ")");
        break;
      }
      case "alumni.update": {
        roleIn(a, ...ADMIN);
        const u = found(s.users, p.userId, "Former fellow");
        need(u.role === "fellow", "Choose a fellow.");
        s.alumni.push({
          id,
          userId: u.id,
          checkpoint: one(p.checkpoint, ["At exit", "1 year", "3 years", "Other"], "checkpoint"),
          date: day(p.date || t),
          workplace: text(p.workplace || "", 120, "Workplace", false),
          role: text(p.role || "", 80, "Role", false),
          services: text(p.services || "", 250, "Services started", false),
          papers: text(p.papers || "", 250, "Papers and presentations", false),
          recordedBy: a.name,
          createdAt: now,
        });
        done(id, "Alumni record added");
        break;
      }
      default:
        fail("Unrecognised action.", 404);
    }
    s.revision++;
    s.audit.push({
      id: unique(),
      when: now,
      actor: a.name,
      role: a.role,
      op,
      ref,
      description,
      ...(after ? { before, after } : {}),
    });
    if (s.audit.length > 5000) s.audit.splice(0, s.audit.length - 5000);
    return s;
  }

  function safeFile(p, demo) {
    const filename = text(p.filename, 100, "File name").replace(/[^a-zA-Z0-9 ._()-]/g, "_"),
      ext = filename.split(".").pop().toLowerCase();
    need(Object.hasOwn(FILE_TYPES, ext), "Upload PDF, PPTX, DOCX or TXT only.");
    const data = p.data;
    need(
      typeof data === "string" && data.length > 0 && data.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(data),
      "Invalid file data.",
    );
    const size = (data.length / 4) * 3 - (data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0);
    need(size <= (demo ? 1 : 5) * 1024 * 1024, "File exceeds the " + (demo ? "1 MB preview" : "5 MB") + " limit. Share a link instead.");
    const prefix = atob(data.slice(0, Math.min(data.length, 16)));
    need(
      ext === "pdf" ? prefix.startsWith("%PDF-") : ["pptx", "docx"].includes(ext) ? prefix.startsWith("PK\x03\x04") : !prefix.includes("\0"),
      "File content does not match its extension.",
    );
    return { filename, mime: FILE_TYPES[ext], size, data };
  }
  function readMaterial(s, actorId, id) {
    ensure(s);
    const a = active(s, actorId);
    const r = found(s.materials, id, "Reading");
    need(!r.withdrawn && canReadMaterial(s, a, r), "You cannot open this reading.", 403);
    return r;
  }

  // Fictional activity for the preview, so every screen has something to show.
  // Everything goes through apply(), so the preview obeys the same rules as the live hub.
  function seedPreview(s) {
    const go = (who, op, p) => apply(s, who, op, p, true);
    const t = previewDay(s);
    const b = batchById(s, s.programme.currentBatch);
    for (const u of ["d", "c", "t1", "t2", "a1", "f1", "f2", "f3"]) go(u, "privacy.attest", {});
    const sess = (id) => s.sessions.find((x) => x.id === id);
    const setPresenters = (sid, ids) => {
      const x = sess(sid);
      if (!x) return;
      go("c", "session.save", { ...x, presenterIds: ids, reason: "Presenting fellows named" });
    };
    setPresenters("A13", ["f1", "f2"]);
    setPresenters("A17", ["f3"]);
    setPresenters("A19", ["f4"]);
    go("f4", "leave.request", { from: "2027-01-25", to: "2027-01-26", type: "Casual", note: "Family function" });
    go("t2", "leave.decide", { id: s.leave[s.leave.length - 1].id, decision: "Approved", note: "" });
    const cutoff = addDays(t, -5);
    for (const x of s.sessions.filter((x) => x.batchId === b.id && x.state === "Planned" && x.date <= cutoff)) {
      const who = x.ownerId || "d";
      go(who, "session.deliver", { id: x.id, version: x.version, date: x.date });
      if (x.optional) continue;
      const entries = ["f1", "f2", "f3", "f4"].map((f) => ({
        fellowId: f,
        status:
          f === "f2" && x.id === "A09" ? "Not attended" : f === "f4" && x.date >= "2027-01-25" && x.date <= "2027-01-26" ? "On leave" : "Attended",
      }));
      go(who, "attendance.bulk", { sessionId: x.id, entries });
    }
    const log = (f, p) => {
      go(f, "clinical.save", { status: "Submitted", ...p });
      return s.logs[s.logs.length - 1];
    };
    const l1 = log("f1", {
      date: "2027-01-12",
      category: "Autism",
      setting: "CAP OPD",
      learningRole: "Assisted",
      age: "0 to 5",
      epa: 1,
      module: 4,
      summary: "Took a developmental history with the mother; I missed asking about regression. Next time I will draw a timeline first.",
    });
    go("t1", "clinical.review", {
      id: l1.id,
      strength: "Warm, unhurried engagement with the mother.",
      feedback: "Ask about regression and loss of words in every autism history.",
      next: "Use the timeline template in your next two first visits.",
      decision: "Reviewed",
    });
    log("f1", {
      date: "2027-02-15",
      category: "ADHD",
      setting: "CAP OPD",
      learningRole: "Led with supervision",
      count: 3,
      epa: 3,
      summary: "Three ADHD follow-ups; discussed titration and appetite monitoring with the consultant.",
      question: "When should we switch rather than increase the dose?",
    });
    log("f1", {
      date: "2027-02-24",
      category: "Self-harm / risk",
      setting: "Emergency",
      learningRole: "Observed",
      epa: 2,
      summary: "Observed a risk assessment and safety plan; noted how means restriction was explained to parents.",
      status: "Draft",
    });
    const l3 = log("f3", {
      date: "2027-02-03",
      category: "Paediatric liaison",
      setting: "Paediatric liaison",
      learningRole: "Led with supervision",
      epa: 5,
      summary: "Liaison opinion on recurrent abdominal pain; agreed a joint plan with the paediatric team.",
    });
    go("t2", "clinical.review", {
      id: l3.id,
      strength: "Clear liaison question and a plan the ward could use.",
      feedback: "Document the follow-up arrangement in the referral note.",
      next: "Follow this child up at two weeks.",
      decision: "Reviewed",
    });
    log("f2", {
      date: "2027-02-10",
      category: "Emotional disorders",
      setting: "CAP OPD",
      learningRole: "Assisted",
      epa: 6,
      summary: "Joined a CBT session for school refusal; saw how graded exposure steps were agreed with the child.",
    });
    const obs = (who, p) => {
      go(who, "observation.add", { ...p });
      return s.observations[s.observations.length - 1];
    };
    const o1 = obs("t1", {
      fellowId: "f1",
      slotId: "cbd-2026-12",
      epa: 0,
      date: "2026-12-29",
      method: "Case-based discussion",
      basis: "Case discussion",
      context: "First-visit formulation of a seven-year-old with inattention",
      observed: "Presented history and formulation; differential included anxiety and specific learning disorder.",
      strength: "Clear biopsychosocial formulation.",
      growth: "Plan lacked a school liaison step.",
      next: "Add a school contact to every first-visit plan.",
      level: 2,
    });
    go("f1", "observation.ack", { id: o1.id, reflection: "I will add school liaison to my template." });
    go("f1", "assessment.request", { slotId: "minicex-q1", assessorId: "t1", date: "2027-02-10", note: "Interview a child and parent at a first visit." });
    const o2 = obs("t1", {
      fellowId: "f1",
      requestId: s.requests[s.requests.length - 1].id,
      epa: 0,
      date: "2027-02-12",
      method: "Mini-CEX",
      basis: "Direct clinical observation",
      context: "First visit, nine-year-old with tantrums, mother present",
      observed: "Engaged the child first, then took a structured history; summarised back to the mother.",
      strength: "Engaging the child before the parent.",
      growth: "Mental status examination was brief.",
      next: "Use the MSE checklist from the 14 December session.",
      level: 3,
    });
    go("f1", "observation.ack", { id: o2.id, reflection: "" });
    go("t1", "epa.judge", { id: o2.id, level: 3, date: "2027-02-13", note: "Ready for every case to be reviewed soon after." });
    obs("a1", {
      fellowId: "f2",
      slotId: "therapy-q1",
      epa: 6,
      date: "2027-02-17",
      method: "Observed therapy",
      basis: "Direct clinical observation",
      context: "Parent counselling session after an autism diagnosis",
      observed: "Explained the diagnosis using the family's words; checked understanding.",
      strength: "Plain language and pacing.",
      growth: "Did not cover sibling questions.",
      next: "Read the sibling support handout before the next session.",
      level: 2,
    });
    go("f2", "assessment.request", { slotId: "cbd-2027-02", assessorId: "t2", date: "2027-02-20", note: "A neurodevelopmental diagnosis case." });
    go("f3", "assessment.request", { slotId: "dops-q1", date: "2027-02-22", note: "INDT-ASD administration." });
    go("f1", "epa.rate", { epa: 0, level: 2, date: "2026-12-11", note: "Baseline: confident with history, less with formulation." });
    go("f1", "epa.rate", { epa: 2, level: 2, date: "2026-12-11", note: "Baseline: need supervision for every risk assessment." });
    go("f1", "epa.rate", { epa: 0, level: 3, date: "2027-02-20", note: "Formulations now reviewed after the visit rather than during." });
    go("f1", "supervision.request", { date: "2027-03-02", agenda: "Plan Quarter 2 postings and a CBD on a risk case." });
    go("t1", "supervision.schedule", { id: s.supervision[s.supervision.length - 1].id, date: "2027-03-02", slot: "4 pm, unit office" });
    go("t2", "supervision.plan", { fellowId: "f3", date: "2027-03-01", slot: "Monday 11 am", agenda: "Quarter 1 review and liaison goals." });
    go("t1", "feedback.add", {
      fellowId: "f1",
      quarter: 1,
      date: t,
      strength: "Engages children well and formulates clearly.",
      growth: "Mental status examination and risk documentation.",
      action: "Two observed risk assessments in March.",
      due: addDays(t, 14),
    });
    go("f1", "milestone.submit", { milestoneId: "m05", date: "2026-12-18", note: "Topic agreed with mentor: sleep problems in autistic preschoolers, from routine records." });
    go("t1", "milestone.review", { id: s.milestones[s.milestones.length - 1].id, feedback: "Good, feasible topic.", decision: "Reviewed" });
    go("f2", "milestone.submit", { milestoneId: "m06", date: "2027-01-15", note: "Three half days done: anganwadi, primary school, high school." });
    go("t1", "placement.plan", {
      fellowId: "f2",
      kind: "Peripheral posting",
      service: "Paediatric neurology",
      site: "St. John's paediatric neurology clinic",
      start: "2027-03-01",
      end: "2027-03-31",
      focus: "Seizures and behaviour; liaison opinions followed through.",
    });
    go("t1", "goal.add", {
      fellowId: "f1",
      kind: "Clinical competency",
      title: "Lead a family meeting on a new autism diagnosis",
      due: "2027-04-30",
      action: "Observe one, co-lead one, lead one with feedback.",
    });
    const a01 = sess("A01");
    if (a01 && a01.state === "Delivered") {
      go("f1", "session.feedback", { sessionId: "A01", useful: 5, improve: "More video examples with younger children." });
      go("f2", "session.feedback", { sessionId: "A01", useful: 4, improve: "" });
    }
    go("d", "parentFeedback.add", {
      fellowId: "f1",
      period: "Quarter 1",
      date: t,
      responses: 6,
      listened: 4.6,
      explained: 4.4,
      respected: 4.8,
      themes: "Families valued the time taken to explain; two asked for a written summary.",
    });
    go("f2", "material.add", {
      type: "Guideline",
      level: "Further",
      title: "NICE guideline NG87: ADHD diagnosis and management",
      url: "https://www.nice.org.uk/guidance/ng87",
      modules: [4],
      demoSeed: true,
    });
    for (const [item, st] of [["r01", "Ready"], ["r02", "Ready"], ["r03", "Ready"], ["r04", "Ready"], ["r05", "In progress"], ["r08", "Ready"]])
      if ((b.induction || []).some((x) => x.id === item)) go("c", "readiness.mark", { itemId: item, status: st, note: "" });
    return s;
  }

  return {
    VERSION,
    ROLES,
    ROLE_LABEL,
    ADMIN,
    TEACH,
    STAFF,
    KINDS,
    STATES,
    NON_TEACHING,
    ATTEND,
    CATEGORIES,
    AGES,
    SETTINGS,
    LEARN_ROLES,
    ACTIVITIES,
    INVOLVEMENT,
    METHODS,
    BASES,
    BASIS_RULE,
    MATERIAL_ROLES,
    MATERIAL_TYPES,
    LEAVE_TYPES,
    GOAL_KINDS,
    PERIODS,
    PLACEMENT_KINDS,
    MONTHS,
    uuid,
    initial,
    ensure,
    seedPreview,
    view,
    publicView,
    apply,
    readMaterial,
    exportProgramme,
    programmeFile,
    slotsFor,
    passportFor,
    attendanceFor,
    sessionStatus,
    batchById,
    batchFor,
    quarterOf,
    previewDay,
    monthsOf,
    identifierIssue,
    addDays,
    daysBetween,
    isDay,
    today,
    clone,
    fail,
    active,
    unique,
  };
});
