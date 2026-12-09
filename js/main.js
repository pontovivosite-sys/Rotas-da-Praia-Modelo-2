/* ==========================================================================
   ROTA DAS PRAIAS — Interactive & Motion Controller (Gotur Home Two Fidelity)
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.ROTA_DATA;
  const STORE = window.ROTA_STORE;
  if (!DATA) return;

  function getActiveBrand() {
    return STORE ? STORE.getBrand() : DATA.brand;
  }

  function getActiveTours() {
    return STORE ? STORE.getTours(false) : DATA.tours;
  }

  function syncDynamicBrandUI() {
    const brand = getActiveBrand();
    if (STORE) {
      document.querySelectorAll("[data-brand-logo]").forEach((el) => {
        const variant = el.dataset.brandLogo || "default";
        el.innerHTML = STORE.getLogoMarkup(variant);
      });
    }
    document.querySelectorAll(".call-pill__number").forEach((el) => {
      el.textContent = brand.phoneDisplay;
    });
    document.querySelectorAll(".call-pill__label").forEach((el) => {
      if (el.textContent.includes("Maycsom")) {
        el.textContent = `Fale com ${brand.guide || "Maycsom"}`;
      }
    });
    const allCountBtn = document.querySelector('.filter-pill[data-filter="all"]');
    if (allCountBtn) {
      allCountBtn.textContent = `Todos (${getActiveTours().length})`;
    }
  }

  const state = {
    lang: "pt",
    heroIndex: 0,
    heroTimer: null,
    activeCategory: "all",
    packageOffset: 0,
    isGridMode: false,
    trendingIndex: 0,
    testimonialIndex: 0,
    testimonialTimer: null,
    travelers: 2,
    selectedDate: "",
    wishlist: JSON.parse(localStorage.getItem("rota_wishlist") || "[]")
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function buildWhatsAppUrl(message) {
    const encoded = encodeURIComponent(message);
    const num = getActiveBrand().whatsappNumber || DATA.brand.whatsappNumber;
    return `https://wa.me/${num}?text=${encoded}`;
  }

  function showToast(text) {
    const toast = document.getElementById("toast-msg");
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add("is-visible");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.remove("is-visible"), 3000);
  }

  function formatDateBR(isoDate) {
    if (!isoDate) return "";
    const [y, m, d] = isoDate.split("-");
    return d && m && y ? `${d}/${m}/${y}` : isoDate;
  }

  function saveWishlist() {
    localStorage.setItem("rota_wishlist", JSON.stringify(state.wishlist));
    document.querySelectorAll(".wishlist-count").forEach((el) => {
      el.textContent = state.wishlist.length;
    });
  }

  /* ------------------------------------------------------------------------
     1. Preloader
     ------------------------------------------------------------------------ */
  function initPreloader() {
    const preloader = document.getElementById("preloader");
    if (!preloader) return;
    const hide = () => preloader.classList.add("is-hidden");
    window.addEventListener("load", () => setTimeout(hide, 380));
    setTimeout(hide, 1200);
  }

  /* ------------------------------------------------------------------------
     2. Custom Dual-Layer Cursor
     ------------------------------------------------------------------------ */
  function initCustomCursor() {
    if (window.matchMedia("(hover: none), (pointer: coarse)").matches) return;
    const outer = document.querySelector(".custom-cursor__cursor");
    const inner = document.querySelector(".custom-cursor__cursor-two");
    if (!outer || !inner) return;

    let mouseX = -100, mouseY = -100;
    let ringX = -100, ringY = -100;

    document.addEventListener("mousemove", (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      document.body.classList.add("cursor-active");
      inner.style.left = `${mouseX}px`;
      inner.style.top = `${mouseY}px`;
    });

    document.addEventListener("mouseleave", () => {
      document.body.classList.remove("cursor-active");
    });

    function animateRing() {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      outer.style.left = `${ringX}px`;
      outer.style.top = `${ringY}px`;
      requestAnimationFrame(animateRing);
    }
    animateRing();

    document.addEventListener("mouseover", (e) => {
      if (e.target.closest("a, button, select, input, .destinations-card, .listing-card-four, .blog-two-card, .trending-tab-btn")) {
        outer.classList.add("is-hover");
        inner.classList.add("is-hover");
      }
    });

    document.addEventListener("mouseout", (e) => {
      if (e.target.closest("a, button, select, input, .destinations-card, .listing-card-four, .blog-two-card, .trending-tab-btn")) {
        outer.classList.remove("is-hover");
        inner.classList.remove("is-hover");
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Sticky Cloned Header & Scroll-to-Top SVG Progress Ring
     ------------------------------------------------------------------------ */
  function initScrollChrome() {
    const stickyHeader = document.getElementById("sticky-header");
    const scrollTopBtn = document.getElementById("scroll-top");
    const progressCircle = document.getElementById("scroll-progress-circle");
    const circumference = 2 * Math.PI * 27; // r=27 => ~169.65

    if (progressCircle) {
      progressCircle.style.strokeDasharray = `${circumference}`;
      progressCircle.style.strokeDashoffset = `${circumference}`;
    }

    const sections = Array.from(document.querySelectorAll("section[id], footer[id]"));
    const navLinks = Array.from(document.querySelectorAll(".main-menu__list a"));

    function onScroll() {
      const y = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(Math.max(y / docHeight, 0), 1) : 0;

      if (stickyHeader) {
        stickyHeader.classList.toggle("is-active", y > 160);
      }

      if (scrollTopBtn) {
        scrollTopBtn.classList.toggle("is-visible", y > 360);
      }

      if (progressCircle) {
        progressCircle.style.strokeDashoffset = `${circumference * (1 - ratio)}`;
      }

      // Active section spy
      let currentId = "home";
      for (const sec of sections) {
        if (y >= sec.offsetTop - 220) {
          currentId = sec.id;
        }
      }
      navLinks.forEach((link) => {
        const href = link.getAttribute("href");
        link.classList.toggle("is-current", href === `#${currentId}`);
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (scrollTopBtn) {
      scrollTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. Hero Slider with Ken Burns + 6-Strip Curtain Title Reveal
     ------------------------------------------------------------------------ */
  function initHeroSlider() {
    const slidesContainer = document.getElementById("hero-slides");
    const dotsContainer = document.getElementById("hero-dots");
    const contentBox = document.getElementById("hero-content-box");
    const taglineEl = document.getElementById("hero-tagline");
    const titleTextEl = document.getElementById("hero-title-text");
    const descEl = document.getElementById("hero-desc");
    const ctaBtn = document.getElementById("hero-cta-btn");
    const ctaLabel = document.getElementById("hero-cta-label");

    if (!slidesContainer || !contentBox) return;

    // Render slide backgrounds & dots
    slidesContainer.innerHTML = DATA.heroSlides
      .map(
        (slide, idx) => `
      <div class="hero-slide ${idx === 0 ? "is-active" : ""}" data-slide="${idx}">
        <div class="main-slider-two__bg" style="background-image: url('${slide.bg}')"></div>
      </div>`
      )
      .join("");

    dotsContainer.innerHTML = DATA.heroSlides
      .map(
        (_, idx) =>
          `<button class="hero-slide-dot ${idx === 0 ? "is-active" : ""}" aria-label="Slide ${idx + 1}" data-slide-to="${idx}"></button>`
      )
      .join("");

    function goToSlide(index) {
      const total = DATA.heroSlides.length;
      state.heroIndex = (index + total) % total;
      const slide = DATA.heroSlides[state.heroIndex];

      slidesContainer.querySelectorAll(".hero-slide").forEach((el, i) => {
        el.classList.toggle("is-active", i === state.heroIndex);
      });

      dotsContainer.querySelectorAll(".hero-slide-dot").forEach((dot, i) => {
        dot.classList.toggle("is-active", i === state.heroIndex);
      });

      // Re-trigger staggered + 6-strip curtain animation
      contentBox.classList.remove("is-animating");
      void contentBox.offsetWidth;

      taglineEl.textContent = slide.tagline;
      titleTextEl.innerHTML = `${slide.titleLine1}<br>${slide.titleLine2}`;
      descEl.textContent = slide.description;
      ctaLabel.textContent = slide.ctaText;

      if (slide.ctaTourId) {
        ctaBtn.setAttribute("href", "#roteiros");
        ctaBtn.dataset.openTour = slide.ctaTourId;
      } else {
        ctaBtn.setAttribute("href", slide.ctaHref || "#roteiros");
        delete ctaBtn.dataset.openTour;
      }

      contentBox.classList.add("is-animating");
    }

    ctaBtn.addEventListener("click", (e) => {
      if (ctaBtn.dataset.openTour) {
        e.preventDefault();
        openTourModal(ctaBtn.dataset.openTour);
      }
    });

    document.getElementById("hero-prev-btn")?.addEventListener("click", () => {
      goToSlide(state.heroIndex - 1);
      resetTimer();
    });

    document.getElementById("hero-next-btn")?.addEventListener("click", () => {
      goToSlide(state.heroIndex + 1);
      resetTimer();
    });

    dotsContainer.addEventListener("click", (e) => {
      const dot = e.target.closest("[data-slide-to]");
      if (!dot) return;
      goToSlide(Number(dot.dataset.slideTo));
      resetTimer();
    });

    function resetTimer() {
      clearInterval(state.heroTimer);
      state.heroTimer = setInterval(() => goToSlide(state.heroIndex + 1), 7200);
    }

    const heroSection = document.getElementById("home");
    heroSection?.addEventListener("mouseenter", () => clearInterval(state.heroTimer));
    heroSection?.addEventListener("mouseleave", resetTimer);

    goToSlide(0);
    resetTimer();
  }

  /* ------------------------------------------------------------------------
     5. Floating Hero Search Form
     ------------------------------------------------------------------------ */
  function initBannerForm() {
    const destSelect = document.getElementById("search-destination");
    const expSelect = document.getElementById("search-experience");
    const dateInput = document.getElementById("search-date");
    const travelerCountEl = document.getElementById("traveler-count");
    const travelerMinus = document.getElementById("traveler-minus");
    const travelerPlus = document.getElementById("traveler-plus");
    const form = document.getElementById("banner-search-form");

    if (destSelect) {
      const tours = getActiveTours();
      destSelect.innerHTML = `<option value="">Todos os ${tours.length} Roteiros</option>`;
      tours.forEach((tour) => {
        const opt = document.createElement("option");
        opt.value = tour.id;
        opt.textContent = tour.title;
        destSelect.appendChild(opt);
      });
    }

    // Default date = +3 days
    if (dateInput) {
      const d = new Date();
      d.setDate(d.getDate() + 3);
      const iso = d.toISOString().split("T")[0];
      dateInput.value = iso;
      dateInput.min = new Date().toISOString().split("T")[0];
      state.selectedDate = iso;
      dateInput.addEventListener("change", () => {
        state.selectedDate = dateInput.value;
      });
    }

    function updateTravelers(delta) {
      state.travelers = Math.min(6, Math.max(1, state.travelers + delta));
      if (travelerCountEl) travelerCountEl.textContent = state.travelers;
    }

    travelerMinus?.addEventListener("click", () => updateTravelers(-1));
    travelerPlus?.addEventListener("click", () => updateTravelers(1));

    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      const chosenTourId = destSelect?.value || "";
      const chosenExp = expSelect?.value || "all";

      if (chosenTourId) {
        openTourModal(chosenTourId);
        return;
      }

      // Map experience dropdown to package filter
      const expToCat = {
        all: "all",
        privativo: "praias",
        aventura: "aventura",
        mar: "aventura",
        transfer: "transfers",
        cultural: "transfers",
        noturno: "transfers"
      };
      setPackageFilter(expToCat[chosenExp] || "all");
      document.getElementById("roteiros")?.scrollIntoView({ behavior: "smooth" });
      showToast(`Roteiros filtrados para ${state.travelers} passageiro(s)!`);
    });
  }

  /* ------------------------------------------------------------------------
     6. Multilingual Switcher (Synced Top Bar + About Section)
     ------------------------------------------------------------------------ */
  function applyLanguage(langCode) {
    const tr = DATA.aboutTranslations[langCode] || DATA.aboutTranslations.pt;
    state.lang = langCode;

    const topSelect = document.getElementById("top-lang-select");
    if (topSelect) topSelect.value = langCode;

    document.querySelectorAll(".about-lang-pill").forEach((pill) => {
      pill.classList.toggle("is-active", pill.dataset.lang === langCode);
    });

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setTxt("about-tagline", tr.tagline);
    const titleEl = document.getElementById("about-title");
    if (titleEl) {
      titleEl.innerHTML = `${tr.titlePrefix} <span>${tr.titleAccent}</span> ${tr.titleSuffix}`;
    }
    setTxt("about-text", tr.text);
    setTxt("about-feat1-title", tr.feat1Title);
    setTxt("about-feat1-text", tr.feat1Text);
    setTxt("about-feat2-title", tr.feat2Title);
    setTxt("about-feat2-text", tr.feat2Text);
    setTxt("about-cta-text", tr.cta);
  }

  function initLanguageSwitcher() {
    const topSelect = document.getElementById("top-lang-select");
    topSelect?.addEventListener("change", (e) => {
      applyLanguage(e.target.value);
      showToast(`Idioma alterado: ${DATA.aboutTranslations[e.target.value]?.label || "Português"}`);
    });

    document.querySelectorAll(".about-lang-pill").forEach((pill) => {
      pill.addEventListener("click", () => applyLanguage(pill.dataset.lang));
    });

    applyLanguage("pt");
  }

  /* ------------------------------------------------------------------------
     7. Popular Destinations (4 Tear-Drop Arch Cards)
     ------------------------------------------------------------------------ */
  function renderPopularDestinations() {
    const grid = document.getElementById("popular-destinations-grid");
    if (!grid) return;

    grid.innerHTML = DATA.popularDestinations
      .map(
        (dest, idx) => `
      <article class="destinations-card" data-reveal="fadeInUp" data-delay="${idx * 120}" data-tour-id="${dest.id}">
        <div class="destinations-card__thumb">
          <img src="${dest.image}" alt="${dest.name}" loading="lazy">
          <div class="destinations-card__overlay">
            <div class="destinations-card__pills">
              <span class="destinations-card__pill">${dest.badge1}</span>
              <span class="destinations-card__pill destinations-card__pill--orange">${dest.badge2}</span>
            </div>
          </div>
        </div>
        <h3 class="destinations-card__title">${dest.name}</h3>
      </article>`
      )
      .join("");

    grid.addEventListener("click", (e) => {
      const card = e.target.closest("[data-tour-id]");
      if (card) openTourModal(card.dataset.tourId);
    });
  }

  /* ------------------------------------------------------------------------
     8. Feature Packages / All 13 Real Tours (Carousel + Grid Toggle)
     ------------------------------------------------------------------------ */
  function getFilteredTours() {
    const tours = getActiveTours();
    if (state.activeCategory === "all") return tours;
    return tours.filter((t) => t.category === state.activeCategory);
  }

  function getVisibleCardsCount() {
    const w = window.innerWidth;
    if (w <= 768) return 1;
    if (w <= 1120) return 2;
    if (w <= 1280) return 3;
    return 4;
  }

  function updateCarouselTransform() {
    const track = document.getElementById("packages-track");
    if (!track || state.isGridMode) return;
    const cards = track.querySelectorAll(".listing-card-four");
    if (!cards.length) return;

    const visible = getVisibleCardsCount();
    const maxOffset = Math.max(0, cards.length - visible);
    state.packageOffset = Math.min(Math.max(state.packageOffset, 0), maxOffset);

    const cardWidth = cards[0].getBoundingClientRect().width;
    const gap = 26;
    track.style.transform = `translateX(-${state.packageOffset * (cardWidth + gap)}px)`;
  }

  function renderPackages() {
    const track = document.getElementById("packages-track");
    if (!track) return;

    const tours = getFilteredTours();
    track.classList.toggle("is-grid", state.isGridMode);

    track.innerHTML = tours
      .map((tour) => {
        const isSaved = state.wishlist.includes(tour.id);
        const waMsg = `Olá Maycsom! Vim pelo site da Rota das Praias e gostaria de consultar valores e disponibilidade para o roteiro: ${tour.title}.`;
        return `
        <article class="listing-card-four" data-tour-card="${tour.id}">
          <div class="listing-card-four__image" data-open-tour="${tour.id}">
            <img src="${tour.image}" alt="${tour.title}" loading="lazy">
            <div class="listing-card-four__badges">
              <span class="card-badge card-badge--orange">${tour.badgePrimary}</span>
              <span class="card-badge card-badge--green">${tour.badgeSecondary}</span>
            </div>
            <div class="listing-card-four__hover-actions">
              <button class="card-action-circle ${isSaved ? "is-saved" : ""}" data-wishlist="${tour.id}" title="Salvar nos favoritos" aria-label="Salvar nos favoritos">
                <i class="${isSaved ? "fas" : "far"} fa-heart"></i>
              </button>
              <button class="card-action-circle" data-share="${tour.id}" title="Compartilhar roteiro" aria-label="Compartilhar roteiro">
                <i class="fas fa-share-nodes"></i>
              </button>
            </div>
            <span class="listing-card-four__price-pill">${tour.priceTag}</span>
          </div>
          <div class="listing-card-four__content">
            <div class="listing-card-four__rating">
              <span class="listing-card-four__stars" aria-label="5 estrelas">
                <i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i>
              </span>
              <span>(${tour.reviewsLabel})</span>
            </div>
            <h3 class="listing-card-four__title" data-open-tour="${tour.id}">${tour.title}</h3>
            <div class="listing-card-four__location">
              <i class="fas fa-location-dot"></i>
              <span>${tour.shortLocation}</span>
            </div>
            <div class="listing-card-four__meta">
              <span><i class="far fa-clock"></i> ${tour.duration}</span>
              <span><i class="fas fa-car-side"></i> ${tour.stops.length} paradas</span>
            </div>
            <div class="listing-card-four__footer">
              <button class="card-detail-btn" data-open-tour="${tour.id}">Ver Roteiro</button>
              <button type="button" class="gotur-btn card-book-btn" data-open-tour="${tour.id}">
                Pedir Agora
                <span class="gotur-btn__icon"><i class="fas fa-angles-right"></i></span>
              </button>
            </div>
          </div>
        </article>`;
      })
      .join("");

    state.packageOffset = 0;
    requestAnimationFrame(updateCarouselTransform);
  }

  function setPackageFilter(cat) {
    state.activeCategory = cat;
    document.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.filter === cat);
    });
    renderPackages();
  }

  function initPackagesSection() {
    renderPackages();
    saveWishlist();

    document.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => setPackageFilter(btn.dataset.filter));
    });

    document.getElementById("pkg-prev")?.addEventListener("click", () => {
      if (state.isGridMode) return;
      state.packageOffset -= 1;
      updateCarouselTransform();
    });

    document.getElementById("pkg-next")?.addEventListener("click", () => {
      if (state.isGridMode) return;
      const cards = document.querySelectorAll("#packages-track .listing-card-four").length;
      const maxOffset = Math.max(0, cards - getVisibleCardsCount());
      state.packageOffset = state.packageOffset >= maxOffset ? 0 : state.packageOffset + 1;
      updateCarouselTransform();
    });

    const toggleBtn = document.getElementById("toggle-grid-view");
    toggleBtn?.addEventListener("click", () => {
      state.isGridMode = !state.isGridMode;
      toggleBtn.innerHTML = state.isGridMode
        ? '<i class="fas fa-sliders"></i> Modo Carrossel'
        : '<i class="fas fa-grip"></i> Ver Todos os 13 em Grade';
      renderPackages();
    });

    const track = document.getElementById("packages-track");
    track?.addEventListener("click", (e) => {
      const wishBtn = e.target.closest("[data-wishlist]");
      if (wishBtn) {
        e.stopPropagation();
        const id = wishBtn.dataset.wishlist;
        if (state.wishlist.includes(id)) {
          state.wishlist = state.wishlist.filter((x) => x !== id);
          showToast("Roteiro removido dos favoritos.");
        } else {
          state.wishlist.push(id);
          showToast("Roteiro salvo nos seus favoritos!");
        }
        saveWishlist();
        renderPackages();
        return;
      }

      const shareBtn = e.target.closest("[data-share]");
      if (shareBtn) {
        e.stopPropagation();
        const tour = getActiveTours().find((t) => t.id === shareBtn.dataset.share);
        const shareText = `Confira o passeio ${tour?.title} com a Rota das Praias em Natal/RN!`;
        if (navigator.clipboard) {
          navigator.clipboard.writeText(`${shareText} ${window.location.href}`).catch(() => {});
        }
        showToast("Link do roteiro copiado para compartilhar!");
        return;
      }

      const openEl = e.target.closest("[data-open-tour]");
      if (openEl) {
        openTourModal(openEl.dataset.openTour);
      }
    });

    window.addEventListener("resize", updateCarouselTransform);
  }

  /* ------------------------------------------------------------------------
     9. Live Countdown Timer (.cta-two)
     ------------------------------------------------------------------------ */
  function initCountdown() {
    const daysEl = document.getElementById("cd-days");
    const hrsEl = document.getElementById("cd-hours");
    const minsEl = document.getElementById("cd-mins");
    const secsEl = document.getElementById("cd-secs");
    if (!daysEl) return;

    // Rolling 14-day seasonal booking window so it is always live and ticking
    const target = Date.now() + 14 * 24 * 60 * 60 * 1000 + 7 * 60 * 60 * 1000;

    function tick() {
      const diff = Math.max(0, target - Date.now());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);

      daysEl.textContent = String(days).padStart(2, "0");
      hrsEl.textContent = String(hours).padStart(2, "0");
      minsEl.textContent = String(mins).padStart(2, "0");
      secsEl.textContent = String(secs).padStart(2, "0");
    }

    tick();
    setInterval(tick, 1000);
  }

  /* ------------------------------------------------------------------------
     10. Trending Destinations Interactive 4-Tab Showcase (.destination-three)
     ------------------------------------------------------------------------ */
  function initTrendingTabs() {
    const tabsWrap = document.getElementById("trending-tabs-list");
    const mainImg = document.getElementById("trending-main-img");
    const badge1 = document.getElementById("trending-badge-1");
    const badge2 = document.getElementById("trending-badge-2");
    const openBtn = document.getElementById("trending-open-btn");
    const thumbsWrap = document.getElementById("trending-thumbs");
    if (!tabsWrap || !mainImg) return;

    tabsWrap.innerHTML = DATA.trendingTabs
      .map(
        (tab, i) => `
      <button class="trending-tab-btn ${i === 0 ? "is-active" : ""}" data-tab-index="${i}">
        <div>
          <span class="trending-tab-btn__title">${tab.title}</span>
          <span class="trending-tab-btn__sub">${tab.subtitle}</span>
        </div>
        <span class="trending-tab-btn__arrow"><i class="fas fa-arrow-right"></i></span>
      </button>`
      )
      .join("");

    function activateTab(index) {
      state.trendingIndex = index;
      const tab = DATA.trendingTabs[index];

      tabsWrap.querySelectorAll(".trending-tab-btn").forEach((btn, i) => {
        btn.classList.toggle("is-active", i === index);
      });

      mainImg.style.opacity = "0.25";
      setTimeout(() => {
        mainImg.src = tab.mainImage;
        mainImg.alt = tab.title;
        mainImg.style.opacity = "1";
      }, 170);

      if (badge1) badge1.innerHTML = `<i class="fas fa-route"></i> ${tab.badgeTours}`;
      if (badge2) badge2.innerHTML = `<i class="fas fa-umbrella-beach"></i> ${tab.badgeExtra}`;
      if (openBtn) openBtn.dataset.tourId = tab.tourId;

      if (thumbsWrap) {
        thumbsWrap.innerHTML = tab.thumbs
          .map(
            (src, ti) => `
          <button class="trending-thumb ${ti === 0 ? "is-active" : ""}" data-thumb-src="${src}" aria-label="Foto ${ti + 1}">
            <img src="${src}" alt="${tab.title} foto ${ti + 1}" loading="lazy">
          </button>`
          )
          .join("");
      }
    }

    tabsWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tab-index]");
      if (btn) activateTab(Number(btn.dataset.tabIndex));
    });

    thumbsWrap?.addEventListener("click", (e) => {
      const thumb = e.target.closest("[data-thumb-src]");
      if (!thumb) return;
      thumbsWrap.querySelectorAll(".trending-thumb").forEach((el) => el.classList.remove("is-active"));
      thumb.classList.add("is-active");
      mainImg.style.opacity = "0.25";
      setTimeout(() => {
        mainImg.src = thumb.dataset.thumbSrc;
        mainImg.style.opacity = "1";
      }, 150);
    });

    openBtn?.addEventListener("click", () => {
      if (openBtn.dataset.tourId) openTourModal(openBtn.dataset.tourId);
    });

    activateTab(0);
  }

  /* ------------------------------------------------------------------------
     11. Testimonials Carousel
     ------------------------------------------------------------------------ */
  function initTestimonials() {
    const container = document.getElementById("testimonials-slides");
    const dotsWrap = document.getElementById("testimonials-dots");
    if (!container || !dotsWrap) return;

    container.innerHTML = DATA.testimonials
      .map(
        (t, idx) => `
      <div class="testimonial-card ${idx === 0 ? "is-active" : ""}">
        <div class="testimonial-card__stars">
          ${'<i class="fas fa-star"></i>'.repeat(t.rating)}
        </div>
        <p class="testimonial-card__quote">"${t.quote}"</p>
        <div class="testimonial-card__author">
          <div class="author-info">
            <div class="author-avatar">${t.initials}</div>
            <div>
              <h4>${t.name}</h4>
              <span>${t.role}</span>
            </div>
          </div>
          <div class="testimonial-quote-mark"><i class="fas fa-quote-right"></i></div>
        </div>
      </div>`
      )
      .join("");

    dotsWrap.innerHTML = DATA.testimonials
      .map(
        (_, idx) =>
          `<button class="testimonial-dot ${idx === 0 ? "is-active" : ""}" data-t-idx="${idx}" aria-label="Depoimento ${idx + 1}"></button>`
      )
      .join("");

    function showTestimonial(index) {
      const total = DATA.testimonials.length;
      state.testimonialIndex = (index + total) % total;
      container.querySelectorAll(".testimonial-card").forEach((c, i) => {
        c.classList.toggle("is-active", i === state.testimonialIndex);
      });
      dotsWrap.querySelectorAll(".testimonial-dot").forEach((d, i) => {
        d.classList.toggle("is-active", i === state.testimonialIndex);
      });
    }

    dotsWrap.addEventListener("click", (e) => {
      const dot = e.target.closest("[data-t-idx]");
      if (dot) {
        showTestimonial(Number(dot.dataset.tIdx));
        resetTestimonialTimer();
      }
    });

    document.getElementById("test-prev")?.addEventListener("click", () => {
      showTestimonial(state.testimonialIndex - 1);
      resetTestimonialTimer();
    });

    document.getElementById("test-next")?.addEventListener("click", () => {
      showTestimonial(state.testimonialIndex + 1);
      resetTestimonialTimer();
    });

    function resetTestimonialTimer() {
      clearInterval(state.testimonialTimer);
      state.testimonialTimer = setInterval(() => showTestimonial(state.testimonialIndex + 1), 6500);
    }

    resetTestimonialTimer();
  }

  /* ------------------------------------------------------------------------
     12. Blog & Dicas Section (Exact Gotur Asymmetric Grid + Upward Hover)
     ------------------------------------------------------------------------ */
  function renderBlogSection() {
    const featuredSlot = document.getElementById("blog-featured-slot");
    const stackSlot = document.getElementById("blog-stack-slot");
    if (!featuredSlot || !stackSlot) return;

    const featured = DATA.articles[0];
    const others = DATA.articles.slice(1);

    featuredSlot.innerHTML = `
      <article class="blog-two-card" data-article-id="${featured.id}" data-reveal="fadeInLeft">
        <div class="blog-two-card__image">
          <img src="${featured.image}" alt="${featured.title}" loading="lazy">
          <div class="blog-two-card__date">${featured.dateDay}<br><small>${featured.dateMonth}</small></div>
          <div class="blog-two-card__plus"><i class="fas fa-plus"></i></div>
        </div>
        <div class="blog-two-card__body">
          <div class="blog-two-card__meta">
            <span><i class="far fa-user"></i>${featured.author}</span>
            <span><i class="far fa-bookmark"></i>${featured.category}</span>
          </div>
          <h3 class="blog-two-card__title">${featured.title}</h3>
          <p class="blog-two-card__excerpt">${featured.excerpt}</p>
          <span class="blog-two-card__readmore">Ler dica completa <i class="fas fa-angles-right"></i></span>
        </div>
      </article>`;

    stackSlot.innerHTML = others
      .map(
        (art, idx) => `
      <article class="blog-two-card blog-two-card--horizontal" data-article-id="${art.id}" data-reveal="fadeInRight" data-delay="${idx * 140}">
        <div class="blog-two-card__image">
          <img src="${art.image}" alt="${art.title}" loading="lazy">
          <div class="blog-two-card__date">${art.dateDay}<br><small>${art.dateMonth}</small></div>
          <div class="blog-two-card__plus"><i class="fas fa-plus"></i></div>
        </div>
        <div class="blog-two-card__body">
          <div class="blog-two-card__meta">
            <span><i class="far fa-user"></i>${art.author}</span>
            <span><i class="far fa-bookmark"></i>${art.category}</span>
          </div>
          <h3 class="blog-two-card__title">${art.title}</h3>
          <p class="blog-two-card__excerpt">${art.excerpt}</p>
          <span class="blog-two-card__readmore">Ler dica completa <i class="fas fa-angles-right"></i></span>
        </div>
      </article>`
      )
      .join("");

    document.getElementById("dicas")?.addEventListener("click", (e) => {
      const card = e.target.closest("[data-article-id]");
      if (card) openArticleModal(card.dataset.articleId);
    });
  }

  /* ------------------------------------------------------------------------
     13. Modals: Tour Detail Modal, Article Reader, Video Preview & Search
     ------------------------------------------------------------------------ */
  function openModal(modalId) {
    const m = document.getElementById(modalId);
    if (!m) return;
    m.classList.add("is-open");
    document.body.classList.add("modal-open");
  }

  function closeAllModals() {
    document.querySelectorAll(".overlay-modal.is-open").forEach((m) => m.classList.remove("is-open"));
    document.getElementById("mobile-nav-drawer")?.classList.remove("is-open");
    document.body.classList.remove("modal-open");
  }

  const ORDER_STATUS_META = {
    nova: { label: "Solicitação Recebida", step: 1, cls: "order-status--nova" },
    confirmada: { label: "Reserva Confirmada", step: 2, cls: "order-status--confirmada" },
    em_andamento: { label: "Em Andamento", step: 3, cls: "order-status--em_andamento" },
    concluida: { label: "Concluído", step: 4, cls: "order-status--concluida" },
    cancelada: { label: "Cancelado", step: 0, cls: "order-status--cancelada" }
  };

  const portalState = {
    tab: "login",
    trackQuery: ""
  };

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatBRL(val) {
    return Number(val || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });
  }

  function syncCustomerHeaderUI() {
    if (!STORE) return;
    const customer = STORE.getCurrentCustomer();
    const myOrders = customer ? STORE.getBookingsForCustomer(customer) : [];
    const activeCount = myOrders.filter((b) => b.status !== "cancelada").length;

    document.querySelectorAll(".js-open-account").forEach((btn) => {
      btn.classList.toggle("is-logged", Boolean(customer));
      const lbl = btn.querySelector(".header-account-btn__label");
      const badge = btn.querySelector(".orders-count-badge");
      if (lbl) {
        lbl.textContent = customer ? `Olá, ${customer.name.split(" ")[0]}` : "Minha Conta";
      }
      if (badge) {
        badge.textContent = String(activeCount);
        badge.classList.toggle("hidden", !customer || activeCount === 0);
      }
    });
  }

  function printCustomerVoucher(booking) {
    const brand = getActiveBrand();
    const win = window.open("", "_blank", "width=680,height=760");
    if (!win) {
      showToast("Permita pop-ups para visualizar ou imprimir o voucher.");
      return;
    }
    win.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>Voucher ${escHtml(booking.id)} — ${escHtml(brand.name)}</title>
      <style>
        body{font-family:'Segoe UI',sans-serif;padding:34px;color:#1D231F;max-width:600px;margin:0 auto;}
        .head{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #63AB45;padding-bottom:16px;margin-bottom:22px;}
        .tag{background:#F7921E;color:#fff;padding:6px 14px;border-radius:30px;font-weight:700;font-size:13px;}
        .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:20px;}
        .box{background:#F3F8F6;padding:12px 14px;border-radius:10px;}
        .box small{display:block;color:#595959;font-size:11px;text-transform:uppercase;font-weight:700;}
        .box strong{font-size:15px;}
        .note{border-left:4px solid #63AB45;background:#f3f8f6;padding:12px 14px;margin-bottom:20px;}
        .foot{font-size:12px;color:#595959;border-top:1px solid #ddd;padding-top:14px;display:flex;justify-content:space-between;}
      </style></head><body>
      <div class="head">
        <div><h2 style="margin:0;color:#63AB45;">${escHtml(brand.name)}</h2><small>${escHtml(brand.city)} · Guia Credenciado ${escHtml(brand.guide)}</small></div>
        <span class="tag">VOUCHER ${escHtml(booking.id)}</span>
      </div>
      <h3 style="margin:0 0 16px;">${escHtml(booking.tourTitle)}</h3>
      <div class="grid">
        <div class="box"><small>Cliente</small><strong>${escHtml(booking.customerName)}</strong></div>
        <div class="box"><small>Data Agendada</small><strong>${formatDateBR(booking.date)}</strong></div>
        <div class="box"><small>Passageiros</small><strong>${booking.travelers} pessoa(s)</strong></div>
        <div class="box"><small>Veículo</small><strong>${escHtml(booking.vehicle)}</strong></div>
        <div class="box"><small>Hotel / Embarque</small><strong>${escHtml(booking.hotel)}</strong></div>
        <div class="box"><small>Valor / Pagamento</small><strong>${booking.amount ? formatBRL(booking.amount) : "A combinar"} (${escHtml(booking.paymentMethod)})</strong></div>
      </div>
      ${booking.guideReply ? `<div class="note"><strong>Mensagem do Guia:</strong> ${escHtml(booking.guideReply)}</div>` : ""}
      <div class="foot"><span>WhatsApp: ${escHtml(brand.phoneDisplay)}</span><span>Instagram: ${escHtml(brand.instagramHandle)}</span></div>
      <script>window.onload=()=>window.print();</script>
      </body></html>`);
    win.document.close();
  }

  function renderOrderCardHTML(b) {
    const meta = ORDER_STATUS_META[b.status] || ORDER_STATUS_META.nova;
    const isCanceled = b.status === "cancelada";
    const steps = [
      { n: 1, icon: "fa-paper-plane", label: "Pedido Recebido" },
      { n: 2, icon: "fa-circle-check", label: "Reserva Confirmada" },
      { n: 3, icon: "fa-car-side", label: "Em Andamento" },
      { n: 4, icon: "fa-flag-checkered", label: "Concluído" }
    ];

    const waMsg = `Olá ${getActiveBrand().guide || "Maycsom"}! Estou acompanhando meu pedido ${b.id} (${b.tourTitle} - ${formatDateBR(b.date)}) pelo site da ${getActiveBrand().name}.`;

    return `
      <article class="order-track-card">
        <div class="order-track-card__top">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="order-code-pill">${escHtml(b.id)}</span>
              <span class="order-status-badge ${meta.cls}">${meta.label}</span>
            </div>
            <h4 class="order-track-card__title">${escHtml(b.tourTitle)}</h4>
          </div>
          <div class="order-price-tag">
            ${b.amount ? formatBRL(b.amount) : "Sob Consulta"}
            <small>${escHtml(b.paymentMethod || "Pix")}</small>
          </div>
        </div>

        <div class="order-track-card__meta">
          <span><i class="far fa-calendar"></i>${formatDateBR(b.date)}</span>
          <span><i class="fas fa-users"></i>${b.travelers} passageiro(s)</span>
          <span><i class="fas fa-car-side"></i>${escHtml(b.vehicle)}</span>
          <span><i class="fas fa-hotel"></i>${escHtml(b.hotel)}</span>
        </div>

        ${
          !isCanceled
            ? `<div class="track-stepper" aria-label="Progresso do pedido">
                ${steps
                  .map((st) => {
                    const cls =
                      meta.step > st.n
                        ? "is-done"
                        : meta.step === st.n
                        ? "is-current"
                        : "";
                    return `
                    <div class="track-step ${cls}">
                      <span class="track-step__dot"><i class="fas ${meta.step > st.n ? "fa-check" : st.icon}"></i></span>
                      <span class="track-step__label">${st.label}</span>
                    </div>`;
                  })
                  .join("")}
              </div>`
            : `<div class="portal-error" style="margin-bottom:14px;"><i class="fas fa-ban"></i> Esta solicitação foi cancelada. Caso deseje reagendar, fale conosco no WhatsApp.</div>`
        }

        ${
          b.guideReply
            ? `<div class="guide-reply-box">
                <strong><i class="fas fa-comment-dots" style="color:var(--gotur-base);margin-right:6px;"></i>Atualização do Guia ${escHtml(getActiveBrand().guide || "Maycsom")}:</strong><br>
                ${escHtml(b.guideReply)}
              </div>`
            : b.status === "nova"
            ? `<div class="guide-reply-box" style="border-left-color:var(--gotur-primary);background:rgba(var(--gotur-primary-rgb),0.1);">
                <strong><i class="fas fa-clock" style="color:var(--gotur-primary);margin-right:6px;"></i>Aguardando confirmação do guia:</strong> Seu pedido já aparece no Painel do Lojista. Assim que ${escHtml(getActiveBrand().guide || "Maycsom")} confirmar o horário e o valor, esta tela será atualizada automaticamente!
              </div>`
            : ""
        }

        <div class="order-track-card__footer">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <a class="gotur-btn" style="padding:9px 18px;font-size:13px;" href="${buildWhatsAppUrl(waMsg)}" target="_blank" rel="noopener">
              <i class="fab fa-whatsapp"></i> Falar sobre este Pedido
            </a>
            ${
              !isCanceled && b.status !== "nova"
                ? `<button type="button" class="gotur-btn gotur-btn--outline" style="padding:9px 16px;font-size:13px;" data-print-voucher="${escHtml(b.id)}">
                    <i class="fas fa-print"></i> Voucher
                  </button>`
                : ""
            }
          </div>
          ${
            b.status === "nova"
              ? `<button type="button" class="card-detail-btn" style="color:#dc2626;border-color:rgba(220,38,38,0.35);" data-cancel-order="${escHtml(b.id)}">
                  Cancelar Solicitação
                </button>`
              : ""
          }
        </div>
      </article>`;
  }

  function openCustomerPortal(targetTab = null, prefillQuery = "") {
    if (!STORE) return;
    const customer = STORE.getCurrentCustomer();

    if (targetTab) {
      portalState.tab = targetTab;
    } else {
      portalState.tab = customer ? "pedidos" : "login";
    }
    if (prefillQuery) {
      portalState.trackQuery = prefillQuery;
    }

    renderCustomerPortal();
    openModal("customer-portal-modal");
  }

  function renderCustomerPortal(errorMsg = "") {
    if (!STORE) return;
    const wrap = document.getElementById("customer-portal-content");
    if (!wrap) return;

    const customer = STORE.getCurrentCustomer();
    const myOrders = customer ? STORE.getBookingsForCustomer(customer) : [];
    const initials = customer
      ? customer.name
          .split(" ")
          .filter(Boolean)
          .slice(0, 2)
          .map((p) => p[0].toUpperCase())
          .join("")
      : "";

    const tab = portalState.tab;

    let bodyHTML = "";

    if (!customer && tab === "login") {
      bodyHTML = `
        ${errorMsg ? `<div class="portal-error">${escHtml(errorMsg)}</div>` : ""}
        <form id="portal-login-form" class="portal-form-grid">
          <div class="tour-quick-book__field tour-quick-book__field--full">
            <label for="login-identifier">WhatsApp (com DDD) ou E-mail *</label>
            <input type="text" id="login-identifier" placeholder="Ex: 84 99999-9999 ou seu@email.com" required>
          </div>
          <div class="tour-quick-book__field tour-quick-book__field--full">
            <label for="login-password">Senha *</label>
            <input type="password" id="login-password" placeholder="Digite sua senha" required>
          </div>
          <div class="tour-quick-book__field--full" style="margin-top:6px;">
            <button type="submit" class="gotur-btn" style="width:100%;">
              <i class="fas fa-right-to-bracket"></i> Entrar na Minha Conta
            </button>
          </div>
        </form>
        <div class="portal-hint">
          <i class="fas fa-circle-info" style="color:var(--gotur-base);margin-right:6px;"></i>
          Ainda não tem cadastro? Clique em <strong>Criar Conta</strong> acima ou use a aba <strong>Acompanhar Pedido</strong> com seu código (ex.: <code>RP-1001</code>).<br>
          <span style="opacity:0.85;">Conta demo para testar: <code>camila.ferreira@email.com</code> · Senha: <code>1234</code></span>
        </div>`;
    } else if (!customer && tab === "cadastro") {
      bodyHTML = `
        ${errorMsg ? `<div class="portal-error">${escHtml(errorMsg)}</div>` : ""}
        <form id="portal-register-form" class="portal-form-grid">
          <div class="tour-quick-book__field">
            <label for="reg-name">Nome Completo *</label>
            <input type="text" id="reg-name" placeholder="Seu nome completo" required>
          </div>
          <div class="tour-quick-book__field">
            <label for="reg-phone">WhatsApp com DDD *</label>
            <input type="tel" id="reg-phone" placeholder="Ex: 84 99999-8888" required>
          </div>
          <div class="tour-quick-book__field">
            <label for="reg-email">E-mail (opcional)</label>
            <input type="email" id="reg-email" placeholder="seu@email.com">
          </div>
          <div class="tour-quick-book__field">
            <label for="reg-hotel">Hotel / Pousada em Natal (opcional)</label>
            <input type="text" id="reg-hotel" placeholder="Ex: Hotel em Ponta Negra">
          </div>
          <div class="tour-quick-book__field tour-quick-book__field--full">
            <label for="reg-password">Crie uma Senha (mín. 4 caracteres) *</label>
            <input type="password" id="reg-password" minlength="4" placeholder="Escolha uma senha simples para acompanhar seus pedidos" required>
          </div>
          <div class="tour-quick-book__field--full" style="margin-top:6px;">
            <button type="submit" class="gotur-btn" style="width:100%;">
              <i class="fas fa-user-plus"></i> Criar Minha Conta e Entrar
            </button>
          </div>
        </form>`;
    } else if (customer && tab === "pedidos") {
      bodyHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:18px;">
          <div>
            <h4 style="font-size:17px;font-weight:800;color:var(--gotur-black);">Seus Pedidos e Reservas (${myOrders.length})</h4>
            <p style="font-size:13px;color:var(--gotur-text);">Acompanhe em tempo real o status atualizado pelo guia Maycsom no Painel do Lojista.</p>
          </div>
          <button type="button" class="gotur-btn" style="padding:10px 18px;font-size:13px;" id="portal-new-order-btn">
            <i class="fas fa-plus"></i> Fazer Novo Pedido
          </button>
        </div>
        <div class="order-track-list">
          ${
            myOrders.length
              ? myOrders.map(renderOrderCardHTML).join("")
              : `<div style="text-align:center;padding:34px 18px;background:var(--gotur-gray);border-radius:18px;">
                  <i class="fas fa-umbrella-beach" style="font-size:34px;color:var(--gotur-base);margin-bottom:10px;"></i>
                  <h4 style="font-size:17px;color:var(--gotur-black);margin-bottom:6px;">Você ainda não tem pedidos registrados</h4>
                  <p style="font-size:13.5px;margin-bottom:16px;">Escolha qualquer um dos nossos 13 roteiros no site para solicitar sua reserva e acompanhar tudo por aqui!</p>
                  <button type="button" class="gotur-btn" id="portal-empty-explore">Explorar Roteiros</button>
                </div>`
          }
        </div>`;
    } else if (customer && tab === "perfil") {
      bodyHTML = `
        <form id="portal-profile-form" class="portal-form-grid">
          <div class="tour-quick-book__field">
            <label for="prof-name">Nome Completo *</label>
            <input type="text" id="prof-name" value="${escHtml(customer.name)}" required>
          </div>
          <div class="tour-quick-book__field">
            <label for="prof-phone">WhatsApp com DDD *</label>
            <input type="tel" id="prof-phone" value="${escHtml(customer.phone)}" required>
          </div>
          <div class="tour-quick-book__field">
            <label for="prof-email">E-mail</label>
            <input type="email" id="prof-email" value="${escHtml(customer.email || "")}">
          </div>
          <div class="tour-quick-book__field">
            <label for="prof-hotel">Hotel / Pousada em Natal</label>
            <input type="text" id="prof-hotel" value="${escHtml(customer.hotel || "")}">
          </div>
          <div class="tour-quick-book__field--full" style="margin-top:6px;">
            <button type="submit" class="gotur-btn">
              <i class="fas fa-floppy-disk"></i> Salvar Meus Dados
            </button>
          </div>
        </form>`;
    } else {
      // Rastrear por Código ou WhatsApp (tab === "rastrear")
      const matches = portalState.trackQuery ? STORE.findBookingsByQuery(portalState.trackQuery) : [];
      bodyHTML = `
        <p style="font-size:14px;color:var(--gotur-text);margin-bottom:14px;">
          Digite o <strong>código do pedido</strong> (ex.: <code>RP-1001</code>) ou seu <strong>WhatsApp com DDD</strong> para acompanhar o andamento da sua reserva em tempo real:
        </p>
        <form id="portal-track-form" class="track-search-row">
          <input type="text" id="portal-track-input" value="${escHtml(portalState.trackQuery)}" placeholder="Ex: RP-1001 ou 11988421102" required>
          <button type="submit" class="gotur-btn" style="padding:12px 24px;font-size:14px;">
            <i class="fas fa-magnifying-glass"></i> Rastrear
          </button>
        </form>
        <div class="order-track-list">
          ${
            portalState.trackQuery
              ? matches.length
                ? matches.map(renderOrderCardHTML).join("")
                : `<div style="text-align:center;padding:28px;background:var(--gotur-gray);border-radius:16px;font-size:14px;color:var(--gotur-text);">
                    Nenhum pedido encontrado para <strong>"${escHtml(portalState.trackQuery)}"</strong>. Confira o código ou número informado no agendamento.
                  </div>`
              : `<div class="portal-hint">
                  <i class="fas fa-lightbulb" style="color:var(--gotur-primary);margin-right:6px;"></i>
                  Dica: experimente digitar <code>RP-1001</code> ou <code>RP-1002</code> para visualizar o acompanhamento em tempo real, ou faça um novo pedido em qualquer roteiro do site!
                </div>`
          }
        </div>`;
    }

    wrap.innerHTML = `
      <div class="customer-portal__head">
        <h3>${customer ? "Área do Cliente — Meus Pedidos" : "Área do Cliente &amp; Acompanhamento"}</h3>
        <p>${customer ? "Acompanhe suas reservas, recados do guia e vouchers em tempo real." : "Cadastre-se no site, faça seu pedido e acompanhe cada etapa da sua reserva."}</p>
        ${
          customer
            ? `<div class="customer-portal__userbar">
                <span class="customer-portal__user-chip">
                  <span class="customer-portal__avatar">${escHtml(initials)}</span>
                  <span>${escHtml(customer.name)} · <small style="opacity:0.9;">${escHtml(customer.phone)}</small></span>
                </span>
                <button type="button" class="portal-logout-btn" id="portal-logout-btn">
                  <i class="fas fa-right-from-bracket"></i> Sair da Conta
                </button>
              </div>`
            : ""
        }
      </div>

      <div class="customer-portal__body">
        <div class="portal-tabs">
          ${
            customer
              ? `
                <button type="button" class="portal-tab ${tab === "pedidos" ? "is-active" : ""}" data-portal-tab="pedidos">
                  <i class="fas fa-route"></i> Meus Pedidos (${myOrders.length})
                </button>
                <button type="button" class="portal-tab ${tab === "perfil" ? "is-active" : ""}" data-portal-tab="perfil">
                  <i class="far fa-user"></i> Meus Dados
                </button>
                <button type="button" class="portal-tab ${tab === "rastrear" ? "is-active" : ""}" data-portal-tab="rastrear">
                  <i class="fas fa-magnifying-glass"></i> Rastrear por Código
                </button>`
              : `
                <button type="button" class="portal-tab ${tab === "login" ? "is-active" : ""}" data-portal-tab="login">
                  <i class="fas fa-right-to-bracket"></i> Entrar
                </button>
                <button type="button" class="portal-tab ${tab === "cadastro" ? "is-active" : ""}" data-portal-tab="cadastro">
                  <i class="fas fa-user-plus"></i> Criar Conta
                </button>
                <button type="button" class="portal-tab ${tab === "rastrear" ? "is-active" : ""}" data-portal-tab="rastrear">
                  <i class="fas fa-route"></i> Acompanhar Pedido
                </button>`
          }
        </div>

        ${bodyHTML}
      </div>`;

    wrap.querySelectorAll("[data-portal-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        portalState.tab = btn.dataset.portalTab;
        renderCustomerPortal();
      });
    });

    document.getElementById("portal-logout-btn")?.addEventListener("click", () => {
      STORE.logoutCustomer();
      syncCustomerHeaderUI();
      portalState.tab = "login";
      showToast("Você saiu da sua conta.");
      renderCustomerPortal();
    });

    document.getElementById("portal-login-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const idVal = document.getElementById("login-identifier").value;
      const passVal = document.getElementById("login-password").value;
      const res = STORE.loginCustomer(idVal, passVal);
      if (!res.ok) {
        renderCustomerPortal(res.error);
        return;
      }
      syncCustomerHeaderUI();
      portalState.tab = "pedidos";
      showToast(`Bem-vindo(a), ${res.customer.name.split(" ")[0]}!`);
      renderCustomerPortal();
    });

    document.getElementById("portal-register-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const res = STORE.registerCustomer({
        name: document.getElementById("reg-name").value,
        phone: document.getElementById("reg-phone").value,
        email: document.getElementById("reg-email").value,
        hotel: document.getElementById("reg-hotel").value,
        password: document.getElementById("reg-password").value
      });
      if (!res.ok) {
        renderCustomerPortal(res.error);
        return;
      }
      syncCustomerHeaderUI();
      portalState.tab = "pedidos";
      showToast("Cadastro realizado com sucesso! Já conectado ao Painel do Lojista.");
      renderCustomerPortal();
    });

    document.getElementById("portal-profile-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      STORE.updateCustomerProfile(customer.id, {
        name: document.getElementById("prof-name").value,
        phone: document.getElementById("prof-phone").value,
        email: document.getElementById("prof-email").value,
        hotel: document.getElementById("prof-hotel").value
      });
      syncCustomerHeaderUI();
      showToast("Seus dados foram atualizados!");
      renderCustomerPortal();
    });

    document.getElementById("portal-track-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      portalState.trackQuery = document.getElementById("portal-track-input").value.trim();
      renderCustomerPortal();
    });

    const goExplore = () => {
      closeAllModals();
      document.getElementById("roteiros")?.scrollIntoView({ behavior: "smooth" });
    };
    document.getElementById("portal-new-order-btn")?.addEventListener("click", goExplore);
    document.getElementById("portal-empty-explore")?.addEventListener("click", goExplore);

    wrap.querySelectorAll("[data-print-voucher]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const bk = STORE.getBookings().find((x) => x.id === btn.dataset.printVoucher);
        if (bk) printCustomerVoucher(bk);
      });
    });

    wrap.querySelectorAll("[data-cancel-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.cancelOrder;
        if (confirm(`Deseja realmente cancelar a solicitação ${id}?`)) {
          STORE.updateBooking(id, { status: "cancelada" });
          syncCustomerHeaderUI();
          showToast(`Solicitação ${id} cancelada.`);
          renderCustomerPortal();
        }
      });
    });
  }

  function openTourModal(tourId) {
    const tour = getActiveTours().find((t) => t.id === tourId) || DATA.tours.find((t) => t.id === tourId);
    if (!tour) return;

    const brand = getActiveBrand();
    const customer = STORE ? STORE.getCurrentCustomer() : null;
    const defaultDate = state.selectedDate || new Date(Date.now() + 86400000 * 2).toISOString().split("T")[0];
    const waMsg = `Olá ${brand.guide || "Maycsom"}! Vi o site da ${brand.name} e gostaria de tirar uma dúvida sobre o roteiro "${tour.title}".`;

    const body = document.getElementById("tour-modal-content");
    if (!body) return;

    body.innerHTML = `
      <div class="tour-modal__hero">
        <img src="${tour.image}" alt="${tour.title}">
        <div class="tour-modal__hero-text">
          <div class="listing-card-four__badges" style="position:static;margin-bottom:6px;">
            <span class="card-badge card-badge--orange">${tour.badgePrimary}</span>
            <span class="card-badge card-badge--green">${tour.badgeSecondary}</span>
          </div>
          <h3>${tour.title}</h3>
        </div>
      </div>
      <div class="tour-modal__body">
        <div class="tour-modal__meta-bar">
          <span class="tour-meta-chip"><i class="fas fa-location-dot"></i> ${tour.shortLocation}</span>
          <span class="tour-meta-chip"><i class="far fa-clock"></i> ${tour.duration}</span>
          <span class="tour-meta-chip"><i class="fas fa-users"></i> ${tour.capacity}</span>
        </div>
        <p class="tour-modal__summary">${tour.summary}</p>
        <h4 class="tour-modal__stops-title"><i class="fas fa-map-marked-alt" style="color:var(--gotur-base);margin-right:8px;"></i>Paradas e Experiências do Roteiro</h4>
        <ul class="tour-stops-list">
          ${tour.stops.map((s) => `<li><i class="fas fa-circle-check"></i><span>${s}</span></li>`).join("")}
        </ul>
        <div class="tour-modal__note">
          <strong><i class="fas fa-circle-info"></i> Informações importantes:</strong> ${tour.notes}
        </div>

        <form class="tour-quick-book" id="tour-order-form">
          <div class="tour-quick-book__head">
            <div class="tour-quick-book__title"><i class="fas fa-calendar-check"></i> Fazer Pedido &amp; Acompanhar pelo Site</div>
            ${
              customer
                ? `<span class="tour-quick-book__logged-pill"><i class="fas fa-user-check"></i> Logado como ${escHtml(customer.name.split(" ")[0])}</span>`
                : `<button type="button" class="tour-quick-book__login-link" id="modal-switch-login">Já tem conta? Entrar</button>`
            }
          </div>

          <div id="tour-order-error" class="portal-error hidden"></div>

          <div class="tour-quick-book__grid">
            <div class="tour-quick-book__field">
              <label for="qb-name">Seu Nome *</label>
              <input type="text" id="qb-name" value="${escHtml(customer?.name || "")}" placeholder="Nome completo" required>
            </div>
            <div class="tour-quick-book__field">
              <label for="qb-phone">WhatsApp com DDD *</label>
              <input type="tel" id="qb-phone" value="${escHtml(customer?.phone || "")}" placeholder="Ex: 84 99999-8888" required>
            </div>
            <div class="tour-quick-book__field">
              <label for="qb-date">Data do Passeio *</label>
              <input type="date" id="qb-date" value="${defaultDate}" required>
            </div>
            <div class="tour-quick-book__field">
              <label for="qb-travelers">Passageiros *</label>
              <input type="number" id="qb-travelers" min="1" max="15" value="${state.travelers}" required>
            </div>
            <div class="tour-quick-book__field">
              <label for="qb-hotel">Hotel / Pousada / Voo</label>
              <input type="text" id="qb-hotel" value="${escHtml(customer?.hotel || "")}" placeholder="Ex: Ponta Negra / Hotel...">
            </div>
            <div class="tour-quick-book__field">
              <label for="qb-payment">Pagamento Preferido</label>
              <select id="qb-payment">
                <option value="Pix">Pix</option>
                <option value="Cartão de Crédito">Cartão de Crédito</option>
                <option value="Cartão de Débito">Cartão de Débito</option>
                <option value="Dinheiro">Dinheiro</option>
                <option value="Sinal + Restante no Dia">Sinal + Restante no Dia</option>
              </select>
            </div>
            <div class="tour-quick-book__field tour-quick-book__field--full">
              <label for="qb-notes">Observações (opcionais, horário, buggy, maré)</label>
              <input type="text" id="qb-notes" placeholder="Ex: Quero incluir buggy com emoção ou cadeirinha infantil">
            </div>
          </div>

          ${
            !customer
              ? `<div class="tour-quick-book__create-acc">
                  <label class="tour-quick-book__check">
                    <input type="checkbox" id="qb-create-account">
                    <span>Criar minha conta com esses dados para acompanhar meus pedidos no site</span>
                  </label>
                  <div class="tour-quick-book__grid hidden" id="qb-acc-extra">
                    <div class="tour-quick-book__field">
                      <label for="qb-email">E-mail (opcional)</label>
                      <input type="email" id="qb-email" placeholder="seu@email.com">
                    </div>
                    <div class="tour-quick-book__field">
                      <label for="qb-password">Criar Senha (mín. 4 caracteres) *</label>
                      <input type="password" id="qb-password" minlength="4" placeholder="Sua senha de acesso">
                    </div>
                  </div>
                </div>`
              : ""
          }

          <div class="tour-modal__actions" style="margin-top:18px;">
            <a class="gotur-btn gotur-btn--outline" style="padding:13px 22px;font-size:14px;" href="${buildWhatsAppUrl(waMsg)}" target="_blank" rel="noopener">
              <i class="fab fa-whatsapp"></i> Tirar Dúvida
            </a>
            <button class="gotur-btn" type="submit" id="tour-order-submit-btn">
              <i class="fas fa-check-circle"></i> Confirmar Pedido no Site
              <span class="gotur-btn__icon"><i class="fas fa-angles-right"></i></span>
            </button>
          </div>
        </form>
      </div>`;

    document.getElementById("modal-switch-login")?.addEventListener("click", () => {
      closeAllModals();
      openCustomerPortal("login");
    });

    const createAccCheck = document.getElementById("qb-create-account");
    const accExtra = document.getElementById("qb-acc-extra");
    const accPassInput = document.getElementById("qb-password");
    createAccCheck?.addEventListener("change", () => {
      const checked = createAccCheck.checked;
      accExtra?.classList.toggle("hidden", !checked);
      if (accPassInput) accPassInput.required = checked;
    });

    document.getElementById("tour-order-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const errBox = document.getElementById("tour-order-error");
      errBox?.classList.add("hidden");

      const cName = document.getElementById("qb-name").value.trim();
      const cPhone = document.getElementById("qb-phone").value.trim();
      const cDate = document.getElementById("qb-date").value;
      const cTrav = Number(document.getElementById("qb-travelers").value) || 2;
      const cHotel = document.getElementById("qb-hotel").value.trim() || "A confirmar (Natal/RN)";
      const cPay = document.getElementById("qb-payment").value;
      const cNotes = document.getElementById("qb-notes").value.trim();

      if (STORE.normalizePhone(cPhone).length < 10) {
        if (errBox) {
          errBox.textContent = "Informe um WhatsApp válido com DDD (ex: 84 99999-8888).";
          errBox.classList.remove("hidden");
        }
        return;
      }

      let activeCustomer = STORE ? STORE.getCurrentCustomer() : null;

      // Optional 1-click account registration while booking
      if (!activeCustomer && createAccCheck?.checked) {
        const regRes = STORE.registerCustomer({
          name: cName,
          phone: cPhone,
          email: document.getElementById("qb-email")?.value || "",
          hotel: cHotel,
          password: accPassInput?.value || ""
        });
        if (!regRes.ok) {
          if (errBox) {
            errBox.textContent = regRes.error;
            errBox.classList.remove("hidden");
          }
          return;
        }
        activeCustomer = regRes.customer;
      }

      const created = STORE.addBooking({
        customerId: activeCustomer?.id || "",
        customerName: cName,
        customerPhone: cPhone,
        customerEmail: activeCustomer?.email || "",
        hotel: cHotel,
        tourId: tour.id,
        tourTitle: tour.title,
        date: cDate,
        travelers: cTrav,
        paymentMethod: cPay,
        status: "nova",
        source: activeCustomer ? "Site (Cliente Cadastrado)" : "Site",
        notes: cNotes || `Pedido enviado pelo site (${tour.priceTag}).`
      });

      syncCustomerHeaderUI();
      showToast(`Pedido ${created.id} enviado com sucesso para o Painel do Lojista!`);

      const confirmWaMsg = `Olá ${brand.guide || "Maycsom"}! Acabei de registrar o pedido ${created.id} no site da ${brand.name}:\n• Roteiro: ${created.tourTitle}\n• Data: ${formatDateBR(created.date)}\n• Passageiros: ${created.travelers}\n• Hotel: ${created.hotel}\n• Pagamento: ${created.paymentMethod}${cNotes ? `\n• Obs: ${cNotes}` : ""}`;

      body.innerHTML = `
        <div class="order-confirmed-box">
          <div class="order-confirmed-box__icon"><i class="fas fa-circle-check"></i></div>
          <h3 style="font-size:26px;font-weight:800;color:var(--gotur-black);">Pedido Recebido com Sucesso!</h3>
          <p style="font-size:14.5px;color:var(--gotur-text);max-width:520px;margin:8px auto 0;">
            Sua solicitação já está conectada ao <strong>Painel do Lojista</strong> do guia ${escHtml(brand.guide || "Maycsom")}. Guarde seu código para acompanhar o status ao vivo:
          </p>
          <div class="order-confirmed-box__code">
            <i class="fas fa-ticket"></i> ${escHtml(created.id)}
          </div>
          <div class="order-confirmed-box__summary">
            <div><strong>Roteiro:</strong> ${escHtml(created.tourTitle)}</div>
            <div><strong>Data:</strong> ${formatDateBR(created.date)}</div>
            <div><strong>Passageiros:</strong> ${created.travelers} pessoa(s)</div>
            <div><strong>Veículo:</strong> ${escHtml(created.vehicle)}</div>
            <div><strong>Hotel:</strong> ${escHtml(created.hotel)}</div>
            <div><strong>Pagamento:</strong> ${escHtml(created.paymentMethod)}</div>
          </div>
          <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
            <button type="button" class="gotur-btn" id="confirmed-track-btn">
              <i class="fas fa-route"></i> Acompanhar Meu Pedido Agora
            </button>
            <a class="gotur-btn gotur-btn--orange" href="${buildWhatsAppUrl(confirmWaMsg)}" target="_blank" rel="noopener">
              <i class="fab fa-whatsapp"></i> Enviar no WhatsApp
            </a>
          </div>
        </div>`;

      document.getElementById("confirmed-track-btn")?.addEventListener("click", () => {
        closeAllModals();
        if (STORE.getCurrentCustomer()) {
          openCustomerPortal("pedidos");
        } else {
          openCustomerPortal("rastrear", created.id);
        }
      });
    });

    openModal("tour-detail-modal");
  }

  function openArticleModal(articleId) {
    const art = DATA.articles.find((a) => a.id === articleId);
    if (!art) return;

    const body = document.getElementById("tour-modal-content");
    if (!body) return;

    body.innerHTML = `
      <div class="tour-modal__hero">
        <img src="${art.image}" alt="${art.title}">
        <div class="tour-modal__hero-text">
          <span class="card-badge card-badge--orange">${art.category} · ${art.author}</span>
          <h3>${art.title}</h3>
        </div>
      </div>
      <div class="tour-modal__body">
        ${art.body.map((p) => `<p class="tour-modal__summary">${p}</p>`).join("")}
        <div class="tour-modal__actions">
          <button class="gotur-btn gotur-btn--outline" type="button" data-close-modal>Fechar</button>
          <button class="gotur-btn" type="button" id="article-related-tour-btn">
            Ver Roteiro Completo
            <span class="gotur-btn__icon"><i class="fas fa-angles-right"></i></span>
          </button>
        </div>
      </div>`;

    openModal("tour-detail-modal");

    document.getElementById("article-related-tour-btn")?.addEventListener("click", () => {
      openTourModal(art.relatedTourId);
    });
  }

  function initModalsAndSearch() {
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-close-modal]") || e.target.classList.contains("overlay-modal__backdrop")) {
        closeAllModals();
      }
      const footerTourBtn = e.target.closest("[data-footer-tour]");
      if (footerTourBtn) {
        e.preventDefault();
        openTourModal(footerTourBtn.dataset.footerTour);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllModals();
    });

    // Search Popup
    const searchInput = document.getElementById("global-search-input");
    const searchResults = document.getElementById("global-search-results");

    document.querySelectorAll(".js-open-search").forEach((btn) => {
      btn.addEventListener("click", () => {
        openModal("search-popup-modal");
        setTimeout(() => searchInput?.focus(), 180);
      });
    });

    function runSearch(query) {
      if (!searchResults) return;
      const q = query.trim().toLowerCase();
      if (!q) {
        searchResults.classList.remove("has-items");
        searchResults.innerHTML = "";
        return;
      }

      const matches = getActiveTours().filter((t) => {
        const hay = `${t.title} ${t.shortLocation} ${t.summary} ${(t.stops || []).join(" ")}`.toLowerCase();
        return hay.includes(q);
      });

      searchResults.classList.add("has-items");
      if (!matches.length) {
        searchResults.innerHTML = `<div style="padding:18px 20px;font-size:14px;color:var(--gotur-text);">Nenhum roteiro encontrado para "<strong>${query}</strong>". Tente Pipa, Buggy, Maracajaú, Aeroporto ou João Pessoa.</div>`;
        return;
      }

      searchResults.innerHTML = matches
        .map(
          (m) => `
        <button class="search-result-item" data-search-pick="${m.id}">
          <img src="${m.image}" alt="${m.title}">
          <div>
            <strong>${m.title}</strong>
            <span>${m.shortLocation} · ${m.duration}</span>
          </div>
        </button>`
        )
        .join("");
    }

    searchInput?.addEventListener("input", (e) => runSearch(e.target.value));
    searchResults?.addEventListener("click", (e) => {
      const item = e.target.closest("[data-search-pick]");
      if (!item) return;
      closeAllModals();
      openTourModal(item.dataset.searchPick);
    });

    // Video Showcase Button (About Section)
    document.getElementById("about-video-btn")?.addEventListener("click", () => {
      openModal("video-showcase-modal");
    });

    // Mobile Nav Drawer
    const drawer = document.getElementById("mobile-nav-drawer");
    document.querySelectorAll(".mobile-nav__toggler").forEach((btn) => {
      btn.addEventListener("click", () => {
        drawer?.classList.add("is-open");
        document.body.classList.add("modal-open");
      });
    });
    drawer?.querySelectorAll("a, .mobile-nav__overlay, .modal-close-btn").forEach((el) => {
      el.addEventListener("click", () => {
        drawer.classList.remove("is-open");
        document.body.classList.remove("modal-open");
      });
    });

    // Customer Account & Order Tracking Triggers
    document.querySelectorAll(".js-open-account").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        openCustomerPortal();
      });
    });

    document.querySelectorAll(".js-open-track").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const customer = STORE ? STORE.getCurrentCustomer() : null;
        openCustomerPortal(customer ? "pedidos" : "rastrear");
      });
    });

    // Wishlist Header Button -> scroll to packages & notify
    document.querySelectorAll(".js-wishlist-header").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById("roteiros")?.scrollIntoView({ behavior: "smooth" });
        if (state.wishlist.length) {
          showToast(`Você tem ${state.wishlist.length} roteiro(s) salvo(s) nos favoritos!`);
        } else {
          showToast("Clique no coração de qualquer roteiro para salvar nos favoritos!");
        }
      });
    });

    // CTA Three Direct WhatsApp Route Builder Form
    document.getElementById("cta-whatsapp-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("cta-whatsapp-input");
      const val = input?.value.trim() || "Roteiro personalizado em Natal/RN";
      const cust = STORE ? STORE.getCurrentCustomer() : null;
      if (STORE) {
        STORE.addBooking({
          customerId: cust?.id || "",
          customerName: cust?.name || "Orçamento Personalizado (Site)",
          customerPhone: cust?.phone || "",
          customerEmail: cust?.email || "",
          hotel: cust?.hotel || "A confirmar (Natal/RN)",
          tourTitle: "Roteiro Personalizado",
          travelers: state.travelers,
          status: "nova",
          source: cust ? "Site (Cliente Cadastrado)" : "Banner WhatsApp",
          notes: val
        });
        syncCustomerHeaderUI();
      }
      const msg = `Olá ${getActiveBrand().guide || "Maycsom"}! Quero montar meu roteiro privativo com a ${getActiveBrand().name}. Interesse: ${val}`;
      window.open(buildWhatsAppUrl(msg), "_blank", "noopener");
      if (input) input.value = "";
      showToast("Solicitação salva na sua conta e no painel! Abrindo WhatsApp...");
    });

    // Footer Quick Quote Form
    document.getElementById("footer-quote-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("footer-quote-input");
      const val = input?.value.trim() || "Passeios em Natal/RN";
      const cust = STORE ? STORE.getCurrentCustomer() : null;
      if (STORE) {
        STORE.addBooking({
          customerId: cust?.id || "",
          customerName: cust?.name || "Orçamento Rodapé (Site)",
          customerPhone: cust?.phone || "",
          customerEmail: cust?.email || "",
          hotel: cust?.hotel || "A confirmar (Natal/RN)",
          tourTitle: "Consulta de Roteiro / Data",
          travelers: state.travelers,
          status: "nova",
          source: cust ? "Site (Cliente Cadastrado)" : "Rodapé Site",
          notes: val
        });
        syncCustomerHeaderUI();
      }
      const msg = `Olá ${getActiveBrand().guide || "Maycsom"}! Vim pelo rodapé do site ${getActiveBrand().name} e gostaria de orçamento para: ${val}`;
      window.open(buildWhatsAppUrl(msg), "_blank", "noopener");
      if (input) input.value = "";
      showToast("Pedido registrado! Abrindo WhatsApp...");
    });
  }

  /* ------------------------------------------------------------------------
     14. Scroll-Reveal (WOW.js Equivalent) & SplitText Animation Engine
     ------------------------------------------------------------------------ */
  function initScrollAnimations() {
    // Prepare SplitText titles
    document.querySelectorAll(".split-title").forEach((el) => {
      const nodes = Array.from(el.childNodes);
      el.innerHTML = "";
      let wordIndex = 0;

      nodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          node.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              el.appendChild(document.createTextNode(part));
            } else {
              const span = document.createElement("span");
              span.className = "split-word";
              span.style.transitionDelay = `${wordIndex * 65}ms`;
              span.textContent = part;
              el.appendChild(span);
              wordIndex++;
            }
          });
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          const clone = node.cloneNode(false);
          clone.classList.add("split-word");
          clone.style.transitionDelay = `${wordIndex * 65}ms`;
          clone.textContent = node.textContent;
          el.appendChild(clone);
          wordIndex++;
        }
      });
    });

    const isMobile = window.innerWidth <= 768;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const rawDelay = Number(entry.target.dataset.delay || 0);
            const delay = isMobile ? Math.min(rawDelay, 90) : rawDelay;
            setTimeout(() => {
              entry.target.classList.add("is-revealed");
            }, delay);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: "0px 0px 100px 0px" }
    );

    document.querySelectorAll("[data-reveal], .split-title").forEach((el) => {
      observer.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap Everything
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    syncDynamicBrandUI();
    syncCustomerHeaderUI();
    initPreloader();
    initCustomCursor();
    initScrollChrome();
    initHeroSlider();
    initBannerForm();
    initLanguageSwitcher();
    renderPopularDestinations();
    initPackagesSection();
    initCountdown();
    initTrendingTabs();
    initTestimonials();
    renderBlogSection();
    initModalsAndSearch();
    initScrollAnimations();

    // Live cross-tab sync when updated inside Painel do Lojista (lojista.html)
    window.addEventListener("storage", (e) => {
      syncDynamicBrandUI();
      syncCustomerHeaderUI();
      renderPackages();
      const portalModal = document.getElementById("customer-portal-modal");
      if (portalModal && portalModal.classList.contains("is-open")) {
        renderCustomerPortal();
        if (STORE && e.key === STORE.KEYS.BOOKINGS) {
          showToast("Status do pedido atualizado em tempo real pelo guia!");
        }
      }
    });
  });
})();
