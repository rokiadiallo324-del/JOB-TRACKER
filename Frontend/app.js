const API =
  window.location.protocol === "file:"
    ? "http://localhost:3000/api"
    : `${window.location.origin}/api`;

// ---- State ------------------------------------------------
let state = {
  view: "dashboard",
  jobs: [],
  categories: [],
  stats: null,
  editingJobId: null,
  searchTimeout: null,
  authMode: "login",
  token: localStorage.getItem("jobtrack_token"),
  user: readStoredUser(),
};

// ---- DOM helpers ------------------------------------------
const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("jobtrack_user") || "null");
  } catch {
    return null;
  }
}

// ---- Connection status ------------------------------------
function setConnectionOk(ok) {
  $("connection-banner").classList.toggle("show", !ok);
}

// ---- Toast ------------------------------------------------
function toast(msg, type = "success") {
  const t = $("toast");
  t.textContent = msg;
  t.className = `toast ${type} show`;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("show"), 3000);
}
// ---- API calls --------------------------------------------
async function apiFetch(path, options = {}) {
  try {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    if (state.token) headers.Authorization = `Bearer ${state.token}`;

    const res = await fetch(`${API}${path}`, {
      ...options,
      headers,
    });
    if (res.status === 204) {
      setConnectionOk(true);
      return null;
    }
    const data = await res.json();
    if (res.status === 401 && !path.startsWith("/auth/")) {
      clearSession();
      throw { status: res.status, errors: data.errors || ["Please log in again."] };
    }
    if (!res.ok) throw { status: res.status, errors: data.errors };
    setConnectionOk(true);
    return data;
  } catch (err) {
    if (err.errors) throw err;
    setConnectionOk(false);
    throw { errors: ["Network error — is the server running?"] };
  }
}
const api = {
  register:        (body) => apiFetch("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login:           (body) => apiFetch("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  me:              ()     => apiFetch("/auth/me"),
  getStats:         ()     => apiFetch("/stats"),
  getJobs:          (q)    => apiFetch("/jobs?" + new URLSearchParams(q)),
  getJob:           (id)   => apiFetch(`/jobs/${id}`),
  createJob:        (body) => apiFetch("/jobs", { method: "POST", body: JSON.stringify(body) }),
  updateJob:        (id, b)=> apiFetch(`/jobs/${id}`, { method: "PATCH", body: JSON.stringify(b) }),
  deleteJob:        (id)   => apiFetch(`/jobs/${id}`, { method: "DELETE" }),
  getCategories:    ()     => apiFetch("/categories"),
  createCategory:   (body) => apiFetch("/categories", { method: "POST", body: JSON.stringify(body) }),
  deleteCategory:   (id)   => apiFetch(`/categories/${id}`, { method: "DELETE" }),
};

// ---- Auth -------------------------------------------------
function setSession({ token, user }) {
  state.token = token;
  state.user = user;
  localStorage.setItem("jobtrack_token", token);
  localStorage.setItem("jobtrack_user", JSON.stringify(user));
  $("user-name").textContent = user.name || user.email;
  $("topbar-user").textContent = user.email;
  document.body.classList.add("authenticated");
  $("auth-screen").style.display = "none";
}

function clearSession() {
  state.token = null;
  state.user = null;
  state.jobs = [];
  state.categories = [];
  state.stats = null;
  localStorage.removeItem("jobtrack_token");
  localStorage.removeItem("jobtrack_user");
  document.body.classList.remove("authenticated");
  $("auth-screen").style.display = "flex";
  $("auth-password").value = "";
}

function setAuthMode(mode) {
  state.authMode = mode;
  const isRegister = mode === "register";
  $("login-tab").classList.toggle("active", !isRegister);
  $("register-tab").classList.toggle("active", isRegister);
  $("auth-name-group").style.display = isRegister ? "flex" : "none";
  $("auth-submit").textContent = isRegister ? "Create Account" : "Login";
  $("auth-password").setAttribute("autocomplete", isRegister ? "new-password" : "current-password");
  $("auth-error").style.display = "none";
}

async function startAuthenticatedApp(session) {
  setSession(session);
  state.categories = await api.getCategories();
  populateCategorySelects();
  navigate("dashboard");
}

// ---- Frontend validation ----------------------------------
function validateJobForm() {
  let ok = true;

  const clearErr = (id) => {
    $(id).textContent = "";
    if (id === "e-salary") {
      $("f-salary-min").classList.remove("error");
      $("f-salary-max").classList.remove("error");
    } else {
      const inp = $(id.replace("e-", "f-"));
      if (inp) inp.classList.remove("error");
    }
  };
  const setErr = (id, msg) => {
    $(id).textContent = msg;
    if (id === "e-salary") {
      $("f-salary-min").classList.add("error");
      $("f-salary-max").classList.add("error");
    } else {
      const inp = $(id.replace("e-", "f-"));
      if (inp) inp.classList.add("error");
    }
    ok = false;
  };

 ["e-company", "e-position", "e-salary", "e-url"].forEach(clearErr);

  const company  = $("f-company").value.trim();
  const position = $("f-position").value.trim();
  const sMin     = $("f-salary-min").value;
  const sMax     = $("f-salary-max").value;
  const url      = $("f-url").value.trim();

  if (!company)   setErr("e-company", "Company is required.");
  else if (company.length > 100) setErr("e-company", "Max 100 characters.");

  if (!position)  setErr("e-position", "Position is required.");
  else if (position.length > 150) setErr("e-position", "Max 150 characters.");

  if (sMin && sMax && Number(sMin) > Number(sMax)) {
    setErr("e-salary", "Min salary cannot exceed max salary.");
  }
  if (sMin && (isNaN(Number(sMin)) || Number(sMin) < 0)) {
    setErr("e-salary", "Salary must be a non-negative number.");
  }

  if (url) {
    try { new URL(url); } catch { setErr("e-url", "Enter a valid URL."); }
  }

  return ok;
}

// ---- Status helpers ---------------------------------------
const STATUS_COLORS = {
  applied:   "var(--status-applied)",
  interview: "var(--status-interview)",
  offer:     "var(--status-offer)",
  rejected:  "var(--status-rejected)",
  withdrawn: "var(--status-withdrawn)",
};

// ---- Navigation ------------------------------------------- 
function navigate(view) {
  state.view = view;
  closeMobileNav();

  document.querySelectorAll(".nav-btn[data-view]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === view);
  });

  // Sections
  document.querySelectorAll(".view").forEach((s) => s.classList.remove("active"));
  $(`view-${view}`).classList.add("active");

  // Page title & add button
  const titles = { dashboard: "Dashboard", jobs: "Applications", categories: "Categories" };
  $("page-title").textContent = titles[view] || view;
  $("add-job-btn").style.display = view === "jobs" ? "flex" : "none";

  // Load content
  if (view === "dashboard") loadDashboard();
  if (view === "jobs")       loadJobs();
  if (view === "categories") loadCategories();
}
// ---- Dashboard -------------------------------------------- 
async function loadDashboard() {
  try {
    state.stats = await api.getStats();
    renderStats();
    renderRecent();
    renderChart();
  } catch (err) {
    toast(err.errors?.[0] || "Failed to load stats", "error");
  }
}

