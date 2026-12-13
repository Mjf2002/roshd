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

  function setUserTheme(themeId) {
    const data = Store.getData();
    const uid = data.activeUserId || 'u1';
    if (data.profiles[uid]) {
      data.profiles[uid].theme = themeId;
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
  }

  const uiState = {
    activeTab: 'today', // 'today' | 'partner' | 'reminders' | 'settings'
    selectedDate: Store.getOffsetDateKey(0),
    filter: 'all', // 'all' | 'shared' | 'positive' | 'negative'
    logTargetHabitId: null,
    formPolarity: 'positive',
    formScope: 'shared',
    formMetric: 'boolean',
    deferredInstallPrompt: null
  };

  let snackTimer = null;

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

    // Profile switcher pills
    const btnU1 = document.getElementById('switchU1Btn');
    const btnU2 = document.getElementById('switchU2Btn');
    btnU1.textContent = data.profiles.u1.name;
    btnU2.textContent = data.profiles.u2.name;

    if (uid === 'u1') {
      btnU1.className = 'h-9 px-3 rounded-xl text-[12px] font-bold bg-emeraldBrand-600 text-white shadow-sm transition-colors truncate';
      btnU2.className = 'h-9 px-3 rounded-xl text-[12px] font-semibold text-[#50645E] hover:text-[#192420] transition-colors truncate';
    } else {
      btnU2.className = 'h-9 px-3 rounded-xl text-[12px] font-bold bg-emeraldBrand-600 text-white shadow-sm transition-colors truncate';
      btnU1.className = 'h-9 px-3 rounded-xl text-[12px] font-semibold text-[#50645E] hover:text-[#192420] transition-colors truncate';
    }

    // Sync dot
    const dot = document.getElementById('syncDot');
    const lbl = document.getElementById('syncStatusLabel');
    if (Store.isCloudConnected()) {
      dot.className = 'w-2 h-2 rounded-full bg-emerald-500 inline-block';
      lbl.textContent = `متصل به گیت‌هاب · ${data.pairCode}`;
    } else {
      dot.className = 'w-2 h-2 rounded-full bg-amber-400 inline-block';
      lbl.textContent = `ذخیره محلی · کد زوج ${data.pairCode}`;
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
    const partnerSummary = Service.getDailySummary(partnerId, uiState.selectedDate);

    document.getElementById('heroCompletionHeadline').textContent =
      summary.total === 0
        ? 'هنوز عادتی ثبت نشده'
        : summary.remaining === 0
          ? 'همه عادت‌های امروز تکمیل شد'
          : `${fmt(summary.completed)} از ${fmt(summary.total)} عادت تکمیل شد`;

    document.getElementById('heroPartnerSubtitle').textContent =
      `پیشرفت ${data.profiles[partnerId].name}: ${fmt(partnerSummary.percent)}٪ (${fmt(partnerSummary.completed)} از ${fmt(partnerSummary.total)})`;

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
            class="flex flex-col items-center py-1.5 px-1 rounded-xl transition-colors ${
              selected ? 'bg-white text-emeraldBrand-700 font-bold shadow-sm' : 'bg-white/10 text-white/90 hover:bg-white/20'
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
    const tabs = ['today', 'partner', 'reminders', 'settings'];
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
    const data = Store.getData();
    const uid = data.activeUserId;
    const partnerId = Service.getPartnerId(uid);

    // Filter pills
    const filters = [
      { id: 'all', label: 'همه' },
      { id: 'shared', label: 'مشترک زوجی' },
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
                ${
                  h.metricType === 'boolean'
                    ? `<button
                        type="button"
                        data-action="toggle-bool"
                        data-id="${esc(h.id)}"
                        aria-label="ثبت تکمیل"
                        class="mt-0.5 w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                          done
                            ? 'bg-emeraldBrand-600 border-emeraldBrand-600 text-white'
                            : isNeg
                              ? 'border-rose-400 bg-rose-50/40 hover:bg-rose-50'
                              : 'border-[#B8C7C1] bg-white hover:border-emeraldBrand-600'
                        }"
                      >${done ? '<i data-lucide="check" class="w-4 h-4" stroke-width="2.5"></i>' : ''}</button>`
                    : `<div class="mt-0.5 w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                        done ? 'bg-emeraldBrand-600 text-white' : isNeg ? 'bg-rose-50 text-rose-600' : 'bg-emeraldBrand-50 text-emeraldBrand-700'
                      }">
                        <i data-lucide="${done ? 'check' : h.metricType === 'duration' ? 'clock' : 'book-open'}" class="w-4 h-4" stroke-width="2"></i>
                      </div>`
                }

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
                    ${streak > 0 ? `<span class="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg">${fmt(streak)} روز پیاپی</span>` : ''}
                    ${h.reminderEnabled ? `<span class="text-[11px] text-[#758580] inline-flex items-center gap-0.5"><i data-lucide="bell" class="w-3 h-3"></i>${toFaDigits(h.reminderTime)}</span>` : ''}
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
                      <span class="font-bold text-[#33443F]">${fmt(log.value)} از ${fmt(h.targetValue)} ${esc(h.unit)}</span>
                      <span class="font-bold ${done ? 'text-emeraldBrand-600' : 'text-[#6D7C77]'}">${fmt(pct)}٪</span>
                    </div>
                    <div class="w-full h-2 rounded-full bg-appbg overflow-hidden">
                      <div class="h-full rounded-full ${done ? 'bg-emeraldBrand-600' : 'bg-emeraldBrand-500'} transition-[transform] duration-300 origin-right" style="transform: scaleX(${pct / 100})"></div>
                    </div>
                    <div class="flex items-center justify-between gap-2 pt-1">
                      <div class="flex items-center gap-1.5">
                        <button type="button" data-action="inc-log" data-step="${stepInc}" data-id="${esc(h.id)}" class="h-8 px-3 rounded-xl bg-emeraldBrand-600 hover:bg-emeraldBrand-700 text-white text-[12px] font-bold transition-colors">+${fmt(stepInc)} ${esc(h.unit)}</button>
                        <button type="button" data-action="open-log-sheet" data-id="${esc(h.id)}" class="h-8 px-3 rounded-xl bg-emeraldBrand-50 hover:bg-emeraldBrand-100 text-emeraldBrand-800 text-[12px] font-bold transition-colors">ثبت مقدار دلخواه</button>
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
          </article>
        `;
      })
      .join('');
  }

  function renderPartnerPanel() {
    const data = Store.getData();
    const uid = data.activeUserId;
    const partnerId = Service.getPartnerId(uid);
    const partnerName = data.profiles[partnerId].name;
    const partnerSummary = Service.getDailySummary(partnerId, uiState.selectedDate);
    const partnerWeek = Service.getWeeklySeries(partnerId);
    const partnerHabits = Service.getHabitsForUser(partnerId);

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
                <div class="text-[12px] text-[#6D7C77] mt-0.5">${detail}${streak > 0 ? ` · ${fmt(streak)} روز پیاپی` : ''}</div>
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
      statusText.textContent = 'اعلان‌های مرورگر فعال هستند و در زمان مقرر یادآوری ارسال می‌شود.';
      reqBtn.textContent = 'اعلان فعال است ✓';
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
              <span>ساعت ${toFaDigits(h.reminderTime || '۰۸:۰۰')}</span>
              <span>·</span>
              <span>${h.polarity === 'negative' ? 'ترک عادت' : 'عادت مثبت'}</span>
            </div>
          </div>
          <button
            type="button"
            data-action="toggle-reminder"
            data-id="${esc(h.id)}"
            aria-pressed="${String(Boolean(h.reminderEnabled))}"
            class="h-9 px-3 rounded-xl text-[12px] font-bold transition-colors shrink-0 ${
              h.reminderEnabled ? 'bg-emeraldBrand-600 text-white' : 'bg-appbg text-[#64736E]'
            }"
          >
            ${h.reminderEnabled ? 'روشن' : 'خاموش'}
          </button>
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

  function openHabitSheet(habit) {
    const sheet = document.getElementById('habitSheet');
    const delBtn = document.getElementById('deleteHabitBtn');
    if (habit) {
      document.getElementById('habitSheetTitle').textContent = 'ویرایش عادت';
      document.getElementById('habitIdInput').value = habit.id;
      document.getElementById('habitTitleInput').value = habit.title;
      document.getElementById('habitTargetInput').value = habit.targetValue || 1;
      document.getElementById('habitUnitInput').value = habit.unit || 'صفحه';
      document.getElementById('habitReminderTimeInput').value = habit.reminderTime || '08:00';
      document.getElementById('habitReminderEnabledInput').checked = Boolean(habit.reminderEnabled);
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
      document.getElementById('habitReminderTimeInput').value = '21:00';
      document.getElementById('habitReminderEnabledInput').checked = true;
      uiState.formPolarity = 'positive';
      uiState.formScope = 'shared';
      uiState.formMetric = 'boolean';
      delBtn.classList.add('hidden');
    }
    renderHabitFormControls();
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
      if (uiState.activeTab === 'today') renderTodayPanel();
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

    // Quick profile switch in header
    document.getElementById('switchU1Btn').addEventListener('click', () => {
      Store.getData().activeUserId = 'u1';
      Store.persist();
      render();
      showToast(`فضای ${Store.getData().profiles.u1.name}`);
    });
    document.getElementById('switchU2Btn').addEventListener('click', () => {
      Store.getData().activeUserId = 'u2';
      Store.persist();
      render();
      showToast(`فضای ${Store.getData().profiles.u2.name}`);
    });

    // Bottom Navigation
    document.querySelectorAll('.nav-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.activeTab = btn.getAttribute('data-tab');
        render();
      });
    });

    // Week date strip
    document.getElementById('weekStrip').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-select-date]');
      if (!btn) return;
      uiState.selectedDate = btn.getAttribute('data-select-date');
      render();
    });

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
        reminderTime: document.getElementById('habitReminderTimeInput').value || '08:00'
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

    // Partner cheers
    document.getElementById('partnerCheersRow').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cheer]');
      if (!btn) return;
      Service.sendCheer(Store.getData().activeUserId, btn.getAttribute('data-cheer'));
      showToast('پیام دلگرمی برای همسرتان ثبت شد');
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
      const btn = e.target.closest('[data-action="toggle-reminder"]');
      if (!btn) return;
      const id = btn.getAttribute('data-id');
      const h = Store.getData().habits.find((x) => x.id === id);
      if (!h) return;
      Service.updateHabit(id, { reminderEnabled: !h.reminderEnabled });
      renderRemindersPanel();
      showToast(!h.reminderEnabled ? 'یادآوری روشن شد' : 'یادآوری خاموش شد');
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
