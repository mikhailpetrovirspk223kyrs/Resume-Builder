
const STORAGE_KEY = "resume_builder_state_v2";

const templates = [
  { id: "classic", name: "Classic", desc: "Строго и универсально" },
  { id: "modern",  name: "Modern",  desc: "Современно и аккуратно" },
  { id: "sidebar", name: "Sidebar", desc: "Сайдбар + акцент на навыки" }
];

function emptyState(){
  return {
    templateId: "modern",
    personal: {
      fullName: "",
      headline: "",
      email: "",
      phone: "",
      location: "",
      workFormat: "",
      summary: "",
      github: "",
      portfolio: ""
    },
    skills: {
      items: [],
      english: "",
      keywords: ""
    },
    experience: [],
    education: [],
    projects: [],
    extra: {
      certs: "",
      achievements: "",
      about: ""
    }
  };
}

let state = loadState() ?? emptyState();

/* ===== Helpers ===== */
const $ = (sel, root = document) => root.querySelector(sel);

function saveState(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
function loadState(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  }catch{
    return null;
  }
}
function uid(){
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}
function txt(v){ return (v ?? "").toString().trim(); }
function escapeHtml(s){
  return (s ?? "").toString()
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}
function isValidEmail(email){
  const v = txt(email);
  if(!v) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}
function toLines(text){
  return txt(text)
    .split(/\r?\n/)
    .map(x => x.replace(/^\s*[-•]\s*/,"").trim())
    .filter(Boolean);
}
function range(a,b){
  a = txt(a); b = txt(b);
  if(!a && !b) return "";
  if(a && !b) return a;
  if(!a && b) return b;
  return `${a} — ${b}`;
}
function requiredOk(){
  return txt(state.personal.fullName).length >= 2 && isValidEmail(state.personal.email);
}

/* ===== Template picker ===== */
function renderTemplatePicker(){
  const grid = $("#templateGrid");
  grid.innerHTML = "";

  templates.forEach(t => {
    const col = document.createElement("div");
    col.className = "col-12 col-md-4";

    const card = document.createElement("div");
    card.className = "tpl-card" + (state.templateId === t.id ? " active" : "");
    card.tabIndex = 0;

    card.innerHTML = `
      <div class="tpl-preview"></div>
      <div class="fw-bold small">${escapeHtml(t.name)}</div>
      <div class="text-white-50 small">${escapeHtml(t.desc)}</div>
    `;

    card.addEventListener("click", () => {
      state.templateId = t.id;
      saveState();
      renderTemplatePicker();
      renderPreview();
    });

    card.addEventListener("keydown", (e) => {
      if(e.key === "Enter" || e.key === " "){
        e.preventDefault();
        card.click();
      }
    });

    col.appendChild(card);
    grid.appendChild(col);
  });
}

/* ===== Status + validation ===== */
function setStatus(){
  const badge = $("#statusBadge");
  const statusText = $("#statusText");
  const btnPdf = $("#btnPdf");

  const ok = requiredOk();
  btnPdf.disabled = !ok;

  // UI badge
  if(ok){
    badge.classList.remove("app-badge");
    badge.classList.add("bg-success");
    badge.innerHTML = `<i class="bi bi-check-circle-fill me-1"></i><span id="statusText">Готово к экспорту</span>`;
  }else{
    badge.classList.remove("bg-success");
    badge.classList.add("app-badge");
    badge.innerHTML = `<i class="bi bi-exclamation-triangle-fill me-1"></i><span id="statusText">Заполните ФИО и Email</span>`;
  }

  // inputs validation style
  const nameEl = $("#fullName");
  const emailEl = $("#email");

  if(txt(state.personal.fullName).length >= 2){
    nameEl.classList.remove("is-invalid");
  }else{
    nameEl.classList.add("is-invalid");
  }

  // email: красим только если что-то введено или требуется для PDF
  if(txt(state.personal.email).length === 0){
    emailEl.classList.remove("is-invalid");
  }else if(isValidEmail(state.personal.email)){
    emailEl.classList.remove("is-invalid");
  }else{
    emailEl.classList.add("is-invalid");
  }
}

