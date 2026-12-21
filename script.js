document.addEventListener("DOMContentLoaded", () => {
  // Helpers
  const $ = (sel, parent = document) => parent.querySelector(sel);
  const $$ = (sel, parent = document) => Array.from(parent.querySelectorAll(sel));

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

  function sendWhatsApp(message) {
    const url = `https://wa.me/918329349481?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function sendEmail(subject, body) {
    window.location.href = `mailto:nitsmrkt@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  // Theme toggle (light default, dark optional)
  const themeBtn = $("#themeToggle");
  const themeIcon = $("#themeIcon");

  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (themeIcon) {
      themeIcon.className = theme === "dark" ? "fas fa-sun" : "fas fa-moon";
    }
    localStorage.setItem("netleap-theme-v2", theme);
  }

  setTheme(localStorage.getItem("netleap-theme-v2") === "dark" ? "dark" : "light");
  themeBtn?.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    setTheme(next);
  });

  // Active navbar link and More dropdown
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  const moreDropdown = $("#navMore");
  const moreBtn = $(".nav-dropdown-btn", moreDropdown || document);

  $$(".nav-links > a.nav-link").forEach((link) => {
    const href = link.getAttribute("href");
    if (href === currentPage || (currentPage === "" && href === "index.html")) {
      link.classList.add("active");
    }
  });

  $$(".nav-dropdown-menu .dropdown-item").forEach((item) => {
    const href = item.getAttribute("href");
    if (href === currentPage || (currentPage === "internship.html" && href === "career.html")) {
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

  // Mobile menu and sticky header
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

  scrollTopBtn?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Fade-in on scroll (always falls back to visible)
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
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0, rootMargin: "0px 0px 40px 0px" });
      revealEls.forEach((el) => obs.observe(el));
    }

    revealVisible();
    window.addEventListener("scroll", revealVisible, { passive: true });
    setTimeout(() => revealEls.forEach((el) => el.classList.add("in-view")), 600);
  }

  // Stat counters
  const counters = $$(".counter");
  function countUp(el) {
    const target = Number(el.dataset.target || 0);
    const start = performance.now();
    const duration = 1100;

    function tick(now) {
      const t = Math.min((now - start) / duration, 1);
      const num = Math.floor((1 - Math.pow(1 - t, 3)) * target);
      el.textContent = t < 1 ? `${num}+` : `${target}+`;
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  if (counters.length && "IntersectionObserver" in window) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          countUp(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    counters.forEach((c) => obs.observe(c));
  }

  // Courses filter and search
  const coursePills = $$(".course-toolbar .filter-pill");
  const courseSearch = $("#courseSearch");
  const courseCards = $$(".course-card");
  const emptyState = $("#emptyState");
  const resetFilterBtn = $("#resetFilterBtn");

  if (courseCards.length && (coursePills.length || courseSearch)) {
    let activeTrack = "all";

    function filterCourses() {
      const q = (courseSearch?.value || "").trim().toLowerCase();
      let shown = 0;
      courseCards.forEach((card) => {
        const show =
          (activeTrack === "all" || card.dataset.category === activeTrack) &&
          (!q || card.textContent.toLowerCase().includes(q));
        card.classList.toggle("hidden", !show);
        if (show) shown += 1;
      });
      if (emptyState) emptyState.hidden = shown > 0;
    }

    coursePills.forEach((pill) => {
      pill.addEventListener("click", () => {
        activeTrack = pill.dataset.filter || "all";
        coursePills.forEach((p) => {
          p.classList.toggle("active", p === pill);
          p.setAttribute("aria-selected", String(p === pill));
        });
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
  }

  // Inquire buttons route to contact page with course selected
  $$(".inquire-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.dataset.select;
      if (val) window.location.href = `contact.html?course=${encodeURIComponent(val)}`;
    });
  });

  const courseSelect = $("#course");
  if (courseSelect) {
    const picked = new URLSearchParams(window.location.search).get("course");
    if (picked && Array.from(courseSelect.options).some((o) => o.value === picked)) {
      courseSelect.value = picked;
      $("#name")?.focus();
    }
  }

  // Gallery filter
  const galleryFilters = $$("[data-gallery-filter]");
  const galleryCards = $$(".gallery-item-card");

  galleryFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.dataset.galleryFilter || "all";
      galleryFilters.forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", String(b === btn));
      });
      galleryCards.forEach((card) => {
        card.classList.toggle("hidden", cat !== "all" && card.dataset.category !== cat);
      });
    });
  });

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

  $$(".gallery-card, .gallery-item-card").forEach((card) => {
    card.addEventListener("click", () => {
      if (!lightbox) return;
      lightboxList = $$(".gallery-card:not(.hidden), .gallery-item-card:not(.hidden)");
      lightboxIndex = Math.max(0, lightboxList.indexOf(card));
      renderLightbox();
      openModal(lightbox);
    });
  });

  $("#lightboxPrev")?.addEventListener("click", (e) => {
    e.stopPropagation();
    stepLightbox(-1);
  });

  $("#lightboxNext")?.addEventListener("click", (e) => {
    e.stopPropagation();
    stepLightbox(1);
  });

  $$("[data-close-lightbox]").forEach((el) => el.addEventListener("click", () => closeModal(lightbox)));

  // Events filter and details modal
  const eventFilters = $$("[data-event-filter]");
  const eventCards = $$(".event-card");
  const eventEmpty = $("#eventEmpty");
  const eventModal = $("#eventModal");

  function filterEvents(cat) {
    let shown = 0;
    eventCards.forEach((card) => {
      const show = cat === "all" || card.dataset.eventCategory === cat;
      card.classList.toggle("hidden", !show);
      if (show) shown += 1;
    });
    if (eventEmpty) eventEmpty.hidden = shown > 0;
  }

  eventFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
      eventFilters.forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", String(b === btn));
      });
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

  // Internship application modal
  const applyModal = $("#applyModal");
  const applyDomain = $("#applyDomain");
  const applyForm = $("#applyForm");
  const applyToast = $("#applyToast");

  $$("[data-apply-domain]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (applyDomain) applyDomain.value = btn.dataset.applyDomain || "";
      openModal(applyModal);
      setTimeout(() => $("#applicantName")?.focus(), 100);
    });
  });

  $$("[data-close-apply]").forEach((el) => el.addEventListener("click", () => closeModal(applyModal)));

  function getApplyText() {
    const name = $("#applicantName")?.value.trim() || "";
    const email = $("#applicantEmail")?.value.trim() || "";
    const phone = $("#applicantPhone")?.value.trim() || "";
    const duration = $("#applicantDuration")?.value || "6 Months";
    const domain = applyDomain?.value || "";
    return { domain, text: `Internship Application\nDomain: ${domain}\nDuration: ${duration}\nName: ${name}\nEmail: ${email}\nMobile: ${phone}` };
  }

  applyForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    sendWhatsApp(getApplyText().text);
    if (applyToast) {
      applyToast.textContent = "Opening WhatsApp with your application...";
      applyToast.hidden = false;
    }
  });

  $("#applyEmailBtn")?.addEventListener("click", () => {
    if (!applyForm?.reportValidity()) return;
    const { domain, text } = getApplyText();
    sendEmail(`Internship Application - ${domain}`, text);
    if (applyToast) {
      applyToast.textContent = "Opening email app...";
      applyToast.hidden = false;
    }
  });

  // Notification modal
  const notifModal = $("#notifModal");
  $("#openNotifBtn")?.addEventListener("click", () => openModal(notifModal));
  $$("[data-close-modal]").forEach((el) => el.addEventListener("click", () => closeModal(notifModal)));

  // Global keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      [lightbox, notifModal, eventModal, applyModal].forEach(closeModal);
    } else if (lightbox && !lightbox.hidden) {
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    }
  });

  // Course quote form
  const courseForm = $("#courseForm");
  const formToast = $("#formToast");

  function showToast(msg) {
    if (!formToast) return;
    formToast.textContent = msg;
    formToast.hidden = false;
    setTimeout(() => (formToast.hidden = true), 5000);
  }

  function getQuoteText() {
    const name = $("#name")?.value.trim() || "";
    const email = $("#email")?.value.trim() || "";
    const mobile = $("#mobile")?.value.trim() || "";
    const location = $("#location")?.value.trim() || "";
    const course = $("#course")?.value || "";
    const message = $("#message")?.value.trim() || "N/A";
    return { course, text: `Course Inquiry\nName: ${name}\nEmail: ${email}\nMobile: ${mobile}\nLocation: ${location}\nCourse: ${course}\nMessage: ${message}` };
  }

  courseForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    sendWhatsApp(getQuoteText().text);
    showToast("Opening WhatsApp with your inquiry...");
  });

  $("#emailSubmitBtn")?.addEventListener("click", () => {
    if (!courseForm?.reportValidity()) return;
    const { course, text } = getQuoteText();
    sendEmail(`Course Inquiry - ${course}`, text);
    showToast("Opening email app...");
  });
});