function renderStats() {
  const s = state.stats;
  const byStatus = {};
  s.byStatus.forEach((r) => { byStatus[r.status] = r.count; });

  const statDefs = [
    { label: "Total",     value: s.total,                         color: "var(--accent)" },
    { label: "Applied",   value: byStatus.applied || 0,           color: "var(--status-applied)" },
    { label: "Interview", value: byStatus.interview || 0,         color: "var(--status-interview)" },
    { label: "Offer",     value: byStatus.offer || 0,             color: "var(--status-offer)" },
    { label: "Rejected",  value: byStatus.rejected || 0,          color: "var(--status-rejected)" },
  ];

  $("stats-grid").innerHTML = statDefs
    .map(
      ({ label, value, color }) => `
      <div class="stat-card" style="--accent-color:${color}">
        <div class="stat-number">${value}</div>
        <div class="stat-label">${label}</div>
      </div>`
    )
    .join("");
}

function renderRecent() {
  const list = $("recent-list");
  if (!state.stats.recentJobs.length) {
    list.innerHTML = `<p class="empty-msg">No applications yet.</p>`;
    return;
  }
  list.innerHTML = state.stats.recentJobs
    .map(
      (j) => `
      <div class="recent-item" onclick="openEditModal(${j.id})">
        <div>
          <div class="recent-company">${esc(j.company)}</div>
          <div class="recent-position">${esc(j.position)}</div>
        </div>
        <span class="status-pill status-${j.status}">${j.status}</span>
      </div>`
    )
    .join("");
}

