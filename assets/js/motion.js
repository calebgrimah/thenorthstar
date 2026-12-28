(() => {
  // Interruptible toast with Sonner-style pause on hover & hidden tab
  let toastTimer = null;
  let toastRemaining = 0;
  let toastStartedAt = 0;
  const toastEl = document.getElementById('site-toast');

  function startToastTimer(duration) {
    clearTimeout(toastTimer);
    toastRemaining = duration;
    toastStartedAt = Date.now();
    toastTimer = setTimeout(() => {
      if (toastEl) toastEl.classList.remove('is-visible');
      toastRemaining = 0;
    }, duration);
  }

  function pauseToastTimer() {
    if (!toastRemaining || !toastTimer) return;
    clearTimeout(toastTimer);
    toastTimer = null;
    toastRemaining = Math.max(0, toastRemaining - (Date.now() - toastStartedAt));
  }

  function resumeToastTimer() {
    if (toastRemaining > 0 && !toastTimer && !document.hidden) {
      startToastTimer(toastRemaining);
    }
  }

  if (toastEl) {
    toastEl.addEventListener('mouseenter', pauseToastTimer);
    toastEl.addEventListener('mouseleave', resumeToastTimer);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pauseToastTimer();
      else resumeToastTimer();
    });
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    startToastTimer(2400);
  }

  // Blur-masked inline button label swap (emil-design-eng)
  function flashButtonLabel(btn, nextLabel, restoreMs = 1800) {
    if (!btn) return;
    const original = btn.dataset.originalLabel || btn.textContent;
    btn.dataset.originalLabel = original;
    clearTimeout(btn._swapTimer);
    btn.classList.add('is-swapping');
    setTimeout(() => {
      btn.textContent = nextLabel;
      btn.classList.remove('is-swapping');
    }, 90);
    btn._swapTimer = setTimeout(() => {
      btn.classList.add('is-swapping');
      setTimeout(() => {
        btn.textContent = original;
        btn.classList.remove('is-swapping');
      }, 90);
    }, restoreMs);
  }

  // Sticky header hairline on scroll + top-of-page Home active reset
  const header = document.getElementById('site-header');
  const navLinks = Array.from(document.querySelectorAll('.primary-nav a[data-nav-section]'));
  if (header) {
    const syncHeader = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
      if (window.scrollY < 80 && navLinks.length) {
        navLinks.forEach((link) => {
          link.classList.toggle('is-active', link.getAttribute('data-nav-section') === 'start');
        });
      }
    };
    window.addEventListener('scroll', syncHeader, { passive: true });
    syncHeader();
  }

  // Active section scroll-spy
  if (navLinks.length && 'IntersectionObserver' in window) {
    const sections = navLinks
      .map((a) => document.getElementById(a.getAttribute('data-nav-section')))
      .filter(Boolean);

    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('data-nav-section') === id);
          });
        });
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0.01 }
    );
    sections.forEach((sec) => spy.observe(sec));
  }

  // Theme toggle (Light / Ultra-Deep Obsidian Dark)
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem('northstar-theme', next);
      } catch {}
    });
  }

  // Mobile menu (Escape & outside-click dismissal)
  const menuBtn = document.getElementById('mobile-menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  if (menuBtn && mobileNav) {
    const closeMenu = (returnFocus = false) => {
      if (!mobileNav.classList.contains('is-open')) return;
      mobileNav.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
      if (returnFocus) menuBtn.focus();
    };
    menuBtn.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    mobileNav.querySelectorAll('a, button').forEach((item) => {
      item.addEventListener('click', () => closeMenu(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu(true);
    });
    document.addEventListener('click', (e) => {
      if (mobileNav.classList.contains('is-open') && !mobileNav.contains(e.target) && !menuBtn.contains(e.target)) {
        closeMenu(false);
      }
    });
  }

  // Project filtering with smooth sliding active indicator (transform-only)
  const filterBar = document.querySelector('.filter-tabs');
  const filterTabs = document.querySelectorAll('.filter-tab[data-filter]');
  const filterIndicator = document.querySelector('.filter-indicator');
  const filterRows = document.querySelectorAll('[data-project-category]');

  const moveFilterIndicator = (activeTab) => {
    if (!filterBar || !filterIndicator || !activeTab) return;
    const barRect = filterBar.getBoundingClientRect();
    const tabRect = activeTab.getBoundingClientRect();
    const x = tabRect.left - barRect.left;
    filterIndicator.style.transform = `translateX(${x}px) scaleX(${tabRect.width})`;
    filterIndicator.style.opacity = '1';
  };

  if (filterTabs.length && filterRows.length) {
    const initialActive = document.querySelector('.filter-tab.is-active');
    if (initialActive) {
      requestAnimationFrame(() => moveFilterIndicator(initialActive));
      window.addEventListener('resize', () => {
        const current = document.querySelector('.filter-tab.is-active');
        if (current) moveFilterIndicator(current);
      });
    }

    const tabList = Array.from(filterTabs);
    const activateTab = (tab) => {
      const selected = tab.getAttribute('data-filter');
      tabList.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      moveFilterIndicator(tab);
      filterRows.forEach((row) => {
        const cat = row.getAttribute('data-project-category');
        row.classList.toggle('is-hidden', selected !== 'all' && cat !== selected);
      });
    };

    tabList.forEach((tab, idx) => {
      tab.addEventListener('click', () => activateTab(tab));
      tab.addEventListener('keydown', (e) => {
        let nextIdx = -1;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabList.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabList.length) % tabList.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabList.length - 1;
        if (nextIdx !== -1) {
          e.preventDefault();
          tabList[nextIdx].focus();
          activateTab(tabList[nextIdx]);
        }
      });
    });
  }

  // Architecture & Booking <dialog> modals
  document.querySelectorAll('[data-case-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-case-modal');
      const dialog = id ? document.getElementById(id) : null;
      if (dialog && typeof dialog.showModal === 'function') dialog.showModal();
    });
  });

  document.querySelectorAll('.case-modal, .booking-modal').forEach((dialog) => {
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    const closeBtn = dialog.querySelector('[data-close-modal]');
    if (closeBtn) closeBtn.addEventListener('click', () => dialog.close());
  });

  // Functional Book A Call flow
  const bookingModal = document.getElementById('booking-modal');
  const bookingForm = document.getElementById('booking-form');
  const bookingConfirmed = document.getElementById('booking-confirmed');
  const bookingError = document.getElementById('booking-error');
  const dayChipsWrap = document.getElementById('booking-day-chips');

  const state = {
    topic: 'Senior Engineering Role',
    day: '',
    dayIso: '',
    time: '10:00 WAT',
    summaryText: '',
  };

  if (dayChipsWrap) {
    const days = [];
    const cursor = new Date();
    cursor.setDate(cursor.getDate() + 1);
    while (days.length < 4) {
      const dow = cursor.getDay();
      if (dow !== 0 && dow !== 6) {
        days.push({
          label: cursor.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
          iso: cursor.toISOString().slice(0, 10),
        });
      }
      cursor.setDate(cursor.getDate() + 1);
    }

    days.forEach((d, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(idx === 0));
      btn.className = 'booking-chip' + (idx === 0 ? ' is-selected' : '');
      btn.textContent = d.label;
      btn.dataset.value = d.label;
      btn.dataset.iso = d.iso;
      dayChipsWrap.appendChild(btn);
    });
    state.day = days[0].label;
    state.dayIso = days[0].iso;
  }

  document.querySelectorAll('[data-chip-group]').forEach((group) => {
    group.addEventListener('click', (e) => {
      const btn = e.target.closest('.booking-chip');
      if (!btn) return;
      const key = group.getAttribute('data-chip-group');
      group.querySelectorAll('.booking-chip').forEach((c) => {
        c.classList.remove('is-selected');
        c.setAttribute('aria-checked', 'false');
      });
      btn.classList.add('is-selected');
      btn.setAttribute('aria-checked', 'true');
      state[key] = btn.dataset.value || btn.textContent;
      if (key === 'day' && btn.dataset.iso) state.dayIso = btn.dataset.iso;
    });
  });

  document.querySelectorAll('[data-open-booking]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      if (bookingModal && typeof bookingModal.showModal === 'function') {
        if (bookingForm && bookingConfirmed) {
          bookingForm.hidden = false;
          bookingConfirmed.hidden = true;
        }
        bookingModal.showModal();
      }
    });
  });

  if (bookingForm && bookingConfirmed) {
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(bookingForm);
      const name = String(fd.get('name') || '').trim();
      const email = String(fd.get('email') || '').trim();
      const notes = String(fd.get('notes') || '').trim();

      if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (bookingError) {
          bookingError.textContent = 'Please enter your name and a valid email address.';
          bookingError.hidden = false;
        }
        return;
      }
      if (bookingError) bookingError.hidden = true;

      state.summaryText = [
        `Topic: ${state.topic}`,
        `When: ${state.day} · ${state.time}`,
        `From: ${name} (${email})`,
        notes ? `Notes: ${notes}` : null,
      ]
        .filter(Boolean)
        .join('\n');

      const card = document.getElementById('booking-summary-card');
      if (card) {
        card.innerHTML = '';
        [
          ['Topic', state.topic],
          ['Preferred Slot', `${state.day} · ${state.time}`],
          ['Contact', `${name} · ${email}`],
          notes ? ['Brief', notes] : null,
        ]
          .filter(Boolean)
          .forEach(([k, v]) => {
            const row = document.createElement('div');
            const strong = document.createElement('strong');
            strong.textContent = `${k}: `;
            row.appendChild(strong);
            row.appendChild(document.createTextNode(v));
            card.appendChild(row);
          });
      }

      const mailtoLink = document.getElementById('booking-mailto-link');
      if (mailtoLink) {
        const subject = encodeURIComponent(`Call Request: ${state.topic} — ${name}`);
        const body = encodeURIComponent(`Hi Caleb,\n\nI'd like to schedule a call.\n\n${state.summaryText}\n`);
        mailtoLink.href = `mailto:caleb.grimah@gmail.com?subject=${subject}&body=${body}`;
      }

      bookingForm.hidden = true;
      bookingConfirmed.hidden = false;
      showToast('Call details ready');
    });

    const resetBtn = document.getElementById('booking-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        bookingConfirmed.hidden = true;
        bookingForm.hidden = false;
      });
    }

    const copySummaryBtn = document.getElementById('booking-copy-btn');
    if (copySummaryBtn) {
      copySummaryBtn.addEventListener('click', async () => {
        if (!navigator.clipboard || !state.summaryText) return;
        try {
          await navigator.clipboard.writeText(state.summaryText);
          flashButtonLabel(copySummaryBtn, 'Copied');
          showToast('Booking summary copied');
        } catch {}
      });
    }

    const icsBtn = document.getElementById('booking-ics-btn');
    if (icsBtn) {
      icsBtn.addEventListener('click', () => {
        const datePart = (state.dayIso || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
        const hourMap = { '10:00 WAT': '090000Z', '14:00 WAT': '130000Z', '16:30 WAT': '153000Z' };
        const startTime = hourMap[state.time] || '130000Z';
        const endHour = String(Number(startTime.slice(0, 2)) + 1).padStart(2, '0');
        const endTime = endHour + startTime.slice(2);
        const ics = [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//thenorthstar//Booking//EN',
          'BEGIN:VEVENT',
          `UID:thenorthstar-${Date.now()}@thenorthstar.tech`,
          `DTSTAMP:${datePart}T080000Z`,
          `DTSTART:${datePart}T${startTime}`,
          `DTEND:${datePart}T${endTime}`,
          `SUMMARY:Call with Caleb Grimah — ${state.topic}`,
          `DESCRIPTION:${state.summaryText.replace(/\n/g, '\\n')}`,
          'END:VEVENT',
          'END:VCALENDAR',
        ].join('\r\n');

        const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'caleb-grimah-call.ics';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast('Calendar invite downloaded');
      });
    }
  }

  // Copy email button
  const copyBtn = document.getElementById('copy-email-btn');
  if (copyBtn && navigator.clipboard) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.getAttribute('data-email');
      if (!email) return;
      try {
        await navigator.clipboard.writeText(email);
        flashButtonLabel(copyBtn, 'Copied');
        showToast('Copied caleb.grimah@gmail.com');
      } catch {}
    });
  }

  // Clearly visible, smooth staggered scroll reveals (honoring prefers-reduced-motion)
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    const targets = Array.from(
      document.querySelectorAll('.work-card, .principle-card, .exp-item, .stack-item, .journal-entry, .bottom-split > section')
    );

    if (targets.length) {
      document.documentElement.classList.add('js-reveal-ready');
      targets.forEach((el) => el.setAttribute('data-reveal', 'pending'));

      const revealObs = new IntersectionObserver(
        (entries) => {
          let batch = 0;
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            revealObs.unobserve(entry.target);
            entry.target.style.setProperty('--reveal-delay', `${Math.min(batch * 65, 260)}ms`);
            batch += 1;
            entry.target.setAttribute('data-reveal', 'visible');
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
      );

      targets.forEach((el) => revealObs.observe(el));
    }
  }
})();
