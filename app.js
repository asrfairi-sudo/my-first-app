// ضع مفتاح football-data.org هنا (سجّل مجانًا في football-data.org)
const API_KEY = "ضع_المفتاح_هنا";
const API = "https://api.football-data.org/v4";

const content = document.getElementById("content");
const statusEl = document.getElementById("status");
const leagueBar = document.getElementById("league-bar");
const leagueSel = document.getElementById("league");
let view = "matches";

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function setStatus(msg, isError) {
  statusEl.textContent = msg;
  statusEl.className = isError ? "error" : "";
}

async function api(path) {
  const res = await fetch(API + path, { headers: { "X-Auth-Token": API_KEY } });
  if (res.status === 403) throw new Error("المفتاح غير صحيح أو الدوري غير متاح في الخطة المجانية.");
  if (res.status === 429) throw new Error("طلبات كتير. استنى دقيقة وجرّب تاني.");
  if (!res.ok) throw new Error("حصلت مشكلة في تحميل البيانات (" + res.status + ").");
  return res.json();
}

function scoreBox(m) {
  const box = el("div", "score");
  const s = m.score.fullTime;
  if (m.status === "SCHEDULED" || m.status === "TIMED") {
    box.textContent = new Date(m.utcDate).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  } else {
    box.textContent = (s.home ?? 0) + " - " + (s.away ?? 0);
    if (m.status === "IN_PLAY" || m.status === "PAUSED") {
      box.classList.add("live");
      box.append(el("small", "", "جارية الآن"));
    } else if (m.status === "FINISHED") {
      box.append(el("small", "", "انتهت"));
    } else {
      box.append(el("small", "", m.status === "POSTPONED" ? "مؤجلة" : ""));
    }
  }
  return box;
}

async function loadMatches() {
  setStatus("جاري تحميل المباريات...");
  content.replaceChildren();
  const today = new Date().toISOString().slice(0, 10);
  const data = await api("/matches?dateFrom=" + today + "&dateTo=" + today);
  if (!data.matches.length) return setStatus("مفيش مباريات النهارده في الدوريات المتاحة.");
  setStatus("");
  let lastComp = "";
  for (const m of data.matches) {
    if (m.competition.name !== lastComp) {
      lastComp = m.competition.name;
      content.append(el("h2", "comp", lastComp));
    }
    const row = el("div", "match");
    row.append(el("div", "team", m.homeTeam.shortName || m.homeTeam.name), scoreBox(m), el("div", "team", m.awayTeam.shortName || m.awayTeam.name));
    content.append(row);
  }
}

async function loadStandings() {
  setStatus("جاري تحميل الترتيب...");
  content.replaceChildren();
  const data = await api("/competitions/" + leagueSel.value + "/standings");
  const rows = data.standings[0].table;
  setStatus("");
  const wrap = el("div", "table-wrap");
  const table = el("table");
  const head = el("tr");
  ["#", "الفريق", "لعب", "فارق", "نقاط"].forEach(h => head.append(el("th", "", h)));
  table.append(head);
  for (const r of rows) {
    const tr = el("tr");
    tr.append(el("td", "", r.position), el("td", "name", r.team.shortName || r.team.name), el("td", "", r.playedGames), el("td", "", r.goalDifference), el("td", "pts", r.points));
    table.append(tr);
  }
  wrap.append(table);
  content.append(wrap);
}

async function render() {
  leagueBar.hidden = view !== "standings";
  try {
    if (API_KEY.startsWith("ضع_")) throw new Error("ضيف مفتاح الـ API في أول ملف app.js.");
    await (view === "matches" ? loadMatches() : loadStandings());
  } catch (err) {
    content.replaceChildren();
    setStatus(err.message, true);
  }
}

document.querySelectorAll(".tab").forEach(btn =>
  btn.addEventListener("click", () => {
    document.querySelector(".tab.active").classList.remove("active");
    btn.classList.add("active");
    view = btn.dataset.view;
    render();
  })
);
leagueSel.addEventListener("change", render);
render();