function renderChart() {
  const s = state.stats;
  if (!s.byStatus.length) {
    $("status-chart").innerHTML = `<p style="color:var(--text-dim);font-size:.8rem">No data yet.</p>`;
    return;
  }
  const max = Math.max(...s.byStatus.map((r) => r.count));
  $("status-chart").innerHTML = s.byStatus
    .map(
      ({ status, count }) => `
      <div class="chart-bar-row">
        <span class="chart-label">${status}</span>
        <div class="chart-track">
          <div class="chart-fill" style="width:${(count / max) * 100}%;background:${STATUS_COLORS[status] || "var(--accent)"}"></div>
        </div>
        <span class="chart-count">${count}</span>
      </div>`
    )
    .join("");
}

function populateCategorySelects() {
  const options = state.categories
    .map((c) => `<option value="${c.id}">${esc(c.name)}</option>`)
    .join("");

  // Filter select
  $("filter-category").innerHTML = `<option value="">All categories</option>${options}`;

  // Form select
  $("f-category").innerHTML = `<option value="">— None —</option>${options}`;
}

// ---- Jobs list --------------------------------------------
function formatSalary(min, max) {
  if (min != null && max != null) {
    return `€${Number(min).toLocaleString()} – €${Number(max).toLocaleString()}`;
  }
  if (min != null) return `from €${Number(min).toLocaleString()}`;
  if (max != null) return `up to €${Number(max).toLocaleString()}`;
  return null;
}

function formatDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function renderJobs() {
  const grid = $("jobs-grid");
  const empty = $("jobs-empty");

  if (!state.jobs.length) {
    grid.innerHTML = "";
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";
  grid.innerHTML = state.jobs
    .map((j) => {
      const salary = formatSalary(j.salary_min, j.salary_max);
      const catBadge = j.category_name
        ? `<span class="job-badge badge-category" style="background:${esc(j.category_color || "#6366f1")}">${esc(j.category_name)}</span>`
        : "";
      const locationBadge = j.location
        ? `<span class="job-badge badge-location">${esc(j.location)}</span>`
        : "";
      const salaryBadge = salary
        ? `<span class="job-badge badge-salary">${salary}</span>`
        : "";

      return `
      <article class="job-card status-${j.status}" style="--status-color:${STATUS_COLORS[j.status] || "var(--accent)"}" onclick="openEditModal(${j.id})">
        <div class="job-card-top">
          <div>
            <div class="job-company">${esc(j.company)}</div>
            <div class="job-position">${esc(j.position)}</div>
          </div>
          <span class="status-pill status-${j.status}">${j.status}</span>
        </div>
        <div class="job-meta">
          ${locationBadge}${catBadge}${salaryBadge}
        </div>
        <div class="job-date">Applied ${formatDate(j.applied_at)}</div>
        <div class="job-card-actions">
          <button type="button" class="btn btn-ghost btn-sm" onclick="openEditModal(${j.id}); event.stopPropagation();">Edit</button>
          <button type="button" class="btn btn-danger btn-sm" onclick="deleteJob(${j.id}, event)">Delete</button>
        </div>
      </article>`;
    })
    .join("");
}

async function loadJobs() {
  try {
    const query = {};
    const search = $("search-input").value.trim();
    const status = $("filter-status").value;
    const categoryId = $("filter-category").value;

    if (search) query.search = search;
    if (status) query.status = status;
    if (categoryId) query.category_id = categoryId;

    state.jobs = await api.getJobs(query);
    renderJobs();
  } catch (err) {
    toast(err.errors?.[0] || "Failed to load applications", "error");
  }
}

// ---- Categories list --------------------------------------
function renderCategories() {
  const list = $("cat-list");

  if (!state.categories.length) {
    list.innerHTML = `<p class="empty-msg">No categories yet. Add one above.</p>`;
    return;
  }

  list.innerHTML = state.categories
    .map(
      (c) => `
      <div class="cat-item">
        <div class="cat-name">
          <span class="cat-dot" style="background:${esc(c.color)}"></span>
          ${esc(c.name)}
        </div>
        <button type="button" class="btn btn-danger btn-sm" onclick="deleteCategory(${c.id})">Delete</button>
      </div>`
    )
    .join("");
}

async function loadCategories() {
  try {
    state.categories = await api.getCategories();
    populateCategorySelects();
    renderCategories();
  } catch (err) {
    toast(err.errors?.[0] || "Failed to load categories", "error");
  }
}

// ---- Modal ------------------------------------------------ 
function openModal(job = null) {
  state.editingJobId = job ? job.id : null;

  $("modal-title").textContent = job ? "Edit Application" : "New Application";
  $("form-submit").textContent = job ? "Save Changes" : "Save Application";

  // Reset
  $("job-form").reset();
  ["e-company", "e-position", "e-salary", "e-url"].forEach((id) => { $(id).textContent = ""; });
  ["f-company", "f-position"].forEach((id) => $(id).classList.remove("error"));

  // Populate category select fresh
  populateCategorySelects();

  if (job) {
    $("f-company").value    = job.company || "";
    $("f-position").value   = job.position || "";
    $("f-location").value   = job.location || "";
    $("f-status").value     = job.status || "applied";
    $("f-salary-min").value = job.salary_min ?? "";
    $("f-salary-max").value = job.salary_max ?? "";
    $("f-url").value        = job.url || "";
    $("f-notes").value      = job.notes || "";
    $("f-category").value   = job.category_id || "";
  }

  $("modal-overlay").style.display = "flex";
}

function closeModal() {
  $("modal-overlay").style.display = "none";
  state.editingJobId = null;
}

async function openEditModal(id) {
  try {
    const job = await api.getJob(id);
    openModal(job);
  } catch (err) {
    toast("Could not load job details", "error");
  }
}

// ---- Form submit ------------------------------------------ 
$("job-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!validateJobForm()) return;

  const body = {
    company:     $("f-company").value.trim(),
    position:    $("f-position").value.trim(),
    location:    $("f-location").value.trim() || undefined,
    status:      $("f-status").value,
    salary_min:  $("f-salary-min").value ? Number($("f-salary-min").value) : undefined,
    salary_max:  $("f-salary-max").value ? Number($("f-salary-max").value) : undefined,
    url:         $("f-url").value.trim() || undefined,
    notes:       $("f-notes").value.trim() || undefined,
    category_id: $("f-category").value ? Number($("f-category").value) : undefined,
  };

  // Remove undefined
  Object.keys(body).forEach((k) => body[k] === undefined && delete body[k]);

  try {
    $("form-submit").disabled = true;
    if (state.editingJobId) {
      await api.updateJob(state.editingJobId, body);
      toast("Application updated ✓");
    } else {
      await api.createJob(body);
      toast("Application added ✓");
    }

    closeModal();
    loadJobs();
    if (state.view === "dashboard") loadDashboard();
  } catch (err) {
    const msg = err.errors?.[0] || "Save failed";
    toast(msg, "error");
  } finally {
    $("form-submit").disabled = false;
  }
});

// ---- Delete job ------------------------------------------- 
async function deleteJob(id, event) {
  event.stopPropagation();
  if (!confirm("Delete this application? This cannot be undone.")) return;
  try {
    await api.deleteJob(id);
    toast("Application deleted");
    loadJobs();
    if (state.view === "dashboard") loadDashboard();
  } catch (err) {
    toast(err.errors?.[0] || "Delete failed", "error");
  }
}