/* ===== Bind simple inputs ===== */
function bindInputs(){
  const map = [
    ["fullName","personal.fullName"],
    ["headline","personal.headline"],
    ["email","personal.email"],
    ["phone","personal.phone"],
    ["location","personal.location"],
    ["workFormat","personal.workFormat"],
    ["summary","personal.summary"],
    ["github","personal.github"],
    ["portfolio","personal.portfolio"],
    ["english","skills.english"],
    ["keywords","skills.keywords"],
    ["certs","extra.certs"],
    ["achievements","extra.achievements"],
    ["about","extra.about"]
  ];

  map.forEach(([id, path]) => {
    const el = $("#" + id);
    if(!el) return;

    // set initial value
    const value = getPath(state, path);
    if(el.tagName === "SELECT") el.value = value ?? "";
    else el.value = value ?? "";

    const handler = () => {
      setPath(state, path, el.value);
      saveState();
      setStatus();
      renderPreview();
    };

    el.addEventListener("input", handler);
    el.addEventListener("change", handler);
  });
}

function getPath(obj, path){
  return path.split(".").reduce((acc, k) => acc ? acc[k] : undefined, obj);
}
function setPath(obj, path, value){
  const parts = path.split(".");
  const last = parts.pop();
  const parent = parts.reduce((acc, k) => (acc[k] ??= {}), obj);
  parent[last] = value;
}

/* ===== Skills chips ===== */
function renderSkills(){
  const box = $("#skillsChips");
  box.innerHTML = "";

  (state.skills.items || []).forEach((s, idx) => {
    const chip = document.createElement("span");
    chip.className = "skill-chip";
    chip.innerHTML = `
      <span>${escapeHtml(s)}</span>
      <button type="button" aria-label="Удалить">×</button>
    `;
    chip.querySelector("button").addEventListener("click", () => {
      state.skills.items.splice(idx, 1);
      saveState();
      renderSkills();
      renderPreview();
    });
    box.appendChild(chip);
  });

  const input = $("#skillInput");
  input.onkeydown = (e) => {
    if(e.key === "Enter"){
      e.preventDefault();
      addSkill(input.value);
      input.value = "";
    }
  };
  input.onblur = () => {
    if(txt(input.value)) {
      addSkill(input.value);
      input.value = "";
    }
  };
}

function addSkill(v){
  const skill = txt(v);
  if(!skill) return;
  const exists = state.skills.items.some(x => x.toLowerCase() === skill.toLowerCase());
  if(exists) return;
  state.skills.items.push(skill);
  saveState();
  renderSkills();
  renderPreview();
}

/* ===== Dynamic lists ===== */
function addExperience(preset = {}){
  state.experience.push({
    id: uid(),
    role: preset.role ?? "",
    company: preset.company ?? "",
    city: preset.city ?? "",
    start: preset.start ?? "",
    end: preset.end ?? "",
    bullets: preset.bullets ?? ""
  });
  saveState();
  renderExperience();
  renderPreview();
}

function renderExperience(){
  const box = $("#expList");
  box.innerHTML = "";

  if(state.experience.length === 0){
    box.innerHTML = `<div class="text-white-50 small mt-2">Записей нет. Нажмите “Добавить”.</div>`;
    return;
  }

  state.experience.forEach((it, idx) => {
    const card = document.createElement("div");
    card.className = "p-2 rounded-3 mt-2";
    card.style.border = "1px solid rgba(255,255,255,.14)";
    card.style.background = "rgba(255,255,255,.04)";

    card.innerHTML = `
      <div class="d-flex justify-content-between align-items-center">
        <div class="fw-bold text-white-75">Опыт #${idx+1}</div>
        <button class="btn btn-outline-danger btn-sm" type="button"><i class="bi bi-trash3"></i></button>
      </div>

      <div class="row g-2 mt-1">
        <div class="col-12 col-md-6">
          <input class="form-control app-input" data-k="role" placeholder="Должность" value="${escapeHtml(it.role)}">
        </div>
        <div class="col-12 col-md-6">
          <input class="form-control app-input" data-k="company" placeholder="Компания" value="${escapeHtml(it.company)}">
        </div>
        <div class="col-12 col-md-6">
          <input class="form-control app-input" data-k="city" placeholder="Город (РФ)" value="${escapeHtml(it.city)}">
        </div>
        <div class="col-12 col-md-6 d-flex gap-2">
          <input class="form-control app-input" data-k="start" placeholder="Начало (06.2023)" value="${escapeHtml(it.start)}">
          <input class="form-control app-input" data-k="end" placeholder="Конец (н.в.)" value="${escapeHtml(it.end)}">
        </div>
      </div>

      <div class="mt-2">
        <textarea class="form-control app-input" data-k="bullets" rows="3"
          placeholder="• Пункт 1&#10;• Пункт 2">${escapeHtml(it.bullets)}</textarea>
      </div>
    `;

    // delete
    card.querySelector("button").addEventListener("click", () => {
      state.experience.splice(idx, 1);
      saveState();
      renderExperience();
      renderPreview();
    });

    // bind
    card.querySelectorAll("input, textarea").forEach(el => {
      el.addEventListener("input", () => {
        it[el.dataset.k] = el.value;
        saveState();
        renderPreview();
      });
    });

    box.appendChild(card);
  });
}

