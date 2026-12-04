(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // Year in footer
  const y = $("#y");
  if (y) y.textContent = String(new Date().getFullYear());

  // Copy buttons
  $$(".copy[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.getAttribute("data-copy") || "";
      try {
        await navigator.clipboard.writeText(text);
        const prev = btn.textContent;
        btn.textContent = "✔";
        btn.classList.add("copied");
        setTimeout(() => {
          btn.textContent = prev;
          btn.classList.remove("copied");
        }, 1200);
      } catch {
        // fallback
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        const prev = btn.textContent;
        btn.textContent = "✔";
        btn.classList.add("copied");
        setTimeout(() => {
          btn.textContent = prev;
          btn.classList.remove("copied");
        }, 1200);
      }
    });
  });

  // One passive scroll listener, at most one update per frame.
  const header = $(".header");
  const scrollTopBtn = $("#scrollTop");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scrollBehavior = () => reducedMotion.matches ? "instant" : "smooth";
  let scrollFrame = null;
  const updateScroll = () => {
    scrollFrame = null;
    const y = window.scrollY;
    header?.classList.toggle("scrolled", y > 50);
    scrollTopBtn?.classList.toggle("visible", y > 400);
  };
  window.addEventListener("scroll", () => {
    if (scrollFrame === null) scrollFrame = requestAnimationFrame(updateScroll);
  }, { passive: true });
  scrollFrame = requestAnimationFrame(updateScroll);
  scrollTopBtn?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  });

  // Smooth scroll for navigation links
  $$("a[href^='#']").forEach((link) => {
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href");
      if (href && href !== "#") {
        const target = $(href);
        if (target) {
          e.preventDefault();
          const headerHeight = header?.offsetHeight || 68;
          const targetPosition = target.getBoundingClientRect().top + window.scrollY - headerHeight;
          window.scrollTo({ top: targetPosition, behavior: scrollBehavior() });
        }
      }
    });
  });

  // Progressive reveal: content remains visible without JavaScript or IO.
  const panels = $$(".animate-on-scroll");
  if ("IntersectionObserver" in window && !reducedMotion.matches) {
    const reveal = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("animated");
          observer.unobserve(entry.target);
        }
      }
    }, { rootMargin: "0px 0px -40px 0px", threshold: 0 });
    const viewportHeight = window.innerHeight;
    const visiblePanels = new Set(panels.filter(panel => panel.getBoundingClientRect().top < viewportHeight));
    for (const panel of panels) {
      // Read layout once before writing classes.
      if (visiblePanels.has(panel)) {
        panel.classList.add("animated");
      } else {
        reveal.observe(panel);
      }
    }
    document.body.classList.add("has-scroll-reveal");
    const effects = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.classList.toggle("fx-visible", entry.isIntersecting);
      }
    });
    $$(".hero, .panel").forEach(el => effects.observe(el));
  }
})();
