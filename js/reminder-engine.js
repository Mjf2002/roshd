/**
 * Module 3: ReminderEngine — Daily Notification & Reminder Layer
 * Wraps the Browser Notification API and runs a lightweight scheduler
 * for habits with scheduled daily reminder times.
 */
window.ReminderEngine = (function () {
  let timerId = null;
  const firedToday = new Set();

  function isSupported() {
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  function isNativeAndroid() {
    return typeof window !== 'undefined' && Boolean(window.RoshdAndroid && typeof window.RoshdAndroid.syncReminders === 'function');
  }

  function getHabitTimes(h) {
    if (!h) return [];
    if (Array.isArray(h.reminderTimes) && h.reminderTimes.length) {
      return h.reminderTimes.filter((t) => typeof t === 'string' && t.includes(':'));
    }
    return h.reminderTime ? [h.reminderTime] : [];
  }

  function syncNativeReminders(habits) {
    if (!isNativeAndroid()) return false;
    try {
      const payload = [];
      (habits || []).forEach((h) => {
        if (!h || !h.reminderEnabled) return;
        getHabitTimes(h).forEach((t) => {
          payload.push({
            id: `${h.id}#${t}`,
            title: h.title,
            time: t,
            polarity: h.polarity || 'positive'
          });
        });
      });
      window.RoshdAndroid.syncReminders(JSON.stringify(payload));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getPermission() {
    if (isNativeAndroid()) return 'granted';
    if (!isSupported()) return 'unsupported';
    return Notification.permission;
  }

  async function requestPermission() {
    if (!isSupported()) return 'unsupported';
    try {
      return await Notification.requestPermission();
    } catch (e) {
      return 'denied';
    }
  }

  function playChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      [523.25, 659.25].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.14);
        gain.gain.setValueAtTime(0.0001, now + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.14 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 0.38);
      });
    } catch (e) {}
  }

  async function fireNotification(title, body, onFallback) {
    if (isNativeAndroid() && typeof window.RoshdAndroid.testNotification === 'function') {
      try {
        window.RoshdAndroid.testNotification(title, body);
      } catch (e) {}
      if (typeof onFallback === 'function') onFallback(title, body);
      return;
    }
    playChime();
    if (isSupported() && Notification.permission === 'granted') {
      const opts = {
        body: body,
        icon: './icon-192.png',
        badge: './icon-192.png',
        dir: 'rtl',
        lang: 'fa',
        vibrate: [200, 100, 200],
        tag: 'roshd-reminder-' + Date.now()
      };
      let shownViaSW = false;
      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg && typeof reg.showNotification === 'function') {
            await reg.showNotification(title, opts);
            shownViaSW = true;
          }
        }
      } catch (e) {}
      if (!shownViaSW) {
        try {
          new Notification(title, { body: body, dir: 'rtl', lang: 'fa' });
        } catch (e) {}
      }
    }
    if (typeof onFallback === 'function') {
      onFallback(title, body);
    }
  }

  function escapeIcsText(str) {
    return String(str || '')
      .split('\\').join('\\\\')
      .split('\n').join('\\n')
      .split(',').join('\\,')
      .split(';').join('\\;');
  }

  function buildVEvent(habit, specificTime) {
    const now = new Date();
    const parts = (specificTime || habit.reminderTime || '08:00').split(':');
    const hh = String(Math.max(0, Math.min(23, Number(parts[0]) || 8))).padStart(2, '0');
    const mm = String(Math.max(0, Math.min(59, Number(parts[1]) || 0))).padStart(2, '0');
    const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(hh), Number(mm) + 15);
    const y = now.getFullYear();
    const mo = String(now.getMonth() + 1).padStart(2, '0');
    const da = String(now.getDate()).padStart(2, '0');
    const ey = endDate.getFullYear();
    const emo = String(endDate.getMonth() + 1).padStart(2, '0');
    const eda = String(endDate.getDate()).padStart(2, '0');
    const ehh = String(endDate.getHours()).padStart(2, '0');
    const emm = String(endDate.getMinutes()).padStart(2, '0');
    const dtStart = `${y}${mo}${da}T${hh}${mm}00`;
    const dtEnd = `${ey}${emo}${eda}T${ehh}${emm}00`;
    const uid = `roshd-${habit.id}-${hh}${mm}@roshd.app`;
    const summary = escapeIcsText(`رشد: ${habit.title}`);
    const desc = escapeIcsText(
      habit.polarity === 'negative'
        ? `یادآوری پایبندی به ترک عادت: ${habit.title}`
        : `زمان انجام عادت روزانه «${habit.title}» رسیده است. حیات در رشد جریان دارد.`
    );
    const CRLF = String.fromCharCode(13, 10);
    return [
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      'RRULE:FREQ=DAILY',
      `SUMMARY:${summary}`,
      `DESCRIPTION:${desc}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT0M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${summary}`,
      'END:VALARM',
      'END:VEVENT'
    ].join(CRLF);
  }

  function downloadIcsFile(habitsList, filename) {
    if (!habitsList || !habitsList.length) return false;
    const CRLF = String.fromCharCode(13, 10);
    const allEvents = [];
    habitsList.forEach((h) => {
      const times = getHabitTimes(h);
      (times.length ? times : ['08:00']).forEach((t) => allEvents.push(buildVEvent(h, t)));
    });
    const events = allEvents.join(CRLF);
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Roshd Habit Tracker//FA',
      'CALSCALE:GREGORIAN',
      events,
      'END:VCALENDAR'
    ].join(CRLF);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'roshd-reminders.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }

  function start(getDueHabitsFn, onTriggerFn) {
    if (timerId) clearInterval(timerId);
    try { syncNativeReminders(getDueHabitsFn()); } catch (e) {}
    timerId = setInterval(() => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const dayTag = now.toDateString();
      const habits = getDueHabitsFn();

      habits.forEach((h) => {
        if (!h.reminderEnabled) return;
        getHabitTimes(h).forEach((t) => {
          const key = `${dayTag}:${h.id}:${t}`;
          if (t === currentHHMM && !firedToday.has(key)) {
            firedToday.add(key);
            const msg = h.polarity === 'negative'
              ? `یادآوری پایبندی به ترک عادت: ${h.title}`
              : `زمان انجام عادت «${h.title}» رسیده است`;
            fireNotification('رشد — یادآوری روزانه', msg, onTriggerFn);
          }
        });
      });
    }, 25000);
  }

  return {
    isSupported,
    getPermission,
    requestPermission,
    isNativeAndroid,
    syncNativeReminders,
    playChime,
    fireNotification,
    downloadIcsFile,
    start
  };
})();
