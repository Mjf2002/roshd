/**
 * Module 4: RoshdUI — Presentation & Event Controller Layer
 * Cleanly separated from data storage and domain calculations.
 */
window.RoshdUI = (function (Store, Service, Reminders) {
  const faNum = new Intl.NumberFormat('fa-IR');

  const THEMES = [
    { id: 'emerald', name: 'زمردی رشد', desc: 'آرام، گیاهی و متعادل', swatch: '#0A6C58' },
    { id: 'navy', name: 'سرمه‌ای شب', desc: 'رسمی، عمیق و مینیمال', swatch: '#1E3A5F' },
    { id: 'rose', name: 'رز آرام', desc: 'گرم، لطیف و دلنشین', swatch: '#96425B' },
    { id: 'lilac', name: 'یاسی لطیف', desc: 'روشن، لطیف و دلنشین', swatch: '#8B5CF6' },
    { id: 'lavender', name: 'اسطوخودوس', desc: 'معنوی، آرامش‌بخش و مدرن', swatch: '#59478D' },
    { id: 'olive', name: 'زیتونی خاکی', desc: 'طبیعی، گرم و کلاسیک', swatch: '#4D6241' }
  ];

  function getActiveThemeId() {
    const data = Store.getData();
    const uid = data.activeUserId;
    if (uid && data.profiles[uid] && data.profiles[uid].theme) {
      return data.profiles[uid].theme;
    }
    return 'emerald';
  }

  function applyTheme(themeId) {
    const valid = THEMES.some((t) => t.id === themeId) ? themeId : 'emerald';
    document.documentElement.setAttribute('data-theme', valid);
    const meta = document.querySelector('meta[name="theme-color"]');
    const found = THEMES.find((t) => t.id === valid);
    if (meta && found) meta.setAttribute('content', found.swatch);
  }

  function getUserCheckStyle(uid) {
    const data = Store.getData();
    const target = uid || data.activeUserId || 'u1';
    return (data.profiles[target] && data.profiles[target].checkStyle) === 'heart' ? 'heart' : 'check';
  }

  function setUserCheckStyle(style) {
    const data = Store.getData();
    const uid = data.activeUserId || 'u1';
    const next = style === 'heart' ? 'heart' : 'check';
    if (data.profiles[uid]) {
      data.profiles[uid].checkStyle = next;
      data.profiles[uid].updatedAt = Date.now();
      Store.persist();
    }
    renderThemes();
    if (uiState.activeTab === 'today') renderTodayPanel();
    if (window.lucide) window.lucide.createIcons();
    showToast(next === 'heart' ? 'نماد تکمیل روی قلب قرمز تنظیم شد' : 'نماد تکمیل روی تیک استاندارد تنظیم شد');
  }

  function setUserTheme(themeId) {
    const data = Store.getData();
    const uid = data.activeUserId || 'u1';
    if (data.profiles[uid]) {
      data.profiles[uid].theme = themeId;
      data.profiles[uid].updatedAt = Date.now();
      Store.persist();
    }
    applyTheme(themeId);
    renderThemes();
    const found = THEMES.find((t) => t.id === themeId);
    if (found) showToast(`تم «${found.name}» برای شما فعال شد`);
  }

  function renderThemes() {
    const current = getActiveThemeId();
    const grid = document.getElementById('settingsThemeGrid');
    if (grid) {
      grid.innerHTML = THEMES.map(
        (t) => `
        <button type="button" data-pick-theme="${t.id}" class="flex flex-col items-center gap-1.5 p-2 rounded-2xl border transition-colors ${
          current === t.id ? 'border-emeraldBrand-600 bg-emeraldBrand-50/70' : 'border-transparent bg-appbg hover:bg-emeraldBrand-50/40'
        }">
          <span class="w-7 h-7 rounded-full flex items-center justify-center text-white shadow-sm" style="background:${t.swatch}">
            ${current === t.id ? '<i data-lucide="check" class="w-3.5 h-3.5" stroke-width="2.5"></i>' : ''}
          </span>
          <span class="text-[10px] font-bold text-[#2C3A36] truncate w-full text-center">${t.name.split(' ')[0]}</span>
        </button>
      `
      ).join('');
    }
    const list = document.getElementById('sheetThemeList');
    if (list) {
      list.innerHTML = THEMES.map(
        (t) => `
        <button type="button" data-pick-theme="${t.id}" class="w-full text-start px-3.5 py-3 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
          current === t.id ? 'border-emeraldBrand-600 bg-emeraldBrand-50/60' : 'border-transparent bg-appbg hover:bg-emeraldBrand-50/40'
        }">
          <div class="flex items-center gap-3">
            <span class="w-8 h-8 rounded-xl shrink-0 shadow-sm" style="background:${t.swatch}"></span>
            <div>
              <div class="text-[14px] font-bold text-[#192420]">${t.name}</div>
              <div class="text-[12px] text-[#64736E]">${t.desc}</div>
            </div>
          </div>
          ${current === t.id ? '<span class="text-[11px] font-bold text-emeraldBrand-700 bg-white px-2.5 py-1 rounded-lg">فعال</span>' : ''}
        </button>
      `
      ).join('');
    }
    const checkStyle = getUserCheckStyle();
    ['settingsCheckStyleRow', 'sheetCheckStyleRow'].forEach((elId) => {
      const box = document.getElementById(elId);
      if (!box) return;
      box.innerHTML = `
        <button type="button" data-pick-check-style="check" class="flex-1 h-9 rounded-xl text-[12px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
          checkStyle === 'check' ? 'bg-emeraldBrand-600 text-white shadow-sm' : 'bg-appbg text-[#52635E] hover:bg-emeraldBrand-50'
        }">
          <i data-lucide="check" class="w-3.5 h-3.5" stroke-width="2.5"></i>
          <span>تیک استاندارد</span>
        </button>
        <button type="button" data-pick-check-style="heart" class="flex-1 h-9 rounded-xl text-[12px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
          checkStyle === 'heart' ? 'bg-rose-500 text-white shadow-sm' : 'bg-appbg text-[#52635E] hover:bg-rose-50'
        }">
          <i data-lucide="heart" class="w-3.5 h-3.5 ${checkStyle === 'heart' ? 'fill-white' : 'fill-rose-500 text-rose-500'}" stroke-width="2"></i>
          <span>قلب قرمز</span>
        </button>
      `;
    });
  }

  const curJalali = Service.getCurrentJalali();
  const uiState = {
    activeTab: 'today', // 'today' | 'stats' | 'partner' | 'reminders' | 'settings'
    selectedDate: Store.getOffsetDateKey(0),
    filter: 'all', // 'all' | 'shared' | 'positive' | 'negative'
    logTargetHabitId: null,
    formPolarity: 'positive',
    formScope: 'shared',
    formMetric: 'boolean',
    formReminderTimes: ['21:00'],
    deferredInstallPrompt: null,
    statsPeriod: 'month', // 'month' | 'year'
    statsTarget: 'self', // 'self' | 'partner'
    statsYear: curJalali.jy,
    statsMonth: curJalali.jm,
    statsHabitId: 'all',
    statsSelectedDay: null
  };

  let snackTimer = null;
  const TIMER_STORAGE_KEY = 'roshd_active_timer_v1';
  let activeTimer = null; // { habitId, userId, dateKey, startedAt, accumulatedMs, paused, targetNotified }
  let timerTickHandle = null;

  function loadActiveTimer() {
    try {
      const raw = localStorage.getItem(TIMER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.habitId) activeTimer = parsed;
      }
    } catch (e) {}
  }

  function saveActiveTimer() {
    try {
      if (activeTimer) {
        localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(activeTimer));
      } else {
        localStorage.removeItem(TIMER_STORAGE_KEY);
      }
    } catch (e) {}
  }

  function getTimerElapsedMs() {
    if (!activeTimer) return 0;
    const base = Number(activeTimer.accumulatedMs) || 0;
    if (activeTimer.paused) return base;
    return base + Math.max(0, Date.now() - (Number(activeTimer.startedAt) || Date.now()));
  }

  function formatTimerClock(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const p2 = (n) => String(n).padStart(2, '0');
    const raw = hrs > 0 ? `${p2(hrs)}:${p2(mins)}:${p2(secs)}` : `${p2(mins)}:${p2(secs)}`;
    return toFaDigits(raw);
  }

  function formatDurationValue(minsVal) {
    const totalSec = Math.max(0, Math.round((Number(minsVal) || 0) * 60));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    if (totalSec === 0) return '۰ دقیقه';
    if (m === 0) return `${fmt(s)} ثانیه`;
    if (s === 0) return `${fmt(m)} دقیقه`;
    return `${fmt(m)} دقیقه و ${fmt(s)} ثانیه`;
  }

  function formatHabitLogged(habit, val) {
    if (habit && habit.metricType === 'duration') {
      return formatDurationValue(val);
    }
    return `${fmt(val)} ${esc(habit.unit)}`;
  }

  function renderActiveTimerBanner() {
    const card = document.getElementById('activeTimerCard');
    if (!card) return;
    const data = Store.getData();
    if (!activeTimer || !data.activeUserId || activeTimer.userId !== data.activeUserId) {
      card.classList.add('hidden');
      return;
    }
    const habit = data.habits.find((h) => h.id === activeTimer.habitId);
    if (!habit) {
      activeTimer = null;
      saveActiveTimer();
      card.classList.add('hidden');
      return;
    }

    card.classList.remove('hidden');
    const elapsedMs = getTimerElapsedMs();
    const elapsedMinsFloat = elapsedMs / 60000;
    const currentLog = Service.getLog(habit.id, activeTimer.userId, activeTimer.dateKey);
    const totalWithTimer = (Number(currentLog.value) || 0) + elapsedMinsFloat;
    const target = Math.max(1, Number(habit.targetValue) || 1);
    const pct = Math.min(100, Math.round((totalWithTimer / target) * 100));

    if (totalWithTimer >= target && !activeTimer.targetNotified) {
      activeTimer.targetNotified = true;
      saveActiveTimer();
      if (Reminders && typeof Reminders.playChime === 'function') Reminders.playChime();
      showToast(`هدف ${fmt(target)} دقیقه «${habit.title}» تکمیل شد! می‌توانید تایمر را متوقف و ثبت کنید.`);
    }

    document.getElementById('timerHabitTitle').textContent = habit.title;
    document.getElementById('timerClockDisplay').textContent = formatTimerClock(elapsedMs);
    document.getElementById('timerGoalSub').textContent =
      totalWithTimer >= target
        ? `هدف ${fmt(target)} دقیقه تکمیل شد!`
        : `هدف امروز: ${fmt(target)} دقیقه (ثبت‌شده: ${formatDurationValue(currentLog.value)})`;
    document.getElementById('timerProgressBar').style.transform = `scaleX(${pct / 100})`;

    const pauseBtn = document.getElementById('timerPauseResumeBtn');
    pauseBtn.textContent = activeTimer.paused ? 'ادامه' : 'مکث';
  }

  function ensureTimerTicker() {
    if (timerTickHandle) {
      clearInterval(timerTickHandle);
      timerTickHandle = null;
    }
    if (activeTimer && !activeTimer.paused) {
      timerTickHandle = setInterval(() => {
        renderActiveTimerBanner();
      }, 1000);
    }
  }

  function startHabitTimer(habitId) {
    const data = Store.getData();
    const uid = data.activeUserId;
    if (!uid) return;
    if (activeTimer && activeTimer.habitId === habitId) {
      if (activeTimer.paused) {
        activeTimer.paused = false;
        activeTimer.startedAt = Date.now();
        saveActiveTimer();
        ensureTimerTicker();
        renderActiveTimerBanner();
        showToast('تایمر ادامه یافت');
      } else {
        const card = document.getElementById('activeTimerCard');
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
    if (activeTimer && activeTimer.habitId !== habitId) {
      stopAndSaveHabitTimer(true);
    }
    activeTimer = {
      habitId,
      userId: uid,
      dateKey: uiState.selectedDate,
      startedAt: Date.now(),
      accumulatedMs: 0,
      paused: false,
      targetNotified: false
    };
    saveActiveTimer();
    ensureTimerTicker();
    render();
    const h = data.habits.find((x) => x.id === habitId);
    showToast(`تایمر «${h ? h.title : ''}» شروع شد`);
  }

  function togglePauseHabitTimer() {
    if (!activeTimer) return;
    if (activeTimer.paused) {
      activeTimer.paused = false;
      activeTimer.startedAt = Date.now();
    } else {
      activeTimer.accumulatedMs = getTimerElapsedMs();
      activeTimer.paused = true;
    }
    saveActiveTimer();
    ensureTimerTicker();
    renderActiveTimerBanner();
  }

  function stopAndSaveHabitTimer(silentSwitch) {
    if (!activeTimer) return;
    const elapsedMs = getTimerElapsedMs();
    const elapsedSec = Math.floor(elapsedMs / 1000);
    const { habitId, userId, dateKey } = activeTimer;
    const habit = Store.getData().habits.find((h) => h.id === habitId);

    activeTimer = null;
    saveActiveTimer();
    ensureTimerTicker();

    if (elapsedSec < 1) {
      render();
      if (!silentSwitch) showToast('تایمر متوقف شد');
      return;
    }

    const exactMins = elapsedSec / 60;
    Service.incrementDailyLog(habitId, userId, dateKey, exactMins);
    render();
    showToast(`${formatDurationValue(exactMins)} برای «${habit ? habit.title : 'عادت'}» ثبت شد`);
  }

  function cancelHabitTimer() {
    if (!activeTimer) return;
    activeTimer = null;
    saveActiveTimer();
    ensureTimerTicker();
    render();
    showToast('تایمر لغو شد');
  }

  function fmt(n) {
    return faNum.format(n);
  }

  function toFaDigits(str) {
    return String(str || '').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
  }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    const box = document.getElementById('snackbar');
    const txt = document.getElementById('snackbarText');
    if (!box || !txt) return;
    txt.textContent = msg;
    box.classList.remove('hidden');
    box.classList.add('flex');
    if (snackTimer) clearTimeout(snackTimer);
    snackTimer = setTimeout(() => {
      box.classList.add('hidden');
      box.classList.remove('flex');
    }, 3200);
  }

  function renderOnboarding() {
    const data = Store.getData();
    document.getElementById('onbPairCodeBadge').textContent = data.pairCode;
    document.getElementById('onbUser1Name').value = data.profiles.u1.name;
    document.getElementById('onbUser2Name').value = data.profiles.u2.name;
  }

  function renderTopBarAndHero() {
    const data = Store.getData();
    const uid = data.activeUserId;
    const partnerId = Service.getPartnerId(uid);

    // Sync dot & active user label (profile locked per device)
    const dot = document.getElementById('syncDot');
    const lbl = document.getElementById('syncStatusLabel');
    const myName = data.profiles[uid].name;
    if (Store.isCloudConnected()) {
      dot.className = 'w-2 h-2 rounded-full bg-emerald-500 inline-block';
      lbl.textContent = `${myName} · متصل به گیت‌هاب`;
    } else {
      dot.className = 'w-2 h-2 rounded-full bg-amber-400 inline-block';
      lbl.textContent = `${myName} · ذخیره محلی`;
    }

    // Latest cheer from partner
    const latestCheer = data.cheers.find((c) => c.toId === uid);
    const cheerBanner = document.getElementById('cheerBanner');
    if (latestCheer && uiState.activeTab === 'today') {
      cheerBanner.classList.remove('hidden');
      document.getElementById('cheerBannerText').textContent = `${data.profiles[partnerId].name}: «${latestCheer.text}»`;
      document.getElementById('cheerBannerTime').textContent = latestCheer.time;
    } else {
      cheerBanner.classList.add('hidden');
    }

    // Hero summary card (Today tab)
    const summary = Service.getDailySummary(uid, uiState.selectedDate);

    document.getElementById('heroCompletionHeadline').textContent =
      summary.total === 0
        ? 'هنوز عادتی ثبت نشده'
        : summary.remaining === 0
          ? 'همه عادت‌های امروز تکمیل شد'
          : `${fmt(summary.completed)} از ${fmt(summary.total)} عادت تکمیل شد`;

    document.getElementById('heroProgressFill').style.transform = `scaleX(${summary.percent / 100})`;
    document.getElementById('heroPercentBadge').textContent = `${fmt(summary.percent)}٪`;

    // 7-day strip inside hero
    const week = Service.getWeeklySeries(uid);
    document.getElementById('weekStrip').innerHTML = week
      .map((day) => {
        const selected = day.dateKey === uiState.selectedDate;
        return `
          <button
            type="button"
            data-select-date="${day.dateKey}"
            ${day.isFuture ? 'disabled' : ''}
            class="flex flex-col items-center py-1.5 px-1 rounded-xl transition-colors ${
              selected
                ? 'bg-white text-emeraldBrand-700 font-bold shadow-sm'
                : day.isFuture
                  ? 'bg-white/5 text-white/40 cursor-default'
                  : 'bg-white/10 text-white/90 hover:bg-white/20'
            }"
          >
            <span class="text-[10px] opacity-85">${day.dayShort}</span>
            <span class="text-[12px] font-bold mt-0.5">${fmt(day.dayNum)}</span>
            <span class="w-1.5 h-1.5 rounded-full mt-1 ${
              day.percent === 100 ? (selected ? 'bg-emeraldBrand-600' : 'bg-[#FFD57E]') : day.percent > 0 ? 'bg-emerald-300/80' : 'bg-white/25'
            }"></span>
          </button>
        `;
      })
      .join('');
  }

  function renderTabsVisibility() {
    const tabs = ['today', 'stats', 'partner', 'reminders', 'settings'];
    tabs.forEach((t) => {
      document.getElementById(`panel-${t}`).classList.toggle('hidden', uiState.activeTab !== t);
    });

    document.querySelectorAll('.nav-tab-btn').forEach((btn) => {
      const t = btn.getAttribute('data-tab');
      const active = t === uiState.activeTab;
      btn.className = `nav-tab-btn flex flex-col items-center justify-center gap-1 transition-colors ${
        active ? 'text-emeraldBrand-600 font-bold' : 'text-[#73847E] font-medium hover:text-[#1D2623]'
      }`;
    });

    document.getElementById('fabAddHabitWrap').classList.toggle('hidden', uiState.activeTab !== 'today');
  }

  function renderTodayPanel() {
    renderActiveTimerBanner();
    const data = Store.getData();
    const uid = data.activeUserId;
    const partnerId = Service.getPartnerId(uid);

    // Filter pills
    const filters = [
      { id: 'all', label: 'همه' },
      { id: 'shared', label: 'مشترک زوجی' },
      { id: 'personal', label: 'عادت فردی' },
      { id: 'positive', label: 'عادت‌های مثبت' },
      { id: 'negative', label: 'ترک عادت' }
    ];
    document.getElementById('todayFilterStrip').innerHTML = filters
      .map((f) => {
        const active = uiState.filter === f.id;
        return `<button type="button" data-filter="${f.id}" class="h-8 px-3 rounded-xl text-[12px] font-bold shrink-0 transition-colors ${
          active ? 'bg-emeraldBrand-600 text-white shadow-sm' : 'bg-white text-[#52635E] card-soft hover:bg-emeraldBrand-50'
        }">${f.label}</button>`;
      })
      .join('');

    const allHabits = Service.getHabitsForUser(uid);
    const filtered = allHabits.filter((h) => {
      if (uiState.filter === 'shared') return h.scope === 'shared';
      if (uiState.filter === 'personal') return h.scope === 'personal';
      if (uiState.filter === 'positive') return h.polarity === 'positive';
      if (uiState.filter === 'negative') return h.polarity === 'negative';
      return true;
    });

    const container = document.getElementById('todayHabitsList');
    const emptyEl = document.getElementById('todayEmptyState');

    if (filtered.length === 0) {
      container.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }
    emptyEl.classList.add('hidden');

    container.innerHTML = filtered
      .map((h) => {
        const log = Service.getLog(h.id, uid, uiState.selectedDate);
        const done = Service.isHabitCompleted(h, log);
        const pct = Service.getProgressPercent(h, log);
        const streak = Service.getStreak(h.id, uid);
        const isNeg = h.polarity === 'negative';
        const partnerDone =
          h.scope === 'shared'
            ? Service.isHabitCompleted(h, Service.getLog(h.id, partnerId, uiState.selectedDate))
            : false;

        const stepInc = h.metricType === 'duration' ? 5 : 1;

        return `
          <article class="bg-white rounded-2xl p-4 card-soft border ${
            done ? 'border-emeraldBrand-100 bg-emeraldBrand-50/20' : isNeg ? 'border-rose-100' : 'border-transparent'
          } space-y-3" data-habit-id="${esc(h.id)}">
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-start gap-3 min-w-0 flex-1">
                ${(() => {
                  const useHeart = getUserCheckStyle(uid) === 'heart';
                  if (h.metricType === 'boolean') {
                    const doneCls = useHeart
                      ? 'bg-rose-50 border-rose-500 text-rose-600'
                      : 'bg-emeraldBrand-600 border-emeraldBrand-600 text-white';
                    const idleCls = isNeg
                      ? 'border-rose-400 bg-rose-50/40 hover:bg-rose-50'
                      : 'border-[#B8C7C1] bg-white hover:border-emeraldBrand-600';
                    const doneIcon = useHeart
                      ? '<i data-lucide="heart" class="w-4 h-4 fill-rose-500 text-rose-500" stroke-width="2"></i>'
                      : '<i data-lucide="check" class="w-4 h-4" stroke-width="2.5"></i>';
                    return `<button type="button" data-action="toggle-bool" data-id="${esc(h.id)}" aria-label="ثبت تکمیل" class="mt-0.5 w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${done ? doneCls : idleCls}">${done ? doneIcon : ''}</button>`;
                  }
                  const badgeCls = done
                    ? (useHeart ? 'bg-rose-50 text-rose-600' : 'bg-emeraldBrand-600 text-white')
                    : isNeg
                      ? 'bg-rose-50 text-rose-600'
                      : 'bg-emeraldBrand-50 text-emeraldBrand-700';
                  const badgeIcon = done
                    ? (useHeart
                        ? '<i data-lucide="heart" class="w-4 h-4 fill-rose-500 text-rose-500" stroke-width="2"></i>'
                        : '<i data-lucide="check" class="w-4 h-4" stroke-width="2.5"></i>')
                    : `<i data-lucide="${h.metricType === 'duration' ? 'clock' : 'book-open'}" class="w-4 h-4" stroke-width="2"></i>`;
                  return `<div class="mt-0.5 w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${badgeCls}">${badgeIcon}</div>`;
                })()}

                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <h3 class="text-[15px] font-bold ${done ? 'text-emeraldBrand-800' : 'text-[#192420]'}"><bdi>${esc(h.title)}</bdi></h3>
                  </div>

                  <div class="flex items-center gap-1.5 flex-wrap mt-1.5">
                    <span class="text-[11px] font-bold px-2 py-0.5 rounded-lg ${
                      isNeg ? 'bg-rose-50 text-rose-700' : 'bg-emeraldBrand-50 text-emeraldBrand-700'
                    }">${isNeg ? 'ترک عادت' : 'عادت مثبت'}</span>
                    <span class="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-appbg text-[#52635E]">${
                      h.scope === 'shared' ? 'مشترک زوجی' : 'فردی'
                    }</span>
                    <span class="text-[11px] font-medium px-2 py-0.5 rounded-lg bg-appbg text-[#6D7C77]">شروع: ${esc(Service.formatJalaliDateKey(Service.getHabitStartDate(h)))}</span>
                    ${streak > 0 ? `<span class="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg">${fmt(streak)} روز پیاپی</span>` : ''}
                    ${h.reminderEnabled ? `<span class="text-[11px] text-[#758580] inline-flex items-center gap-0.5"><i data-lucide="bell" class="w-3 h-3"></i>${Service.getReminderTimes(h).map(toFaDigits).join(' · ')}</span>` : ''}
                  </div>
                </div>
              </div>

              <button type="button" data-action="edit-habit" data-id="${esc(h.id)}" aria-label="ویرایش عادت" class="w-8 h-8 rounded-xl text-[#8A9A95] hover:text-emeraldBrand-600 hover:bg-emeraldBrand-50 flex items-center justify-center shrink-0 transition-colors">
                <i data-lucide="pencil" class="w-4 h-4" stroke-width="1.8"></i>
              </button>
            </div>

            ${
              h.metricType !== 'boolean'
                ? `<div class="space-y-2 pt-1">
                    <div class="flex items-center justify-between text-[12px]">
                      <span class="font-bold text-[#33443F]">${h.metricType === 'duration' ? `${formatDurationValue(log.value)} از ${fmt(h.targetValue)} دقیقه` : `${fmt(log.value)} از ${fmt(h.targetValue)} ${esc(h.unit)}`}</span>
                      <span class="font-bold ${done ? 'text-emeraldBrand-600' : 'text-[#6D7C77]'}">${fmt(pct)}٪</span>
                    </div>
                    <div class="w-full h-2 rounded-full bg-appbg overflow-hidden">
                      <div class="h-full rounded-full ${done ? 'bg-emeraldBrand-600' : 'bg-emeraldBrand-500'} transition-[transform] duration-300 origin-right" style="transform: scaleX(${pct / 100})"></div>
                    </div>
                    <div class="flex items-center justify-between gap-2 pt-1">
                      <div class="flex flex-wrap items-center gap-1.5">
                        ${
                          h.metricType === 'duration'
                            ? `<button type="button" data-action="start-timer" data-id="${esc(h.id)}" class="h-8 px-3 rounded-xl ${
                                activeTimer && activeTimer.habitId === h.id
                                  ? 'bg-amber-500 text-white shadow-sm'
                                  : 'bg-emeraldBrand-600 hover:bg-emeraldBrand-700 text-white'
                              } text-[12px] font-bold inline-flex items-center gap-1 transition-colors">
                                <i data-lucide="${activeTimer && activeTimer.habitId === h.id ? 'timer' : 'play'}" class="w-3.5 h-3.5" stroke-width="2.2"></i>
                                <span>${activeTimer && activeTimer.habitId === h.id ? 'در حال اجرا' : 'شروع تایمر'}</span>
                              </button>`
                            : ''
                        }
                        <button type="button" data-action="inc-log" data-step="${stepInc}" data-id="${esc(h.id)}" class="h-8 px-3 rounded-xl ${
                          h.metricType === 'duration'
                            ? 'bg-emeraldBrand-50 hover:bg-emeraldBrand-100 text-emeraldBrand-800'
                            : 'bg-emeraldBrand-600 hover:bg-emeraldBrand-700 text-white'
                        } text-[12px] font-bold transition-colors">+${fmt(stepInc)} ${esc(h.unit)}</button>
                        <button type="button" data-action="open-log-sheet" data-id="${esc(h.id)}" class="h-8 px-3 rounded-xl bg-appbg hover:bg-emeraldBrand-50 text-[#33443F] text-[12px] font-bold transition-colors">مقدار دلخواه</button>
                      </div>
                      ${log.note ? `<span class="text-[11px] text-[#758580] truncate max-w-[120px]"><bdi>${esc(log.note)}</bdi></span>` : ''}
                    </div>
                  </div>`
                : `<div class="flex items-center justify-between pt-2 border-t border-[#EFF4F2] text-[12px]">
                    <span class="${done ? 'text-emeraldBrand-700 font-bold' : 'text-[#758580]'}">${
                      done ? (isNeg ? 'امروز با موفقیت پایبند ماندید' : 'تکمیل شد') : isNeg ? 'تیک بزنید اگر امروز پایبند ماندید' : 'در انتظار ثبت امروز'
                    }</span>
                    ${
                      h.scope === 'shared'
                        ? `<span class="text-[11px] font-semibold ${partnerDone ? 'text-emeraldBrand-600' : 'text-[#8A9A95]'}">${
                            partnerDone ? `${esc(data.profiles[partnerId].name)} انجام داد ✓` : `${esc(data.profiles[partnerId].name)} هنوز ثبت نکرده`
                          }</span>`
                        : ''
                    }
                  </div>`
            }
            ${(() => {
              const rp = Service.getHabitRewardPenalty(h, uid);
              if (!rp.hasRule) return '';
              const parts = [];
              if (rp.hasReward) {
                parts.push(
                  rp.rewardEarned
                    ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 font-bold">پاداش آزاد شد: ${esc(rp.rewardTitle)}</span>`
                    : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 font-semibold">پاداش (${fmt(rp.streak)}/${fmt(rp.rewardStreakDays)} روز): ${esc(rp.rewardTitle)}</span>`
                );
              }
              if (rp.penaltyAmount > 0) {
                parts.push(
                  rp.unpaidPenalty > 0
                    ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700 font-bold">جریمه معوق: ${fmt(rp.unpaidPenalty)} تومان</span>`
                    : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-appbg text-[#64736E] font-medium">جریمه غیبت: ${fmt(rp.penaltyAmount)} تومان</span>`
                );
              }
              return `<div class="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-[#F0F5F3] text-[11px]">${parts.join('')}</div>`;
            })()}
          </article>
        `;
      })
      .join('');
  }

  function renderStatsPanel() {
    const data = Store.getData();
    const selfId = data.activeUserId;
    const partnerId = Service.getPartnerId(selfId);
    const targetUserId = uiState.statsTarget === 'partner' ? partnerId : selfId;
    const selfName = data.profiles[selfId].name;
    const partnerName = data.profiles[partnerId].name;

    // Person toggle buttons
    const selfBtn = document.getElementById('statsSelfBtn');
    const partnerBtn = document.getElementById('statsPartnerBtn');
    selfBtn.textContent = selfName;
    partnerBtn.textContent = partnerName;
    selfBtn.className = `h-9 rounded-xl text-[12px] font-bold transition-colors truncate px-2 ${
      uiState.statsTarget === 'self' ? 'bg-emeraldBrand-600 text-white shadow-sm' : 'text-[#52635E] hover:bg-appbg'
    }`;
    partnerBtn.className = `h-9 rounded-xl text-[12px] font-bold transition-colors truncate px-2 ${
      uiState.statsTarget === 'partner' ? 'bg-emeraldBrand-600 text-white shadow-sm' : 'text-[#52635E] hover:bg-appbg'
    }`;

    // Period toggle buttons
    const monthBtn = document.getElementById('statsMonthBtn');
    const yearBtn = document.getElementById('statsYearBtn');
    monthBtn.className = `h-9 rounded-xl text-[13px] font-bold transition-colors ${
      uiState.statsPeriod === 'month' ? 'bg-white text-emeraldBrand-700 shadow-sm' : 'text-[#64736E]'
    }`;
    yearBtn.className = `h-9 rounded-xl text-[13px] font-bold transition-colors ${
      uiState.statsPeriod === 'year' ? 'bg-white text-emeraldBrand-700 shadow-sm' : 'text-[#64736E]'
    }`;

    // Habit filter dropdown
    const partnerOnlyShared = uiState.statsTarget === 'partner';
    const userHabits = Service.getHabitsForUser(targetUserId, partnerOnlyShared);
    if (uiState.statsHabitId !== 'all' && !userHabits.some((h) => h.id === uiState.statsHabitId)) {
      uiState.statsHabitId = 'all';
    }
    const habitSelect = document.getElementById('statsHabitFilter');
    habitSelect.innerHTML =
      `<option value="all">همه عادت‌ها (${fmt(userHabits.length)})</option>` +
      userHabits
        .map((h) => `<option value="${esc(h.id)}" ${uiState.statsHabitId === h.id ? 'selected' : ''}>${esc(h.title)}</option>`)
        .join('');

    const periodLabelEl = document.getElementById('statsPeriodLabel');
    const visualContainer = document.getElementById('statsVisualContainer');
    const breakdownContainer = document.getElementById('statsHabitBreakdown');
    const dayDetailBox = document.getElementById('statsDayDetail');

    if (uiState.statsPeriod === 'month') {
      const rep = Service.getMonthlyReport(targetUserId, uiState.statsYear, uiState.statsMonth, uiState.statsHabitId, partnerOnlyShared);
      periodLabelEl.textContent = `${rep.monthName} ${toFaDigits(rep.jy)}`;

      document.getElementById('statsKpi1Val').textContent = `${fmt(rep.avgPercent)}٪`;
      document.getElementById('statsKpi1Lbl').textContent = 'میانگین ماهانه';
      document.getElementById('statsKpi2Val').textContent = `${fmt(rep.activeDays)} روز`;
      document.getElementById('statsKpi2Lbl').textContent = 'روزهای فعال';
      document.getElementById('statsKpi3Val').textContent = `${fmt(rep.bestStreak)} روز`;
      document.getElementById('statsKpi3Lbl').textContent = 'بیشترین پیاپی';

      const weekHeaders = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
      let gridHtml = `<div class="grid grid-cols-7 gap-1.5 text-center mb-2">
        ${weekHeaders.map((w) => `<div class="text-[11px] font-bold text-[#758580]">${w}</div>`).join('')}
      </div><div class="grid grid-cols-7 gap-1.5">`;

      for (let i = 0; i < rep.startOffset; i++) {
        gridHtml += `<div class="h-9"></div>`;
      }

      rep.days.forEach((d) => {
        let cellCls = 'bg-appbg text-[#64736E]';
        if (d.isFuture) {
          cellCls = 'bg-[#F4F7F5] text-[#B4C2BD]';
        } else if (d.percent === 100 && d.total > 0) {
          cellCls = 'bg-emeraldBrand-600 text-white font-bold shadow-sm';
        } else if (d.percent >= 50) {
          cellCls = 'bg-emeraldBrand-500/70 text-white font-bold';
        } else if (d.percent > 0 || d.anyActivity) {
          cellCls = 'bg-emeraldBrand-50 text-emeraldBrand-700 font-bold border border-emeraldBrand-600/25';
        }

        const todayRing = d.isToday ? 'ring-2 ring-offset-1 ring-emeraldBrand-600' : '';
        const selRing = uiState.statsSelectedDay === d.dateKey ? 'ring-2 ring-[#1D2623]' : '';

        gridHtml += `
          <button
            type="button"
            data-stats-day="${d.dateKey}"
            ${d.isFuture ? 'disabled' : ''}
            class="h-9 rounded-xl text-[12px] flex flex-col items-center justify-center transition-all ${cellCls} ${todayRing} ${selRing} ${d.isFuture ? 'cursor-default' : 'cursor-pointer hover:opacity-90'}"
            title="${fmt(d.jd)} ${rep.monthName} — ${fmt(d.percent)}٪"
          >
            <span>${fmt(d.jd)}</span>
          </button>
        `;
      });

      gridHtml += `</div>
      <div class="flex items-center justify-between mt-3 pt-2.5 border-t border-[#EDF3F0] text-[11px] text-[#64736E]">
        <span>کمتر</span>
        <div class="flex items-center gap-1.5">
          <span class="w-3.5 h-3.5 rounded bg-appbg border border-[#DCE5E1]" title="۰٪"></span>
          <span class="w-3.5 h-3.5 rounded bg-emeraldBrand-50 border border-emeraldBrand-600/25" title="جزئی"></span>
          <span class="w-3.5 h-3.5 rounded bg-emeraldBrand-500/70" title="بیش از ۵۰٪"></span>
          <span class="w-3.5 h-3.5 rounded bg-emeraldBrand-600" title="۱۰۰٪ کامل"></span>
        </div>
        <span>کامل</span>
      </div>`;

      visualContainer.innerHTML = gridHtml;

      // Selected day detail bar
      const selDayObj = rep.days.find((d) => d.dateKey === uiState.statsSelectedDay && !d.isFuture);
      if (selDayObj) {
        dayDetailBox.classList.remove('hidden');
        dayDetailBox.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <div>
              <div class="text-[13px] font-bold text-[#1B2522]">${fmt(selDayObj.jd)} ${rep.monthName} ${toFaDigits(rep.jy)}</div>
              <div class="text-[12px] text-[#64736E] mt-0.5">${fmt(selDayObj.completed)} از ${fmt(selDayObj.total)} عادت کامل (${fmt(selDayObj.percent)}٪)</div>
            </div>
            ${
              targetUserId === selfId
                ? `<button type="button" data-jump-date="${selDayObj.dateKey}" class="h-8 px-3 rounded-xl bg-emeraldBrand-600 text-white text-[12px] font-bold shrink-0">ویرایش این روز</button>`
                : ''
            }
          </div>
        `;
      } else {
        dayDetailBox.classList.add('hidden');
      }

      renderStatsBreakdown(breakdownContainer, rep.habitBreakdown);
    } else {
      const rep = Service.getYearlyReport(targetUserId, uiState.statsYear, uiState.statsHabitId, partnerOnlyShared);
      periodLabelEl.textContent = `سال ${toFaDigits(rep.jy)}`;
      dayDetailBox.classList.add('hidden');

      document.getElementById('statsKpi1Val').textContent = `${fmt(rep.avgPercent)}٪`;
      document.getElementById('statsKpi1Lbl').textContent = 'میانگین سالانه';
      document.getElementById('statsKpi2Val').textContent = `${fmt(rep.totalActiveDays)} روز`;
      document.getElementById('statsKpi2Lbl').textContent = 'مجموع روز فعال';
      document.getElementById('statsKpi3Val').textContent = rep.bestMonth ? rep.bestMonth.monthName : '—';
      document.getElementById('statsKpi3Lbl').textContent = 'بهترین ماه';

      visualContainer.innerHTML = `
        <div class="text-[12px] text-[#64736E] mb-3">برای دیدن تقویم جزئیات، روی هر ماه ضربه بزنید:</div>
        <div class="grid grid-cols-6 gap-2 items-end">
          ${rep.months
            .map((m) => {
              const barH = Math.max(8, Math.round((m.avgPercent / 100) * 68));
              const hasData = m.elapsedDays > 0 && m.activeDays > 0;
              return `
                <button
                  type="button"
                  data-stats-open-month="${m.jm}"
                  class="flex flex-col items-center gap-1 group"
                  title="${m.monthName}: ${fmt(m.avgPercent)}٪ (${fmt(m.activeDays)} روز فعال)"
                >
                  <span class="text-[10px] font-bold ${hasData ? 'text-emeraldBrand-700' : 'text-[#9BA9A4]'}">${hasData ? fmt(m.avgPercent) + '٪' : '۰'}</span>
                  <div class="w-full h-[70px] rounded-xl bg-appbg flex items-end p-1 group-hover:ring-1 group-hover:ring-emeraldBrand-600/40 transition-all">
                    <div class="w-full rounded-lg transition-all ${
                      m.avgPercent >= 75 ? 'bg-emeraldBrand-600' : m.avgPercent > 0 ? 'bg-emeraldBrand-500/75' : 'bg-[#D6E1DD]'
                    }" style="height:${barH}px"></div>
                  </div>
                  <span class="text-[10px] font-semibold text-[#52635E] truncate w-full text-center">${m.shortName}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      `;

      renderStatsBreakdown(breakdownContainer, rep.habitBreakdown);
    }

    renderAccountabilityBox(targetUserId, partnerOnlyShared, targetUserId === selfId);
  }

  function renderAccountabilityBox(targetUserId, sharedOnly, canSettle) {
    const box = document.getElementById('statsAccountabilityBox');
    if (!box) return;
    const acc = Service.getAccountabilitySummary(targetUserId, sharedOnly);
    if (!acc.items.length) {
      box.innerHTML = `<div class="text-[12px] text-[#6D7C77] leading-relaxed">هنوز برای هیچ عادتی پاداش یا جریمه تعریف نکرده‌اید. هنگام ایجاد یا ویرایش عادت می‌توانید مبلغ جریمه روزانه و پاداش استمرار (مثلاً چله ۴۰ روزه) تعیین کنید.</div>`;
      return;
    }

    const headerHtml = `
      <div class="grid grid-cols-2 gap-2 mb-3">
        <div class="p-3 rounded-2xl ${acc.totalUnpaidPenalty > 0 ? 'bg-rose-50 border border-rose-200/70' : 'bg-appbg'}">
          <div class="text-[11px] text-[#64736E]">جریمه تسویه‌نشده</div>
          <div class="text-[15px] font-extrabold mt-0.5 ${acc.totalUnpaidPenalty > 0 ? 'text-rose-700' : 'text-[#1B2522]'}">${fmt(acc.totalUnpaidPenalty)} تومان</div>
          ${acc.totalSettledPenalty > 0 ? `<div class="text-[10px] text-[#64736E] mt-0.5">تسویه‌شده قبلی: ${fmt(acc.totalSettledPenalty)} تومان</div>` : ''}
        </div>
        <div class="p-3 rounded-2xl bg-amber-50/80 border border-amber-200/60">
          <div class="text-[11px] text-amber-900/80">پاداش‌های کسب‌شده</div>
          <div class="text-[15px] font-extrabold text-amber-800 mt-0.5">${fmt(acc.earnedRewardsCount)} پاداش</div>
          <div class="text-[10px] text-amber-900/70 mt-0.5">بر اساس روزهای مستمر</div>
        </div>
      </div>
      ${
        canSettle && acc.totalUnpaidPenalty > 0
          ? `<button type="button" id="settleAllPenaltiesBtn" class="w-full h-9 mb-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[12px] font-bold transition-colors">ثبت تسویه کل جریمه (${fmt(acc.totalUnpaidPenalty)} تومان)</button>`
          : ''
      }
    `;

    const itemsHtml = acc.items
      .map(({ habit, status }) => {
        return `
          <div class="p-3 rounded-2xl bg-appbg/80 space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div class="text-[13px] font-bold text-[#1B2522] truncate">${esc(habit.title)}</div>
              ${
                status.unpaidPenalty > 0
                  ? `<span class="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-rose-100 text-rose-700 shrink-0">${fmt(status.unpaidPenalty)} تومان (${fmt(status.missedDays)} روز)</span>`
                  : status.penaltyAmount > 0
                    ? `<span class="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-emeraldBrand-50 text-emeraldBrand-700 shrink-0">بدون جریمه</span>`
                    : ''
              }
            </div>
            ${
              status.hasReward
                ? `<div class="space-y-1">
                    <div class="flex items-center justify-between text-[11px]">
                      <span class="font-semibold text-amber-900">پاداش: ${esc(status.rewardTitle)}</span>
                      <span class="font-bold ${status.rewardEarned ? 'text-emeraldBrand-700' : 'text-amber-800'}">${
                        status.rewardEarned ? 'کسب شد ✓' : `${fmt(status.streak)} از ${fmt(status.rewardStreakDays)} روز`
                      }</span>
                    </div>
                    <div class="h-1.5 rounded-full bg-amber-100 overflow-hidden">
                      <div class="h-full rounded-full ${status.rewardEarned ? 'bg-emeraldBrand-600' : 'bg-amber-500'}" style="width:${status.rewardPercent}%"></div>
                    </div>
                  </div>`
                : ''
            }
          </div>
        `;
      })
      .join('');

    box.innerHTML = headerHtml + `<div class="space-y-2">${itemsHtml}</div>`;
  }

  function renderStatsBreakdown(container, items) {
    if (!items.length) {
      container.innerHTML = `<div class="text-center py-5 text-[13px] text-[#6D7C77]">عادتی برای نمایش آمار وجود ندارد.</div>`;
      return;
    }
    container.innerHTML = items
      .map((item) => {
        const h = item.habit;
        const isNeg = h.polarity === 'negative';
        const totalDisplay =
          h.metricType === 'boolean'
            ? `${fmt(item.completedDays)} روز کامل`
            : `مجموع: ${formatHabitLogged(h, item.totalValue)} (${fmt(item.completedDays)} روز کامل)`;
        return `
          <div class="p-3 rounded-2xl bg-appbg/80 space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="text-[13px] font-bold text-[#1B2522] truncate">${esc(h.title)}</div>
                <div class="text-[11px] text-[#64736E] mt-0.5">شروع: ${esc(Service.formatJalaliDateKey(Service.getHabitStartDate(h)))} · ${totalDisplay}</div>
              </div>
              <span class="text-[12px] font-bold px-2 py-0.5 rounded-lg shrink-0 ${
                item.rate >= 70 ? 'bg-emeraldBrand-50 text-emeraldBrand-700' : isNeg ? 'bg-rose-50 text-rose-700' : 'bg-white text-[#52635E]'
              }">${fmt(item.rate)}٪</span>
            </div>
            <div class="h-1.5 rounded-full bg-[#DCE6E2] overflow-hidden">
              <div class="h-full rounded-full ${isNeg ? 'bg-rose-500' : 'bg-emeraldBrand-600'}" style="width:${item.rate}%"></div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderPartnerPanel() {
    const data = Store.getData();
    const uid = data.activeUserId;
    const partnerId = Service.getPartnerId(uid);
    const partnerName = data.profiles[partnerId].name;
    const partnerSummary = Service.getDailySummary(partnerId, uiState.selectedDate, true);
    const partnerWeek = Service.getWeeklySeries(partnerId, true);
    const presets = Service.getCheerPresets();
    const cheersRow = document.getElementById('partnerCheersRow');
    if (cheersRow) {
      cheersRow.innerHTML = presets
        .map(
          (text, idx) => `
            <div class="inline-flex items-center rounded-xl bg-emeraldBrand-50 text-emeraldBrand-800 overflow-hidden">
              <button type="button" data-cheer="${esc(text)}" class="px-3 py-1.5 text-[12px] font-bold hover:bg-emeraldBrand-100 transition-colors">${esc(text)}</button>
              ${
                presets.length > 1
                  ? `<button type="button" data-del-cheer-preset="${idx}" aria-label="حذف جمله آماده" class="px-2 py-1.5 text-[12px] text-emeraldBrand-700/60 hover:text-rose-600 hover:bg-rose-50 transition-colors">×</button>`
                  : ''
              }
            </div>
          `
        )
        .join('');
    }

    const partnerHabits = Service.getHabitsForUser(partnerId, true);

    document.getElementById('partnerNameHeading').textContent = `پیشرفت ${partnerName}`;
    document.getElementById('partnerCodeDisplay').textContent = data.pairCode;
    document.getElementById('partnerPercentText').textContent = `${fmt(partnerSummary.percent)}٪`;
    document.getElementById('partnerCountText').textContent = `${fmt(partnerSummary.completed)} از ${fmt(partnerSummary.total)} عادت تکمیل شده`;
    document.getElementById('partnerProgressBar').style.transform = `scaleX(${partnerSummary.percent / 100})`;

    // Partner 7-day mini bar chart
    document.getElementById('partnerWeekChart').innerHTML = partnerWeek
      .map((d) => {
        const hPx = Math.max(8, Math.round((d.percent / 100) * 56));
        return `
          <div class="flex-1 flex flex-col items-center gap-1.5">
            <div class="w-full h-14 bg-appbg rounded-xl flex items-end justify-center p-1">
              <div class="w-full rounded-lg ${d.percent >= 80 ? 'bg-emeraldBrand-600' : d.percent > 0 ? 'bg-emeraldBrand-500/70' : 'bg-[#D6E1DD]'}" style="height:${hPx}px"></div>
            </div>
            <span class="text-[10px] font-semibold text-[#64736E]">${d.dayShort}</span>
          </div>
        `;
      })
      .join('');

    // Partner habits list
    document.getElementById('partnerHabitsList').innerHTML = partnerHabits
      .map((h) => {
        const log = Service.getLog(h.id, partnerId, uiState.selectedDate);
        const done = Service.isHabitCompleted(h, log);
        const streak = Service.getStreak(h.id, partnerId);
        const detail =
          h.metricType === 'boolean'
            ? done
              ? 'انجام شده'
              : 'هنوز ثبت نشده'
            : `${fmt(log.value)} از ${fmt(h.targetValue)} ${esc(h.unit)}`;

        return `
          <div class="bg-white rounded-2xl px-4 py-3 card-soft flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                done ? 'bg-emeraldBrand-600 text-white' : 'bg-appbg text-[#8A9A95]'
              }">
                <i data-lucide="${done ? 'check' : 'clock'}" class="w-4 h-4" stroke-width="2"></i>
              </div>
              <div class="min-w-0">
                <div class="text-[14px] font-bold text-[#192420] truncate"><bdi>${esc(h.title)}</bdi></div>
                <div class="text-[12px] text-[#6D7C77] mt-0.5">${detail}${streak > 0 ? ` · ${fmt(streak)} روز پیاپی` : ''} · شروع: ${esc(Service.formatJalaliDateKey(Service.getHabitStartDate(h)))}</div>
              </div>
            </div>
            <span class="text-[11px] font-bold px-2.5 py-1 rounded-xl shrink-0 ${
              done ? 'bg-emeraldBrand-50 text-emeraldBrand-700' : 'bg-appbg text-[#6D7C77]'
            }">${h.scope === 'shared' ? 'مشترک' : 'فردی'}</span>
          </div>
        `;
      })
      .join('');
  }

  function renderRemindersPanel() {
    const uid = Store.getData().activeUserId;
    const perm = Reminders.getPermission();
    const statusText = document.getElementById('notifPermissionStatus');
    const reqBtn = document.getElementById('requestNotifBtn');

    if (perm === 'granted') {
      statusText.textContent = Reminders.isNativeAndroid()
        ? 'اعلان مستقل اپلیکیشن اندروید فعال است؛ حتی وقتی برنامه بسته باشد سر ساعت یادآوری می‌شود.'
        : 'اعلان‌های مرورگر فعال هستند و در زمان مقرر یادآوری ارسال می‌شود.';
      reqBtn.textContent = Reminders.isNativeAndroid() ? 'اپ اندروید فعال ✓' : 'اعلان فعال است ✓';
      reqBtn.className = 'h-10 px-4 rounded-xl bg-emeraldBrand-50 text-emeraldBrand-700 text-[13px] font-bold';
    } else if (perm === 'denied') {
      statusText.textContent = 'دسترسی اعلان در مرورگر مسدود شده است؛ یادآوری‌ها داخل خود برنامه نمایش داده می‌شوند.';
      reqBtn.textContent = 'مسدود شده در مرورگر';
      reqBtn.className = 'h-10 px-4 rounded-xl bg-rose-50 text-rose-700 text-[13px] font-bold';
    } else {
      statusText.textContent = 'برای دریافت یادآوری روزانه در زمان مقرر، دسترسی اعلان مرورگر را فعال کنید.';
      reqBtn.textContent = 'فعال‌سازی اعلان';
      reqBtn.className = 'h-10 px-4 rounded-xl bg-emeraldBrand-600 hover:bg-emeraldBrand-700 text-white text-[13px] font-bold transition-colors';
    }

    const habits = Service.getHabitsForUser(uid)
      .slice()
      .sort((a, b) => (a.reminderTime || '99:99').localeCompare(b.reminderTime || '99:99'));

    document.getElementById('remindersList').innerHTML = habits
      .map(
        (h) => `
        <div class="bg-white rounded-2xl px-4 py-3.5 card-soft flex items-center justify-between gap-3">
          <div class="min-w-0 flex-1">
            <div class="text-[14px] font-bold text-[#192420] truncate"><bdi>${esc(h.title)}</bdi></div>
            <div class="text-[12px] text-[#6D7C77] mt-0.5 flex items-center gap-2">
              <span>ساعت ${Service.getReminderTimes(h).map(toFaDigits).join('، ')}</span>
              <span>·</span>
              <span>${h.polarity === 'negative' ? 'ترک عادت' : 'عادت مثبت'}</span>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-action="edit-reminder-times"
              data-id="${esc(h.id)}"
              title="افزودن یا ویرایش ساعت‌های یادآوری"
              class="h-9 px-2.5 rounded-xl bg-appbg hover:bg-emeraldBrand-50 text-[#33443F] text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
            >
              <i data-lucide="clock" class="w-3.5 h-3.5" stroke-width="2"></i>
              <span>ساعت‌ها</span>
            </button>
            <button
              type="button"
              data-action="export-ics"
              data-id="${esc(h.id)}"
              title="ثبت در تقویم/آلارم گوشی (حتی وقتی برنامه بسته است)"
              class="h-9 px-2.5 rounded-xl bg-emeraldBrand-50 hover:bg-emeraldBrand-100 text-emeraldBrand-700 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
            >
              <i data-lucide="calendar-plus" class="w-3.5 h-3.5" stroke-width="2"></i>
              <span>تقویم</span>
            </button>
            <button
              type="button"
              data-action="toggle-reminder"
              data-id="${esc(h.id)}"
              aria-pressed="${String(Boolean(h.reminderEnabled))}"
              class="h-9 px-3 rounded-xl text-[12px] font-bold transition-colors ${
                h.reminderEnabled ? 'bg-emeraldBrand-600 text-white' : 'bg-appbg text-[#64736E]'
              }"
            >
              ${h.reminderEnabled ? 'روشن' : 'خاموش'}
            </button>
          </div>
        </div>
      `
      )
      .join('');
  }

  function renderSettingsPanel() {
    const data = Store.getData();
    const cfg = Store.getSyncConfig();
    document.getElementById('settingsPairCodeInput').value = data.pairCode;
    document.getElementById('ghTokenInput').value = cfg.token || '';
    document.getElementById('ghGistIdInput').value = cfg.gistId || '';
    const statusBox = document.getElementById('ghSyncBadge');
    if (Store.isCloudConnected()) {
      statusBox.textContent = 'متصل به گیت‌هاب ✓';
      statusBox.className = 'text-[11px] font-bold px-2.5 py-1 rounded-xl bg-emeraldBrand-50 text-emeraldBrand-700';
    } else {
      statusBox.textContent = 'ذخیره محلی';
      statusBox.className = 'text-[11px] font-bold px-2.5 py-1 rounded-xl bg-amber-50 text-amber-700';
    }
  }

  function renderHabitFormControls() {
    const posBtn = document.getElementById('formPolPosBtn');
    const negBtn = document.getElementById('formPolNegBtn');
    posBtn.className =
      uiState.formPolarity === 'positive'
        ? 'rounded-xl text-[13px] font-bold bg-emeraldBrand-600 text-white shadow-sm transition-colors'
        : 'rounded-xl text-[13px] font-semibold text-[#5B6B66] transition-colors';
    negBtn.className =
      uiState.formPolarity === 'negative'
        ? 'rounded-xl text-[13px] font-bold bg-rose-600 text-white shadow-sm transition-colors'
        : 'rounded-xl text-[13px] font-semibold text-[#5B6B66] transition-colors';

    const shBtn = document.getElementById('formScopeSharedBtn');
    const peBtn = document.getElementById('formScopePersonalBtn');
    shBtn.className =
      uiState.formScope === 'shared'
        ? 'rounded-xl text-[13px] font-bold bg-white text-emeraldBrand-700 shadow-sm transition-colors'
        : 'rounded-xl text-[13px] font-semibold text-[#5B6B66] transition-colors';
    peBtn.className =
      uiState.formScope === 'personal'
        ? 'rounded-xl text-[13px] font-bold bg-white text-emeraldBrand-700 shadow-sm transition-colors'
        : 'rounded-xl text-[13px] font-semibold text-[#5B6B66] transition-colors';

    document.querySelectorAll('[data-metric-choice]').forEach((btn) => {
      const m = btn.getAttribute('data-metric-choice');
      btn.className =
        m === uiState.formMetric
          ? 'h-10 rounded-xl text-[12px] font-bold bg-emeraldBrand-600 text-white shadow-sm transition-colors'
          : 'h-10 rounded-xl text-[12px] font-semibold bg-appbg text-[#52635E] transition-colors';
    });

    const quantFields = document.getElementById('quantitativeFields');
    const unitWrap = document.getElementById('unitFieldWrap');
    quantFields.classList.toggle('hidden', uiState.formMetric === 'boolean');
    unitWrap.classList.toggle('hidden', uiState.formMetric !== 'count');
  }

  function renderFormReminderTimes() {
    const list = document.getElementById('habitReminderTimesList');
    if (!list) return;
    const times = uiState.formReminderTimes || ['08:00'];
    list.innerHTML = times
      .map(
        (t, idx) => `
        <span class="inline-flex items-center gap-1 bg-white border border-[#DCE6E2] rounded-xl px-2.5 py-1 text-[12px] font-bold text-[#192420]">
          <span dir="ltr">${toFaDigits(t)}</span>
          ${
            times.length > 1
              ? `<button type="button" data-del-form-time="${idx}" aria-label="حذف ساعت" class="text-[#7B8B86] hover:text-rose-600 px-0.5">×</button>`
              : ''
          }
        </span>
      `
      )
      .join('');
  }

  function syncHabitStartDayOptions(jy, jm, selectedDay) {
    const daySel = document.getElementById('habitStartDaySelect');
    if (!daySel) return;
    const maxDays = Service.getJalaliMonthLength(jy, jm);
    const clamped = Math.min(Math.max(1, Number(selectedDay) || 1), maxDays);
    let html = '';
    for (let d = 1; d <= maxDays; d++) {
      html += `<option value="${d}"${d === clamped ? ' selected' : ''}>${fmt(d)}</option>`;
    }
    daySel.innerHTML = html;
  }

  function setHabitStartDateInputs(dateKey) {
    const j = Service.dateKeyToJalali(dateKey);
    const yInp = document.getElementById('habitStartYearInput');
    const mSel = document.getElementById('habitStartMonthSelect');
    if (yInp) yInp.value = String(j.jy);
    if (mSel) mSel.value = String(j.jm);
    syncHabitStartDayOptions(j.jy, j.jm, j.jd);
  }

  function readHabitStartDateInputs() {
    const cur = Service.getCurrentJalali();
    const yInp = document.getElementById('habitStartYearInput');
    const mSel = document.getElementById('habitStartMonthSelect');
    const dSel = document.getElementById('habitStartDaySelect');
    const jy = Math.min(1450, Math.max(1380, Number(yInp && yInp.value) || cur.jy));
    const jm = Math.min(12, Math.max(1, Number(mSel && mSel.value) || cur.jm));
    const maxD = Service.getJalaliMonthLength(jy, jm);
    const jd = Math.min(maxD, Math.max(1, Number(dSel && dSel.value) || cur.jd));
    return Service.jalaliToDateKey(jy, jm, jd);
  }

  function openHabitSheet(habit) {
    const sheet = document.getElementById('habitSheet');
    const delBtn = document.getElementById('deleteHabitBtn');
    if (habit) {
      document.getElementById('habitSheetTitle').textContent = 'ویرایش عادت';
      document.getElementById('habitIdInput').value = habit.id;
      document.getElementById('habitTitleInput').value = habit.title;
      document.getElementById('habitTargetInput').value = habit.targetValue || 1;
      document.getElementById('habitUnitInput').value = habit.unit || 'صفحه';
      uiState.formReminderTimes = Service.getReminderTimes(habit).slice();
      document.getElementById('habitReminderTimeInput').value = uiState.formReminderTimes[0] || '08:00';
      document.getElementById('habitReminderEnabledInput').checked = Boolean(habit.reminderEnabled);
      setHabitStartDateInputs(Service.getHabitStartDate(habit));
      document.getElementById('habitPenaltyAmountInput').value = habit.penaltyAmount || '';
      document.getElementById('habitRewardDaysInput').value = habit.rewardStreakDays || '';
      document.getElementById('habitRewardTitleInput').value = habit.rewardTitle || '';
      uiState.formPolarity = habit.polarity;
      uiState.formScope = habit.scope;
      uiState.formMetric = habit.metricType;
      delBtn.classList.remove('hidden');
    } else {
      document.getElementById('habitSheetTitle').textContent = 'ایجاد عادت جدید';
      document.getElementById('habitIdInput').value = '';
      document.getElementById('habitTitleInput').value = '';
      document.getElementById('habitTargetInput').value = '15';
      document.getElementById('habitUnitInput').value = 'صفحه';
      uiState.formReminderTimes = ['21:00'];
      document.getElementById('habitReminderTimeInput').value = '21:00';
      document.getElementById('habitReminderEnabledInput').checked = true;
      setHabitStartDateInputs(Store.getOffsetDateKey(0));
      document.getElementById('habitPenaltyAmountInput').value = '';
      document.getElementById('habitRewardDaysInput').value = '';
      document.getElementById('habitRewardTitleInput').value = '';
      uiState.formPolarity = 'positive';
      uiState.formScope = 'shared';
      uiState.formMetric = 'boolean';
      delBtn.classList.add('hidden');
    }
    renderHabitFormControls();
    renderFormReminderTimes();
    sheet.classList.remove('hidden');
    sheet.classList.add('flex');
    setTimeout(() => document.getElementById('habitTitleInput').focus(), 70);
  }

  function closeHabitSheet() {
    const sheet = document.getElementById('habitSheet');
    sheet.classList.add('hidden');
    sheet.classList.remove('flex');
  }

  function openLogSheet(habitId) {
    const data = Store.getData();
    const habit = data.habits.find((h) => h.id === habitId);
    if (!habit) return;
    uiState.logTargetHabitId = habitId;
    const cur = Service.getLog(habitId, data.activeUserId, uiState.selectedDate);
    document.getElementById('logSheetTitle').textContent = habit.title;
    document.getElementById('logSheetSubtitle').textContent = `هدف روزانه: ${fmt(habit.targetValue)} ${habit.unit}`;
    document.getElementById('logValueInput').value = cur.value || '';
    document.getElementById('logNoteInput').value = cur.note || '';
    const sheet = document.getElementById('logSheet');
    sheet.classList.remove('hidden');
    sheet.classList.add('flex');
    setTimeout(() => document.getElementById('logValueInput').focus(), 70);
  }

  function closeLogSheet() {
    uiState.logTargetHabitId = null;
    const sheet = document.getElementById('logSheet');
    sheet.classList.add('hidden');
    sheet.classList.remove('flex');
  }

  function render() {
    const data = Store.getData();
    applyTheme(getActiveThemeId());
    const onb = document.getElementById('onboardingScreen');
    const app = document.getElementById('mainApp');

    if (!data.activeUserId) {
      onb.classList.remove('hidden');
      onb.classList.add('flex');
      app.classList.add('hidden');
      app.classList.remove('flex');
      renderOnboarding();
    } else {
      onb.classList.add('hidden');
      onb.classList.remove('flex');
      app.classList.remove('hidden');
      app.classList.add('flex');
      renderTopBarAndHero();
      renderTabsVisibility();
      if (typeof Reminders.syncNativeReminders === 'function') {
        Reminders.syncNativeReminders(Service.getHabitsForUser(data.activeUserId));
      }
      if (uiState.activeTab === 'today') renderTodayPanel();
      if (uiState.activeTab === 'stats') renderStatsPanel();
      if (uiState.activeTab === 'partner') renderPartnerPanel();
      if (uiState.activeTab === 'reminders') renderRemindersPanel();
      if (uiState.activeTab === 'settings') { renderSettingsPanel(); renderThemes(); }
    }

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function bindEvents() {
    // Onboarding
    function enterAs(uid) {
      const data = Store.getData();
      const n1 = document.getElementById('onbUser1Name').value.trim();
      const n2 = document.getElementById('onbUser2Name').value.trim();
      if (n1) data.profiles.u1.name = n1;
      if (n2) data.profiles.u2.name = n2;
      data.activeUserId = uid;
      Store.persist();
      render();
    }
    document.getElementById('enterU1Btn').addEventListener('click', () => enterAs('u1'));
    document.getElementById('enterU2Btn').addEventListener('click', () => enterAs('u2'));

    // Profile is locked per device (no header switcher)

    // Bottom Navigation
    document.querySelectorAll('.nav-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.activeTab = btn.getAttribute('data-tab');
        render();
      });
    });

    // Stats panel controls
    document.getElementById('statsSelfBtn').addEventListener('click', () => {
      uiState.statsTarget = 'self';
      uiState.statsSelectedDay = null;
      renderStatsPanel();
    });
    document.getElementById('statsPartnerBtn').addEventListener('click', () => {
      uiState.statsTarget = 'partner';
      uiState.statsSelectedDay = null;
      renderStatsPanel();
    });
    document.getElementById('statsMonthBtn').addEventListener('click', () => {
      uiState.statsPeriod = 'month';
      renderStatsPanel();
    });
    document.getElementById('statsYearBtn').addEventListener('click', () => {
      uiState.statsPeriod = 'year';
      renderStatsPanel();
    });
    document.getElementById('statsHabitFilter').addEventListener('change', (e) => {
      uiState.statsHabitId = e.target.value;
      renderStatsPanel();
    });
    document.getElementById('statsPrevBtn').addEventListener('click', () => {
      if (uiState.statsPeriod === 'month') {
        uiState.statsMonth--;
        if (uiState.statsMonth < 1) {
          uiState.statsMonth = 12;
          uiState.statsYear--;
        }
      } else {
        uiState.statsYear--;
      }
      uiState.statsSelectedDay = null;
      renderStatsPanel();
    });
    document.getElementById('statsNextBtn').addEventListener('click', () => {
      if (uiState.statsPeriod === 'month') {
        uiState.statsMonth++;
        if (uiState.statsMonth > 12) {
          uiState.statsMonth = 1;
          uiState.statsYear++;
        }
      } else {
        uiState.statsYear++;
      }
      uiState.statsSelectedDay = null;
      renderStatsPanel();
    });
    document.getElementById('statsVisualContainer').addEventListener('click', (e) => {
      const dayBtn = e.target.closest('[data-stats-day]');
      if (dayBtn && !dayBtn.disabled) {
        uiState.statsSelectedDay = dayBtn.getAttribute('data-stats-day');
        renderStatsPanel();
        return;
      }
      const monthBtn = e.target.closest('[data-stats-open-month]');
      if (monthBtn) {
        uiState.statsMonth = Number(monthBtn.getAttribute('data-stats-open-month'));
        uiState.statsPeriod = 'month';
        uiState.statsSelectedDay = null;
        renderStatsPanel();
      }
    });
    document.getElementById('statsAccountabilityBox').addEventListener('click', (e) => {
      const btn = e.target.closest('#settleAllPenaltiesBtn');
      if (!btn) return;
      const uid = Store.getData().activeUserId;
      const settled = Service.settlePenaltiesForUser(uid);
      if (settled > 0) {
        render();
        showToast(`${fmt(settled)} تومان جریمه تسویه شد`);
      }
    });

    document.getElementById('statsDayDetail').addEventListener('click', (e) => {
      const jumpBtn = e.target.closest('[data-jump-date]');
      if (!jumpBtn) return;
      uiState.selectedDate = jumpBtn.getAttribute('data-jump-date');
      uiState.activeTab = 'today';
      render();
    });

    // Week date strip
    document.getElementById('weekStrip').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-select-date]');
      if (!btn) return;
      uiState.selectedDate = btn.getAttribute('data-select-date');
      render();
    });

    // Active timer controls
    document.getElementById('timerPauseResumeBtn').addEventListener('click', togglePauseHabitTimer);
    document.getElementById('timerStopSaveBtn').addEventListener('click', () => stopAndSaveHabitTimer(false));
    document.getElementById('timerCancelBtn').addEventListener('click', cancelHabitTimer);

    // Filter strip
    document.getElementById('todayFilterStrip').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      uiState.filter = btn.getAttribute('data-filter');
      renderTodayPanel();
      if (window.lucide) window.lucide.createIcons();
    });

    // Today habit actions
    document.getElementById('todayHabitsList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const id = btn.getAttribute('data-id');
      const uid = Store.getData().activeUserId;
      const habit = Store.getData().habits.find((h) => h.id === id);
      if (!habit) return;

      if (action === 'toggle-bool') {
        const done = Service.toggleBooleanHabit(id, uid, uiState.selectedDate);
        render();
        showToast(done ? `«${habit.title}» ثبت شد` : 'ثبت امروز لغو شد');
      } else if (action === 'start-timer') {
        startHabitTimer(id);
      } else if (action === 'inc-log') {
        const step = Number(btn.getAttribute('data-step')) || 1;
        const val = Service.incrementDailyLog(id, uid, uiState.selectedDate, step);
        render();
        showToast(`مجموع امروز: ${fmt(val)} ${habit.unit}`);
      } else if (action === 'open-log-sheet') {
        openLogSheet(id);
      } else if (action === 'edit-habit') {
        openHabitSheet(habit);
      }
    });

    // Add Habit FAB & Sheet
    document.getElementById('fabAddHabitBtn').addEventListener('click', () => openHabitSheet(null));
    document.getElementById('closeHabitSheetBtn').addEventListener('click', closeHabitSheet);
    document.getElementById('habitSheet').addEventListener('click', (e) => {
      if (e.target.id === 'habitSheet') closeHabitSheet();
    });
    document.getElementById('formPolPosBtn').addEventListener('click', () => {
      uiState.formPolarity = 'positive';
      renderHabitFormControls();
    });
    document.getElementById('formPolNegBtn').addEventListener('click', () => {
      uiState.formPolarity = 'negative';
      renderHabitFormControls();
    });
    document.getElementById('formScopeSharedBtn').addEventListener('click', () => {
      uiState.formScope = 'shared';
      renderHabitFormControls();
    });
    document.getElementById('formScopePersonalBtn').addEventListener('click', () => {
      uiState.formScope = 'personal';
      renderHabitFormControls();
    });
    document.querySelectorAll('[data-metric-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.formMetric = btn.getAttribute('data-metric-choice');
        renderHabitFormControls();
      });
    });

    document.getElementById('addHabitReminderTimeBtn').addEventListener('click', () => {
      const val = document.getElementById('habitReminderTimeInput').value;
      if (!val) return;
      if (!Array.isArray(uiState.formReminderTimes)) uiState.formReminderTimes = [];
      if (uiState.formReminderTimes.includes(val)) {
        showToast('این ساعت قبلاً اضافه شده است');
        return;
      }
      uiState.formReminderTimes.push(val);
      uiState.formReminderTimes.sort();
      renderFormReminderTimes();
    });

    document.getElementById('habitReminderTimesList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-del-form-time]');
      if (!btn) return;
      const idx = Number(btn.getAttribute('data-del-form-time'));
      if (uiState.formReminderTimes.length <= 1) return;
      uiState.formReminderTimes.splice(idx, 1);
      renderFormReminderTimes();
    });

    ['habitStartMonthSelect', 'habitStartYearInput'].forEach((elId) => {
      const el = document.getElementById(elId);
      if (el) {
        el.addEventListener('change', () => {
          const cur = Service.getCurrentJalali();
          const jy = Math.min(1450, Math.max(1380, Number(document.getElementById('habitStartYearInput').value) || cur.jy));
          const jm = Math.min(12, Math.max(1, Number(document.getElementById('habitStartMonthSelect').value) || cur.jm));
          const jd = Number(document.getElementById('habitStartDaySelect').value) || 1;
          syncHabitStartDayOptions(jy, jm, jd);
        });
      }
    });

    document.getElementById('habitForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('habitIdInput').value;
      const payload = {
        title: document.getElementById('habitTitleInput').value.trim(),
        polarity: uiState.formPolarity,
        scope: uiState.formScope,
        metricType: uiState.formMetric,
        targetValue: Number(document.getElementById('habitTargetInput').value) || 1,
        unit: document.getElementById('habitUnitInput').value.trim() || 'صفحه',
        reminderEnabled: document.getElementById('habitReminderEnabledInput').checked,
        reminderTimes: (function () {
          const inpVal = document.getElementById('habitReminderTimeInput').value;
          const arr = Array.isArray(uiState.formReminderTimes) ? uiState.formReminderTimes.slice() : [];
          if (!arr.length && inpVal) arr.push(inpVal);
          return arr.length ? arr : ['08:00'];
        })(),
        reminderTime: document.getElementById('habitReminderTimeInput').value || '08:00',
        startDate: readHabitStartDateInputs(),
        penaltyAmount: Math.max(0, Number(document.getElementById('habitPenaltyAmountInput').value) || 0),
        rewardStreakDays: Math.max(0, Number(document.getElementById('habitRewardDaysInput').value) || 0),
        rewardTitle: document.getElementById('habitRewardTitleInput').value.trim()
      };
      if (!payload.title) return;
      if (id) {
        Service.updateHabit(id, payload);
        showToast('عادت ویرایش شد');
      } else {
        Service.createHabit(payload, Store.getData().activeUserId);
        showToast('عادت جدید اضافه شد');
      }
      closeHabitSheet();
      render();
    });

    document.getElementById('deleteHabitBtn').addEventListener('click', () => {
      const id = document.getElementById('habitIdInput').value;
      if (id) {
        Service.deleteHabit(id);
        closeHabitSheet();
        render();
        showToast('عادت حذف شد');
      }
    });

    // Variable Log Sheet
    document.getElementById('closeLogSheetBtn').addEventListener('click', closeLogSheet);
    document.getElementById('logSheet').addEventListener('click', (e) => {
      if (e.target.id === 'logSheet') closeLogSheet();
    });
    document.getElementById('logForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!uiState.logTargetHabitId) return;
      const val = Number(document.getElementById('logValueInput').value) || 0;
      const note = document.getElementById('logNoteInput').value.trim();
      Service.setDailyLog(uiState.logTargetHabitId, Store.getData().activeUserId, uiState.selectedDate, val, note);
      closeLogSheet();
      render();
      showToast('گزارش امروز ثبت شد');
    });

    // Partner cheers (preset tap, delete preset, custom send, save new preset)
    document.getElementById('partnerCheersRow').addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-del-cheer-preset]');
      if (delBtn) {
        const idx = Number(delBtn.getAttribute('data-del-cheer-preset'));
        if (Service.removeCheerPreset(idx)) {
          renderPartnerPanel();
          showToast('جمله از لیست آماده حذف شد');
        }
        return;
      }
      const btn = e.target.closest('[data-cheer]');
      if (!btn) return;
      Service.sendCheer(Store.getData().activeUserId, btn.getAttribute('data-cheer'));
      showToast('پیام دلگرمی برای همسرتان ارسال شد');
    });

    document.getElementById('customCheerForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('customCheerInput');
      const text = inp.value.trim();
      if (!text) return;
      Service.sendCheer(Store.getData().activeUserId, text);
      inp.value = '';
      showToast('پیام دلگرمی شما ارسال شد');
    });

    document.getElementById('saveCheerPresetBtn').addEventListener('click', () => {
      const inp = document.getElementById('customCheerInput');
      const text = inp.value.trim();
      if (!text) {
        showToast('ابتدا جمله دلگرمی را بنویسید');
        return;
      }
      Service.addCheerPreset(text);
      inp.value = '';
      renderPartnerPanel();
      showToast('جمله به پیام‌های آماده اضافه شد');
    });

    // Reminders panel actions
    document.getElementById('requestNotifBtn').addEventListener('click', async () => {
      const perm = await Reminders.requestPermission();
      renderRemindersPanel();
      if (perm === 'granted') {
        showToast('اعلان‌های روزانه فعال شدند');
      } else {
        showToast('اعلان‌های داخل برنامه همچنان فعال هستند');
      }
    });
    document.getElementById('testNotifBtn').addEventListener('click', () => {
      Reminders.fireNotification(
        'رشد — حیات در رشد جریان دارد',
        'یادآوری نمونه: وقت انجام عادت روزانه شما رسیده است',
        (t, b) => showToast(`${t}: ${b}`)
      );
    });
    document.getElementById('remindersList').addEventListener('click', (e) => {
      const editTimesBtn = e.target.closest('[data-action="edit-reminder-times"]');
      if (editTimesBtn) {
        const id = editTimesBtn.getAttribute('data-id');
        const h = Store.getData().habits.find((x) => x.id === id);
        if (h) openHabitSheet(h);
        return;
      }
      const icsBtn = e.target.closest('[data-action="export-ics"]');
      if (icsBtn) {
        const id = icsBtn.getAttribute('data-id');
        const h = Store.getData().habits.find((x) => x.id === id);
        if (h && Reminders.downloadIcsFile([h], `roshd-${h.id}.ics`)) {
          showToast('فایل تقویم دانلود شد؛ آن را باز کنید تا زنگ روزانه ثبت شود');
        }
        return;
      }
      const btn = e.target.closest('[data-action="toggle-reminder"]');
      if (!btn) return;
      const id = btn.getAttribute('data-id');
      const h = Store.getData().habits.find((x) => x.id === id);
      if (!h) return;
      Service.updateHabit(id, { reminderEnabled: !h.reminderEnabled });
      renderRemindersPanel();
      if (window.lucide) window.lucide.createIcons();
      showToast(!h.reminderEnabled ? 'یادآوری روشن شد' : 'یادآوری خاموش شد');
    });

    document.getElementById('exportAllIcsBtn').addEventListener('click', () => {
      const uid = Store.getData().activeUserId;
      const activeHabits = Service.getHabitsForUser(uid).filter((h) => h.reminderEnabled);
      if (!activeHabits.length) {
        showToast('ابتدا یادآوری حداقل یک عادت را روشن کنید');
        return;
      }
      Reminders.downloadIcsFile(activeHabits, 'roshd-daily-reminders.ics');
      showToast('فایل تقویم همه یادآوری‌ها دانلود شد؛ آن را در تقویم گوشی باز کنید');
    });

    // Settings panel: Pair code, SQL copy, Supabase sync, Install PWA, Back to onboarding
    document.getElementById('savePairCodeBtn').addEventListener('click', () => {
      const code = document.getElementById('settingsPairCodeInput').value.trim();
      if (!code) return;
      Service.updatePairCode(code);
      Store.pullCloud(render);
      render();
      showToast('کد اتصال زوج ذخیره شد');
    });

    function copyTextSafe(txt, label) {
      if (!txt) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => showToast(label)).catch(() => fallbackCopy(txt, label));
      } else {
        fallbackCopy(txt, label);
      }
    }
    function fallbackCopy(txt, label) {
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); showToast(label); } catch (e) {}
      document.body.removeChild(ta);
    }

    document.getElementById('copyGistIdBtn').addEventListener('click', () => {
      const gid = document.getElementById('ghGistIdInput').value.trim();
      if (!gid) { showToast('ابتدا فضای مشترک بسازید'); return; }
      copyTextSafe(gid, 'کد اتصال گیت‌هاب کپی شد');
    });

    document.getElementById('createGithubSpaceBtn').addEventListener('click', async () => {
      const token = document.getElementById('ghTokenInput').value.trim();
      if (!token) { showToast('ابتدا توکن گیت‌هاب را وارد کنید'); return; }
      showToast('در حال ساخت فضای اختصاصی در گیت‌هاب...');
      const res = await Store.createGithubSpace(token, render);
      if (res.ok) {
        render();
        showToast('فضای خصوصی گیت‌هاب ساخته شد! کد اتصال را به همسرتان بدهید');
      } else {
        showToast(res.error || 'خطا در اتصال به گیت‌هاب');
      }
    });

    document.getElementById('syncConfigForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const token = document.getElementById('ghTokenInput').value.trim();
      const gistId = document.getElementById('ghGistIdInput').value.trim();
      if (!token || !gistId) {
        showToast('توکن گیت‌هاب و کد اتصال (Gist ID) را وارد کنید');
        return;
      }
      Store.setSyncConfig(token, gistId, render);
      const ok = await Store.pullCloud(render);
      render();
      showToast(ok ? 'اتصال به گیت‌هاب با موفقیت انجام شد' : 'تنظیمات ذخیره شد — دسترسی توکن و کد را بررسی کنید');
    });

    document.getElementById('syncNowBtn').addEventListener('click', async () => {
      if (!Store.isCloudConnected()) { showToast('ابتدا به گیت‌هاب متصل شوید'); return; }
      const ok = await Store.pullCloud(render);
      showToast(ok ? 'داده‌ها از گیت‌هاب به‌روزرسانی شد' : 'خطا در دریافت از گیت‌هاب');
    });

    document.getElementById('useLocalOnlyBtn').addEventListener('click', () => {
      Store.setSyncConfig('', '', render);
      render();
      showToast('حالت ذخیره محلی فعال شد');
    });

    document.getElementById('openThemeSheetBtn').addEventListener('click', () => {
      const data = Store.getData();
      const name = data.profiles[data.activeUserId]?.name || 'شما';
      document.getElementById('themeSheetOwnerNote').textContent = `این تم فقط برای فضای «${name}» ذخیره می‌شود.`;
      renderThemes();
      const sheet = document.getElementById('themeSheet');
      sheet.classList.remove('hidden');
      sheet.classList.add('flex');
      if (window.lucide) window.lucide.createIcons();
    });
    document.getElementById('closeThemeSheetBtn').addEventListener('click', () => {
      const sheet = document.getElementById('themeSheet');
      sheet.classList.add('hidden');
      sheet.classList.remove('flex');
    });
    document.getElementById('themeSheet').addEventListener('click', (e) => {
      if (e.target.id === 'themeSheet') {
        e.currentTarget.classList.add('hidden');
        e.currentTarget.classList.remove('flex');
      }
    });
    function handleThemePick(e) {
      const btn = e.target.closest('[data-pick-theme]');
      if (!btn) return;
      setUserTheme(btn.getAttribute('data-pick-theme'));
      if (window.lucide) window.lucide.createIcons();
    }
    document.getElementById('settingsThemeGrid').addEventListener('click', handleThemePick);
    ['settingsCheckStyleRow', 'sheetCheckStyleRow'].forEach((elId) => {
      const box = document.getElementById(elId);
      if (!box) return;
      box.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-pick-check-style]');
        if (!btn) return;
        setUserCheckStyle(btn.getAttribute('data-pick-check-style'));
      });
    });
    document.getElementById('sheetThemeList').addEventListener('click', (e) => {
      handleThemePick(e);
      if (e.target.closest('[data-pick-theme]')) {
        const sheet = document.getElementById('themeSheet');
        sheet.classList.add('hidden');
        sheet.classList.remove('flex');
      }
    });

    document.getElementById('backToOnboardingBtn').addEventListener('click', () => {
      Store.getData().activeUserId = null;
      Store.persist();
      render();
    });

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      uiState.deferredInstallPrompt = e;
    });

    document.getElementById('installPwaBtn').addEventListener('click', async () => {
      if (uiState.deferredInstallPrompt) {
        uiState.deferredInstallPrompt.prompt();
        await uiState.deferredInstallPrompt.userChoice;
        uiState.deferredInstallPrompt = null;
      } else {
        showToast('از منوی کروم گزینه‌ی Install app را بزنید');
      }
    });
  }

  function init() {
    Store.load();
    loadActiveTimer();
    ensureTimerTicker();
    bindEvents();
    render();
    Store.startSyncPolling(render);
    Reminders.start(
      () => {
        const uid = Store.getData().activeUserId;
        return uid ? Service.getHabitsForUser(uid) : [];
      },
      (title, body) => showToast(`${title} — ${body}`)
    );
  }

  return { init, render };
})(window.RoshdStore, window.HabitService, window.ReminderEngine);

window.addEventListener('DOMContentLoaded', () => {
  window.RoshdUI.init();
});
