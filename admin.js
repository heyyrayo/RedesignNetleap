/* NetLeap Admin Portal — Connected to Spring Boot + PostgreSQL 19 API */
document.addEventListener("DOMContentLoaded", () => {
  const TOKEN_KEY = "netleap-admin-jwt";
  // Live Render API by default; uses localhost:8080 when running locally
  const API_BASE =
    window.NETLEAP_API_BASE ||
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
      ? "http://localhost:8080"
      : "https://netleap-api.onrender.com");

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));

  const safeImg = (url) => {
    const raw = String(url ?? "").trim();
    return /^(https?:\/\/|images\/|logo2\.jpg)/i.test(raw) ? raw : "logo2.jpg";
  };

  const fmtDate = (iso) => {
    if (!iso) return "—";
    try { return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }); }
    catch { return String(iso).slice(0, 10); }
  };

  let state = {
    stats: {},
    branches: [], courses: [], domains: [], inquiries: [], internships: [],
    reviews: [], events: [], gallery: [], team: [], companies: [], placements: [], users: []
  };
  let currentUser = null;
  let filters = { courseTrack: "all", review: "all", event: "all", gallery: "all" };

  const getToken = () => localStorage.getItem(TOKEN_KEY) || "";
  const setToken = (tok) => (tok ? localStorage.setItem(TOKEN_KEY, tok) : localStorage.removeItem(TOKEN_KEY));

  let toastTimer;
  function toast(msg) {
    const el = $("#apToast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3500);
  }

  async function api(path, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}${path}`, { cache: "no-store", ...options, headers });
    const text = await res.text();
    let json = null;
    if (text) { try { json = JSON.parse(text); } catch { json = null; } }

    if (res.status === 401 && path !== "/api/auth/login") {
      signOut("Session expired. Please sign in again.");
      throw new Error("Session expired");
    }
    if (!res.ok) {
      const err = new Error((json && json.error) || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return json;
  }

  // Name lookup helpers from FK IDs
  const branchName = (id) => state.branches.find((b) => b.id === id)?.name || "Any / Online";
  const courseTitle = (id) => state.courses.find((c) => c.id === id)?.title || "General";
  const domainTitle = (id) => state.domains.find((d) => d.id === id)?.title || "General";

  // Theme toggle
  const themeBtn = $("#themeToggle");
  const themeIcon = $("#themeIcon");
  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (themeIcon) themeIcon.className = theme === "dark" ? "fas fa-sun" : "fas fa-moon";
    localStorage.setItem("netleap-theme-v2", theme);
  }
  setTheme(localStorage.getItem("netleap-theme-v2") === "dark" ? "dark" : "light");
  themeBtn?.addEventListener("click", () => {
    setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  // Views & sidebar
  const VIEW_META = {
    overview: ["Overview", "Live stats from your PostgreSQL netleap database"],
    inquiries: ["Course Inquiries", "Leads from contact.html (course_inquiries)"],
    internships: ["Internship Applications", "Applications from career.html (internship_applications)"],
    courses: ["Courses", "NCIIP+ and NCIIA+ tracks (courses)"],
    domains: ["Internship Domains", "Open internship domains (internship_domains)"],
    reviews: ["Student Reviews", "Approve or hide testimonials before publishing (reviews)"],
    events: ["Events", "Bootcamps, workshops, and seminars (events)"],
    gallery: ["Gallery", "Campus visits, drives, MOUs, and memories (gallery_items)"],
    team: ["Faculty Team", "Instructors and staff shown on about.html (team_members)"],
    branches: ["Branches", "NetLeap centers across Maharashtra (branches)"],
    placements: ["Placements & Companies", "Hiring partners and placed students wall"],
    users: ["Admin Users", "Staff accounts & roles (admin_users)"]
  };

  function switchView(name) {
    if (!VIEW_META[name]) return;
    $("#pageTitle").textContent = VIEW_META[name][0];
    $("#pageSubtitle").textContent = VIEW_META[name][1];
    $$(".ap-nav-item").forEach((btn) => btn.classList.toggle("active", btn.dataset.view === name));
    $$(".ap-view").forEach((sec) => { sec.hidden = sec.dataset.section !== name; });
    closeSidebar();
    window.scrollTo({ top: 0 });
  }

  $$(".ap-nav-item").forEach((btn) => btn.addEventListener("click", () => switchView(btn.dataset.view)));
  $$("[data-jump]").forEach((btn) => btn.addEventListener("click", () => switchView(btn.dataset.jump)));

  const sidebar = $("#sidebar");
  const backdrop = $("#sidebarBackdrop");
  const closeSidebar = () => { sidebar.classList.remove("open"); backdrop.classList.remove("open"); };
  $("#openSidebarBtn")?.addEventListener("click", () => { sidebar.classList.add("open"); backdrop.classList.add("open"); });
  $("#closeSidebarBtn")?.addEventListener("click", closeSidebar);
  backdrop?.addEventListener("click", closeSidebar);

  // Auth views
  const loginScreen = $("#loginScreen");
  const appShell = $("#appShell");
  const loginError = $("#loginError");

  function showLogin(msg = "") {
    appShell.hidden = true;
    loginScreen.hidden = false;
    if (msg) { loginError.textContent = msg; loginError.hidden = false; }
    else { loginError.hidden = true; }
  }

  function showApp(user) {
    currentUser = user;
    loginScreen.hidden = true;
    appShell.hidden = false;
    $("#currentUserChip").textContent = `${user.email} (${user.role})`;
    $("#addUserBtn").hidden = user.role !== "admin";
  }

  function signOut(msg = "") {
    setToken("");
    currentUser = null;
    showLogin(msg);
  }

  $("#logoutBtn")?.addEventListener("click", () => signOut(""));
  $("#refreshBtn")?.addEventListener("click", () => loadAll(true));

  $("#loginForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#loginBtn");
    btn.disabled = true;
    loginError.hidden = true;
    try {
      const res = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: $("#loginEmail").value.trim(),
          password: $("#loginPassword").value
        })
      });
      setToken(res.token);
      showApp({ email: res.email, role: res.role });
      await loadAll(false);
    } catch (err) {
      showLogin(err.status ? err.message : `Cannot reach backend at ${API_BASE || "this origin"}. Make sure netleap-api is running.`);
    } finally {
      btn.disabled = false;
    }
  });

  // Modal helpers
  const modal = $("#apModal");
  const modalTitle = $("#modalTitle");
  const modalBody = $("#modalBody");
  function openModal(title, html) { modalTitle.textContent = title; modalBody.innerHTML = html; modal.hidden = false; }
  function closeModal() { modal.hidden = true; modalBody.innerHTML = ""; }
  $$("[data-close-modal]").forEach((el) => el.addEventListener("click", closeModal));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) closeModal(); });

  function openAddModal(title, fieldsHtml, onSubmit) {
    openModal(title, `
      <form class="ap-form" id="modalForm">
        ${fieldsHtml}
        <div class="ap-modal-actions">
          <button type="button" class="ap-btn ap-btn-outline ap-btn-sm" data-cancel-modal>Cancel</button>
          <button type="submit" class="ap-btn ap-btn-primary ap-btn-sm"><i class="fas fa-save"></i> Save</button>
        </div>
      </form>`);
    $("[data-cancel-modal]", modalBody).addEventListener("click", closeModal);
    $("#modalForm", modalBody).addEventListener("submit", async (e) => {
      e.preventDefault();
      const submit = $("button[type='submit']", e.target);
      submit.disabled = true;
      try {
        await onSubmit(new FormData(e.target));
        closeModal();
        await loadAll(false);
      } catch (err) {
        toast(err.message);
      } finally {
        submit.disabled = false;
      }
    });
  }

  function statusBadge(status) {
    const map = {
      new: ["warn", "New"], contacted: ["info", "Contacted"], enrolled: ["ok", "Enrolled"], closed: ["muted", "Closed"],
      shortlisted: ["info", "Shortlisted"], joined: ["ok", "Joined"], rejected: ["danger", "Rejected"],
      live: ["ok", "Live"], upcoming: ["warn", "Upcoming"], past: ["muted", "Past"]
    };
    const [cls, label] = map[status] || ["muted", status];
    return `<span class="ap-badge ${cls}">${esc(label)}</span>`;
  }

  // Renderers
  function renderOverview() {
    const s = state.stats;
    $("#badgeInquiries").textContent = s.newInquiries ? String(s.newInquiries) : "";
    $("#badgeInternships").textContent = s.newInternships ? String(s.newInternships) : "";
    $("#badgeReviews").textContent = s.pendingReviews ? String(s.pendingReviews) : "";

    $("#kpiGrid").innerHTML = `
      <button type="button" class="ap-kpi" data-kpi-jump="inquiries">
        <div class="ap-kpi-top"><span>Course Inquiries</span><span class="ap-kpi-icon red"><i class="fas fa-inbox"></i></span></div>
        <div class="ap-kpi-val">${s.totalInquiries ?? 0}</div>
        <div class="ap-kpi-sub"><strong>${s.newInquiries ?? 0} new</strong> waiting</div>
      </button>
      <button type="button" class="ap-kpi" data-kpi-jump="internships">
        <div class="ap-kpi-top"><span>Internships</span><span class="ap-kpi-icon blue"><i class="fas fa-briefcase"></i></span></div>
        <div class="ap-kpi-val">${s.totalInternships ?? 0}</div>
        <div class="ap-kpi-sub"><strong>${s.newInternships ?? 0} new</strong> applicants</div>
      </button>
      <button type="button" class="ap-kpi" data-kpi-jump="reviews">
        <div class="ap-kpi-top"><span>Pending Reviews</span><span class="ap-kpi-icon gold"><i class="fas fa-star"></i></span></div>
        <div class="ap-kpi-val">${s.pendingReviews ?? 0}</div>
        <div class="ap-kpi-sub">${s.approvedReviews ?? 0} approved live</div>
      </button>
      <button type="button" class="ap-kpi" data-kpi-jump="courses">
        <div class="ap-kpi-top"><span>Active Courses</span><span class="ap-kpi-icon green"><i class="fas fa-book-open"></i></span></div>
        <div class="ap-kpi-val">${s.activeCourses ?? 0}</div>
        <div class="ap-kpi-sub">${s.events ?? 0} event &bull; ${s.branches ?? 0} branches</div>
      </button>`;
    $$("[data-kpi-jump]").forEach((b) => b.addEventListener("click", () => switchView(b.dataset.kpiJump)));
    $("#quickPendingReviews").textContent = s.pendingReviews ? `${s.pendingReviews} waiting for approval` : "All reviews moderated";

    const recent = state.inquiries.slice(0, 5);
    $("#overviewInquiriesBody").innerHTML = recent.length ? recent.map((i) => `
      <tr>
        <td><span class="ap-cell-main">${esc(i.name)}</span><span class="ap-cell-sub">${esc(i.mobile)}</span></td>
        <td>${esc(courseTitle(i.courseId))}</td>
        <td>${esc(branchName(i.branchId).replace(" Headquarters", " HQ").replace(" Branch", ""))}</td>
        <td>${statusBadge(i.status)}</td>
      </tr>`).join("") : `<tr><td colspan="4" class="ap-empty-row">No inquiries yet.</td></tr>`;

    $("#phaseSummary").innerHTML = `
      <div class="ap-phase-box">
        <h3>Phase 1 &mdash; Core &amp; Leads</h3>
        <ul>
          <li><span>branches</span><strong>${s.branches ?? 0}</strong></li>
          <li><span>courses</span><strong>${s.courses ?? 0}</strong></li>
          <li><span>course_inquiries</span><strong>${s.totalInquiries ?? 0}</strong></li>
          <li><span>internship_applications</span><strong>${s.totalInternships ?? 0}</strong></li>
        </ul>
      </div>
      <div class="ap-phase-box">
        <h3>Phase 2 &mdash; Website Content</h3>
        <ul>
          <li><span>internship_domains</span><strong>${s.domains ?? 0}</strong></li>
          <li><span>reviews</span><strong>${(s.approvedReviews ?? 0) + (s.pendingReviews ?? 0)}</strong></li>
          <li><span>events</span><strong>${s.events ?? 0}</strong></li>
          <li><span>gallery_items</span><strong>${s.gallery ?? 0}</strong></li>
          <li><span>team_members</span><strong>${s.team ?? 0}</strong></li>
        </ul>
      </div>
      <div class="ap-phase-box">
        <h3>Phase 3 &mdash; Placements &amp; Auth</h3>
        <ul>
          <li><span>hiring_companies</span><strong>${s.companies ?? 0}</strong></li>
          <li><span>placements</span><strong>${s.placements ?? 0}</strong></li>
          <li><span>admin_users</span><strong>${currentUser?.role === "admin" ? state.users.length : "Admin only"}</strong></li>
        </ul>
      </div>`;
  }

  function renderBranchFilter() {
    const sel = $("#inquiryBranchFilter");
    const prev = sel.value;
    sel.innerHTML = `<option value="all">All Branches</option>` +
      state.branches.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join("");
    sel.value = Array.from(sel.options).some((o) => o.value === prev) ? prev : "all";
  }

  function renderInquiries() {
    const q = ($("#inquirySearch").value || "").trim().toLowerCase();
    const st = $("#inquiryStatusFilter").value;
    const br = $("#inquiryBranchFilter").value;
    const rows = state.inquiries.filter((i) =>
      (st === "all" || i.status === st) &&
      (br === "all" || String(i.branchId || "") === br) &&
      (!q || `${i.name} ${i.email} ${i.mobile} ${i.city} ${courseTitle(i.courseId)}`.toLowerCase().includes(q))
    );
    const body = $("#inquiriesBody");
    body.innerHTML = rows.length ? rows.map((i) => {
      const digits = String(i.mobile).replace(/\D/g, "");
      const wa = digits.length === 10 ? `91${digits}` : digits;
      return `
        <tr>
          <td>#${i.id}</td>
          <td><span class="ap-cell-main">${esc(i.name)}</span><span class="ap-cell-sub">${esc(i.email)}</span><span class="ap-cell-sub">${esc(i.mobile)}</span></td>
          <td><span class="ap-cell-main">${esc(courseTitle(i.courseId))}</span><span class="ap-cell-sub">${esc(i.city)}</span></td>
          <td>${esc(branchName(i.branchId).replace(" Headquarters", " HQ").replace(" Branch", ""))}</td>
          <td>
            <select class="ap-status-select" data-inq-status="${i.id}">
              ${["new", "contacted", "enrolled", "closed"].map((s) => `<option value="${s}" ${i.status === s ? "selected" : ""}>${s[0].toUpperCase() + s.slice(1)}</option>`).join("")}
            </select>
          </td>
          <td>${esc(fmtDate(i.createdAt))}</td>
          <td>
            <div class="ap-row-actions">
              <button type="button" class="ap-mini-btn" data-inq-view="${i.id}" title="View"><i class="fas fa-eye"></i></button>
              <a class="ap-mini-btn ok" href="https://wa.me/${wa}" target="_blank" rel="noopener noreferrer" title="WhatsApp"><i class="fab fa-whatsapp"></i></a>
              <button type="button" class="ap-mini-btn danger" data-inq-del="${i.id}" title="Delete"><i class="fas fa-trash-alt"></i></button>
            </div>
          </td>
        </tr>`;
    }).join("") : `<tr><td colspan="7" class="ap-empty-row">No matching inquiries.</td></tr>`;

    $$("[data-inq-status]", body).forEach((el) => el.addEventListener("change", async () => {
      try {
        await api(`/api/admin/inquiries/${el.dataset.inqStatus}/status`, { method: "PATCH", body: JSON.stringify({ status: el.value }) });
        toast("Inquiry status updated."); loadAll(false);
      } catch (err) { toast(err.message); }
    }));
    $$("[data-inq-view]", body).forEach((el) => el.addEventListener("click", () => {
      const i = state.inquiries.find((x) => x.id === Number(el.dataset.inqView));
      if (!i) return;
      openModal(`Inquiry #${i.id}`, `
        <div class="ap-detail-list">
          <div class="ap-detail-item"><span>Student</span><strong>${esc(i.name)}</strong></div>
          <div class="ap-detail-item"><span>Contact</span><strong>${esc(i.mobile)} &bull; ${esc(i.email)}</strong></div>
          <div class="ap-detail-item"><span>Course</span><strong>${esc(courseTitle(i.courseId))}</strong></div>
          <div class="ap-detail-item"><span>Branch / City</span><strong>${esc(branchName(i.branchId))} &bull; ${esc(i.city)}</strong></div>
          <div class="ap-detail-item"><span>Message</span><strong>${esc(i.message || "—")}</strong></div>
        </div>`);
    }));
    $$("[data-inq-del]", body).forEach((el) => el.addEventListener("click", async () => {
      if (!confirm("Delete this inquiry permanently?")) return;
      try { await api(`/api/admin/inquiries/${el.dataset.inqDel}`, { method: "DELETE" }); toast("Inquiry deleted."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
  }

  function renderInternships() {
    const q = ($("#internshipSearch").value || "").trim().toLowerCase();
    const st = $("#internshipStatusFilter").value;
    const dur = $("#internshipDurationFilter").value;
    const rows = state.internships.filter((i) =>
      (st === "all" || i.status === st) &&
      (dur === "all" || i.duration === dur) &&
      (!q || `${i.name} ${i.email} ${i.phone} ${domainTitle(i.domainId)} ${i.education || ""}`.toLowerCase().includes(q))
    );
    const body = $("#internshipsBody");
    body.innerHTML = rows.length ? rows.map((i) => `
      <tr>
        <td>#${i.id}</td>
        <td><span class="ap-cell-main">${esc(i.name)}</span><span class="ap-cell-sub">${esc(i.email)} &bull; ${esc(i.phone)}</span><span class="ap-cell-sub">${esc(i.education || "")}</span></td>
        <td><strong>${esc(domainTitle(i.domainId))}</strong></td>
        <td><span class="ap-badge info">${esc(i.duration)}</span></td>
        <td>${esc(branchName(i.branchId).replace(" Headquarters", " HQ").replace(" Branch", ""))}</td>
        <td>
          <select class="ap-status-select" data-int-status="${i.id}">
            ${["new", "shortlisted", "joined", "rejected"].map((s) => `<option value="${s}" ${i.status === s ? "selected" : ""}>${s[0].toUpperCase() + s.slice(1)}</option>`).join("")}
          </select>
        </td>
        <td>
          <div class="ap-row-actions">
            <a class="ap-mini-btn" href="mailto:${esc(i.email)}" title="Email"><i class="fas fa-envelope"></i></a>
            <button type="button" class="ap-mini-btn danger" data-int-del="${i.id}" title="Delete"><i class="fas fa-trash-alt"></i></button>
          </div>
        </td>
      </tr>`).join("") : `<tr><td colspan="7" class="ap-empty-row">No matching applications.</td></tr>`;

    $$("[data-int-status]", body).forEach((el) => el.addEventListener("change", async () => {
      try {
        await api(`/api/admin/internships/${el.dataset.intStatus}/status`, { method: "PATCH", body: JSON.stringify({ status: el.value }) });
        toast("Application status updated."); loadAll(false);
      } catch (err) { toast(err.message); }
    }));
    $$("[data-int-del]", body).forEach((el) => el.addEventListener("click", async () => {
      if (!confirm("Delete this application permanently?")) return;
      try { await api(`/api/admin/internships/${el.dataset.intDel}`, { method: "DELETE" }); toast("Application deleted."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
  }

  function renderCourses() {
    const q = ($("#courseSearch").value || "").trim().toLowerCase();
    const rows = state.courses.filter((c) =>
      (filters.courseTrack === "all" || c.track === filters.courseTrack) &&
      (!q || `${c.title} ${c.code} ${c.description}`.toLowerCase().includes(q))
    );
    const body = $("#coursesBody");
    body.innerHTML = rows.length ? rows.map((c) => `
      <tr>
        <td><div class="ap-course-cell"><img class="ap-course-thumb" src="${esc(safeImg(c.imageUrl))}" alt="${esc(c.title)}" loading="lazy" /><div><span class="ap-cell-main">${esc(c.title)}</span><span class="ap-cell-sub">${esc(c.description)}</span></div></div></td>
        <td><code>${esc(c.code)}</code></td>
        <td><span class="ap-badge ${c.track === "nciia" ? "info" : "danger"}">${c.track === "nciia" ? "NCIIA+" : "NCIIP+"}</span></td>
        <td><span class="ap-badge ${c.active ? "ok" : "muted"}">${c.active ? "Active" : "Hidden"}</span></td>
        <td>
          <div class="ap-row-actions">
            <button type="button" class="ap-mini-btn" data-course-toggle="${c.id}">${c.active ? "Hide" : "Show"}</button>
            <button type="button" class="ap-mini-btn danger" data-course-del="${c.id}"><i class="fas fa-trash-alt"></i></button>
          </div>
        </td>
      </tr>`).join("") : `<tr><td colspan="5" class="ap-empty-row">No matching courses.</td></tr>`;

    $$("[data-course-toggle]", body).forEach((el) => el.addEventListener("click", async () => {
      try { await api(`/api/admin/courses/${el.dataset.courseToggle}/toggle`, { method: "PATCH" }); toast("Course updated."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
    $$("[data-course-del]", body).forEach((el) => el.addEventListener("click", async () => {
      if (!confirm("Delete this course?")) return;
      try { await api(`/api/admin/courses/${el.dataset.courseDel}`, { method: "DELETE" }); toast("Course deleted."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
  }

  function renderDomains() {
    const body = $("#domainsBody");
    body.innerHTML = state.domains.map((d) => `
      <tr>
        <td><span class="ap-cell-main">${esc(d.title)}</span><span class="ap-cell-sub">${esc(d.description)}</span></td>
        <td>${esc(d.durations)}</td>
        <td><span class="ap-badge ${d.open ? "ok" : "muted"}">${d.open ? "Open" : "Closed"}</span></td>
        <td>
          <div class="ap-row-actions">
            <button type="button" class="ap-mini-btn" data-dom-toggle="${d.id}">${d.open ? "Close" : "Open"}</button>
            <button type="button" class="ap-mini-btn danger" data-dom-del="${d.id}"><i class="fas fa-trash-alt"></i></button>
          </div>
        </td>
      </tr>`).join("");

    $$("[data-dom-toggle]", body).forEach((el) => el.addEventListener("click", async () => {
      try { await api(`/api/admin/domains/${el.dataset.domToggle}/toggle`, { method: "PATCH" }); toast("Domain updated."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
    $$("[data-dom-del]", body).forEach((el) => el.addEventListener("click", async () => {
      if (!confirm("Delete this domain?")) return;
      try { await api(`/api/admin/domains/${el.dataset.domDel}`, { method: "DELETE" }); toast("Domain deleted."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
  }

  function renderReviews() {
    const rows = state.reviews.filter((r) =>
      filters.review === "all" || (filters.review === "pending" && !r.approved) || (filters.review === "approved" && r.approved)
    );
    const list = $("#reviewsList");
    list.innerHTML = rows.length ? rows.map((r) => `
      <article class="ap-review-item">
        <div class="ap-review-top">
          <div><strong>${esc(r.studentName)}</strong><span class="ap-cell-sub">${esc(r.tag)}</span></div>
          <span class="ap-stars">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span>
        </div>
        <p>${esc(r.comment)}</p>
        <div class="ap-review-foot">
          <span class="ap-badge ${r.approved ? "ok" : "warn"}">${r.approved ? "Approved" : "Pending"}</span>
          <div class="ap-row-actions">
            <button type="button" class="ap-mini-btn ok" data-rev-toggle="${r.id}" data-next="${!r.approved}">${r.approved ? "Hide" : "Approve"}</button>
            <button type="button" class="ap-mini-btn danger" data-rev-del="${r.id}"><i class="fas fa-trash-alt"></i></button>
          </div>
        </div>
      </article>`).join("") : `<div class="ap-empty-row">No reviews in this filter.</div>`;

    $$("[data-rev-toggle]", list).forEach((el) => el.addEventListener("click", async () => {
      try {
        await api(`/api/admin/reviews/${el.dataset.revToggle}/approve?approved=${el.dataset.next}`, { method: "PATCH" });
        toast(el.dataset.next === "true" ? "Review approved." : "Review hidden."); loadAll(false);
      } catch (err) { toast(err.message); }
    }));
    $$("[data-rev-del]", list).forEach((el) => el.addEventListener("click", async () => {
      if (!confirm("Delete this review?")) return;
      try { await api(`/api/admin/reviews/${el.dataset.revDel}`, { method: "DELETE" }); toast("Review deleted."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
  }

  function renderEvents() {
    const rows = state.events.filter((e) => filters.event === "all" || e.category === filters.event);
    const grid = $("#eventsGrid");
    grid.innerHTML = rows.length ? rows.map((e) => `
      <article class="ap-event-card">
        <img src="${esc(safeImg(e.posterUrl))}" alt="${esc(e.title)}" loading="lazy" />
        <div class="ap-event-body">
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
            <span class="ap-badge info">${esc(e.category)}</span>${statusBadge(e.status)}
          </div>
          <h3>${esc(e.title)}</h3>
          <div class="ap-event-meta">
            <span><i class="fas fa-calendar-alt"></i> ${esc(e.eventDateLabel)} &bull; ${esc(e.timeRange)}</span>
            <span><i class="fas fa-map-marker-alt"></i> ${esc(e.locationLabel)}</span>
            <span><i class="fas fa-user-tie"></i> ${esc(e.organizer)}</span>
          </div>
          <div class="ap-event-foot">
            <select class="ap-status-select" data-ev-status="${e.id}">
              ${["live", "upcoming", "past"].map((s) => `<option value="${s}" ${e.status === s ? "selected" : ""}>${s[0].toUpperCase() + s.slice(1)}</option>`).join("")}
            </select>
            <div class="ap-row-actions">
              <a class="ap-mini-btn" href="${esc(e.registrationUrl)}" target="_blank" rel="noopener noreferrer"><i class="fas fa-external-link-alt"></i></a>
              <button type="button" class="ap-mini-btn danger" data-ev-del="${e.id}"><i class="fas fa-trash-alt"></i></button>
            </div>
          </div>
        </div>
      </article>`).join("") : `<div class="ap-empty-row">No events found.</div>`;

    $$("[data-ev-status]", grid).forEach((el) => el.addEventListener("change", async () => {
      try { await api(`/api/admin/events/${el.dataset.evStatus}/status`, { method: "PATCH", body: JSON.stringify({ status: el.value }) }); toast("Event updated."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
    $$("[data-ev-del]", grid).forEach((el) => el.addEventListener("click", async () => {
      if (!confirm("Delete this event?")) return;
      try { await api(`/api/admin/events/${el.dataset.evDel}`, { method: "DELETE" }); toast("Event deleted."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
  }

  function renderGallery() {
    const rows = state.gallery.filter((g) => filters.gallery === "all" || g.category === filters.gallery);
    const grid = $("#galleryGrid");
    grid.innerHTML = rows.length ? rows.map((g) => `
      <article class="ap-media-card">
        <img src="${esc(safeImg(g.imageUrl))}" alt="${esc(g.caption)}" loading="lazy" />
        <div class="ap-media-body">
          <div><strong>${esc(g.caption)}</strong><span>${esc(g.category)}</span></div>
          <button type="button" class="ap-mini-btn danger" data-gal-del="${g.id}"><i class="fas fa-trash-alt"></i></button>
        </div>
      </article>`).join("") : `<div class="ap-empty-row">No photos in this category.</div>`;

    $$("[data-gal-del]", grid).forEach((el) => el.addEventListener("click", async () => {
      if (!confirm("Remove this gallery photo?")) return;
      try { await api(`/api/admin/gallery/${el.dataset.galDel}`, { method: "DELETE" }); toast("Photo removed."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
  }

  function renderTeam() {
    const grid = $("#teamGrid");
    grid.innerHTML = state.team.map((m) => `
      <article class="ap-team-card">
        <img src="${esc(safeImg(m.photoUrl))}" alt="${esc(m.name)}" loading="lazy" />
        <div class="ap-team-info">
          <strong>${esc(m.name)}</strong><span>${esc(m.role)}</span>
          <div class="ap-row-actions">
            <span class="ap-badge ${m.active ? "ok" : "muted"}">${m.active ? "Active" : "Hidden"}</span>
            <button type="button" class="ap-mini-btn" data-team-toggle="${m.id}">${m.active ? "Hide" : "Show"}</button>
            <button type="button" class="ap-mini-btn danger" data-team-del="${m.id}"><i class="fas fa-trash-alt"></i></button>
          </div>
        </div>
      </article>`).join("");

    $$("[data-team-toggle]", grid).forEach((el) => el.addEventListener("click", async () => {
      try { await api(`/api/admin/team/${el.dataset.teamToggle}/toggle`, { method: "PATCH" }); toast("Member updated."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
    $$("[data-team-del]", grid).forEach((el) => el.addEventListener("click", async () => {
      if (!confirm("Delete this team member?")) return;
      try { await api(`/api/admin/team/${el.dataset.teamDel}`, { method: "DELETE" }); toast("Member deleted."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
  }

  function renderBranches() {
    const grid = $("#branchesGrid");
    grid.innerHTML = state.branches.map((b) => `
      <article class="ap-branch-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="ap-badge ${b.hq ? "danger" : "info"}">${b.hq ? "Headquarters" : esc(b.city)}</span>
          <button type="button" class="ap-mini-btn danger" data-br-del="${b.id}"><i class="fas fa-trash-alt"></i></button>
        </div>
        <h3>${esc(b.name)}</h3><p>${esc(b.address)}</p>
        <div class="ap-branch-phone"><i class="fas fa-phone-alt"></i> ${esc(b.phone)}</div>
      </article>`).join("");

    $$("[data-br-del]", grid).forEach((el) => el.addEventListener("click", async () => {
      if (!confirm("Delete this branch?")) return;
      try { await api(`/api/admin/branches/${el.dataset.brDel}`, { method: "DELETE" }); toast("Branch deleted."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
  }

  function renderPlacements() {
    const cGrid = $("#companiesGrid");
    cGrid.innerHTML = state.companies.map((c) => `
      <div class="ap-logo-tile">
        <button type="button" class="ap-logo-del" data-co-del="${c.id}"><i class="fas fa-times"></i></button>
        <img src="${esc(safeImg(c.logoUrl))}" alt="${esc(c.name)}" loading="lazy" />
        <span>${esc(c.name)}</span>
      </div>`).join("");

    const pGrid = $("#placementsGrid");
    pGrid.innerHTML = state.placements.map((p) => `
      <article class="ap-media-card poster">
        <img src="${esc(safeImg(p.photoUrl))}" alt="${esc(p.studentName)}" loading="lazy" />
        <div class="ap-media-body">
          <div><strong>${esc(p.studentName)}</strong><span>${p.placedYear ? esc(p.placedYear) : "Placement poster"}</span></div>
          <button type="button" class="ap-mini-btn danger" data-pl-del="${p.id}"><i class="fas fa-trash-alt"></i></button>
        </div>
      </article>`).join("");

    $$("[data-co-del]", cGrid).forEach((el) => el.addEventListener("click", async () => {
      if (!confirm("Delete this company?")) return;
      try { await api(`/api/admin/companies/${el.dataset.coDel}`, { method: "DELETE" }); toast("Company deleted."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
    $$("[data-pl-del]", pGrid).forEach((el) => el.addEventListener("click", async () => {
      if (!confirm("Delete this placement poster?")) return;
      try { await api(`/api/admin/placements/${el.dataset.plDel}`, { method: "DELETE" }); toast("Placement deleted."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
  }

  function renderUsers() {
    const container = $("#usersContainer");
    if (currentUser?.role !== "admin") {
      container.innerHTML = `<div class="ap-empty-panel"><i class="fas fa-lock"></i><h3>Admin Access Only</h3><p>Your account has the <strong>staff</strong> role. Only <strong>admin</strong> users can manage staff accounts.</p></div>`;
      return;
    }
    container.innerHTML = `
      <div class="ap-table-wrap">
        <table class="ap-table">
          <thead><tr><th>Email</th><th>Role</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
          <tbody>
            ${state.users.map((u) => `
              <tr>
                <td><strong>${esc(u.email)}</strong></td>
                <td><span class="ap-badge ${u.role === "admin" ? "danger" : "info"}">${esc(u.role)}</span></td>
                <td><span class="ap-badge ${u.active ? "ok" : "muted"}">${u.active ? "Active" : "Disabled"}</span></td>
                <td>${esc(fmtDate(u.createdAt))}</td>
                <td>
                  <div class="ap-row-actions">
                    <button type="button" class="ap-mini-btn" data-user-toggle="${u.id}">${u.active ? "Disable" : "Enable"}</button>
                    <button type="button" class="ap-mini-btn danger" data-user-del="${u.id}"><i class="fas fa-trash-alt"></i></button>
                  </div>
                </td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>`;

    $$("[data-user-toggle]", container).forEach((el) => el.addEventListener("click", async () => {
      try { await api(`/api/admin/users/${el.dataset.userToggle}/toggle`, { method: "PATCH" }); toast("Account updated."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
    $$("[data-user-del]", container).forEach((el) => el.addEventListener("click", async () => {
      if (!confirm("Delete this staff account?")) return;
      try { await api(`/api/admin/users/${el.dataset.userDel}`, { method: "DELETE" }); toast("Account deleted."); loadAll(false); }
      catch (err) { toast(err.message); }
    }));
  }

  async function loadAll(notify) {
    try {
      const [stats, branches, courses, domains, inquiries, internships, reviews, events, gallery, team, companies, placements] = await Promise.all([
        api("/api/admin/stats"), api("/api/admin/branches"), api("/api/admin/courses"),
        api("/api/admin/domains"), api("/api/admin/inquiries"), api("/api/admin/internships"),
        api("/api/admin/reviews"), api("/api/admin/events"), api("/api/admin/gallery"),
        api("/api/admin/team"), api("/api/admin/companies"), api("/api/admin/placements")
      ]);
      const users = currentUser?.role === "admin" ? await api("/api/admin/users") : [];
      state = { stats, branches, courses, domains, inquiries, internships, reviews, events, gallery, team, companies, placements, users };

      renderBranchFilter();
      renderOverview();
      renderInquiries();
      renderInternships();
      renderCourses();
      renderDomains();
      renderReviews();
      renderEvents();
      renderGallery();
      renderTeam();
      renderBranches();
      renderPlacements();
      renderUsers();
      if (notify) toast("Data refreshed from PostgreSQL.");
    } catch (err) {
      if (err.message !== "Session expired") toast(err.message);
    }
  }

  // Add modals
  const ACTIONS = {
    "add-course": () => openAddModal("Add Course", `
      <div class="ap-form-row">
        <div class="ap-field"><label>Code</label><input name="code" required /></div>
        <div class="ap-field"><label>Track</label><select name="track"><option value="nciip">NCIIP+</option><option value="nciia">NCIIA+</option></select></div>
      </div>
      <div class="ap-field"><label>Title</label><input name="title" required /></div>
      <div class="ap-field"><label>Image Path or URL</label><input name="imageUrl" value="images/Placement/cloud.jpg" required /></div>
      <div class="ap-field"><label>Description</label><textarea name="description" rows="2" required></textarea></div>
    `, async (fd) => {
      await api("/api/admin/courses", { method: "POST", body: JSON.stringify(Object.fromEntries(fd)) });
      toast("Course added."); switchView("courses");
    }),

    "add-domain": () => openAddModal("Add Internship Domain", `
      <div class="ap-field"><label>Title</label><input name="title" required /></div>
      <div class="ap-field"><label>Durations</label><input name="durations" value="45 Days / 3 / 6 Months" required /></div>
      <div class="ap-field"><label>Description</label><textarea name="description" rows="2" required></textarea></div>
    `, async (fd) => {
      await api("/api/admin/domains", { method: "POST", body: JSON.stringify(Object.fromEntries(fd)) });
      toast("Domain added.");
    }),

    "add-event": () => openAddModal("Add Event", `
      <div class="ap-field"><label>Title</label><input name="title" required /></div>
      <div class="ap-form-row">
        <div class="ap-field"><label>Category</label><select name="category"><option value="bootcamp">Bootcamp</option><option value="workshop">Workshop</option><option value="seminar">Seminar</option></select></div>
        <div class="ap-field"><label>Status</label><select name="status"><option value="upcoming">Upcoming</option><option value="live">Live</option><option value="past">Past</option></select></div>
      </div>
      <div class="ap-form-row">
        <div class="ap-field"><label>Date</label><input name="eventDateLabel" required /></div>
        <div class="ap-field"><label>Time</label><input name="timeRange" required /></div>
      </div>
      <div class="ap-field"><label>Location</label><input name="locationLabel" required /></div>
      <div class="ap-field"><label>Organizer</label><input name="organizer" value="NetLeap" required /></div>
      <div class="ap-field"><label>Poster URL</label><input name="posterUrl" type="url" required /></div>
      <div class="ap-field"><label>Registration URL</label><input name="registrationUrl" type="url" required /></div>
      <div class="ap-field"><label>Description</label><textarea name="description" rows="2" required></textarea></div>
    `, async (fd) => {
      await api("/api/admin/events", { method: "POST", body: JSON.stringify(Object.fromEntries(fd)) });
      toast("Event added."); switchView("events");
    }),

    "add-gallery": () => openAddModal("Add Gallery Photo", `
      <div class="ap-field"><label>Category</label><select name="category"><option value="industry">Industry</option><option value="internship">Internship</option><option value="placement">Placement</option><option value="memories">Memories</option><option value="mou">MOU</option></select></div>
      <div class="ap-field"><label>Caption</label><input name="caption" required /></div>
      <div class="ap-field"><label>Image URL</label><input name="imageUrl" type="url" required /></div>
    `, async (fd) => {
      await api("/api/admin/gallery", { method: "POST", body: JSON.stringify(Object.fromEntries(fd)) });
      toast("Photo added.");
    }),

    "add-team": () => openAddModal("Add Faculty Member", `
      <div class="ap-field"><label>Full Name</label><input name="name" required /></div>
      <div class="ap-field"><label>Role</label><input name="role" required /></div>
      <div class="ap-field"><label>Photo URL</label><input name="photoUrl" type="url" required /></div>
    `, async (fd) => {
      await api("/api/admin/team", { method: "POST", body: JSON.stringify(Object.fromEntries(fd)) });
      toast("Member added.");
    }),

    "add-branch": () => openAddModal("Add Branch", `
      <div class="ap-form-row">
        <div class="ap-field"><label>Name</label><input name="name" required /></div>
        <div class="ap-field"><label>City</label><input name="city" required /></div>
      </div>
      <div class="ap-field"><label>Phone</label><input name="phone" required /></div>
      <div class="ap-field"><label>Address</label><textarea name="address" rows="2" required></textarea></div>
    `, async (fd) => {
      await api("/api/admin/branches", { method: "POST", body: JSON.stringify({ ...Object.fromEntries(fd), hq: false }) });
      toast("Branch added.");
    }),

    "add-company": () => openAddModal("Add Hiring Company", `
      <div class="ap-field"><label>Name</label><input name="name" required /></div>
      <div class="ap-field"><label>Logo Path or URL</label><input name="logoUrl" required /></div>
    `, async (fd) => {
      await api("/api/admin/companies", { method: "POST", body: JSON.stringify(Object.fromEntries(fd)) });
      toast("Company added.");
    }),

    "add-placement": () => openAddModal("Add Placement Poster", `
      <div class="ap-field"><label>Student Name</label><input name="studentName" required /></div>
      <div class="ap-field"><label>Poster Path or URL</label><input name="photoUrl" required /></div>
      <div class="ap-field"><label>Year (Optional)</label><input name="placedYear" type="number" min="2015" max="2100" /></div>
    `, async (fd) => {
      const obj = Object.fromEntries(fd);
      await api("/api/admin/placements", { method: "POST", body: JSON.stringify({
        studentName: obj.studentName, photoUrl: obj.photoUrl,
        placedYear: obj.placedYear ? Number(obj.placedYear) : null, featured: false
      }) });
      toast("Placement added.");
    }),

    "add-user": () => openAddModal("Add Staff / Admin Account", `
      <div class="ap-field"><label>Email</label><input name="email" type="email" required /></div>
      <div class="ap-field"><label>Password (min 8 characters)</label><input name="password" type="password" minlength="8" required /></div>
      <div class="ap-field"><label>Role</label><select name="role"><option value="staff">Staff</option><option value="admin">Admin</option></select></div>
    `, async (fd) => {
      await api("/api/admin/users", { method: "POST", body: JSON.stringify(Object.fromEntries(fd)) });
      toast("Account created.");
    })
  };

  $$("[data-action]").forEach((btn) => btn.addEventListener("click", () => {
    const fn = ACTIONS[btn.dataset.action];
    if (fn) fn();
  }));

  // Filters & tabs
  ["#inquirySearch", "#inquiryStatusFilter", "#inquiryBranchFilter"].forEach((s) => {
    const el = $(s); el?.addEventListener("input", renderInquiries); el?.addEventListener("change", renderInquiries);
  });
  ["#internshipSearch", "#internshipStatusFilter", "#internshipDurationFilter"].forEach((s) => {
    const el = $(s); el?.addEventListener("input", renderInternships); el?.addEventListener("change", renderInternships);
  });
  $("#courseSearch")?.addEventListener("input", renderCourses);

  $$("#courseTrackTabs .ap-pill").forEach((p) => p.addEventListener("click", () => {
    filters.courseTrack = p.dataset.track;
    $$("#courseTrackTabs .ap-pill").forEach((x) => x.classList.toggle("active", x === p));
    renderCourses();
  }));
  $$("#reviewFilterTabs .ap-pill").forEach((p) => p.addEventListener("click", () => {
    filters.review = p.dataset.reviewFilter;
    $$("#reviewFilterTabs .ap-pill").forEach((x) => x.classList.toggle("active", x === p));
    renderReviews();
  }));
  $$("#eventFilterTabs .ap-pill").forEach((p) => p.addEventListener("click", () => {
    filters.event = p.dataset.eventFilter;
    $$("#eventFilterTabs .ap-pill").forEach((x) => x.classList.toggle("active", x === p));
    renderEvents();
  }));
  $$("#galleryFilterTabs .ap-pill").forEach((p) => p.addEventListener("click", () => {
    filters.gallery = p.dataset.galleryFilter;
    $$("#galleryFilterTabs .ap-pill").forEach((x) => x.classList.toggle("active", x === p));
    renderGallery();
  }));

  // Boot: restore session if JWT is saved
  if (getToken()) {
    api("/api/auth/me")
      .then((me) => { showApp(me); return loadAll(false); })
      .catch(() => showLogin(""));
  } else {
    showLogin("");
  }
});
