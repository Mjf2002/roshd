/**
 * Module 2: HabitService — Domain & Business Logic Layer
 * Pure operations for Habit CRUD, daily variable logging, streaks,
 * weekly analytics, and couple progress visibility.
 */
window.HabitService = (function (Store) {
  function normalizeReminderTimes(timesArr, fallbackTime) {
    const raw = Array.isArray(timesArr) && timesArr.length ? timesArr : [fallbackTime || '08:00'];
    const clean = Array.from(
      new Set(
        raw
          .map((t) => String(t || '').trim())
          .filter((t) => /^\d{1,2}:\d{2}$/.test(t))
          .map((t) => {
            const p = t.split(':');
            return `${String(Number(p[0])).padStart(2, '0')}:${p[1]}`;
          })
      )
    ).sort();
    return clean.length ? clean : ['08:00'];
  }

  function getReminderTimes(habit) {
    if (!habit) return ['08:00'];
    return normalizeReminderTimes(habit.reminderTimes, habit.reminderTime || '08:00');
  }

  function getPartnerId(userId) {
    return userId === 'u1' ? 'u2' : 'u1';
  }

  function getHabitsForUser(userId, sharedOnly) {
    const { habits } = Store.getData();
    if (sharedOnly) return habits.filter((h) => h.scope === 'shared');
    return habits.filter((h) => h.scope === 'shared' || h.ownerId === userId);
  }

  function getLog(habitId, userId, dateKey) {
    const { logs } = Store.getData();
    if (!logs[dateKey] || !logs[dateKey][userId] || !logs[dateKey][userId][habitId]) {
      return { value: 0, note: '', updatedAt: '' };
    }
    return logs[dateKey][userId][habitId];
  }

  function isHabitCompleted(habit, logEntry) {
    const val = Number(logEntry && logEntry.value) || 0;
    const target = Math.max(1, Number(habit.targetValue) || 1);
    if (habit && habit.metricType === 'duration') {
      return Math.round(val * 60) >= Math.round(target * 60);
    }
    return val >= target;
  }

  function getProgressPercent(habit, logEntry) {
    const val = Number(logEntry && logEntry.value) || 0;
    const target = Math.max(1, Number(habit.targetValue) || 1);
    if (habit && habit.metricType === 'duration') {
      return Math.min(100, Math.round((Math.round(val * 60) / Math.round(target * 60)) * 100));
    }
    return Math.min(100, Math.round((val / target) * 100));
  }

  function setDailyLog(habitId, userId, dateKey, value, note) {
    const data = Store.getData();
    if (!data.logs[dateKey]) data.logs[dateKey] = {};
    if (!data.logs[dateKey][userId]) data.logs[dateKey][userId] = {};
    const safeVal = Math.max(0, Number(value) || 0);
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    data.logs[dateKey][userId][habitId] = {
      value: safeVal,
      note: (note || '').trim(),
      updatedAt: `${hh}:${mm}`,
      ts: Date.now()
    };
    Store.persist();
  }

  function incrementDailyLog(habitId, userId, dateKey, delta) {
    const cur = getLog(habitId, userId, dateKey);
    const rawNext = Math.max(0, (Number(cur.value) || 0) + Number(delta));
    const nextVal = Math.round(rawNext * 3600) / 3600;
    setDailyLog(habitId, userId, dateKey, nextVal, cur.note);
    return nextVal;
  }

  function toggleBooleanHabit(habitId, userId, dateKey) {
    const cur = getLog(habitId, userId, dateKey);
    const nextVal = Number(cur.value) >= 1 ? 0 : 1;
    setDailyLog(habitId, userId, dateKey, nextVal, cur.note);
    return nextVal === 1;
  }

  function createHabit(payload, creatorId) {
    const data = Store.getData();
    const metricType = payload.metricType || 'boolean';
    const habit = {
      id: 'h-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      title: (payload.title || '').trim(),
      polarity: payload.polarity === 'negative' ? 'negative' : 'positive',
      scope: payload.scope === 'shared' ? 'shared' : 'personal',
      ownerId: creatorId,
      metricType: metricType,
      targetValue: metricType === 'boolean' ? 1 : Math.max(1, Number(payload.targetValue) || 1),
      unit: metricType === 'duration' ? 'دقیقه' : metricType === 'boolean' ? 'بار' : (payload.unit || 'صفحه').trim(),
      reminderEnabled: Boolean(payload.reminderEnabled),
      reminderTimes: normalizeReminderTimes(payload.reminderTimes, payload.reminderTime || '08:00'),
      reminderTime: normalizeReminderTimes(payload.reminderTimes, payload.reminderTime || '08:00')[0],
      category: payload.polarity === 'negative' ? 'ترک عادت' : (payload.category || 'رشد فردی'),
      startDate: /^\d{4}-\d{2}-\d{2}$/.test(payload.startDate || '') ? payload.startDate : Store.getOffsetDateKey(0),
      penaltyAmount: Math.max(0, Number(payload.penaltyAmount) || 0),
      penaltyStartDate: Math.max(0, Number(payload.penaltyAmount) || 0) > 0 ? Store.getOffsetDateKey(0) : '',
      rewardStreakDays: Math.max(0, Number(payload.rewardStreakDays) || 0),
      rewardTitle: (payload.rewardTitle || '').trim(),
      updatedAt: Date.now()
    };
    data.habits.unshift(habit);
    Store.persist();
    return habit;
  }

  function updateHabit(id, payload) {
    const data = Store.getData();
    const idx = data.habits.findIndex((h) => h.id === id);
    if (idx === -1) return null;
    const metricType = payload.metricType || data.habits[idx].metricType;
    data.habits[idx] = Object.assign({}, data.habits[idx], {
      title: (payload.title || data.habits[idx].title).trim(),
      polarity: payload.polarity === 'negative' ? 'negative' : 'positive',
      scope: payload.scope === 'shared' ? 'shared' : 'personal',
      metricType: metricType,
      targetValue: metricType === 'boolean' ? 1 : Math.max(1, Number(payload.targetValue) || 1),
      unit: metricType === 'duration' ? 'دقیقه' : metricType === 'boolean' ? 'بار' : (payload.unit || 'صفحه').trim(),
      reminderEnabled: Boolean(payload.reminderEnabled),
      reminderTimes: payload.reminderTimes
        ? normalizeReminderTimes(payload.reminderTimes, payload.reminderTime || data.habits[idx].reminderTime)
        : getReminderTimes(data.habits[idx]),
      reminderTime: (payload.reminderTimes
        ? normalizeReminderTimes(payload.reminderTimes, payload.reminderTime || data.habits[idx].reminderTime)
        : getReminderTimes(data.habits[idx]))[0],
      startDate: /^\d{4}-\d{2}-\d{2}$/.test(payload.startDate || '')
        ? payload.startDate
        : (data.habits[idx].startDate || getHabitStartDate(data.habits[idx])),
      penaltyAmount: payload.penaltyAmount !== undefined
        ? Math.max(0, Number(payload.penaltyAmount) || 0)
        : (Number(data.habits[idx].penaltyAmount) || 0),
      penaltyStartDate: (function () {
        const nextAmt = payload.penaltyAmount !== undefined
          ? Math.max(0, Number(payload.penaltyAmount) || 0)
          : (Number(data.habits[idx].penaltyAmount) || 0);
        if (nextAmt <= 0) return '';
        return data.habits[idx].penaltyStartDate || Store.getOffsetDateKey(0);
      })(),
      rewardStreakDays: payload.rewardStreakDays !== undefined
        ? Math.max(0, Number(payload.rewardStreakDays) || 0)
        : (Number(data.habits[idx].rewardStreakDays) || 0),
      rewardTitle: payload.rewardTitle !== undefined
        ? (payload.rewardTitle || '').trim()
        : (data.habits[idx].rewardTitle || ''),
      updatedAt: Date.now()
    });
    Store.persist();
    return data.habits[idx];
  }

  function deleteHabit(id) {
    const data = Store.getData();
    const idx = data.habits.findIndex((h) => h.id === id);
    if (idx === -1) return null;
    const removed = data.habits.splice(idx, 1)[0];
    if (!data.deletedHabitIds) data.deletedHabitIds = {};
    data.deletedHabitIds[id] = Date.now();
    Store.persist();
    return removed;
  }

  function getStreak(habitId, userId) {
    const data = Store.getData();
    const habit = data.habits.find((h) => h.id === habitId);
    if (!habit) return 0;
    let streak = 0;
    for (let offset = 0; offset < 365; offset++) {
      const key = Store.getOffsetDateKey(offset);
      const log = getLog(habitId, userId, key);
      if (isHabitCompleted(habit, log)) {
        streak++;
      } else if (offset === 0) {
        // Allow today not yet completed without breaking yesterday's streak
        continue;
      } else {
        break;
      }
    }
    return streak;
  }

  function getDailySummary(userId, dateKey, sharedOnly) {
    const list = getHabitsForUser(userId, sharedOnly);
    let completed = 0;
    list.forEach((h) => {
      if (isHabitCompleted(h, getLog(h.id, userId, dateKey))) completed++;
    });
    const total = list.length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, remaining: Math.max(0, total - completed), percent };
  }

  function getWeeklySeries(userId, sharedOnly) {
    const weekdayNames = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'];
    const shortNames = ['۱ش', '۲ش', '۳ش', '۴ش', '۵ش', 'جمعه', 'شنبه'];
    const today = new Date();
    const todayKey = Store.formatDateKey(today);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const yesterdayKey = Store.formatDateKey(yesterday);

    // Week starts on Saturday (شنبه = 0 ... جمعه = 6)
    const daysSinceSaturday = (today.getDay() + 1) % 7;
    const saturday = new Date(today);
    saturday.setDate(today.getDate() - daysSinceSaturday);

    const result = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(saturday);
      d.setDate(saturday.getDate() + i);
      const key = Store.formatDateKey(d);
      const isFuture = key > todayKey;
      const summary = isFuture ? { percent: 0, completed: 0, total: 0 } : getDailySummary(userId, key, sharedOnly);
      const jDate = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
      result.push({
        dateKey: key,
        dayShort: shortNames[d.getDay()],
        dayFull: key === todayKey ? 'امروز' : key === yesterdayKey ? 'دیروز' : weekdayNames[d.getDay()],
        dayNum: jDate.jd,
        isFuture,
        percent: summary.percent,
        completed: summary.completed,
        total: summary.total
      });
    }
    return result;
  }

  function sendCheer(fromId, text) {
    const data = Store.getData();
    const toId = getPartnerId(fromId);
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const faTime = `${hh}:${mm}`.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
    data.cheers.unshift({
      id: 'c-' + Date.now(),
      fromId,
      toId,
      text: text.trim(),
      time: faTime
    });
    if (data.cheers.length > 12) data.cheers = data.cheers.slice(0, 12);
    Store.persist();
  }

  function getCheerPresets() {
    const data = Store.getData();
    if (!Array.isArray(data.cheerPresets) || !data.cheerPresets.length) {
      data.cheerPresets = ['آفرین، خدا قوت!', 'ادامه بده، افتخار می‌کنم بهت', 'دعای خیرم همراهت'];
    }
    return data.cheerPresets;
  }

  function addCheerPreset(text) {
    const clean = (text || '').trim();
    if (!clean) return false;
    const list = getCheerPresets();
    if (!list.includes(clean)) {
      list.push(clean);
      Store.persist();
    }
    return true;
  }

  function removeCheerPreset(index) {
    const list = getCheerPresets();
    if (index < 0 || index >= list.length || list.length <= 1) return false;
    list.splice(index, 1);
    Store.persist();
    return true;
  }

  function updatePairCode(newCode) {
    const clean = (newCode || '').trim().toUpperCase();
    if (!clean) return false;
    Store.getData().pairCode = clean;
    Store.persist();
    return true;
  }

  // --- Jalali (Solar Hijri) Calendar & Monthly/Yearly Analytics ---
  const JALALI_MONTHS = [
    'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
    'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
  ];

  function gregorianToJalali(gy, gm, gd) {
    const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    const gy2 = gm > 2 ? gy + 1 : gy;
    let days =
      355666 +
      365 * gy +
      Math.floor((gy2 + 3) / 4) -
      Math.floor((gy2 + 99) / 100) +
      Math.floor((gy2 + 399) / 400) +
      gd +
      g_d_m[gm - 1];
    let jy = -1595 + 33 * Math.floor(days / 12053);
    days %= 12053;
    jy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) {
      jy += Math.floor((days - 1) / 365);
      days = (days - 1) % 365;
    }
    const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
    const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
    return { jy, jm, jd };
  }

  function jalaliToGregorian(jy, jm, jd) {
    const jyAdj = jy + 1595;
    let days =
      -355668 +
      365 * jyAdj +
      Math.floor(jyAdj / 33) * 8 +
      Math.floor(((jyAdj % 33) + 3) / 4) +
      jd +
      (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
    let gy = 400 * Math.floor(days / 146097);
    days %= 146097;
    if (days > 36524) {
      gy += 100 * Math.floor(--days / 36524);
      days %= 36524;
      if (days >= 365) days++;
    }
    gy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) {
      gy += Math.floor((days - 1) / 365);
      days = (days - 1) % 365;
    }
    let gd = days + 1;
    const isLeapG = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
    const sal_a = [0, 31, isLeapG ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let gm = 1;
    while (gm <= 12 && gd > sal_a[gm]) {
      gd -= sal_a[gm];
      gm++;
    }
    return { gy, gm, gd };
  }

  function getJalaliMonthLength(jy, jm) {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    const g = jalaliToGregorian(jy, 12, 30);
    const back = gregorianToJalali(g.gy, g.gm, g.gd);
    return back.jm === 12 && back.jd === 30 ? 30 : 29;
  }

  function jalaliToDateKey(jy, jm, jd) {
    const g = jalaliToGregorian(jy, jm, jd);
    return `${g.gy}-${String(g.gm).padStart(2, '0')}-${String(g.gd).padStart(2, '0')}`;
  }

  function getCurrentJalali() {
    const now = new Date();
    return gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }

  function getJalaliMonthName(jm) {
    return JALALI_MONTHS[(jm - 1 + 12) % 12] || '';
  }

  function dateKeyToJalali(dateKey) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey || '')) return getCurrentJalali();
    const parts = dateKey.split('-').map(Number);
    return gregorianToJalali(parts[0], parts[1], parts[2]);
  }

  function formatJalaliDateKey(dateKey) {
    const j = dateKeyToJalali(dateKey);
    const nf = new Intl.NumberFormat('fa-IR', { useGrouping: false });
    return `${nf.format(j.jd)} ${getJalaliMonthName(j.jm)} ${nf.format(j.jy)}`;
  }

  function getDateKeyFromTimestamp(ms) {
    const d = new Date(ms);
    if (isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function getHabitStartDate(habit) {
    if (!habit) return Store.getOffsetDateKey(0);
    if (/^\d{4}-\d{2}-\d{2}$/.test(habit.startDate || '')) return habit.startDate;
    const data = Store.getData();
    const logs = data.logs || {};
    let earliest = '';
    Object.keys(logs).forEach((dKey) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dKey)) return;
      const dayBucket = logs[dKey];
      if (!dayBucket || typeof dayBucket !== 'object') return;
      Object.keys(dayBucket).forEach((uid) => {
        const userBucket = dayBucket[uid];
        const entry = userBucket && userBucket[habit.id];
        if (!entry || (!entry.completed && !(Number(entry.value) > 0))) return;
        if (!earliest || dKey < earliest) earliest = dKey;
      });
    });
    const idMatch = typeof habit.id === 'string' ? habit.id.match(/^h-(\d{13})-/) : null;
    if (idMatch) {
      const createdKey = getDateKeyFromTimestamp(Number(idMatch[1]));
      if (createdKey && (!earliest || createdKey < earliest)) {
        earliest = createdKey;
      }
    }
    if (earliest) return earliest;
    if (/^\d{4}-\d{2}-\d{2}$/.test(habit.penaltyStartDate || '')) return habit.penaltyStartDate;
    return Store.getOffsetDateKey(0);
  }

  function getMonthlyReport(userId, jy, jm, filterHabitId, sharedOnly) {
    const allHabits = getHabitsForUser(userId, sharedOnly);
    const habits = filterHabitId && filterHabitId !== 'all'
      ? allHabits.filter((h) => h.id === filterHabitId)
      : allHabits;
    const totalDays = getJalaliMonthLength(jy, jm);
    const todayKey = Store.getOffsetDateKey(0);

    // Saturday = 0, Sunday = 1, ..., Friday = 6
    const firstG = jalaliToGregorian(jy, jm, 1);
    const firstJsDay = new Date(firstG.gy, firstG.gm - 1, firstG.gd).getDay();
    const startOffset = (firstJsDay + 1) % 7;

    const days = [];
    let activeDays = 0;
    let perfectDays = 0;
    let elapsedDays = 0;
    let sumPercent = 0;
    let bestStreak = 0;
    let curStreak = 0;

    const habitStatsMap = {};
    habits.forEach((h) => {
      habitStatsMap[h.id] = {
        habit: h,
        completedDays: 0,
        activeDays: 0,
        totalValue: 0
      };
    });

    for (let jd = 1; jd <= totalDays; jd++) {
      const dateKey = jalaliToDateKey(jy, jm, jd);
      const isFuture = dateKey > todayKey;
      const isToday = dateKey === todayKey;
      let completed = 0;
      let anyActivity = false;

      if (!isFuture) {
        elapsedDays++;
        habits.forEach((h) => {
          const log = getLog(h.id, userId, dateKey);
          const val = Number(log.value) || 0;
          const done = isHabitCompleted(h, log);
          if (val > 0) {
            anyActivity = true;
            habitStatsMap[h.id].activeDays++;
            habitStatsMap[h.id].totalValue += val;
          }
          if (done) {
            completed++;
            habitStatsMap[h.id].completedDays++;
          }
        });
      }

      const percent = !isFuture && habits.length > 0 ? Math.round((completed / habits.length) * 100) : 0;
      if (!isFuture) {
        sumPercent += percent;
        if (anyActivity) activeDays++;
        if (habits.length > 0 && completed === habits.length) {
          perfectDays++;
          curStreak++;
          if (curStreak > bestStreak) bestStreak = curStreak;
        } else {
          curStreak = 0;
        }
      }

      days.push({
        jd,
        dateKey,
        isFuture,
        isToday,
        completed,
        total: habits.length,
        percent,
        anyActivity
      });
    }

    const avgPercent = elapsedDays > 0 ? Math.round(sumPercent / elapsedDays) : 0;
    const habitBreakdown = habits.map((h) => {
      const st = habitStatsMap[h.id];
      const rate = elapsedDays > 0 ? Math.round((st.completedDays / elapsedDays) * 100) : 0;
      return {
        habit: h,
        completedDays: st.completedDays,
        activeDays: st.activeDays,
        totalValue: st.totalValue,
        rate
      };
    });

    return {
      jy,
      jm,
      monthName: getJalaliMonthName(jm),
      totalDays,
      elapsedDays,
      startOffset,
      days,
      activeDays,
      perfectDays,
      avgPercent,
      bestStreak,
      habitBreakdown
    };
  }

  function getYearlyReport(userId, jy, filterHabitId, sharedOnly) {
    const allHabits = getHabitsForUser(userId, sharedOnly);
    const habits = filterHabitId && filterHabitId !== 'all'
      ? allHabits.filter((h) => h.id === filterHabitId)
      : allHabits;

    const months = [];
    let totalActiveDays = 0;
    let totalPerfectDays = 0;
    let totalElapsedDays = 0;
    let weightedPercentSum = 0;
    let bestMonth = null;

    const yearlyHabitTotals = {};
    habits.forEach((h) => {
      yearlyHabitTotals[h.id] = {
        habit: h,
        completedDays: 0,
        activeDays: 0,
        totalValue: 0
      };
    });

    for (let jm = 1; jm <= 12; jm++) {
      const mRep = getMonthlyReport(userId, jy, jm, filterHabitId, sharedOnly);
      months.push({
        jm,
        monthName: mRep.monthName,
        shortName: mRep.monthName.slice(0, 3),
        avgPercent: mRep.avgPercent,
        activeDays: mRep.activeDays,
        perfectDays: mRep.perfectDays,
        elapsedDays: mRep.elapsedDays
      });

      totalActiveDays += mRep.activeDays;
      totalPerfectDays += mRep.perfectDays;
      totalElapsedDays += mRep.elapsedDays;
      weightedPercentSum += mRep.avgPercent * mRep.elapsedDays;

      if (mRep.elapsedDays > 0 && mRep.activeDays > 0) {
        if (!bestMonth || mRep.avgPercent > bestMonth.avgPercent) {
          bestMonth = { jm, monthName: mRep.monthName, avgPercent: mRep.avgPercent };
        }
      }

      mRep.habitBreakdown.forEach((hb) => {
        if (yearlyHabitTotals[hb.habit.id]) {
          yearlyHabitTotals[hb.habit.id].completedDays += hb.completedDays;
          yearlyHabitTotals[hb.habit.id].activeDays += hb.activeDays;
          yearlyHabitTotals[hb.habit.id].totalValue += hb.totalValue;
        }
      });
    }

    const avgPercent = totalElapsedDays > 0 ? Math.round(weightedPercentSum / totalElapsedDays) : 0;
    const habitBreakdown = habits.map((h) => {
      const st = yearlyHabitTotals[h.id];
      const rate = totalElapsedDays > 0 ? Math.round((st.completedDays / totalElapsedDays) * 100) : 0;
      return {
        habit: h,
        completedDays: st.completedDays,
        activeDays: st.activeDays,
        totalValue: st.totalValue,
        rate
      };
    });

    return {
      jy,
      months,
      totalActiveDays,
      totalPerfectDays,
      totalElapsedDays,
      avgPercent,
      bestMonth,
      habitBreakdown
    };
  }

  function parseDateKey(key) {
    const p = String(key || '').split('-');
    if (p.length !== 3) return null;
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function nextDateKey(key) {
    const d = parseDateKey(key);
    if (!d) return key;
    d.setDate(d.getDate() + 1);
    return Store.formatDateKey(d);
  }

  function getHabitRewardPenalty(habit, userId) {
    const data = Store.getData();
    const penaltyAmount = Math.max(0, Number(habit.penaltyAmount) || 0);
    const rewardStreakDays = Math.max(0, Number(habit.rewardStreakDays) || 0);
    const rewardTitle = (habit.rewardTitle || '').trim();
    const streak = getStreak(habit.id, userId);

    const hasReward = Boolean(rewardTitle && rewardStreakDays > 0);
    const rewardEarned = hasReward && streak >= rewardStreakDays;
    const rewardRemaining = hasReward ? Math.max(0, rewardStreakDays - streak) : 0;
    const rewardPercent = hasReward ? Math.min(100, Math.round((streak / rewardStreakDays) * 100)) : 0;

    const settlement =
      (data.penaltySettlements &&
        data.penaltySettlements[userId] &&
        data.penaltySettlements[userId][habit.id]) ||
      null;

    let missedDays = 0;
    const todayKey = Store.getOffsetDateKey(0);
    const yesterdayKey = Store.getOffsetDateKey(1);

    if (penaltyAmount > 0) {
      let startKey = habit.penaltyStartDate || todayKey;
      if (settlement && settlement.settledUntil) {
        const afterSettle = nextDateKey(settlement.settledUntil);
        if (afterSettle > startKey) startKey = afterSettle;
      }
      if (startKey <= yesterdayKey) {
        let cursor = startKey;
        let guard = 0;
        while (cursor <= yesterdayKey && guard < 366) {
          if (!isHabitCompleted(habit, getLog(habit.id, userId, cursor))) {
            missedDays++;
          }
          cursor = nextDateKey(cursor);
          guard++;
        }
      }
    }

    const unpaidPenalty = missedDays * penaltyAmount;
    const totalSettled = Number(settlement && settlement.totalSettled) || 0;

    return {
      hasRule: penaltyAmount > 0 || hasReward,
      penaltyAmount,
      missedDays,
      unpaidPenalty,
      totalSettled,
      hasReward,
      rewardStreakDays,
      rewardTitle,
      streak,
      rewardEarned,
      rewardRemaining,
      rewardPercent
    };
  }

  function getAccountabilitySummary(userId, sharedOnly) {
    const habits = getHabitsForUser(userId, sharedOnly);
    let totalUnpaidPenalty = 0;
    let totalSettledPenalty = 0;
    let totalMissedDays = 0;
    let earnedRewardsCount = 0;
    const items = [];

    habits.forEach((h) => {
      const st = getHabitRewardPenalty(h, userId);
      if (!st.hasRule) return;
      totalUnpaidPenalty += st.unpaidPenalty;
      totalSettledPenalty += st.totalSettled;
      totalMissedDays += st.missedDays;
      if (st.rewardEarned) earnedRewardsCount++;
      items.push({ habit: h, status: st });
    });

    return {
      totalUnpaidPenalty,
      totalSettledPenalty,
      totalMissedDays,
      earnedRewardsCount,
      items
    };
  }

  function settlePenaltiesForUser(userId, habitId) {
    const data = Store.getData();
    if (!data.penaltySettlements) data.penaltySettlements = {};
    if (!data.penaltySettlements[userId]) data.penaltySettlements[userId] = {};
    const yesterdayKey = Store.getOffsetDateKey(1);
    const list = habitId
      ? getHabitsForUser(userId).filter((h) => h.id === habitId)
      : getHabitsForUser(userId);

    let settledNow = 0;
    list.forEach((h) => {
      const st = getHabitRewardPenalty(h, userId);
      if (st.unpaidPenalty > 0) {
        const prev = data.penaltySettlements[userId][h.id] || { totalSettled: 0 };
        data.penaltySettlements[userId][h.id] = {
          settledUntil: yesterdayKey,
          totalSettled: (Number(prev.totalSettled) || 0) + st.unpaidPenalty,
          updatedAt: Date.now()
        };
        settledNow += st.unpaidPenalty;
      }
    });

    if (settledNow > 0) Store.persist();
    return settledNow;
  }

  return {
    getPartnerId,
    getHabitStartDate,
    dateKeyToJalali,
    formatJalaliDateKey,
    jalaliToDateKey,
    getJalaliMonthLength,
    getJalaliMonthName,
    getCurrentJalali,
    getHabitRewardPenalty,
    getAccountabilitySummary,
    settlePenaltiesForUser,
    getReminderTimes,
    getHabitsForUser,
    getLog,
    isHabitCompleted,
    getProgressPercent,
    setDailyLog,
    incrementDailyLog,
    toggleBooleanHabit,
    createHabit,
    updateHabit,
    deleteHabit,
    getStreak,
    getDailySummary,
    getWeeklySeries,
    sendCheer,
    getCheerPresets,
    addCheerPreset,
    removeCheerPreset,
    updatePairCode,
    getCurrentJalali,
    getJalaliMonthName,
    getMonthlyReport,
    getYearlyReport
  };
})(window.RoshdStore);