function addEducation(preset = {}){
  state.education.push({
    id: uid(),
    place: preset.place ?? "",
    degree: preset.degree ?? "",
    field: preset.field ?? "",
    start: preset.start ?? "",
    end: preset.end ?? "",
    notes: preset.notes ?? ""
  });
  saveState();
  renderEducation();
  renderPreview();
}

function renderEducation(){
  const box = $("#eduList");
  box.innerHTML = "";

  if(state.education.length === 0){
    box.innerHTML = `<div class="text-white-50 small mt-2">Записей нет. Нажмите “Добавить”.</div>`;
    return;
  }

  state.education.forEach((it, idx) => {
    const card = document.createElement("div");
    card.className = "p-2 rounded-3 mt-2";
    card.style.border = "1px solid rgba(255,255,255,.14)";
    card.style.background = "rgba(255,255,255,.04)";

    card.innerHTML = `
      <div class="d-flex justify-content-between align-items-center">
        <div class="fw-bold text-white-75">Образование #${idx+1}</div>
        <button class="btn btn-outline-danger btn-sm" type="button"><i class="bi bi-trash3"></i></button>
      </div>

      <div class="row g-2 mt-1">
        <div class="col-12 col-md-6">
          <input class="form-control app-input" data-k="place" placeholder="ВУЗ / колледж" value="${escapeHtml(it.place)}">
        </div>
        <div class="col-12 col-md-6">
          <select class="form-select app-input" data-k="degree">
            <option value="">—</option>
            <option ${it.degree==="Среднее профессиональное" ? "selected":""}>Среднее профессиональное</option>
            <option ${it.degree==="Бакалавр" ? "selected":""}>Бакалавр</option>
            <option ${it.degree==="Магистр" ? "selected":""}>Магистр</option>
            <option ${it.degree==="Специалист" ? "selected":""}>Специалист</option>
            <option ${it.degree==="Курсы/Сертификация" ? "selected":""}>Курсы/Сертификация</option>
          </select>
        </div>
        <div class="col-12 col-md-6">
          <input class="form-control app-input" data-k="field" placeholder="Направление" value="${escapeHtml(it.field)}">
        </div>
        <div class="col-12 col-md-6 d-flex gap-2">
          <input class="form-control app-input" data-k="start" placeholder="Начало (2020)" value="${escapeHtml(it.start)}">
          <input class="form-control app-input" data-k="end" placeholder="Окончание (2024)" value="${escapeHtml(it.end)}">
        </div>
      </div>

      <div class="mt-2">
        <textarea class="form-control app-input" data-k="notes" rows="3" placeholder="Примечания">${escapeHtml(it.notes)}</textarea>
      </div>
    `;

    card.querySelector("button").addEventListener("click", () => {
      state.education.splice(idx, 1);
      saveState();
      renderEducation();
      renderPreview();
    });

    card.querySelectorAll("input, textarea, select").forEach(el => {
      const ev = (el.tagName === "SELECT") ? "change" : "input";
      el.addEventListener(ev, () => {
        it[el.dataset.k] = el.value;
        saveState();
        renderPreview();
      });
    });

    box.appendChild(card);
  });
}