// ---- Delete category -------------------------------------- 
async function deleteCategory(id) {
  if (!confirm("Delete this category? Jobs using it will lose their category.")) return;
  try {
    await api.deleteCategory(id);
    toast("Category deleted");
    loadCategories();
  } catch (err) {
    toast(err.errors?.[0] || "Delete failed", "error");
  }
}

// ---- Add category ----------------------------------------- 
$("cat-add-btn").addEventListener("click", async () => {
  const name  = $("cat-name").value.trim();
  const color = $("cat-color").value;
  const errEl = $("cat-error");

  errEl.style.display = "none";

  if (!name) { errEl.textContent = "Category name is required."; errEl.style.display = "block"; return; }
  if (name.length > 50) { errEl.textContent = "Max 50 characters."; errEl.style.display = "block"; return; }

  try {
    await api.createCategory({ name, color });
    $("cat-name").value = "";
    toast("Category created ✓");
    loadCategories();
  } catch (err) {
    errEl.textContent = err.errors?.[0] || "Failed to create category.";
    errEl.style.display = "block";
  }
});

// ---- Search / filter listeners ---------------------------- 
$("search-input").addEventListener("input", () => {
  clearTimeout(state.searchTimeout);
  state.searchTimeout = setTimeout(loadJobs, 300); // debounce
});
$("filter-status").addEventListener("change", loadJobs);
$("filter-category").addEventListener("change", loadJobs);

// ---- Mobile nav -------------------------------------------
function openMobileNav() {
  const nav = $("mobile-nav");
  nav.classList.add("open");
  nav.setAttribute("aria-hidden", "false");
}
function closeMobileNav() {
  const nav = $("mobile-nav");
  nav.classList.remove("open");
  nav.setAttribute("aria-hidden", "true");
}

$("menu-toggle").addEventListener("click", openMobileNav);
$("mobile-nav-close").addEventListener("click", closeMobileNav);
$("mobile-nav").addEventListener("click", (e) => {
  if (e.target === $("mobile-nav")) closeMobileNav();
});
$("retry-connection").addEventListener("click", () => {
  if (state.view === "dashboard") loadDashboard();
  else if (state.view === "jobs") loadJobs();
  else loadCategories();
});

$("login-tab").addEventListener("click", () => setAuthMode("login"));
$("register-tab").addEventListener("click", () => setAuthMode("register"));
$("logout-btn").addEventListener("click", clearSession);
$("logout-mobile").addEventListener("click", () => {
  closeMobileNav();
  clearSession();
});
$("auth-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = $("auth-error");
  errEl.style.display = "none";

  const body = {
    email: $("auth-email").value.trim(),
    password: $("auth-password").value,
  };
  if (state.authMode === "register") body.name = $("auth-name").value.trim();

  try {
    $("auth-submit").disabled = true;
    const session = state.authMode === "register"
      ? await api.register(body)
      : await api.login(body);
    await startAuthenticatedApp(session);
    toast(state.authMode === "register" ? "Account created" : "Welcome back");
  } catch (err) {
    errEl.textContent = err.errors?.[0] || "Authentication failed.";
    errEl.style.display = "block";
  } finally {
    $("auth-submit").disabled = false;
  }
});

// ---- Sidebar navigation -----------------------------------
document.querySelectorAll(".nav-btn[data-view]").forEach((btn) => {
  btn.addEventListener("click", () => navigate(btn.dataset.view));
});

// ---- Add job button --------------------------------------- 
$("add-job-btn").addEventListener("click", () => openModal(null));

// ---- Modal close ------------------------------------------ 
$("modal-close").addEventListener("click", closeModal);
$("form-cancel").addEventListener("click", closeModal);
$("modal-overlay").addEventListener("click", (e) => {
  if (e.target === $("modal-overlay")) closeModal();
});


// ---- Keyboard close --------------------------------------- 
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

// ---- HTML escape ------------------------------------------ 
function esc(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ---- Init ------------------------------------------------- 
(async function init() {
  setAuthMode("login");
  if (!state.token) {
    clearSession();
    return;
  }

  try {
    const { user } = await api.me();
    await startAuthenticatedApp({ token: state.token, user });
  } catch {
    clearSession();
  }
})();
