document.addEventListener("DOMContentLoaded", () => {
  // Config: live Render API by default; uses localhost:8080 when running locally
  const API_BASE =
    window.NETLEAP_API_BASE ||
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
      ? "http://localhost:8080"
      : "https://netleap-api.onrender.com");
  const WHATSAPP_NUMBER = "918329349481";
  const CONTACT_EMAIL = "nitsmrkt@gmail.com";

  // Small helpers
  const $ = (sel, parent = document) => parent.querySelector(sel);
  const $$ = (sel, parent = document) => Array.from(parent.querySelectorAll(sel));

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));

  const safeImg = (url, fallback = "logo2.jpg") => {
    const raw = String(url ?? "").trim();
    return /^(https?:\/\/|images\/|\/images\/|logo2\.jpg)/i.test(raw) ? raw : fallback;
  };

  const initials = (name) => String(name || "NL").trim().split(/\s+/).slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "").join("") || "NL";

  const renderStars = (rating) => {
    const n = Math.max(1, Math.min(5, Number(rating) || 5));
    return Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? "fas" : "far"} fa-star"></i>`).join("");
  };

  async function api(path, options = {}) {
    if (!API_BASE) throw new Error("API base not configured");
    const res = await fetch(`${API_BASE}${path}`, {
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options
    });
    const text = await res.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch { data = null; }
    }
    if (!res.ok) {
      const err = new Error((data && data.error) || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function openModal(el) {
    if (!el) return;
    el.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal(el) {
    if (!el) return;
    el.hidden = true;
    document.body.style.overflow = "";
  }

  function waUrl(message) {
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }

  function sendEmail(subject, body) {
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function showToast(el, message, type = "success", extraLinkHtml = "") {
    if (!el) return;
    el.className = `form-toast ${type === "error" ? "is-error" : "is-success"}`;
    el.innerHTML = esc(message) + extraLinkHtml;
    el.hidden = false;
  }

  // Light / Dark theme toggle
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

  // Normalize URLs so active highlights work on both localhost (*.html) and Netlify clean URLs (/*)
  function pageKey(rawPath) {
    const clean = String(rawPath || "").split(/[?#]/)[0].replace(/\/+$/, "");
    const last = clean.split("/").pop().replace(/\.html$/i, "").toLowerCase();
    return last || "index";
  }

  // Active navbar link and More dropdown
  const currentKey = pageKey(window.location.pathname);
  const moreDropdown = $("#navMore");
  const moreBtn = $(".nav-dropdown-btn", moreDropdown || document);

  $$(".nav-links > a.nav-link").forEach((link) => {
    if (pageKey(link.getAttribute("href")) === currentKey) link.classList.add("active");
  });

  $$(".nav-dropdown-menu .dropdown-item").forEach((item) => {
    const itemKey = pageKey(item.getAttribute("href"));
    if (itemKey === currentKey || (currentKey === "internship" && itemKey === "career")) {
      item.classList.add("active");
      moreBtn?.classList.add("active");
    }
  });

  moreBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = moreDropdown.classList.toggle("open");
    moreBtn.setAttribute("aria-expanded", String(isOpen));
  });

  document.addEventListener("click", (e) => {
    if (moreDropdown && !moreDropdown.contains(e.target)) {
      moreDropdown.classList.remove("open");
      moreBtn?.setAttribute("aria-expanded", "false");
    }
  });

  // Mobile menu and back-to-top button
  const header = $("#siteHeader");
  const menuToggle = $("#menuToggle");
  const navLinks = $("#navLinks");
  const scrollTopBtn = $("#scrollTopBtn");

  menuToggle?.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuToggle.classList.toggle("open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  $$("a", navLinks || document).forEach((link) => {
    link.addEventListener("click", () => {
      navLinks?.classList.remove("open");
      menuToggle?.classList.remove("open");
      menuToggle?.setAttribute("aria-expanded", "false");
    });
  });

  function onScroll() {
    const y = window.scrollY;
    header?.classList.toggle("scrolled", y > 24);
    scrollTopBtn?.classList.toggle("visible", y > 350);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  scrollTopBtn?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  // Scroll fade-in (always falls back to visible)
  const revealEls = $$(".reveal");
  if (revealEls.length) {
    document.documentElement.classList.add("js-ready");
    function revealVisible() {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      revealEls.forEach((el) => {
        if (el.classList.contains("in-view")) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh + 40 && r.bottom > -40) el.classList.add("in-view");
      });
    }
    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) { entry.target.classList.add("in-view"); obs.unobserve(entry.target); }
        });
      }, { threshold: 0, rootMargin: "0px 0px 40px 0px" });
      revealEls.forEach((el) => obs.observe(el));
    }
    revealVisible();
    window.addEventListener("scroll", revealVisible, { passive: true });
    setTimeout(() => revealEls.forEach((el) => el.classList.add("in-view")), 600);
  }

  // Animated counters
  const counters = $$(".counter");
  function countUp(el) {
    const target = Number(el.dataset.target || 0);
    const start = performance.now();
    function tick(now) {
      const t = Math.min((now - start) / 1100, 1);
      el.textContent = t < 1 ? `${Math.floor((1 - Math.pow(1 - t, 3)) * target)}+` : `${target}+`;
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if (counters.length && "IntersectionObserver" in window) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { countUp(entry.target); obs.unobserve(entry.target); }
      });
    }, { threshold: 0.4 });
    counters.forEach((c) => obs.observe(c));
  }

  // Reusable binders for static or dynamically loaded cards
  function bindInquireButtons(root = document) {
    $$(".inquire-btn", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.dataset.select;
        if (val) window.location.href = `contact.html?course=${encodeURIComponent(val)}`;
      });
    });
  }
  bindInquireButtons();

  // Lightbox viewer
  const lightbox = $("#lightboxModal");
  const lightboxImg = $("#lightboxImg");
  const lightboxLabel = $("#lightboxLabel");
  const lightboxCount = $("#lightboxCount");
  let lightboxList = [];
  let lightboxIndex = 0;

  function renderLightbox() {
    const item = lightboxList[lightboxIndex];
    const img = item?.querySelector("img");
    if (!img || !lightboxImg) return;
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt || "NetLeap Photo";
    if (lightboxLabel) lightboxLabel.textContent = item.dataset.caption || img.alt || "NetLeap";
    if (lightboxCount) lightboxCount.textContent = `${lightboxIndex + 1} / ${lightboxList.length}`;
  }

  function stepLightbox(dir) {
    if (!lightboxList.length) return;
    lightboxIndex = (lightboxIndex + dir + lightboxList.length) % lightboxList.length;
    renderLightbox();
  }

  function bindLightboxCards(root = document) {
    $$(".gallery-card, .gallery-item-card", root).forEach((card) => {
      card.addEventListener("click", () => {
        if (!lightbox) return;
        lightboxList = $$(".gallery-card:not(.hidden), .gallery-item-card:not(.hidden)");
        lightboxIndex = Math.max(0, lightboxList.indexOf(card));
        renderLightbox();
        openModal(lightbox);
      });
    });
  }
  bindLightboxCards();

  $("#lightboxPrev")?.addEventListener("click", (e) => { e.stopPropagation(); stepLightbox(-1); });
  $("#lightboxNext")?.addEventListener("click", (e) => { e.stopPropagation(); stepLightbox(1); });
  $$("[data-close-lightbox]").forEach((el) => el.addEventListener("click", () => closeModal(lightbox)));

  // Hydrate ALL branch sections: dropdowns, showcase grids (index/contact), and footer (all pages)
  const telHref = (phone) => {
    const clean = String(phone || "").replace(/[^\d+]/g, "");
    return `tel:${clean}`;
  };

  function hydrateAllBranches() {
    const branchDropdown = $("#branch");
    const applyBranchDropdown = $("#applyBranch");
    const showcaseGrids = $$(".branches-showcase-grid");
    const footerBranchCols = $$(".site-footer .footer-col").filter(
      (col) => col.querySelector("h4")?.textContent.trim().toLowerCase() === "our branches"
    );

    if (!branchDropdown && !applyBranchDropdown && !showcaseGrids.length && !footerBranchCols.length) return;

    api("/api/branches").then((branches) => {
      if (!Array.isArray(branches) || !branches.length) return;

      // 1. Form dropdowns (contact.html & career.html)
      [
        [branchDropdown, "Any Branch"],
        [applyBranchDropdown, "Any / Online"]
      ].forEach(([sel, emptyLabel]) => {
        if (!sel) return;
        const prev = sel.value;
        sel.innerHTML = `<option value="">${esc(emptyLabel)}</option>` +
          branches.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join("");
        if (prev) sel.value = prev;
      });

      // 2. Main "Our Branches" showcase cards (index.html & contact.html)
      showcaseGrids.forEach((grid) => {
        grid.innerHTML = branches.map((b) => `
          <article class="branch-showcase-card">
            <div class="branch-card-top">
              <span class="branch-pin"><i class="fas fa-map-marker-alt"></i></span>
              <span class="branch-badge${b.hq ? " hq" : ""}">${b.hq ? "Headquarters" : "Branch"}</span>
            </div>
            <h3>${esc(b.name)}</h3>
            <p class="branch-address">${esc(b.address)}</p>
            <div class="branch-phones">
              <a href="${esc(telHref(b.phone))}"><i class="fas fa-phone-alt"></i> ${esc(b.phone)}</a>
            </div>
            <div class="branch-actions">
              <a href="${esc(telHref(b.phone))}" class="btn btn-primary btn-sm">Call Now</a>
              <a href="contact.html#courseForm" class="btn btn-glass btn-sm">Inquire</a>
            </div>
          </article>`).join("");
      });

      // 3. Footer "Our Branches" column (every public page)
      const nonHq = branches.filter((b) => !b.hq);
      const footerBranches = nonHq.length ? nonHq : branches;
      footerBranchCols.forEach((col) => {
        const heading = col.querySelector("h4");
        col.innerHTML = "";
        if (heading) col.appendChild(heading);
        footerBranches.forEach((b) => {
          const card = document.createElement("div");
          card.className = "branch-card";
          card.innerHTML = `
            <h5>${esc(b.name)}</h5>
            <p>${esc(b.address)}</p>
            <a href="${esc(telHref(b.phone))}"><i class="fas fa-phone-alt"></i> ${esc(b.phone)}</a>`;
          col.appendChild(card);
        });
      });
    }).catch(() => {});
  }
  hydrateAllBranches();

  // Hiring companies marquee on index.html
  const marqueeTrack = $(".marquee-track.partners-track");
  if (marqueeTrack) {
    api("/api/companies").then((list) => {
      if (!Array.isArray(list) || !list.length) return;
      const firstSet = list.map((c) => `
        <div class="partner-pill"><img src="${esc(safeImg(c.logoUrl))}" alt="${esc(c.name)}" /></div>`).join("");
      const dupSet = list.map((c) => `
        <div class="partner-pill" aria-hidden="true"><img src="${esc(safeImg(c.logoUrl))}" alt="" /></div>`).join("");
      marqueeTrack.innerHTML = firstSet + dupSet;
    }).catch(() => {});
  }

  // Home page Popular Courses live count & cards (when not on courses.html)
  const homeCoursesGrid = !$("#coursesGrid") ? $(".courses-grid") : null;
  if (homeCoursesGrid) {
    api("/api/courses").then((courses) => {
      if (!Array.isArray(courses) || !courses.length) return;
      const total = courses.length;
      $$('a.btn-primary[href*="courses"] span').forEach((sp) => {
        if (/View All \d+ Courses/i.test(sp.textContent)) sp.textContent = `View All ${total} Courses`;
      });
      $$(".section-desc").forEach((p) => {
        if (/View all \d+ programs/i.test(p.textContent)) {
          p.textContent = p.textContent.replace(/View all \d+ programs/i, `View all ${total} programs`);
        }
      });
      homeCoursesGrid.innerHTML = courses.slice(0, 6).map((c) => {
        const track = c.track === "nciia" ? "nciia" : "nciip";
        return `
          <article class="course-card">
            <div class="course-media">
              <img src="${esc(safeImg(c.imageUrl))}" alt="${esc(c.title)}" loading="lazy" />
              <span class="track-badge ${track === "nciia" ? "cyan" : "coral"}">${track === "nciia" ? "NCIIA+" : "NCIIP+"}</span>
            </div>
            <div class="course-body">
              <h3>${esc(c.title)}</h3>
              <p>${esc(c.description)}</p>
              <button type="button" class="course-cta inquire-btn" data-select="${esc(c.code)}">
                <span>Inquire Now</span> <i class="fas fa-arrow-right"></i>
              </button>
            </div>
          </article>`;
      }).join("");
      bindInquireButtons(homeCoursesGrid);
    }).catch(() => {});
  }

  // Home page Student Voices teaser (latest 3 approved reviews)
  const homeReviewsGrid = !$("#reviews") ? $(".reviews-grid") : null;
  if (homeReviewsGrid) {
    const colors = ["coral", "cyan", "violet", "emerald"];
    api("/api/reviews").then((list) => {
      if (!Array.isArray(list) || !list.length) return;
      homeReviewsGrid.innerHTML = list.slice(0, 3).map((r, i) => `
        <article class="review-card">
          <i class="fas fa-quote-right quote-mark"></i>
          <div class="stars">${renderStars(r.rating)}</div>
          <p>${esc(r.comment)}</p>
          <div class="reviewer">
            <div class="avatar ${colors[i % colors.length]}">${esc(initials(r.studentName))}</div>
            <div><h4>${esc(r.studentName)}</h4><span>${esc(r.tag || "Student")}</span></div>
          </div>
        </article>`).join("");
    }).catch(() => {});
  }

  // Courses filter, search & live hydration (courses.html)
  const coursePills = $$(".course-toolbar .filter-pill");
  const courseSearch = $("#courseSearch");
  const coursesGrid = $("#coursesGrid");
  const emptyState = $("#emptyState");
  const resetFilterBtn = $("#resetFilterBtn");
  let activeTrack = "all";

  function filterCourses() {
    const q = (courseSearch?.value || "").trim().toLowerCase();
    let shown = 0;
    $$(".course-card", coursesGrid || document).forEach((card) => {
      const show = (activeTrack === "all" || card.dataset.category === activeTrack) &&
        (!q || card.textContent.toLowerCase().includes(q));
      card.classList.toggle("hidden", !show);
      if (show) shown += 1;
    });
    if (emptyState) emptyState.hidden = shown > 0;
  }

  if (coursesGrid) {
    coursePills.forEach((pill) => {
      pill.addEventListener("click", () => {
        activeTrack = pill.dataset.filter || "all";
        coursePills.forEach((p) => { p.classList.toggle("active", p === pill); p.setAttribute("aria-selected", String(p === pill)); });
        filterCourses();
      });
    });
    courseSearch?.addEventListener("input", filterCourses);
    resetFilterBtn?.addEventListener("click", () => {
      activeTrack = "all";
      if (courseSearch) courseSearch.value = "";
      coursePills.forEach((p) => {
        const active = p.dataset.filter === "all";
        p.classList.toggle("active", active);
        p.setAttribute("aria-selected", String(active));
      });
      filterCourses();
    });

    api("/api/courses").then((courses) => {
      if (!Array.isArray(courses) || !courses.length) return;
      coursesGrid.innerHTML = courses.map((c) => {
        const track = c.track === "nciia" ? "nciia" : "nciip";
        return `
          <article class="course-card" data-category="${track}">
            <div class="course-media">
              <img src="${esc(safeImg(c.imageUrl))}" alt="${esc(c.title)}" loading="lazy" />
              <span class="track-badge ${track === "nciia" ? "cyan" : "coral"}">${track === "nciia" ? "NCIIA+" : "NCIIP+"}</span>
            </div>
            <div class="course-body">
              <h3>${esc(c.title)}</h3>
              <p>${esc(c.description)}</p>
              <button type="button" class="course-cta inquire-btn" data-select="${esc(c.code)}">
                <span>Inquire Now</span> <i class="fas fa-arrow-right"></i>
              </button>
            </div>
          </article>`;
      }).join("");
      const counts = {
        all: courses.length,
        nciip: courses.filter((c) => c.track === "nciip").length,
        nciia: courses.filter((c) => c.track === "nciia").length
      };
      coursePills.forEach((p) => {
        const s = $(".pill-count", p);
        if (s && p.dataset.filter in counts) s.textContent = String(counts[p.dataset.filter]);
      });
      bindInquireButtons(coursesGrid);
      filterCourses();
    }).catch(() => {});
  }

  // Contact page course dropdown pre-select & hydration
  const courseSelect = $("#course");
  if (courseSelect) {
    const picked = new URLSearchParams(window.location.search).get("course");
    api("/api/courses").then((courses) => {
      if (!Array.isArray(courses) || !courses.length) return;
      courseSelect.innerHTML = `<option value="" selected disabled>Select a Course</option>` +
        courses.map((c) => `<option value="${esc(c.code)}">${esc(c.title)}</option>`).join("");
      if (picked && Array.from(courseSelect.options).some((o) => o.value === picked)) {
        courseSelect.value = picked;
      }
    }).catch(() => {
      if (picked && Array.from(courseSelect.options).some((o) => o.value === picked)) {
        courseSelect.value = picked;
      }
    });
    if (picked && Array.from(courseSelect.options).some((o) => o.value === picked)) {
      courseSelect.value = picked;
      $("#name")?.focus();
    }
  }

  // Gallery filter & live hydration (gallery.html)
  const galleryFilters = $$("[data-gallery-filter]");
  const momentsGallery = $("#momentsGallery");
  const galleryLabels = {
    industry: "Industry Visit", internship: "Internship", placement: "Placement Drive",
    memories: "NetLeap Memories", mou: "MOU"
  };

  function applyGalleryFilter(cat) {
    $$(".gallery-item-card", momentsGallery || document).forEach((card) => {
      card.classList.toggle("hidden", cat !== "all" && card.dataset.category !== cat);
    });
  }

  galleryFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.dataset.galleryFilter || "all";
      galleryFilters.forEach((b) => { b.classList.toggle("active", b === btn); b.setAttribute("aria-selected", String(b === btn)); });
      applyGalleryFilter(cat);
    });
  });

  if (momentsGallery) {
    api("/api/gallery").then((items) => {
      if (!Array.isArray(items) || !items.length) return;
      momentsGallery.innerHTML = items.map((g) => `
        <button type="button" class="gallery-card gallery-item-card" data-category="${esc(g.category)}" data-caption="${esc(g.caption)}">
          <img src="${esc(safeImg(g.imageUrl))}" alt="${esc(g.caption)}" loading="lazy" />
          <span class="gallery-card-label">${esc(galleryLabels[g.category] || g.category)} <i class="fas fa-expand-alt"></i></span>
        </button>`).join("");
      const counts = { all: items.length };
      items.forEach((g) => { counts[g.category] = (counts[g.category] || 0) + 1; });
      galleryFilters.forEach((b) => {
        const s = $(".pill-count", b);
        if (s) s.textContent = String(counts[b.dataset.galleryFilter] || 0);
      });
      const active = galleryFilters.find((b) => b.classList.contains("active"));
      applyGalleryFilter(active?.dataset.galleryFilter || "all");
      bindLightboxCards(momentsGallery);
    }).catch(() => {});
  }

  // Events filter, details modal & live hydration (events.html)
  const eventFilters = $$("[data-event-filter]");
  const eventsGrid = $(".events-grid");
  const eventEmpty = $("#eventEmpty");
  const eventModal = $("#eventModal");
  let loadedEvents = [];

  function filterEvents(cat) {
    let shown = 0;
    $$(".event-card", eventsGrid || document).forEach((card) => {
      const show = cat === "all" || card.dataset.eventCategory === cat;
      card.classList.toggle("hidden", !show);
      if (show) shown += 1;
    });
    if (eventEmpty) eventEmpty.hidden = shown > 0;
  }

  function showEventModal(ev) {
    if (!eventModal || !ev) return;
    const img = $(".modal-poster img", eventModal);
    if (img) { img.src = safeImg(ev.posterUrl); img.alt = ev.title; }
    const badge = $(".modal-body .pill-new", eventModal);
    if (badge) badge.textContent = `${ev.status} ${ev.category}`;
    const title = $("#eventModalTitle", eventModal);
    if (title) title.textContent = ev.title;
    const desc = $(".modal-body p", eventModal);
    if (desc) desc.textContent = ev.description;
    const meta = $(".modal-meta", eventModal);
    if (meta) {
      meta.innerHTML = `
        <div><i class="fas fa-calendar-alt"></i> <strong>Date:</strong> ${esc(ev.eventDateLabel)}</div>
        <div><i class="fas fa-clock"></i> <strong>Time:</strong> ${esc(ev.timeRange)}</div>
        <div><i class="fas fa-map-marker-alt"></i> <strong>Venue:</strong> ${esc(ev.locationLabel)}</div>
        <div><i class="fas fa-user-tie"></i> <strong>Organized By:</strong> ${esc(ev.organizer)}</div>`;
    }
    const reg = $(".modal-actions a.btn-primary", eventModal);
    if (reg && ev.registrationUrl) reg.href = ev.registrationUrl;
    openModal(eventModal);
  }

  eventFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
      eventFilters.forEach((b) => { b.classList.toggle("active", b === btn); b.setAttribute("aria-selected", String(b === btn)); });
      filterEvents(btn.dataset.eventFilter || "all");
    });
  });

  $("#resetEventBtn")?.addEventListener("click", () => {
    eventFilters.forEach((b) => {
      const active = b.dataset.eventFilter === "all";
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    filterEvents("all");
  });

  $$("[data-open-event]").forEach((btn) => btn.addEventListener("click", () => openModal(eventModal)));
  $$("[data-close-event]").forEach((el) => el.addEventListener("click", () => closeModal(eventModal)));

  if (eventsGrid) {
    api("/api/events").then((events) => {
      if (!Array.isArray(events) || !events.length) return;
      loadedEvents = events;
      eventsGrid.innerHTML = events.map((ev, idx) => `
        <article class="event-card event-featured" data-event-category="${esc(ev.category)}">
          <div class="event-poster">
            <span class="status-badge">${esc(ev.status.toUpperCase())}</span>
            <img src="${esc(safeImg(ev.posterUrl))}" alt="${esc(ev.title)}" />
          </div>
          <div class="event-content">
            <span class="section-eyebrow" style="margin-bottom: 0;">Featured ${esc(ev.category)}</span>
            <h3>${esc(ev.title)}</h3>
            <div class="event-meta">
              <div><i class="fas fa-calendar-alt"></i> ${esc(ev.eventDateLabel)}</div>
              <div><i class="fas fa-clock"></i> ${esc(ev.timeRange)}</div>
              <div><i class="fas fa-map-marker-alt"></i> ${esc(ev.locationLabel)}</div>
              <div><i class="fas fa-user-tie"></i> ${esc(ev.organizer)}</div>
            </div>
            <p class="section-desc" style="font-size: 0.96rem;">${esc(ev.description)}</p>
            <div class="event-actions">
              <a href="${esc(ev.registrationUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-lg">
                <span>Register Now</span> <i class="fas fa-external-link-alt"></i>
              </a>
              <button type="button" class="btn btn-glass btn-lg" data-event-index="${idx}">
                <i class="fas fa-info-circle"></i> <span>View Details</span>
              </button>
            </div>
          </div>
        </article>`).join("");
      $$("[data-event-index]", eventsGrid).forEach((btn) => {
        btn.addEventListener("click", () => showEventModal(loadedEvents[Number(btn.dataset.eventIndex)]));
      });
      const active = eventFilters.find((b) => b.classList.contains("active"));
      filterEvents(active?.dataset.eventFilter || "all");
    }).catch(() => {});
  }

  // Team live hydration (about.html)
  const teamGrid = $("#team .team-grid");
  if (teamGrid) {
    api("/api/team").then((members) => {
      if (!Array.isArray(members) || !members.length) return;
      teamGrid.innerHTML = members.map((m) => `
        <article class="team-card">
          <div class="team-img-wrap"><img src="${esc(safeImg(m.photoUrl))}" alt="${esc(m.name)}" loading="lazy" /></div>
          <h4>${esc(m.name)}</h4>
          <p>${esc(m.role)}</p>
        </article>`).join("");
    }).catch(() => {});
  }

  // Placements, Hiring Companies & Approved Reviews live hydration (placements.html)
  const partnersGrid = $(".partners-grid");
  if (partnersGrid) {
    api("/api/companies").then((list) => {
      if (!Array.isArray(list) || !list.length) return;
      partnersGrid.innerHTML = list.map((c) => `
        <div class="partner-pill"><img src="${esc(safeImg(c.logoUrl))}" alt="${esc(c.name)}" /></div>`).join("");
    }).catch(() => {});
  }

  const placementWall = $(".placement-wall");
  if (placementWall) {
    api("/api/placements").then((list) => {
      if (!Array.isArray(list) || !list.length) return;
      placementWall.innerHTML = list.map((p) => `
        <button type="button" class="gallery-card">
          <img src="${esc(safeImg(p.photoUrl))}" alt="${esc(p.studentName)}" loading="lazy" />
          <span class="gallery-card-label">${esc(p.studentName)} <i class="fas fa-expand-alt"></i></span>
        </button>`).join("");
      bindLightboxCards(placementWall);
    }).catch(() => {});
  }

  const reviewsGrid = $("#reviews .reviews-grid");
  if (reviewsGrid) {
    const colors = ["coral", "cyan", "violet", "emerald"];
    api("/api/reviews").then((list) => {
      if (!Array.isArray(list) || !list.length) return;
      reviewsGrid.innerHTML = list.map((r, i) => `
        <article class="review-card">
          <i class="fas fa-quote-right quote-mark"></i>
          <div class="stars">${renderStars(r.rating)}</div>
          <p>${esc(r.comment)}</p>
          <div class="reviewer">
            <div class="avatar ${colors[i % colors.length]}">${esc(initials(r.studentName))}</div>
            <div><h4>${esc(r.studentName)}</h4><span>${esc(r.tag || "Student")}</span></div>
          </div>
        </article>`).join("");
    }).catch(() => {});
  }

  // Internship domains hydration & Apply modal (career.html)
  const applyModal = $("#applyModal");
  const applyDomain = $("#applyDomain");
  const applyForm = $("#applyForm");
  const applyToast = $("#applyToast");

  function bindApplyButtons(root = document) {
    $$("[data-apply-domain]", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        if (applyDomain) applyDomain.value = btn.dataset.applyDomain || "";
        if (applyToast) applyToast.hidden = true;
        openModal(applyModal);
        setTimeout(() => $("#applicantName")?.focus(), 100);
      });
    });
  }
  bindApplyButtons();
  $$("[data-close-apply]").forEach((el) => el.addEventListener("click", () => closeModal(applyModal)));

  const jobGrid = $(".job-grid");
  if (jobGrid) {
    api("/api/domains").then((domains) => {
      if (!Array.isArray(domains) || !domains.length) return;
      jobGrid.innerHTML = domains.map((d) => `
        <article class="job-card">
          <h3>${esc(d.title)}</h3>
          <p>${esc(d.description)}</p>
          <div class="job-footer">
            <span class="dur-chip">${esc(d.durations)}</span>
            <button type="button" class="btn btn-primary btn-sm" data-apply-domain="${esc(d.title)}">Apply Now</button>
          </div>
        </article>`).join("");
      bindApplyButtons(jobGrid);
    }).catch(() => {});
  }

  function getApplyData() {
    const name = $("#applicantName")?.value.trim() || "";
    const email = $("#applicantEmail")?.value.trim() || "";
    const phone = $("#applicantPhone")?.value.trim() || "";
    const duration = $("#applicantDuration")?.value || "6 Months";
    const education = $("#applicantEducation")?.value.trim() || "";
    const branchVal = $("#applyBranch")?.value || "";
    const domainTitle = applyDomain?.value || "";
    return {
      payload: {
        domainTitle, branchId: branchVal ? Number(branchVal) : null,
        name, email, phone, duration, education
      },
      text: `Internship Application\nDomain: ${domainTitle}\nDuration: ${duration}\nName: ${name}\nEmail: ${email}\nMobile: ${phone}`
    };
  }

  applyForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("button[type='submit']", applyForm);
    const { payload, text } = getApplyData();
    const waLink = waUrl(text);
    if (btn) btn.disabled = true;
    try {
      const data = await api("/api/internships", { method: "POST", body: JSON.stringify(payload) });
      showToast(applyToast, `Application saved! Reference #${data.id}.`, "success",
        ` <a style="text-decoration:underline;margin-left:6px" href="${waLink}" target="_blank" rel="noopener noreferrer">WhatsApp</a>`);
      applyForm.reset();
      if (applyDomain) applyDomain.value = payload.domainTitle;
    } catch (err) {
      if (!err.status) {
        window.open(waLink, "_blank", "noopener,noreferrer");
        showToast(applyToast, "Server offline — opening WhatsApp instead.", "error");
      } else {
        showToast(applyToast, err.message, "error");
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  $("#applyEmailBtn")?.addEventListener("click", () => {
    if (!applyForm?.reportValidity()) return;
    const { payload, text } = getApplyData();
    sendEmail(`Internship Application - ${payload.domainTitle}`, text);
    showToast(applyToast, "Opening your email app...");
  });

  // Share Your Review form (placements.html)
  const reviewForm = $("#reviewForm");
  const reviewToast = $("#reviewToast");
  const ratingInput = $("#reviewRating");
  const starButtons = $$("#starPicker button");

  starButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const value = Number(btn.dataset.star || 5);
      if (ratingInput) ratingInput.value = String(value);
      starButtons.forEach((b) => {
        const active = Number(b.dataset.star) <= value;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
    });
  });

  reviewForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("button[type='submit']", reviewForm);
    const payload = {
      studentName: $("#reviewName")?.value.trim() || "",
      tag: $("#reviewTag")?.value.trim() || "Student",
      rating: Number(ratingInput?.value || 5),
      comment: $("#reviewComment")?.value.trim() || ""
    };
    if (btn) btn.disabled = true;
    try {
      const data = await api("/api/reviews", { method: "POST", body: JSON.stringify(payload) });
      showToast(reviewToast, data.message || "Thank you! Review submitted for approval.");
      reviewForm.reset();
      if (ratingInput) ratingInput.value = "5";
      starButtons.forEach((b) => { b.classList.add("active"); b.setAttribute("aria-pressed", "true"); });
    } catch (err) {
      if (!err.status) {
        window.open(waUrl(`Student Review\nName: ${payload.studentName}\nBatch: ${payload.tag}\nRating: ${payload.rating}/5\nReview: ${payload.comment}`), "_blank", "noopener,noreferrer");
        showToast(reviewToast, "Server offline — opening WhatsApp instead.", "error");
      } else {
        showToast(reviewToast, err.message, "error");
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  // Course quote form (contact.html)
  const courseForm = $("#courseForm");
  const formToast = $("#formToast");

  function getQuoteData() {
    const name = $("#name")?.value.trim() || "";
    const email = $("#email")?.value.trim() || "";
    const mobile = $("#mobile")?.value.trim() || "";
    const city = $("#location")?.value.trim() || "";
    const courseCode = $("#course")?.value || "";
    const branchVal = $("#branch")?.value || "";
    const message = $("#message")?.value.trim() || "";
    return {
      payload: {
        courseCode, branchId: branchVal ? Number(branchVal) : null,
        name, email, mobile, city, message
      },
      text: `Course Inquiry\nName: ${name}\nEmail: ${email}\nMobile: ${mobile}\nCity: ${city}\nCourse: ${courseCode}\nMessage: ${message || "N/A"}`
    };
  }

  courseForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("button[type='submit']", courseForm);
    const { payload, text } = getQuoteData();
    const waLink = waUrl(text);
    if (btn) btn.disabled = true;
    try {
      const data = await api("/api/inquiries", { method: "POST", body: JSON.stringify(payload) });
      showToast(formToast, `Inquiry saved! Reference #${data.id}. Our team will contact you soon.`, "success",
        ` <a style="text-decoration:underline;margin-left:6px" href="${waLink}" target="_blank" rel="noopener noreferrer">WhatsApp</a>`);
      courseForm.reset();
    } catch (err) {
      if (!err.status) {
        window.open(waLink, "_blank", "noopener,noreferrer");
        showToast(formToast, "Server offline — opening WhatsApp instead.", "error");
      } else {
        showToast(formToast, err.message, "error");
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  $("#emailSubmitBtn")?.addEventListener("click", () => {
    if (!courseForm?.reportValidity()) return;
    const { payload, text } = getQuoteData();
    sendEmail(`Course Inquiry - ${payload.courseCode}`, text);
    showToast(formToast, "Opening your email app...");
  });

  // Home notification popup
  const notifModal = $("#notifModal");
  $("#openNotifBtn")?.addEventListener("click", () => openModal(notifModal));
  $$("[data-close-modal]").forEach((el) => el.addEventListener("click", () => closeModal(notifModal)));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") [lightbox, notifModal, eventModal, applyModal].forEach(closeModal);
    else if (lightbox && !lightbox.hidden) {
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    }
  });
});