function addProject(preset = {}){
  state.projects.push({
    id: uid(),
    name: preset.name ?? "",
    role: preset.role ?? "",
    stack: preset.stack ?? "",
    link: preset.link ?? "",
    bullets: preset.bullets ?? ""
  });
  saveState();
  renderProjects();
  renderPreview();
}

function renderProjects(){
  const box = $("#projList");
  box.innerHTML = "";

  if(state.projects.length === 0){
    box.innerHTML = `<div class="text-white-50 small mt-2">Записей нет. Нажмите “Добавить”.</div>`;
    return;
  }

  state.projects.forEach((it, idx) => {
    const card = document.createElement("div");
    card.className = "p-2 rounded-3 mt-2";
    card.style.border = "1px solid rgba(255,255,255,.14)";
    card.style.background = "rgba(255,255,255,.04)";

    card.innerHTML = `
      <div class="d-flex justify-content-between align-items-center">
        <div class="fw-bold text-white-75">Проект #${idx+1}</div>
        <button class="btn btn-outline-danger btn-sm" type="button"><i class="bi bi-trash3"></i></button>
      </div>

      <div class="row g-2 mt-1">
        <div class="col-12 col-md-6">
          <input class="form-control app-input" data-k="name" placeholder="Название" value="${escapeHtml(it.name)}">
        </div>
        <div class="col-12 col-md-6">
          <input class="form-control app-input" data-k="role" placeholder="Роль" value="${escapeHtml(it.role)}">
        </div>
        <div class="col-12 col-md-6">
          <input class="form-control app-input" data-k="stack" placeholder="Стек" value="${escapeHtml(it.stack)}">
        </div>
        <div class="col-12 col-md-6">
          <input class="form-control app-input" data-k="link" placeholder="https://..." value="${escapeHtml(it.link)}">
        </div>
      </div>

      <div class="mt-2">
        <textarea class="form-control app-input" data-k="bullets" rows="3"
          placeholder="• Что сделано&#10;• Какой эффект">${escapeHtml(it.bullets)}</textarea>
      </div>
    `;

    card.querySelector("button").addEventListener("click", () => {
      state.projects.splice(idx, 1);
      saveState();
      renderProjects();
      renderPreview();
    });

    card.querySelectorAll("input, textarea").forEach(el => {
      el.addEventListener("input", () => {
        it[el.dataset.k] = el.value;
        saveState();
        renderPreview();
      });
    });

    box.appendChild(card);
  });
}

