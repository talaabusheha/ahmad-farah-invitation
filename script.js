(() => {
  'use strict';

  const VENUE_MAP_URL = "PUT_MAP_LINK_HERE";
  const WHATSAPP_NUMBER = "9705XXXXXXXX";
  const STORAGE_KEY = 'finca_rsvp_reply_v2';

  const venueMapBtn = document.getElementById('venue-map-btn');
  if (venueMapBtn) {
    venueMapBtn.href = VENUE_MAP_URL;
  }

  const whatsappLink = document.getElementById('whatsapp-link');
  if (whatsappLink) {
    whatsappLink.href = `https://wa.me/${WHATSAPP_NUMBER}`;
  }

  const cover = document.getElementById('cover');
  const sealVideo = document.getElementById('seal-video');
  const hero = document.getElementById('hero');
  const heroVideo = document.getElementById('hero-video');

  let coverOpened = false;
  let coverClosed = false;

  // --- Auto-scroll (starts after cover opens, pauses on user interaction) ---
  const AUTO_SCROLL_SPEED = 42; // px per second
  const AUTO_SCROLL_DELAY_MS = 2200;
  const AUTO_SCROLL_RESUME_MS = 4500;
  const rsvpSection = document.getElementById('rsvp');
  const scrollBtnWrap = document.getElementById('scroll-btn-wrap');
  const scrollToggleBtn = document.getElementById('scroll-toggle-btn');
  const iconScrollPause = document.getElementById('icon-scroll-pause');
  const iconScrollPlay = document.getElementById('icon-scroll-play');
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  let autoScrollActive = false;
  let autoScrollRaf = null;
  let autoScrollLastTs = 0;
  let autoScrollPos = 0;
  let autoScrollResumeTimer = null;
  let userInteractedWithRsvp = false;
  let manualPaused = false;

  function updateScrollBtn(active) {
    if (!scrollToggleBtn || !iconScrollPause || !iconScrollPlay) return;
    iconScrollPause.classList.toggle('hidden', !active);
    iconScrollPlay.classList.toggle('hidden', active);
    scrollToggleBtn.setAttribute(
      'aria-label',
      active ? 'إيقاف التمرير التلقائي' : 'تشغيل التمرير التلقائي'
    );
  }

  function stopAutoScroll() {
    autoScrollActive = false;
    if (autoScrollRaf) {
      cancelAnimationFrame(autoScrollRaf);
      autoScrollRaf = null;
    }
    clearTimeout(autoScrollResumeTimer);
    updateScrollBtn(false);
  }

  function stepAutoScroll(ts) {
    if (!autoScrollActive) return;
    if (autoScrollLastTs && Math.abs(window.scrollY - autoScrollPos) > 8) {
      pauseAutoScroll(false);
      return;
    }

    const dt = autoScrollLastTs ? Math.min(0.05, (ts - autoScrollLastTs) / 1000) : 0;
    autoScrollLastTs = ts;

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (autoScrollPos >= maxScroll - 1) {
      stopAutoScroll();
      return;
    }

    autoScrollPos = Math.min(maxScroll, autoScrollPos + AUTO_SCROLL_SPEED * dt);
    window.scrollTo({ top: autoScrollPos, behavior: 'instant' });
    autoScrollRaf = requestAnimationFrame(stepAutoScroll);
  }

  function startAutoScroll(force = false) {
    if (autoScrollActive || !coverClosed) return;
    if (!force && (userInteractedWithRsvp || manualPaused)) return;
    if (document.body.classList.contains('locked')) return;
    if (!force && prefersReducedMotion && prefersReducedMotion.matches) return;

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (window.scrollY >= maxScroll - 2) {
      if (force) {
        window.scrollTo({ top: 0, behavior: 'instant' });
      } else {
        return;
      }
    }

    autoScrollPos = window.scrollY;
    autoScrollLastTs = 0;
    autoScrollActive = true;
    updateScrollBtn(true);
    autoScrollRaf = requestAnimationFrame(stepAutoScroll);
  }

  function pauseAutoScroll(permanent = false) {
    stopAutoScroll();
    if (!permanent && coverClosed && !userInteractedWithRsvp && !manualPaused) {
      autoScrollResumeTimer = setTimeout(() => startAutoScroll(false), AUTO_SCROLL_RESUME_MS);
    }
  }

  if (scrollToggleBtn) {
    scrollToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (autoScrollActive) {
        manualPaused = true;
        pauseAutoScroll(true);
      } else {
        manualPaused = false;
        userInteractedWithRsvp = false;
        clearTimeout(autoScrollResumeTimer);
        startAutoScroll(true);
      }
    });
  }

  ['wheel', 'touchstart', 'keydown'].forEach((evt) => {
    window.addEventListener(
      evt,
      () => {
        if (coverClosed) pauseAutoScroll(false);
      },
      { passive: true }
    );
  });

  if (rsvpSection) {
    rsvpSection.addEventListener('pointerdown', () => {
      userInteractedWithRsvp = true;
      pauseAutoScroll(true);
    });
    rsvpSection.addEventListener('focusin', () => {
      userInteractedWithRsvp = true;
      pauseAutoScroll(true);
    });
  }

  const heroCta = document.querySelector('.hero-cta');
  if (heroCta) {
    heroCta.addEventListener('click', () => {
      userInteractedWithRsvp = true;
      pauseAutoScroll(true);
    });
  }

  // --- Cover open sequence ---
  function closeCover() {
    if (coverClosed) return;
    coverClosed = true;
    document.body.classList.remove('locked');
    cover.classList.add('fade-out');
    hero.classList.add('hero-ready');

    if (heroVideo && heroVideo.paused) {
      heroVideo.play().catch(() => {});
    }

    setTimeout(() => {
      cover.style.display = 'none';
    }, 800);

    if (scrollBtnWrap) {
      scrollBtnWrap.classList.add('visible');
      scrollBtnWrap.setAttribute('aria-hidden', 'false');
    }

    setTimeout(() => {
      startAutoScroll();
    }, AUTO_SCROLL_DELAY_MS);
  }

  function openCover() {
    if (coverOpened) return;
    coverOpened = true;
    cover.classList.add('opening');

    const fallbackTimer = setTimeout(closeCover, 5000);

    sealVideo.addEventListener(
      'ended',
      () => {
        clearTimeout(fallbackTimer);
        closeCover();
      },
      { once: true }
    );

    sealVideo.addEventListener(
      'error',
      () => {
        clearTimeout(fallbackTimer);
        closeCover();
      },
      { once: true }
    );

    const videoPromise = sealVideo.play();
    if (videoPromise && typeof videoPromise.catch === 'function') {
      videoPromise.catch(() => {
        clearTimeout(fallbackTimer);
        setTimeout(closeCover, 400);
      });
    }
  }

  cover.addEventListener('click', openCover);
  cover.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openCover();
    }
  });

  if (heroVideo) {
    heroVideo.muted = true;
    heroVideo.play().catch(() => {});
  }

  // --- IntersectionObserver scroll reveals ---
  const revealEls = document.querySelectorAll('.rv, .rvs');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  // --- Live Countdown to 12 January 2027 18:00 ---
  const targetDate = new Date('2027-01-12T18:00:00').getTime();
  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMinutes = document.getElementById('cd-minutes');
  const cdSeconds = document.getElementById('cd-seconds');
  const heartSeconds = document.getElementById('heart-seconds');
  let lastSecondsText = '';

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function updateCountdown() {
    const now = Date.now();
    const diff = Math.max(0, targetDate - now);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    const secondsText = pad2(seconds);
    cdDays.textContent = String(days);
    cdHours.textContent = pad2(hours);
    cdMinutes.textContent = pad2(minutes);
    cdSeconds.textContent = secondsText;

    if (heartSeconds && secondsText !== lastSecondsText && !(prefersReducedMotion && prefersReducedMotion.matches)) {
      lastSecondsText = secondsText;
      heartSeconds.classList.remove('beat');
      void heartSeconds.offsetWidth;
      heartSeconds.classList.add('beat');
    }
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  // --- Add to Calendar (.ics download) ---
  function downloadICS() {
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Ahmad and Farah Wedding//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:ahmad-farah-20270112@finca',
      'DTSTAMP:20261201T000000Z',
      'DTSTART:20270112T180000',
      'DTEND:20270112T230000',
      'SUMMARY:Ahmad & Farah Wedding',
      'LOCATION:قاعة إيليت بالاس — مقابل مخبز اليازجي',
      'DESCRIPTION:نتشرف بحضوركم حفل زفاف م. أحمد ود. فرح',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ahmad-farah-wedding.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  document.querySelectorAll('.js-add-calendar').forEach((btn) => {
    btn.addEventListener('click', downloadICS);
  });

  // --- RSVP Form ---
  const rsvpForm = document.getElementById('rsvp-form');
  const rsvpName = document.getElementById('rsvp-name');
  const attendingFields = document.getElementById('attending-fields');
  const rsvpGuests = document.getElementById('rsvp-guests');
  const rsvpMessage = document.getElementById('rsvp-message');
  const rsvpError = document.getElementById('rsvp-error');
  const rsvpYesState = document.getElementById('rsvp-yes-state');
  const rsvpNoState = document.getElementById('rsvp-no-state');

  const gateOverlay = document.getElementById('gate-overlay');
  const gatesVideo = document.getElementById('gates-video');

  document.querySelectorAll('input[name="attendance"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      attendingFields.classList.toggle('hidden', radio.value !== 'yes');
      rsvpError.classList.add('hidden');
      rsvpError.textContent = '';
    });
  });

  function showResultState(attendance, animate = true) {
    rsvpForm.classList.add('hidden');
    rsvpYesState.classList.add('hidden');
    rsvpNoState.classList.add('hidden');

    const target = attendance === 'yes' ? rsvpYesState : rsvpNoState;
    target.classList.remove('hidden', 'pop-in');
    if (animate) {
      void target.offsetWidth;
      target.classList.add('pop-in');
    }
  }

  function playGateTransition(onComplete) {
    let finished = false;
    let fadeStarted = false;
    let hasProgressed = false;

    gateOverlay.classList.remove('hidden', 'fading-to-ivory');
    gateOverlay.setAttribute('aria-hidden', 'false');

    function startIvoryFade() {
      if (fadeStarted) return;
      fadeStarted = true;
      clearTimeout(initialStallTimer);
      clearTimeout(maxSafetyTimer);
      gateOverlay.classList.add('fading-to-ivory');
      setTimeout(() => {
        if (finished) return;
        finished = true;
        gatesVideo.pause();
        gateOverlay.classList.add('hidden');
        gateOverlay.classList.remove('fading-to-ivory');
        gateOverlay.setAttribute('aria-hidden', 'true');
        onComplete();
      }, 1500);
    }

    const initialStallTimer = setTimeout(() => {
      if (!hasProgressed) startIvoryFade();
    }, 4000);
    const maxSafetyTimer = setTimeout(startIvoryFade, 12000);

    function onTimeUpdate() {
      if (gatesVideo.currentTime > 0.15) {
        hasProgressed = true;
        clearTimeout(initialStallTimer);
      }
      if (gatesVideo.duration && gatesVideo.duration - gatesVideo.currentTime <= 1.5) {
        gatesVideo.removeEventListener('timeupdate', onTimeUpdate);
        startIvoryFade();
      }
    }

    gatesVideo.currentTime = 0;
    gatesVideo.addEventListener('timeupdate', onTimeUpdate);
    gatesVideo.addEventListener(
      'ended',
      () => {
        gatesVideo.removeEventListener('timeupdate', onTimeUpdate);
        startIvoryFade();
      },
      { once: true }
    );
    gatesVideo.addEventListener(
      'error',
      () => {
        gatesVideo.removeEventListener('timeupdate', onTimeUpdate);
        startIvoryFade();
      },
      { once: true }
    );

    const p = gatesVideo.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        startIvoryFade();
      });
    }
  }

  rsvpForm.addEventListener('submit', (e) => {
    e.preventDefault();
    rsvpError.classList.add('hidden');
    rsvpError.textContent = '';

    const nameVal = rsvpName.value.trim();
    const checkedAttendance = document.querySelector('input[name="attendance"]:checked');

    if (!nameVal) {
      rsvpError.textContent = 'يرجى إدخال الاسم الكامل.';
      rsvpError.classList.remove('hidden');
      return;
    }

    if (!checkedAttendance) {
      rsvpError.textContent = 'يرجى اختيار إمكانية الحضور.';
      rsvpError.classList.remove('hidden');
      return;
    }

    const attendance = checkedAttendance.value;
    const payload = {
      name: nameVal,
      attendance,
      guests: attendance === 'yes' ? Math.max(1, parseInt(rsvpGuests.value, 10) || 1) : 0,
      message: rsvpMessage.value.trim(),
      savedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {}

    if (attendance === 'yes') {
      playGateTransition(() => {
        showResultState('yes', true);
      });
    } else {
      showResultState('no', true);
    }
  });

  document.querySelectorAll('.js-reset-rsvp').forEach((btn) => {
    btn.addEventListener('click', () => {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (_) {}
      rsvpForm.reset();
      attendingFields.classList.add('hidden');
      rsvpError.classList.add('hidden');
      rsvpYesState.classList.add('hidden');
      rsvpNoState.classList.add('hidden');
      rsvpForm.classList.remove('hidden');
    });
  });

  try {
    const savedRaw = localStorage.getItem(STORAGE_KEY);
    if (savedRaw) {
      const saved = JSON.parse(savedRaw);
      if (saved && (saved.attendance === 'yes' || saved.attendance === 'no')) {
        showResultState(saved.attendance, false);
      }
    }
  } catch (_) {}
})();
