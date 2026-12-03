/**
 * ============================================================================
 *  MAIN BIRTHDAY KEEPSAKE CONTROLLER
 * ============================================================================
 */
(function () {
  "use strict";

  const cfg = window.BIRTHDAY_CONFIG || {};

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el && value !== undefined && value !== null) {
      el.textContent = String(value);
    }
  };

  // ── 1. Populate Editorial Copy From Config ─────────────────────────────────
  function hydrateContent() {
    const name = cfg.recipientName || "My Love";
    document.title = `Happy Birthday, ${name} ♥`;

    setText("nav-brand-name", `For ${name}`);

    // Curtain
    if (cfg.intro) {
      setText("curtain-eyebrow", cfg.intro.eyebrow);
      setText("curtain-heading-prefix", cfg.intro.heading);
      setText("curtain-recipient", name);
      setText("curtain-subtext", cfg.intro.subtext);
      setText("open-gift-label", cfg.intro.buttonText);
      setText("curtain-seal-symbol", cfg.intro.sealSymbol || "♥");
    }

    // Hero
    setText("hero-milestone", cfg.milestoneLabel || "Celebrating You");
    setText("hero-date", cfg.birthdayDate || "");
    if (cfg.counterLabel) {
      setText("counter-label", cfg.counterLabel);
    }
    if (cfg.hero) {
      setText("hero-eyebrow", cfg.hero.eyebrow);
      setText("hero-line1", cfg.hero.headlineLine1);
      setText("hero-recipient", name);
      setText("hero-accent", cfg.hero.headlineAccent);
      setText("hero-subtitle", cfg.hero.subtitle);
      setText("hero-scroll-prompt", cfg.hero.scrollPrompt);
    }

    // Dedicated Birthday Message (kept separate from the sealed Love Letter)
    const bmsgSection = document.getElementById("birthday-msg");
    if (cfg.birthdayMessage && Array.isArray(cfg.birthdayMessage.paragraphs)) {
      setText("bmsg-eyebrow", cfg.birthdayMessage.eyebrow || "A Birthday Wish");
      setText("bmsg-title", cfg.birthdayMessage.title || `Happy Birthday, ${name}!`);
      setText("bmsg-closing", cfg.birthdayMessage.closing || "");
      setText("bmsg-signature", cfg.birthdayMessage.signature || "");

      const bmsgBody = document.getElementById("bmsg-body");
      if (bmsgBody) {
        bmsgBody.innerHTML = "";
        cfg.birthdayMessage.paragraphs.forEach((entry) => {
          const p = document.createElement("p");
          if (typeof entry === "object" && entry !== null) {
            p.textContent = entry.text || "";
            if (entry.highlight) p.classList.add("bmsg-highlight");
          } else {
            p.textContent = String(entry);
          }
          bmsgBody.appendChild(p);
        });
      }
    } else if (bmsgSection) {
      bmsgSection.classList.add("hidden");
    }

    // Gallery Header
    if (cfg.gallery) {
      setText("gallery-eyebrow", cfg.gallery.eyebrow);
      setText("gallery-title", cfg.gallery.title);
      setText("gallery-subtitle", cfg.gallery.subtitle);
    }

    // Letter
    if (cfg.letter) {
      setText("letter-eyebrow", cfg.letter.eyebrow);
      setText("letter-title", cfg.letter.title);
      setText("letter-subtitle", cfg.letter.subtitle);
      setText("letter-postmark", cfg.letter.postmark);
      setText("envelope-to", name);
      setText("envelope-date-stamp", cfg.birthdayDate || "");
      setText("wax-seal-symbol", cfg.letter.waxInitial || "♥");
      setText("letter-card-date", cfg.birthdayDate || "");
      setText("letter-salutation", cfg.letter.salutation);
      setText("letter-closing", cfg.letter.closing);
      setText("letter-signature", cfg.letter.signature || cfg.senderName || "All my love");

      const bodyEl = document.getElementById("letter-body");
      if (bodyEl && Array.isArray(cfg.letter.paragraphs)) {
        bodyEl.innerHTML = "";
        cfg.letter.paragraphs.forEach((text) => {
          const p = document.createElement("p");
          p.textContent = text;
          bodyEl.appendChild(p);
        });
      }
    }

    // Reasons Header
    if (cfg.reasons) {
      setText("reasons-eyebrow", cfg.reasons.eyebrow);
      setText("reasons-title", cfg.reasons.title);
      setText("reasons-subtitle", cfg.reasons.subtitle);
    }

    // Cake Header & Wish Reveal
    if (cfg.cake) {
      setText("cake-eyebrow", cfg.cake.eyebrow);
      setText("cake-title", cfg.cake.title);
      setText("cake-subtitle", cfg.cake.subtitle);
      setText("wish-reveal-title", cfg.cake.wishRevealTitle);
      setText("wish-reveal-message", cfg.cake.wishRevealMessage);
    }

    // Footer
    if (cfg.footer) {
      setText("footer-note", cfg.footer.note);
    }
    setText("footer-recipient", `For ${name}`);
    setText("footer-date", cfg.birthdayDate || "");
  }

  // ── 2. Entrance Gift Curtain ───────────────────────────────────────────────
  function initCurtain() {
    const curtain = document.getElementById("gift-curtain");
    const openBtn = document.getElementById("open-gift-btn");
    const quietBtn = document.getElementById("open-quiet-btn");
    const musicPill = document.getElementById("music-pill");

    const musicEnabled = cfg.music && cfg.music.enabled !== false;

    if (!cfg.intro || cfg.intro.enabled === false) {
      if (curtain) curtain.classList.add("hidden");
      if (musicEnabled && musicPill && cfg.music.mode !== "embed") {
        musicPill.classList.remove("hidden");
      }
      return;
    }

    document.body.classList.add("curtain-locked");

    const dismissCurtain = (withMusic) => {
      document.body.classList.remove("curtain-locked");
      curtain.classList.add("is-dismissed");

      if (musicEnabled && musicPill && cfg.music.mode !== "embed") {
        musicPill.classList.remove("hidden");
      }

      if (withMusic && musicEnabled && window.BirthdayAudio) {
        window.BirthdayAudio.play();
      }

      if (window.BirthdayConfetti) {
        window.BirthdayConfetti.launch({ count: 48, x: 0.5, y: 0.48 });
      }

      window.setTimeout(() => {
        curtain.classList.add("hidden");
      }, 900);
    };

    if (openBtn) {
      openBtn.addEventListener("click", () => dismissCurtain(true));
    }
    if (quietBtn) {
      quietBtn.addEventListener("click", () => dismissCurtain(false));
    }
  }

  // ── 3. Optional Live Anniversary / Days Together Counter ───────────────────
  function initTogetherCounter() {
    const dateStr = (cfg.anniversaryDate || "").trim();
    const container = document.getElementById("together-counter");
    if (!dateStr || !container) return;

    const start = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(start.getTime())) return;

    container.classList.remove("hidden");

    const update = () => {
      const diffMs = Math.max(0, Date.now() - start.getTime());
      const totalSeconds = Math.floor(diffMs / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const mins = Math.floor((totalSeconds % 3600) / 60);
      const secs = totalSeconds % 60;

      setText("cnt-days", days.toLocaleString());
      setText("cnt-hours", String(hours).padStart(2, "0"));
      setText("cnt-mins", String(mins).padStart(2, "0"));
      setText("cnt-secs", String(secs).padStart(2, "0"));
    };

    update();
    window.setInterval(update, 1000);
  }

  // ── 4. Polaroid Memory Gallery & Lightbox Modal ────────────────────────────
  function initGallery() {
    const memories = (cfg.gallery && Array.isArray(cfg.gallery.memories))
      ? cfg.gallery.memories
      : [];
    const grid = document.getElementById("polaroid-grid");
    const filterBar = document.getElementById("gallery-filters");

    const modal = document.getElementById("memory-modal");
    const modalBackdrop = document.getElementById("modal-backdrop");
    const modalClose = document.getElementById("modal-close-btn");
    const modalPrev = document.getElementById("modal-prev-btn");
    const modalNext = document.getElementById("modal-next-btn");

    if (!grid || memories.length === 0) return;

    let activeChapter = "All";
    let filteredMemories = [...memories];
    let modalIdx = 0;
    let lastTriggerEl = null;

    // Build filter pills dynamically
    const chapters = ["All", ...new Set(memories.map((m) => m.chapter).filter(Boolean))];
    if (filterBar && chapters.length > 2) {
      filterBar.innerHTML = "";
      chapters.forEach((chapter) => {
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = `filter-pill${chapter === "All" ? " active" : ""}`;
        pill.textContent = chapter;
        pill.setAttribute("role", "tab");
        pill.setAttribute("aria-selected", chapter === "All" ? "true" : "false");

        pill.addEventListener("click", () => {
          activeChapter = chapter;
          filterBar.querySelectorAll(".filter-pill").forEach((b) => {
            b.classList.remove("active");
            b.setAttribute("aria-selected", "false");
          });
          pill.classList.add("active");
          pill.setAttribute("aria-selected", "true");
          renderGrid();
        });

        filterBar.appendChild(pill);
      });
    } else if (filterBar) {
      filterBar.classList.add("hidden");
    }

    const renderGrid = () => {
      filteredMemories = activeChapter === "All"
        ? [...memories]
        : memories.filter((m) => m.chapter === activeChapter);

      grid.innerHTML = "";
      filteredMemories.forEach((item, idx) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "polaroid-card";
        card.style.setProperty("--tilt", `${item.tilt ?? (idx % 2 === 0 ? -1.8 : 1.8)}deg`);
        card.setAttribute("aria-label", `Open memory: ${item.caption}`);

        const tape = document.createElement("span");
        tape.className = `washi-tape ${item.tapeColor || "rose"}`;
        tape.setAttribute("aria-hidden", "true");

        const frame = document.createElement("div");
        frame.className = "polaroid-frame";

        const img = document.createElement("img");
        img.src = item.image;
        img.alt = item.caption || "Birthday memory photo";
        img.loading = "lazy";
        if (item.imagePosition) {
          img.style.objectPosition = item.imagePosition;
        }
        img.addEventListener("error", () => {
          frame.innerHTML = `<div class="polaroid-fallback">“${item.caption || "Our Memory"}”</div>`;
        });
        frame.appendChild(img);

        const meta = document.createElement("div");
        meta.className = "polaroid-meta";

        const cap = document.createElement("p");
        cap.className = "polaroid-caption";
        cap.textContent = item.caption || "";

        const foot = document.createElement("div");
        foot.className = "polaroid-footer";
        const dt = document.createElement("span");
        dt.textContent = item.date || "";
        const cue = document.createElement("span");
        cue.className = "polaroid-read-cue";
        cue.textContent = "Read note →";

        foot.append(dt, cue);
        meta.append(cap, foot);
        card.append(tape, frame, meta);

        card.addEventListener("click", () => {
          lastTriggerEl = card;
          openModal(idx);
        });

        grid.appendChild(card);
      });
    };

    const showModalItem = () => {
      const item = filteredMemories[modalIdx];
      if (!item) return;

      const imgEl = document.getElementById("modal-image");
      if (imgEl) {
        imgEl.src = item.image;
        imgEl.alt = item.caption || "Memory photo";
      }
      setText("modal-chapter", item.chapter || "Memory");
      setText("modal-date", item.date || "");
      setText("modal-caption", item.caption || "");
      setText("modal-location", item.location ? `📍 ${item.location}` : "");
      setText("modal-note", item.note || "");
    };

    const openModal = (idx) => {
      modalIdx = idx;
      showModalItem();
      modal.classList.remove("hidden");
      document.body.style.overflow = "hidden";
      if (modalClose) modalClose.focus();
    };

    const closeModal = () => {
      modal.classList.add("hidden");
      document.body.style.overflow = "";
      if (lastTriggerEl) lastTriggerEl.focus();
    };

    const stepModal = (delta) => {
      if (filteredMemories.length === 0) return;
      modalIdx = (modalIdx + delta + filteredMemories.length) % filteredMemories.length;
      showModalItem();
    };

    if (modalClose) modalClose.addEventListener("click", closeModal);
    if (modalBackdrop) modalBackdrop.addEventListener("click", closeModal);
    if (modalPrev) modalPrev.addEventListener("click", () => stepModal(-1));
    if (modalNext) modalNext.addEventListener("click", () => stepModal(1));

    document.addEventListener("keydown", (e) => {
      if (!modal || modal.classList.contains("hidden")) return;
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowLeft") stepModal(-1);
      if (e.key === "ArrowRight") stepModal(1);
    });

    renderGrid();
  }

  // ── 5. Openable Love Letter & Wax Seal ─────────────────────────────────────
  function initLoveLetter() {
    const stage = document.getElementById("envelope-stage");
    const sealBtn = document.getElementById("wax-seal-btn");
    const foldBtn = document.getElementById("fold-letter-btn");
    const letterCard = document.getElementById("letter-card");
    if (!stage || !sealBtn) return;

    let isOpen = false;

    sealBtn.addEventListener("click", () => {
      if (isOpen) return;
      isOpen = true;
      stage.classList.add("is-opening");
      sealBtn.setAttribute("aria-expanded", "true");

      if (window.BirthdayAudio) {
        window.BirthdayAudio.playSealBreak();
      }

      window.setTimeout(() => {
        stage.classList.add("is-open");
        if (letterCard) letterCard.setAttribute("aria-hidden", "false");
        if (window.BirthdayConfetti) {
          window.BirthdayConfetti.launch({ count: 32, x: 0.5, y: 0.45 });
        }
      }, 480);
    });

    if (foldBtn) {
      foldBtn.addEventListener("click", () => {
        isOpen = false;
        stage.classList.remove("is-open");
        if (letterCard) letterCard.setAttribute("aria-hidden", "true");
        sealBtn.setAttribute("aria-expanded", "false");
        window.setTimeout(() => {
          stage.classList.remove("is-opening");
          sealBtn.focus();
        }, 320);
      });
    }
  }

  // ── 6. "Reasons I Love You" Keepsake Jar & Stacked Card Deck ───────────────
  function initReasons() {
    const rawItems = (cfg.reasons && Array.isArray(cfg.reasons.items))
      ? cfg.reasons.items
      : [];
    if (rawItems.length === 0) return;

    let deck = rawItems.map((item, idx) => ({ ...item, originalIndex: idx }));
    let currentIdx = 0;

    const jarStage = document.getElementById("jar-stage");
    const activeCard = document.getElementById("active-reason-card");
    const pullBtn = document.getElementById("pull-reason-btn");
    const shuffleBtn = document.getElementById("shuffle-reasons-btn");
    const prevBtn = document.getElementById("prev-reason-btn");
    const nextBtn = document.getElementById("next-reason-btn");
    const toggleAllBtn = document.getElementById("toggle-all-reasons-btn");
    const allGrid = document.getElementById("reasons-all-grid");
    const dotsWrap = document.getElementById("deck-dots");

    const renderDots = () => {
      if (!dotsWrap) return;
      dotsWrap.innerHTML = "";
      const maxDots = Math.min(deck.length, 14);
      const activeDot = deck.length > maxDots
        ? Math.floor((currentIdx / deck.length) * maxDots)
        : currentIdx;

      for (let i = 0; i < maxDots; i++) {
        const dot = document.createElement("span");
        dot.className = `deck-dot${i === activeDot ? " active" : ""}`;
        dotsWrap.appendChild(dot);
      }
    };

    const renderAllGrid = () => {
      if (!allGrid) return;
      allGrid.innerHTML = "";
      rawItems.forEach((item, idx) => {
        const card = document.createElement("div");
        card.className = "reason-mini-card";

        const head = document.createElement("div");
        head.className = "mini-head";
        const num = document.createElement("span");
        num.textContent = `No. ${String(idx + 1).padStart(2, "0")}`;
        const cat = document.createElement("span");
        cat.textContent = item.category || "Love";
        head.append(num, cat);

        const body = document.createElement("p");
        body.textContent = item.text;

        card.append(head, body);
        allGrid.appendChild(card);
      });
    };

    const showCard = (animate = true) => {
      const item = deck[currentIdx];
      setText("reason-number", `No. ${String(currentIdx + 1).padStart(2, "0")}`);
      setText("reason-category", item.category || "Just You");
      setText("reason-quote", item.text || "");
      setText("reasons-progress", `Note ${currentIdx + 1} of ${deck.length}`);
      renderDots();

      if (animate && activeCard) {
        activeCard.classList.remove("is-dealing");
        void activeCard.offsetWidth;
        activeCard.classList.add("is-dealing");
      }
    };

    const shakeJar = () => {
      if (!jarStage) return;
      jarStage.classList.remove("is-shaking");
      void jarStage.offsetWidth;
      jarStage.classList.add("is-shaking");
    };

    const step = (delta, fromJar = false) => {
      currentIdx = (currentIdx + delta + deck.length) % deck.length;
      if (fromJar) shakeJar();
      if (window.BirthdayAudio) window.BirthdayAudio.playCardFlip();
      showCard(true);
    };

    if (pullBtn) pullBtn.addEventListener("click", () => step(1, true));
    if (nextBtn) nextBtn.addEventListener("click", () => step(1, false));
    if (prevBtn) prevBtn.addEventListener("click", () => step(-1, false));

    if (activeCard) {
      activeCard.addEventListener("click", () => step(1, false));
      activeCard.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          step(1, false);
        }
      });
    }

    if (shuffleBtn) {
      shuffleBtn.addEventListener("click", () => {
        for (let i = deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        currentIdx = 0;
        shakeJar();
        if (window.BirthdayAudio) window.BirthdayAudio.playCardFlip();
        showCard(true);
      });
    }

    if (toggleAllBtn && allGrid) {
      renderAllGrid();
      toggleAllBtn.addEventListener("click", () => {
        const isHidden = allGrid.classList.toggle("hidden");
        allGrid.setAttribute("aria-hidden", String(isHidden));
        toggleAllBtn.setAttribute("aria-expanded", String(!isHidden));
        toggleAllBtn.textContent = isHidden ? "View all notes at once" : "Hide notes grid";
      });
    }

    showCard(false);
  }

  // ── 7. Soundtrack & Floating Music Pill ────────────────────────────────────
  function initSoundtrack() {
    const musicCfg = cfg.music || {};
    const section = document.getElementById("soundtrack");
    const pill = document.getElementById("music-pill");

    if (musicCfg.enabled === false) {
      if (section) section.classList.add("hidden");
      if (pill) pill.classList.add("hidden");
      return;
    }

    setText("soundtrack-heading", musicCfg.soundtrackHeading || "Our Birthday Soundtrack");
    setText(
      "soundtrack-track-name",
      `${musicCfg.trackTitle || "Birthday Music Box"} — ${musicCfg.trackArtist || "For you"}`
    );
    setText("soundtrack-note", musicCfg.soundtrackNote || "");
    setText("pill-track-title", musicCfg.trackTitle || "Birthday Music Box");

    const playBtn = document.getElementById("soundtrack-play-btn");
    const pillToggleBtn = document.getElementById("pill-toggle-btn");
    const pillIcon = document.getElementById("pill-icon");
    const vinyl = document.getElementById("vinyl-disc");
    const controlsWrap = document.getElementById("soundtrack-controls");
    const embedWrap = document.getElementById("soundtrack-embed-wrap");

    // Optional Spotify / YouTube Embed
    if (musicCfg.mode === "embed" && musicCfg.embedUrl && embedWrap) {
      try {
        const parsed = new URL(musicCfg.embedUrl);
        if (parsed.protocol === "https:") {
          const iframe = document.createElement("iframe");
          iframe.src = parsed.href;
          iframe.height = "152";
          iframe.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
          iframe.loading = "lazy";
          iframe.title = musicCfg.trackTitle || "Birthday Soundtrack";
          embedWrap.appendChild(iframe);
          embedWrap.classList.remove("hidden");
          if (controlsWrap) controlsWrap.classList.add("hidden");
          if (pill) pill.classList.add("hidden");
          return;
        }
      } catch (e) {
        // Fallback to synth if embed URL invalid
      }
    }

    if (!window.BirthdayAudio) return;
    window.BirthdayAudio.init(musicCfg);

    const syncUI = (playing) => {
      if (playBtn) {
        playBtn.textContent = playing ? "❚❚ Pause Melody" : "▶ Play Melody";
      }
      if (pillIcon) {
        pillIcon.textContent = playing ? "❚❚" : "▶";
      }
      if (pill) {
        pill.classList.toggle("is-playing", playing);
      }
      if (vinyl) {
        vinyl.classList.toggle("is-spinning", playing);
      }
    };

    window.BirthdayAudio.onStateChange = syncUI;

    if (playBtn) {
      playBtn.addEventListener("click", () => window.BirthdayAudio.toggle());
    }
    if (pillToggleBtn) {
      pillToggleBtn.addEventListener("click", () => window.BirthdayAudio.toggle());
    }
  }

  // ── 8. Scroll Progress & Section Reveal Observer ───────────────────────────
  function initScrollEffects() {
    const progressEl = document.getElementById("scroll-progress");

    const updateProgress = () => {
      if (!progressEl) return;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0;
      progressEl.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    };

    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();

    const revealEls = document.querySelectorAll(".reveal-on-scroll");
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.14, rootMargin: "0px 0px -30px 0px" }
      );
      revealEls.forEach((el) => observer.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    }
  }

  // ── Boot ───────────────────────────────────────────────────────────────────
  document.addEventListener("DOMContentLoaded", () => {
    hydrateContent();
    initSoundtrack();
    initCurtain();
    initTogetherCounter();
    initGallery();
    initLoveLetter();
    initReasons();
    initScrollEffects();

    if (window.initHeroPetals) {
      window.initHeroPetals("petal-canvas");
    }

    if (window.BirthdayCakeController) {
      const cake = new window.BirthdayCakeController(cfg.cake || {});
      cake.init();
    }
  });
})();