/* ===== Preview ===== */
function renderPreview(){
  const root = $("#paperRoot");
  const tpl = state.templateId;

  const p = state.personal;
  const s = state.skills;

  const metaParts = [];
  if(txt(p.location)) metaParts.push(escapeHtml(p.location));
  if(txt(p.workFormat)) metaParts.push(escapeHtml(p.workFormat));
  if(txt(p.phone)) metaParts.push(escapeHtml(p.phone));
  if(txt(p.email)) metaParts.push(`<a href="mailto:${escapeHtml(p.email)}">${escapeHtml(p.email)}</a>`);
  if(txt(p.github)) metaParts.push(`<a href="${escapeHtml(p.github)}" target="_blank" rel="noopener">GitHub</a>`);
  if(txt(p.portfolio)) metaParts.push(`<a href="${escapeHtml(p.portfolio)}" target="_blank" rel="noopener">Портфолио</a>`);

  const skillsBlock = (s.items?.length)
    ? `<p>${s.items.map(escapeHtml).join(" • ")}</p>`
    : `<p style="color:var(--paperMuted)">Навыки не добавлены.</p>`;

  const englishBlock = txt(s.english) ? `<p><strong>English:</strong> ${escapeHtml(s.english)}</p>` : "";
  const keywordsBlock = txt(s.keywords) ? `<p><strong>Ключевые:</strong> ${escapeHtml(s.keywords)}</p>` : "";

  const expHtml = renderCvList(state.experience, (it)=>({
    title: [it.role, it.company].filter(Boolean).join(" · ") || "—",
    meta: [it.city, range(it.start,it.end)].filter(Boolean).join(" • "),
    bullets: toLines(it.bullets)
  }));

  const eduHtml = renderCvList(state.education, (it)=>({
    title: [it.place, it.degree].filter(Boolean).join(" · ") || "—",
    meta: [it.field, range(it.start,it.end)].filter(Boolean).join(" • "),
    bullets: toLines(it.notes)
  }));

  const projHtml = renderCvList(state.projects, (it)=>({
    title: it.name || "—",
    meta: [it.role, it.stack].filter(Boolean).join(" • "),
    bullets: [
      ...(txt(it.link) ? [`Ссылка: ${it.link}`] : []),
      ...toLines(it.bullets)
    ]
  }), true);

  const certLines = toLines(state.extra.certs);
  const achLines = toLines(state.extra.achievements);
  const about = txt(state.extra.about);

  const extraHtml = (certLines.length || achLines.length || about) ? `
    <div class="hr"></div>
    <div class="cv-section">
      <h2>Дополнительно</h2>
      ${certLines.length ? `<p><strong>Сертификаты:</strong></p><ul>${certLines.map(li).join("")}</ul>` : ""}
      ${achLines.length ? `<p><strong>Достижения:</strong></p><ul>${achLines.map(li).join("")}</ul>` : ""}
      ${about ? `<p><strong>О себе:</strong> ${escapeHtml(about)}</p>` : ""}
    </div>
  ` : "";

  // общий контент
  const mainCv = `
    <div class="paper-inner">
      <div class="cv">
        <h1>${escapeHtml(p.fullName || "Ваше имя")}</h1>
        <div class="subtitle">${escapeHtml(p.headline || "Желаемая должность")}</div>
        <div class="meta">${metaParts.length ? metaParts.join(" • ") : `<span style="color:var(--paperMuted)">Добавьте контакты</span>`}</div>

        ${txt(p.summary) ? `
          <div class="hr"></div>
          <div class="cv-section">
            <h2>Профиль</h2>
            <p>${escapeHtml(p.summary)}</p>
          </div>
        ` : ""}

        <div class="hr"></div>
        <div class="cv-section">
          <h2>Навыки</h2>
          ${skillsBlock}
          ${englishBlock}
          ${keywordsBlock}
        </div>

        ${state.experience.length ? `
          <div class="hr"></div>
          <div class="cv-section">
            <h2>Опыт</h2>
            ${expHtml}
          </div>
        ` : ""}

        ${state.projects.length ? `
          <div class="hr"></div>
          <div class="cv-section">
            <h2>Проекты</h2>
            ${projHtml}
          </div>
        ` : ""}

        ${state.education.length ? `
          <div class="hr"></div>
          <div class="cv-section">
            <h2>Образование</h2>
            ${eduHtml}
          </div>
        ` : ""}

        ${extraHtml}
      </div>
    </div>
  `;

  // обертка шаблонов
  if(tpl === "classic"){
    root.className = "tpl-classic";
    root.innerHTML = mainCv;
  } else if(tpl === "modern"){
    root.className = "tpl-modern";
    root.innerHTML = `
      <div class="header-band">
        <div class="cv">
          <h1 style="margin:0;">${escapeHtml(p.fullName || "Ваше имя")}</h1>
          <div class="subtitle">${escapeHtml(p.headline || "Желаемая должность")}</div>
          <div class="meta">${metaParts.length ? metaParts.join(" • ") : `<span style="color:var(--paperMuted)">Добавьте контакты</span>`}</div>
        </div>
      </div>
      ${mainCv}
    `;
  } else {
    // sidebar
    root.className = "tpl-sidebar";
    const sideSkills = (s.items?.length)
      ? s.items.map(x => `<span style="display:inline-block;margin:4px 6px 0 0;padding:6px 8px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);font-weight:700;font-size:12px;">${escapeHtml(x)}</span>`).join("")
      : `<span style="opacity:.8">—</span>`;

    root.innerHTML = `
      <div class="paper-inner">
        <div class="side-layout">
          <aside class="side">
            <div class="cv">
              <h1>${escapeHtml(p.fullName || "Ваше имя")}</h1>
              <div class="subtitle">${escapeHtml(p.headline || "Желаемая должность")}</div>

              <div class="cv-section" style="margin-top:14px;">
                <h2 style="color:rgba(255,255,255,.75)">Контакты</h2>
                <div class="meta" style="margin-top:6px;color:rgba(255,255,255,.72)">
                  ${txt(p.location) ? `<div>${escapeHtml(p.location)}</div>` : ""}
                  ${txt(p.workFormat) ? `<div>${escapeHtml(p.workFormat)}</div>` : ""}
                  ${txt(p.phone) ? `<div>${escapeHtml(p.phone)}</div>` : ""}
                  ${txt(p.email) ? `<div><a href="mailto:${escapeHtml(p.email)}">${escapeHtml(p.email)}</a></div>` : ""}
                  ${txt(p.github) ? `<div><a href="${escapeHtml(p.github)}" target="_blank" rel="noopener">GitHub</a></div>` : ""}
                  ${txt(p.portfolio) ? `<div><a href="${escapeHtml(p.portfolio)}" target="_blank" rel="noopener">Портфолио</a></div>` : ""}
                </div>
              </div>

              <div class="cv-section">
                <h2 style="color:rgba(255,255,255,.75)">Навыки</h2>
                <div>${sideSkills}</div>
                ${txt(s.english) ? `<p style="margin-top:10px;"><strong>English:</strong> ${escapeHtml(s.english)}</p>` : ""}
                ${txt(s.keywords) ? `<p><strong>Ключевые:</strong> ${escapeHtml(s.keywords)}</p>` : ""}
              </div>

              ${txt(p.summary) ? `
                <div class="cv-section">
                  <h2 style="color:rgba(255,255,255,.75)">Профиль</h2>
                  <p style="opacity:.9">${escapeHtml(p.summary)}</p>
                </div>
              ` : ""}
            </div>
          </aside>

          <main class="main">
            <div class="cv">
              ${state.experience.length ? `
                <div class="cv-section">
                  <h2>Опыт</h2>
                  ${expHtml}
                </div>
              ` : ""}

              ${state.projects.length ? `
                <div class="hr"></div>
                <div class="cv-section">
                  <h2>Проекты</h2>
                  ${projHtml}
                </div>
              ` : ""}

              ${state.education.length ? `
                <div class="hr"></div>
                <div class="cv-section">
                  <h2>Образование</h2>
                  ${eduHtml}
                </div>
              ` : ""}

              ${(certLines.length || achLines.length || about) ? `
                <div class="hr"></div>
                <div class="cv-section">
                  <h2>Дополнительно</h2>
                  ${certLines.length ? `<p><strong>Сертификаты:</strong></p><ul>${certLines.map(li).join("")}</ul>` : ""}
                  ${achLines.length ? `<p><strong>Достижения:</strong></p><ul>${achLines.map(li).join("")}</ul>` : ""}
                  ${about ? `<p><strong>О себе:</strong> ${escapeHtml(about)}</p>` : ""}
                </div>
              ` : ""}
            </div>
          </main>
        </div>
      </div>
    `;
  }
}

