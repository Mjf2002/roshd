/**
 * Module 2: HabitService — Domain & Business Logic Layer
 * Pure operations for Habit CRUD, daily variable logging, streaks,
 * weekly analytics, and couple progress visibility.
 */
window.HabitService = (function (Store) {
  function getPartnerId(userId) {
    return userId === 'u1' ? 'u2' : 'u1';
  }

  function getHabitsForUser(userId) {
    const { habits } = Store.getData();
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
    return val >= target;
  }

  function getProgressPercent(habit, logEntry) {
    const val = Number(logEntry && logEntry.value) || 0;
    const target = Math.max(1, Number(habit.targetValue) || 1);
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
      updatedAt: `${hh}:${mm}`
    };
    Store.persist();
  }

  function incrementDailyLog(habitId, userId, dateKey, delta) {
    const cur = getLog(habitId, userId, dateKey);
    const nextVal = Math.max(0, (Number(cur.value) || 0) + Number(delta));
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
      reminderTime: payload.reminderTime || '08:00',
      category: payload.polarity === 'negative' ? 'ترک عادت' : (payload.category || 'رشد فردی')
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
      reminderTime: payload.reminderTime || data.habits[idx].reminderTime
    });
    Store.persist();
    return data.habits[idx];
  }

  function deleteHabit(id) {
    const data = Store.getData();
    const idx = data.habits.findIndex((h) => h.id === id);
    if (idx === -1) return null;
    const removed = data.habits.splice(idx, 1)[0];
    Store.persist();
    return removed;
  }

  function getStreak(habitId, userId) {
    const data = Store.getData();
    const habit = data.habits.find((h) => h.id === habitId);
    if (!habit) return 0;
    let streak = 0;
    for (let offset = 0; offset < 30; offset++) {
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

  function getDailySummary(userId, dateKey) {
    const list = getHabitsForUser(userId);
    let completed = 0;
    list.forEach((h) => {
      if (isHabitCompleted(h, getLog(h.id, userId, dateKey))) completed++;
    });
    const total = list.length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, remaining: Math.max(0, total - completed), percent };
  }

  function getWeeklySeries(userId) {
    const weekdayNames = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'];
    const result = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const key = Store.formatDateKey(d);
      const summary = getDailySummary(userId, key);
      result.push({
        dateKey: key,
        dayShort: weekdayNames[d.getDay()].slice(0, 2),
        dayFull: offset === 0 ? 'امروز' : offset === 1 ? 'دیروز' : weekdayNames[d.getDay()],
        dayNum: d.getDate(),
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

  function updatePairCode(newCode) {
    const clean = (newCode || '').trim().toUpperCase();
    if (!clean) return false;
    Store.getData().pairCode = clean;
    Store.persist();
    return true;
  }

  return {
    getPartnerId,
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
    updatePairCode
  };
})(window.RoshdStore);
