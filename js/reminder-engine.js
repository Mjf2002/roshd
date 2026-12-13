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

  function getPermission() {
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

  function fireNotification(title, body, onFallback) {
    if (isSupported() && Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body: body,
          dir: 'rtl',
          lang: 'fa'
        });
      } catch (e) {}
    }
    if (typeof onFallback === 'function') {
      onFallback(title, body);
    }
  }

  function start(getDueHabitsFn, onTriggerFn) {
    if (timerId) clearInterval(timerId);
    timerId = setInterval(() => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const dayTag = now.toDateString();
      const habits = getDueHabitsFn();

      habits.forEach((h) => {
        if (!h.reminderEnabled || !h.reminderTime) return;
        const key = `${dayTag}:${h.id}:${currentHHMM}`;
        if (h.reminderTime === currentHHMM && !firedToday.has(key)) {
          firedToday.add(key);
          const msg = h.polarity === 'negative'
            ? `یادآوری پایبندی به ترک عادت: ${h.title}`
            : `زمان انجام عادت «${h.title}» رسیده است`;
          fireNotification('رشد — یادآوری روزانه', msg, onTriggerFn);
        }
      });
    }, 25000);
  }

  return {
    isSupported,
    getPermission,
    requestPermission,
    fireNotification,
    start
  };
})();