function renderCvList(arr, mapFn, linkify = false){
  if(!arr?.length) return "";
  return arr.map(it => {
    const m = mapFn(it);
    const title = escapeHtml(m.title || "—");
    const meta = escapeHtml(m.meta || "");
    const bullets = (m.bullets || []).filter(Boolean);

    const bulletHtml = bullets.length
      ? `<ul>${bullets.map(b => `<li>${linkify ? linkifyText(b) : escapeHtml(b)}</li>`).join("")}</ul>`
      : "";

    return `
      <div style="margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;gap:12px;align-items:baseline;">
          <div style="font-weight:800;">${title}</div>
          <div style="color:var(--paperMuted);font-size:12px;white-space:nowrap;">${meta}</div>
        </div>
        ${bulletHtml}
      </div>
    `;
  }).join("");
}

function li(x){ return `<li>${escapeHtml(x)}</li>`; }

function linkifyText(text){
  const t = (text ?? "").toString();
  const match = t.match(/(https?:\/\/[^\s]+)/);
  if(!match) return escapeHtml(t);
  const url = match[1];
  const safe = escapeHtml(t);
  const safeUrl = escapeHtml(url);
  return safe.replace(safeUrl, `<a href="${safeUrl}" target="_blank" rel="noopener">${safeUrl}</a>`);
}

