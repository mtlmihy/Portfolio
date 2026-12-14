(() => {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ------------------------------------------------------------------
     Smooth scrolling (Lenis, with native fallback)
     ------------------------------------------------------------------ */
  let lenis = null;
  if (window.Lenis && !prefersReduced) {
    lenis = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }

  const scrollToTarget = (el) => {
    if (lenis) lenis.scrollTo(el, { offset: -90 });
    else el.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
  };

  /* ------------------------------------------------------------------
     Navigation
     ------------------------------------------------------------------ */
  const header = $("header");
  const burger = $(".burger");
  const navLinks = $(".nav-links");

  const closeMenu = () => {
    navLinks.classList.remove("nav-active");
    burger.classList.remove("toggle");
  };

  burger.addEventListener("click", () => {
    navLinks.classList.toggle("nav-active");
    burger.classList.toggle("toggle");
  });

  $$('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const id = anchor.getAttribute("href");
      if (id.length < 2) {
        e.preventDefault();
        return;
      }
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      closeMenu();
      scrollToTarget(target);
    });
  });

  // Sliding pill behind the active link
  const indicator = document.createElement("li");
  indicator.className = "nav-indicator";
  indicator.setAttribute("aria-hidden", "true");
  navLinks.prepend(indicator);

  const navAnchors = $$(".nav-links a");

  const moveIndicator = (link) => {
    if (!link) {
      indicator.style.opacity = "0";
      return;
    }
    indicator.style.opacity = "1";
    indicator.style.width = link.offsetWidth + "px";
    indicator.style.transform = "translateX(" + link.offsetLeft + "px)";
  };

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id === "softSkills" ? "skills" : entry.target.id;
        const link = navAnchors.find((a) => a.getAttribute("href") === "#" + id);
        navAnchors.forEach((a) => a.classList.toggle("active", a === link));
        moveIndicator(link);
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  $$("main section[id]").forEach((s) => sectionObserver.observe(s));
  window.addEventListener("resize", () => moveIndicator($(".nav-links a.active")));

  /* ------------------------------------------------------------------
     Scroll-linked: progress bar, compact header, timeline fill
     ------------------------------------------------------------------ */
  const progress = document.createElement("div");
  progress.className = "scroll-progress";
  document.body.prepend(progress);

  const timeline = $(".experience-timeline");
  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = "scaleX(" + (max > 0 ? y / max : 0) + ")";
    header.classList.toggle("scrolled", y > 40);

    if (timeline) {
      const r = timeline.getBoundingClientRect();
      const p = (window.innerHeight * 0.6 - r.top) / r.height;
      timeline.style.setProperty("--progress", Math.max(0, Math.min(1, p)).toFixed(4));
    }
    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScroll);
      }
    },
    { passive: true }
  );
  onScroll();

  /* ------------------------------------------------------------------
     Hero: word-by-word entrance
     ------------------------------------------------------------------ */
  const heroTitle = $(".about-text h1");
  if (heroTitle) {
    const words = heroTitle.textContent.trim().split(/\s+/);
    heroTitle.setAttribute("aria-label", words.join(" "));
    heroTitle.textContent = "";
    words.forEach((word, i) => {
      const span = document.createElement("span");
      span.className = "word";
      span.setAttribute("aria-hidden", "true");
      span.style.setProperty("--w", i);
      span.textContent = word;
      heroTitle.append(span, i < words.length - 1 ? " " : "");
    });
  }

  // Cursor glow on the hero background
  const hero = $(".about");
  if (hero && finePointer) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty("--hx", e.clientX - r.left + "px");
      hero.style.setProperty("--hy", e.clientY - r.top + "px");
    });
  }

  // Subtle 3D tilt on the profile card
  const profileCard = $(".about-image");
  if (profileCard && finePointer && !prefersReduced) {
    profileCard.addEventListener("pointermove", (e) => {
      const r = profileCard.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      profileCard.style.transform =
        "perspective(1100px) rotateX(" + (-y * 5).toFixed(2) + "deg) rotateY(" + (x * 5).toFixed(2) + "deg)";
    });
    profileCard.addEventListener("pointerleave", () => {
      profileCard.style.transform = "";
    });
  }

  // Scrum cycle: freeze the travelling dot when motion is reduced
  if (prefersReduced) {
    $$(".scrum-cycle animateMotion").forEach((anim) => anim.remove());
    $$(".cycle-dot").forEach((dot) => {
      dot.setAttribute("cx", "160");
      dot.setAttribute("cy", "40");
    });
  }

  /* ------------------------------------------------------------------
     Project images: wrap for clipped zoom
     ------------------------------------------------------------------ */
  $$(".project > img").forEach((img) => {
    const media = document.createElement("div");
    media.className = "project-media";
    img.before(media);
    media.appendChild(img);
  });

  /* ------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------ */
  const staggerSelector = ".skill-item, .project, .ref-block, .pm-card, .pm-step";
  const revealTargets = $$(
    "section h2, .skills > .skills-category-title, .softSkills > .skills-category-title, " +
      ".section-intro, .pm-card, .pm-step, .pm-practices, " +
      ".timeline-controls, .filter-container, .skill-item, .project, .ref-block, .contact-form, footer"
  );

  revealTargets.forEach((el) => {
    const siblings = Array.from(el.parentElement.children).filter((c) => c.matches(staggerSelector));
    const index = siblings.indexOf(el);
    el.style.setProperty("--i", index > -1 ? Math.min(index, 8) : 0);
    el.classList.add("reveal");
  });

  const revealObserver = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        obs.unobserve(el);
        el.classList.add("in");
        const delay = (parseFloat(el.style.getPropertyValue("--i")) || 0) * 70;
        // Drop the reveal classes once done so hover transitions are snappy again
        setTimeout(() => el.classList.remove("reveal", "in"), 1100 + delay);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
  );
  revealTargets.forEach((el) => revealObserver.observe(el));

  // Skill bars fill when they come into view
  const barObserver = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const bar = entry.target;
        setTimeout(() => {
          bar.style.width = (parseInt(bar.dataset.progress, 10) || 0) + "%";
        }, 250);
        obs.unobserve(bar);
      });
    },
    { threshold: 0.5 }
  );
  $$(".progress-bar").forEach((bar) => barObserver.observe(bar));

  // Timeline entries
  const experienceItems = $$(".experience-item");
  const timelineObserver = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        obs.unobserve(entry.target);
      });
    },
    { threshold: 0.18 }
  );
  experienceItems.forEach((item) => timelineObserver.observe(item));

  /* ------------------------------------------------------------------
     Cursor spotlight on cards and buttons
     ------------------------------------------------------------------ */
  if (finePointer) {
    $$(".skill-item, .project, .experience-content, .ref-block, .pm-card, .contact-form, .btn").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", e.clientX - r.left + "px");
        el.style.setProperty("--my", e.clientY - r.top + "px");
      });
    });
  }

  /* ------------------------------------------------------------------
     Filters (animated with the View Transitions API when available)
     ------------------------------------------------------------------ */
  const withTransition = (update) => {
    if (document.startViewTransition && !prefersReduced) document.startViewTransition(update);
    else update();
  };

  const projects = $$(".project");
  projects.forEach((p, i) => (p.style.viewTransitionName = "project-" + i));
  experienceItems.forEach((item, i) => (item.style.viewTransitionName = "exp-" + i));

  const filterBtns = $$(".filter-btn");
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.classList.contains("active")) return;
      const filter = btn.dataset.filter;
      withTransition(() => {
        filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
        projects.forEach((project) => {
          const show = filter === "all" || project.dataset.category.split(" ").includes(filter);
          project.classList.toggle("hidden", !show);
          if (show) project.classList.remove("reveal", "in");
        });
      });
    });
  });

  const timelineFilterBtns = $$(".timeline-filter-btn");
  timelineFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.classList.contains("active")) return;
      const filter = btn.dataset.timelineFilter;
      withTransition(() => {
        timelineFilterBtns.forEach((b) => b.classList.toggle("active", b === btn));
        experienceItems.forEach((item) => {
          const show = filter === "all" || item.dataset.track.split(" ").includes(filter);
          item.classList.toggle("hidden", !show);
          if (show) item.classList.add("is-visible");
        });
      });
      requestAnimationFrame(onScroll);
    });
  });

  /* ------------------------------------------------------------------
     Toast
     ------------------------------------------------------------------ */
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  document.body.appendChild(toast);
  let toastTimer;

  const showToast = (message, isError) => {
    toast.innerHTML = "";
    const icon = document.createElement("i");
    icon.className = isError ? "fa-solid fa-circle-exclamation" : "fa-solid fa-circle-check";
    toast.append(icon, document.createTextNode(message));
    toast.classList.toggle("error", !!isError);
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
  };

  /* ------------------------------------------------------------------
     Contact form
     ------------------------------------------------------------------ */
  const form = $(".contact-form");
  if (form) {
    const submitBtn = form.querySelector('button[type="submit"]');
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      submitBtn.disabled = true;
      fetch(form.action, {
        method: form.method,
        body: new FormData(form),
        headers: { Accept: "application/json" },
      })
        .then((response) => {
          if (response.ok) {
            showToast("Message envoyé avec succès !");
            form.reset();
          } else {
            showToast("Erreur lors de l'envoi du message.", true);
          }
        })
        .catch(() => showToast("Erreur lors de l'envoi du message.", true))
        .finally(() => {
          submitBtn.disabled = false;
        });
    });
  }

  /* ------------------------------------------------------------------
     Konami code easter egg
     ------------------------------------------------------------------ */
  const keyMap = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", a: "a", b: "b", A: "a", B: "b" };
  const konamiCode = ["up", "up", "down", "down", "left", "right", "left", "right", "b", "a"];
  let konamiPosition = 0;

  document.addEventListener("keydown", (e) => {
    const key = keyMap[e.key];
    if (key === konamiCode[konamiPosition]) {
      konamiPosition++;
      if (konamiPosition === konamiCode.length) {
        konamiPosition = 0;
        activateCheats();
      }
    } else {
      konamiPosition = key === konamiCode[0] ? 1 : 0;
    }
  });

  const avatarDefault = "images/maganache/mathys-leoni.jpg";
  const avatarAlt = "images/maganache/wildRobot.png";

  function activateCheats() {
    const image = $("#maganache");
    if (!image) return;
    const next = image.getAttribute("src") === avatarAlt ? avatarDefault : avatarAlt;

    const audio = new Audio("audio/pling.mp3");
    audio.play().catch(() => {});

    image.classList.add("swapping");
    setTimeout(() => {
      image.src = next;
      const done = () => image.classList.remove("swapping");
      if (image.complete) requestAnimationFrame(done);
      else image.addEventListener("load", done, { once: true });
    }, 450);

    showToast("Konami code activé");
  }
})();
