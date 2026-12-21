document.addEventListener("DOMContentLoaded", () => {
  // Simple contact settings (update here if phone or email changes)
  const WHATSAPP_NUMBER = "918329349481";
  const CONTACT_EMAIL = "nitsmrkt@gmail.com";

  // Small helper shortcuts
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
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function sendEmail(subject, body) {
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function showToast(el, message, type = "success") {
    if (!el) return;
    el.className = `form-toast ${type === "error" ? "is-error" : "is-success"}`;
    el.textContent = message;
    el.hidden = false;
    setTimeout(() => { el.hidden = true; }, 5000);
  }

  // Light / Dark theme toggle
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

  // Highlight active page link in navbar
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

  scrollTopBtn?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Simple scroll fade-in (always falls back to visible)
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

  // Animated number counters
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

  // Courses filter and search (courses.html)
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

  // "Inquire Now" buttons open contact page with that course already selected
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

  // Gallery category filter (gallery.html)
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

  // Fullscreen photo viewer (gallery & placements)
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

  // Events filter and popup modal (events.html)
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

  // Internship apply popup (career.html)
  const applyModal = $("#applyModal");
  const applyDomain = $("#applyDomain");
  const applyForm = $("#applyForm");
  const applyToast = $("#applyToast");

  $$("[data-apply-domain]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (applyDomain) applyDomain.value = btn.dataset.applyDomain || "";
      if (applyToast) applyToast.hidden = true;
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
    return {
      domain,
      text: `Internship Application\nDomain: ${domain}\nDuration: ${duration}\nName: ${name}\nEmail: ${email}\nMobile: ${phone}`
    };
  }

  applyForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    sendWhatsApp(getApplyText().text);
    showToast(applyToast, "Opening WhatsApp with your application...");
  });

  $("#applyEmailBtn")?.addEventListener("click", () => {
    if (!applyForm?.reportValidity()) return;
    const { domain, text } = getApplyText();
    sendEmail(`Internship Application - ${domain}`, text);
    showToast(applyToast, "Opening your email app...");
  });

  // Share Your Review form (placements.html -> sends on WhatsApp)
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

  reviewForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#reviewName")?.value.trim() || "";
    const tag = $("#reviewTag")?.value.trim() || "Student";
    const rating = ratingInput?.value || "5";
    const comment = $("#reviewComment")?.value.trim() || "";
    sendWhatsApp(`Student Review\nName: ${name}\nBatch: ${tag}\nRating: ${rating}/5\nReview: ${comment}`);
    showToast(reviewToast, "Opening WhatsApp so our team can add your review!");
    reviewForm.reset();
    if (ratingInput) ratingInput.value = "5";
    starButtons.forEach((b) => {
      b.classList.add("active");
      b.setAttribute("aria-pressed", "true");
    });
  });

  // Course quote form (contact.html -> WhatsApp or Email)
  const courseForm = $("#courseForm");
  const formToast = $("#formToast");

  function getQuoteText() {
    const name = $("#name")?.value.trim() || "";
    const email = $("#email")?.value.trim() || "";
    const mobile = $("#mobile")?.value.trim() || "";
    const location = $("#location")?.value.trim() || "";
    const course = $("#course")?.value || "";
    const message = $("#message")?.value.trim() || "N/A";
    return {
      course,
      text: `Course Inquiry\nName: ${name}\nEmail: ${email}\nMobile: ${mobile}\nLocation: ${location}\nCourse: ${course}\nMessage: ${message}`
    };
  }

  courseForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    sendWhatsApp(getQuoteText().text);
    showToast(formToast, "Opening WhatsApp with your inquiry...");
  });

  $("#emailSubmitBtn")?.addEventListener("click", () => {
    if (!courseForm?.reportValidity()) return;
    const { course, text } = getQuoteText();
    sendEmail(`Course Inquiry - ${course}`, text);
    showToast(formToast, "Opening your email app...");
  });

  // Internship update popup (home page bell button)
  const notifModal = $("#notifModal");
  $("#openNotifBtn")?.addEventListener("click", () => openModal(notifModal));
  $$("[data-close-modal]").forEach((el) => el.addEventListener("click", () => closeModal(notifModal)));

  // Close popups with Escape, switch photos with arrow keys
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      [lightbox, notifModal, eventModal, applyModal].forEach(closeModal);
    } else if (lightbox && !lightbox.hidden) {
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    }
  });
});