/* ===== Actions ===== */
async function exportPdf(){
  if(!requiredOk()){
    setStatus();
    return;
  }
  if(typeof html2pdf === "undefined"){
    alert("PDF библиотека не загрузилась. Используйте Печать → Сохранить как PDF.");
    return;
  }

  const paper = $("#paper");
  const fileName = (txt(state.personal.fullName) || "resume")
    .replace(/[^\p{L}\p{N}\s._-]/gu, "")
    .trim()
    .replace(/\s+/g, "_")
    .slice(0, 60) + ".pdf";

  const opt = {
    margin: 10,
    filename: fileName,
    image: { type: "jpeg", quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
    jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
  };

  await html2pdf().set(opt).from(paper).save();
}

function setSample(){
  state = emptyState();
  state.templateId = "sidebar";

  
  state.personal = {
    fullName: "Иванов Иван",
    headline: "Frontend Developer",
    email: "ivanov@example.ru",
    phone: "+7 (916) 123-45-67",
    location: "Москва",
    workFormat: "Гибрид",
    summary: "Frontend-разработчик с фокусом на производительности и удобстве интерфейсов. Создаю SPA и формы, улучшаю UX, оптимизирую загрузку страниц. Есть опыт экспорта документов в PDF на клиенте.",
    github: "https://github.com/username",
    portfolio: "https://example.ru/portfolio"
  };

  state.skills = {
    items: ["JavaScript", "TypeScript", "React", "HTML", "CSS", "REST API", "Git"],
    english: "B2 (Upper-Intermediate)",
    keywords: "SPA, UI/UX, Performance, Forms, PDF export"
  };

  state.experience = [{
    id: uid(),
    role: "Frontend Developer",
    company: "ООО «ПримерСофт»",
    city: "Москва",
    start: "06.2023",
    end: "н.в.",
    bullets: "Разработал SPA для личного кабинета.\nОптимизировал производительность: −30% по Lighthouse.\nВнедрил набор UI-компонентов и унифицировал формы."
  }];

  state.education = [{
    id: uid(),
    place: "МГТУ им. Н.Э. Баумана",
    degree: "Бакалавр",
    field: "Информатика и вычислительная техника",
    start: "2020",
    end: "2024",
    notes: "Курсовые: веб-приложения, UX, клиентская архитектура."
  }];

  state.projects = [{
    id: uid(),
    name: "Resume Builder",
    role: "Frontend",
    stack: "HTML, CSS, JavaScript, Bootstrap",
    link: "https://github.com/username/resume-builder",
    bullets: "Шаблоны резюме + live-preview.\nЭкспорт в PDF через html2pdf.js.\nАвтосохранение данных в localStorage."
  }];

  state.extra = {
    certs: "Frontend — Example Academy — 2024",
    achievements: "Финалист хакатона (топ-5) — 2023",
    about: "Интересуюсь дизайн-системами, типографикой и доступностью интерфейсов."
  };

  saveState();
  boot();
}

function resetAll(){
  if(!confirm("Сбросить все данные и очистить автосохранение?")) return;
  localStorage.removeItem(STORAGE_KEY);
  state = emptyState();
  boot();
}

function wireButtons(){
  $("#btnAddExp").addEventListener("click", () => addExperience());
  $("#btnAddEdu").addEventListener("click", () => addEducation());
  $("#btnAddProj").addEventListener("click", () => addProject());

  $("#btnPdf").addEventListener("click", exportPdf);
  $("#btnPrint").addEventListener("click", () => window.print());
  $("#btnReset").addEventListener("click", resetAll);
  $("#btnSample").addEventListener("click", setSample);
}

/* ===== Boot ===== */
function boot(){
  renderTemplatePicker();
  bindInputs();

  renderSkills();
  renderExperience();
  renderEducation();
  renderProjects();

  setStatus();
  renderPreview();
}

document.addEventListener("DOMContentLoaded", () => {
  wireButtons();
  boot();
});
