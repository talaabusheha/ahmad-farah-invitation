(() => {
  'use strict';

  const STORAGE_KEY = 'finca_rsvp_reply_v2';

  const cover = document.getElementById('cover');
  const sealVideo = document.getElementById('seal-video');
  const hero = document.getElementById('hero');
  const heroVideo = document.getElementById('hero-video');

  let coverOpened = false;
  let coverClosed = false;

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

    cdDays.textContent = String(days);
    cdHours.textContent = pad2(hours);
    cdMinutes.textContent = pad2(minutes);
    cdSeconds.textContent = pad2(seconds);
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

  // --- RSVP Form & Companion Inputs ---
  const rsvpForm = document.getElementById('rsvp-form');
  const rsvpName = document.getElementById('rsvp-name');
  const attendingFields = document.getElementById('attending-fields');
  const rsvpGuests = document.getElementById('rsvp-guests');
  const companionsContainer = document.getElementById('companions-container');
  const rsvpOtherAllergies = document.getElementById('rsvp-other-allergies');
  const rsvpMessage = document.getElementById('rsvp-message');
  const rsvpError = document.getElementById('rsvp-error');
  const rsvpYesState = document.getElementById('rsvp-yes-state');
  const rsvpNoState = document.getElementById('rsvp-no-state');

  const gateOverlay = document.getElementById('gate-overlay');
  const gatesVideo = document.getElementById('gates-video');

  function renderCompanions() {
    let count = parseInt(rsvpGuests.value, 10);
    if (Number.isNaN(count) || count < 1) count = 1;
    if (count > 10) count = 10;

    const extra = count - 1;
    const existingValues = Array.from(companionsContainer.querySelectorAll('input')).map((i) => i.value);
    companionsContainer.innerHTML = '';

    for (let i = 0; i < extra; i++) {
      const wrap = document.createElement('div');
      wrap.className = 'form-group';

      const label = document.createElement('label');
      label.className = 'form-label';
      label.setAttribute('for', `companion-${i + 2}`);
      label.textContent = `الاسم الكامل للضيف ${i + 2}`;

      const input = document.createElement('input');
      input.type = 'text';
      input.id = `companion-${i + 2}`;
      input.name = `companion_${i + 2}`;
      input.className = 'form-input';
      input.placeholder = `أدخل اسم الضيف ${i + 2}`;
      if (existingValues[i]) input.value = existingValues[i];

      wrap.appendChild(label);
      wrap.appendChild(input);
      companionsContainer.appendChild(wrap);
    }
  }

  rsvpGuests.addEventListener('input', renderCompanions);
  rsvpGuests.addEventListener('change', renderCompanions);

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
      companions:
        attendance === 'yes'
          ? Array.from(companionsContainer.querySelectorAll('input')).map((i) => i.value.trim())
          : [],
      allergies:
        attendance === 'yes'
          ? Array.from(document.querySelectorAll('input[name="allergies"]:checked')).map((c) => c.value)
          : [],
      otherAllergies: attendance === 'yes' ? rsvpOtherAllergies.value.trim() : '',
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
      companionsContainer.innerHTML = '';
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
