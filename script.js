(() => {
  const header = document.querySelector(".site-header");
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".site-nav");
  const mobileQuery = window.matchMedia("(max-width: 900px)");
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const setHeaderState = () => {
    header?.classList.toggle("is-scrolled", window.scrollY > 12);
  };

  const setMenuOpen = (open) => {
    if (!menuButton || !navigation) return;
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    navigation.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
  };

  if (header) {
    setHeaderState();
    window.addEventListener("scroll", setHeaderState, { passive: true });
  }

  if (menuButton && navigation) {
    menuButton.addEventListener("click", () => {
      setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
    });
    navigation.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.focus();
      }
    });
    mobileQuery.addEventListener("change", (event) => {
      if (!event.matches) setMenuOpen(false);
    });
  }

  const currentPage = document.body.dataset.page;
  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === currentPage) link.setAttribute("aria-current", "page");
  });

  document.querySelectorAll("[data-current-year]").forEach((year) => {
    year.textContent = String(new Date().getFullYear());
  });

  const transitionOverlay = document.createElement("div");
  transitionOverlay.className = "page-transition-overlay is-active";
  transitionOverlay.setAttribute("aria-hidden", "true");
  document.body.append(transitionOverlay);

  requestAnimationFrame(() => transitionOverlay.classList.remove("is-active"));
  window.addEventListener("pageshow", () => {
    transitionOverlay.classList.remove("is-active");
  });

  let isNavigating = false;
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!link || link.target && link.target !== "_self" || link.hasAttribute("download")) return;

    const destination = new URL(link.href, window.location.href);
    if (destination.origin !== window.location.origin) return;
    if (destination.pathname === window.location.pathname && destination.search === window.location.search) return;
    if (isNavigating) {
      event.preventDefault();
      return;
    }

    event.preventDefault();
    isNavigating = true;
    transitionOverlay.classList.add("is-active");
    if (reducedMotionQuery.matches) {
      window.location.assign(destination.href);
      return;
    }
    window.setTimeout(() => window.location.assign(destination.href), 220);
  });

  const revealGroups = document.querySelectorAll(
    ".service-cards, .client-grid, .value-grid, .crew-grid, .partner-grid, .testimonial-grid, .portfolio-grid"
  );
  revealGroups.forEach((group) => {
    group.querySelectorAll(":scope > [data-reveal]").forEach((item, index) => {
      item.style.setProperty("--reveal-delay", `${Math.min(index * 70, 350)}ms`);
    });
  });

  const revealItems = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  const portfolioCards = Array.from(document.querySelectorAll(".portfolio-card[data-category]"));
  const portfolioGroups = Array.from(document.querySelectorAll(".portfolio-card-group"));
  const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));
  const resultCount = document.querySelector(".portfolio-result");
  const filterTimers = new Map();

  const setPortfolioFilter = (filter) => {
    let visibleCount = 0;
    portfolioCards.forEach((card) => {
      const shouldShow = filter === "all" || card.dataset.category === filter;
      const pendingTimer = filterTimers.get(card);
      if (pendingTimer) {
        window.clearTimeout(pendingTimer);
        filterTimers.delete(card);
      }

      if (shouldShow) {
        visibleCount += 1;
        const wasHidden = card.hidden;
        card.hidden = false;
        if (wasHidden) {
          card.classList.add("is-filter-hiding");
          requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove("is-filter-hiding")));
        } else {
          card.classList.remove("is-filter-hiding");
        }
        return;
      }

      if (card.hidden) return;
      card.classList.add("is-filter-hiding");
      const timer = window.setTimeout(() => {
        if (card.classList.contains("is-filter-hiding")) card.hidden = true;
        filterTimers.delete(card);
      }, reducedMotionQuery.matches ? 0 : 280);
      filterTimers.set(card, timer);
    });

    portfolioGroups.forEach((group) => {
      const visibleCards = portfolioCards.filter((card) => group.contains(card) && (filter === "all" || card.dataset.category === filter)).length;
      group.hidden = visibleCards === 0;
      group.classList.toggle("is-single-project", visibleCards === 1);
    });

    if (resultCount) {
      resultCount.textContent = `Showing ${visibleCount} project${visibleCount === 1 ? "" : "s"}`;
    }
  };

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      filterButtons.forEach((item) => {
        const isActive = item === button;
        item.classList.toggle("is-active", isActive);
        item.setAttribute("aria-pressed", String(isActive));
      });
      setPortfolioFilter(button.dataset.filter);
    });
  });

  const lightbox = document.querySelector("#portfolio-lightbox");
  const lightboxDialog = lightbox?.querySelector(".lightbox-dialog");
  const lightboxImage = lightbox?.querySelector("#lightbox-image");
  const lightboxTitle = lightbox?.querySelector("#lightbox-title");
  const lightboxCategory = lightbox?.querySelector("#lightbox-category");
  const lightboxDescription = lightbox?.querySelector("#lightbox-description");
  const lightboxClose = lightbox?.querySelector(".lightbox-close");
  let lastPortfolioTrigger = null;
  let lightboxCloseTimer = 0;

  if (lightbox && lightboxDialog && lightboxImage && lightboxTitle && lightboxCategory && lightboxDescription && lightboxClose) {
    const backgroundElements = Array.from(document.body.children).filter((element) => element !== lightbox && element !== transitionOverlay);

    const closeLightbox = () => {
      if (lightbox.hidden) return;
      lightbox.classList.remove("is-open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.classList.remove("lightbox-open");
      backgroundElements.forEach((element) => { element.inert = false; });
      window.clearTimeout(lightboxCloseTimer);
      lightboxCloseTimer = window.setTimeout(() => {
        lightbox.hidden = true;
        lastPortfolioTrigger?.focus();
      }, reducedMotionQuery.matches ? 0 : 280);
    };

    portfolioCards.forEach((card) => {
      card.addEventListener("click", () => {
        const image = card.querySelector(".portfolio-image");
        if (!image) return;
        window.clearTimeout(lightboxCloseTimer);
        lastPortfolioTrigger = card;
        lightboxImage.src = image.currentSrc || image.src;
        lightboxImage.alt = image.alt;
        lightboxTitle.textContent = card.dataset.title || "";
        lightboxCategory.textContent = card.dataset.categoryLabel || "";
        lightboxDescription.textContent = card.dataset.description || "";
        lightbox.hidden = false;
        lightbox.setAttribute("aria-hidden", "false");
        document.body.classList.add("lightbox-open");
        backgroundElements.forEach((element) => { element.inert = true; });
        requestAnimationFrame(() => lightbox.classList.add("is-open"));
        lightboxClose.focus();
      });
    });

    lightbox.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("[data-lightbox-close]")) closeLightbox();
    });

    document.addEventListener("keydown", (event) => {
      if (lightbox.hidden) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === "Tab") {
        event.preventDefault();
        lightboxClose.focus();
      }
    });
  }

  const alanProfileTrigger = document.querySelector("[data-profile-open]");
  const alanProfileLightbox = document.querySelector("#alan-profile-lightbox");
  const alanProfileDialog = alanProfileLightbox?.querySelector(".profile-dialog");
  const alanProfileClose = alanProfileLightbox?.querySelector(".lightbox-close");
  let alanProfileCloseTimer = 0;

  if (alanProfileTrigger && alanProfileLightbox && alanProfileDialog && alanProfileClose) {
    const backgroundElements = Array.from(document.body.children).filter((element) => element !== alanProfileLightbox && element !== transitionOverlay);

    const closeAlanProfile = () => {
      if (alanProfileLightbox.hidden) return;
      alanProfileLightbox.classList.remove("is-open");
      alanProfileLightbox.setAttribute("aria-hidden", "true");
      document.body.classList.remove("lightbox-open");
      backgroundElements.forEach((element) => { element.inert = false; });
      window.clearTimeout(alanProfileCloseTimer);
      alanProfileCloseTimer = window.setTimeout(() => {
        alanProfileLightbox.hidden = true;
        alanProfileTrigger.focus();
      }, reducedMotionQuery.matches ? 0 : 280);
    };

    alanProfileTrigger.addEventListener("click", () => {
      window.clearTimeout(alanProfileCloseTimer);
      alanProfileLightbox.hidden = false;
      alanProfileLightbox.setAttribute("aria-hidden", "false");
      document.body.classList.add("lightbox-open");
      backgroundElements.forEach((element) => { element.inert = true; });
      requestAnimationFrame(() => alanProfileLightbox.classList.add("is-open"));
      alanProfileClose.focus();
    });

    alanProfileLightbox.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("[data-profile-close]")) closeAlanProfile();
    });

    document.addEventListener("keydown", (event) => {
      if (alanProfileLightbox.hidden) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeAlanProfile();
      } else if (event.key === "Tab") {
        event.preventDefault();
        alanProfileClose.focus();
      }
    });
  }

  const mediaReleaseForm = document.querySelector("#media-release-form");
  const consentConfirmation = document.querySelector("#consent-confirmation");
  if (mediaReleaseForm instanceof HTMLFormElement && consentConfirmation instanceof HTMLElement) {
    mediaReleaseForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!mediaReleaseForm.reportValidity()) return;
      mediaReleaseForm.reset();
      consentConfirmation.hidden = false;
      consentConfirmation.focus();
    });
  }

  const videoFrame = document.querySelector(".video-frame");
  const videoEmbed = videoFrame?.querySelector("iframe[data-video-src]");
  if (videoFrame && videoEmbed) {
    const videoUrl = new URL(videoEmbed.dataset.videoSrc, window.location.href);
    const videoId = videoUrl.pathname.match(/^\/embed\/([A-Za-z0-9_-]{11})$/)?.[1];
    if (videoId && videoId !== "VIDEO_ID") {
      videoEmbed.src = videoUrl.href;
      videoFrame.classList.add("has-video");
    }
  }
})();
