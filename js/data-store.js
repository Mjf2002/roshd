/**
 * Module 1: DataStore — Persistence & Couple Cloud Synchronization Layer
 * Handles localStorage persistence and optional Supabase real-time/polling sync
 * scoped by a shared couple pairing code (pair_code).
 */
window.RoshdStore = (function () {
  const STORAGE_KEY = 'roshd_app_state_v1';
  const SYNC_CFG_KEY = 'roshd_github_sync_v1';

  function formatDateKey(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getOffsetDateKey(daysAgo) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return formatDateKey(d);
  }

  function buildSeedData() {
    const today = getOffsetDateKey(0);
    const d1 = getOffsetDateKey(1);
    const d2 = getOffsetDateKey(2);
    const d3 = getOffsetDateKey(3);

    return {
      pairCode: 'RSH-4829',
      activeUserId: null, // null -> show onboarding, 'u1' | 'u2'
      profiles: {
        u1: { id: 'u1', name: 'همسر اول (من)', roleLabel: 'شوهر', theme: 'emerald' },
        u2: { id: 'u2', name: 'همسر دوم (همسرم)', roleLabel: 'همسر', theme: 'rose' }
      },
      habits: [
        {
          id: 'h-quran',
          title: 'تلاوت روزانه قرآن',
          polarity: 'positive',
          scope: 'shared',
          ownerId: 'u1',
          metricType: 'count',
          targetValue: 2,
          unit: 'صفحه',
          reminderEnabled: true,
          reminderTime: '06:30',
          category: 'معنوی'
        },
        {
          id: 'h-book',
          title: 'مطالعه کتاب مفید',
          polarity: 'positive',
          scope: 'personal',
          ownerId: 'u1',
          metricType: 'count',
          targetValue: 15,
          unit: 'صفحه',
          reminderEnabled: true,
          reminderTime: '21:30',
          category: 'رشد فردی'
        },
        {
          id: 'h-prayer',
          title: 'نماز اول وقت و عبادات فردی',
          polarity: 'positive',
          scope: 'shared',
          ownerId: 'u1',
          metricType: 'boolean',
          targetValue: 1,
          unit: 'بار',
          reminderEnabled: true,
          reminderTime: '12:15',
          category: 'معنوی'
        },
        {
          id: 'h-dhikr',
          title: 'ذکر، تفکر و آرامش روزانه',
          polarity: 'positive',
          scope: 'personal',
          ownerId: 'u2',
          metricType: 'duration',
          targetValue: 15,
          unit: 'دقیقه',
          reminderEnabled: true,
          reminderTime: '07:15',
          category: 'معنوی'
        },
        {
          id: 'h-phone-detox',
          title: 'ترک استفاده از گوشی قبل از خواب',
          polarity: 'negative',
          scope: 'shared',
          ownerId: 'u1',
          metricType: 'boolean',
          targetValue: 1,
          unit: 'روز',
          reminderEnabled: true,
          reminderTime: '22:30',
          category: 'ترک عادت'
        },
        {
          id: 'h-walk',
          title: 'پیاده‌روی و تحرک روزانه',
          polarity: 'positive',
          scope: 'shared',
          ownerId: 'u2',
          metricType: 'duration',
          targetValue: 30,
          unit: 'دقیقه',
          reminderEnabled: false,
          reminderTime: '18:00',
          category: 'سلامت'
        }
      ],
      // logs[dateKey][userId][habitId] = { value: number, note: string, updatedAt: string }
      logs: {
        [today]: {
          u1: {
            'h-quran': { value: 2, note: 'سوره واقعه', updatedAt: '06:45' },
            'h-book': { value: 10, note: 'فصل دوم', updatedAt: '14:20' },
            'h-prayer': { value: 1, note: '', updatedAt: '12:30' }
          },
          u2: {
            'h-quran': { value: 2, note: 'با تدبر در ترجمه', updatedAt: '07:05' },
            'h-prayer': { value: 1, note: '', updatedAt: '12:25' },
            'h-dhikr': { value: 15, note: '', updatedAt: '07:30' },
            'h-walk': { value: 20, note: 'پیاده‌روی عصر', updatedAt: '18:15' }
          }
        },
        [d1]: {
          u1: {
            'h-quran': { value: 2, note: '', updatedAt: '06:50' },
            'h-book': { value: 15, note: '', updatedAt: '22:00' },
            'h-prayer': { value: 1, note: '', updatedAt: '12:20' },
            'h-phone-detox': { value: 1, note: '', updatedAt: '23:00' }
          },
          u2: {
            'h-quran': { value: 2, note: '', updatedAt: '07:10' },
            'h-prayer': { value: 1, note: '', updatedAt: '12:20' },
            'h-dhikr': { value: 15, note: '', updatedAt: '07:40' },
            'h-phone-detox': { value: 1, note: '', updatedAt: '23:00' }
          }
        },
        [d2]: {
          u1: {
            'h-quran': { value: 2, note: '', updatedAt: '06:40' },
            'h-prayer': { value: 1, note: '', updatedAt: '12:30' }
          },
          u2: {
            'h-quran': { value: 2, note: '', updatedAt: '07:00' },
            'h-prayer': { value: 1, note: '', updatedAt: '12:30' },
            'h-walk': { value: 30, note: '', updatedAt: '18:30' }
          }
        },
        [d3]: {
          u1: {
            'h-quran': { value: 1, note: '', updatedAt: '07:00' }
          },
          u2: {
            'h-quran': { value: 2, note: '', updatedAt: '07:15' }
          }
        }
      },
      cheerPresets: [
        'آفرین، خدا قوت!',
        'ادامه بده، افتخار می‌کنم بهت',
        'دعای خیرم همراهت'
      ],
      cheers: [
        {
          id: 'c-1',
          fromId: 'u2',
          toId: 'u1',
          text: 'خدا قوت، تلاوت امروزت عالی بود',
          time: '۰۷:۱۵'
        }
      ]
    };
  }

  let data = buildSeedData();
  let syncConfig = { token: '', gistId: '' };
  let pollHandle = null;
  const GIST_FILENAME = 'roshd-couple-data.json';

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.habits)) {
          data = Object.assign(buildSeedData(), parsed);
        }
      }
      const cfgRaw = localStorage.getItem(SYNC_CFG_KEY);
      if (cfgRaw) {
        const parsedCfg = JSON.parse(cfgRaw);
        if (parsedCfg && parsedCfg.token && parsedCfg.gistId) {
          syncConfig = parsedCfg;
        }
      }
    } catch (e) {
      data = buildSeedData();
    }
    return data;
  }

  function saveLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function isCloudConnected() {
    return Boolean(syncConfig.token && syncConfig.gistId);
  }

  function serializePayload() {
    return JSON.stringify({
      pairCode: data.pairCode,
      profiles: data.profiles,
      habits: data.habits,
      logs: data.logs,
      cheerPresets: data.cheerPresets,
      cheers: data.cheers,
      updatedAt: new Date().toISOString()
    }, null, 2);
  }

  async function createGithubSpace(token, onUpdate) {
    const cleanToken = (token || '').trim();
    if (!cleanToken) return { ok: false, error: 'توکن گیت‌هاب را وارد کنید' };
    try {
      const res = await fetch('https://api.github.com/gists', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + cleanToken,
          'Accept': 'application/vnd.github+json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          description: 'Roshd Couple Habit Sync (Private)',
          public: false,
          files: {
            [GIST_FILENAME]: { content: serializePayload() }
          }
        })
      });
      if (!res.ok) {
        return { ok: false, error: 'توکن نامعتبر است یا دسترسی gist ندارد' };
      }
      const created = await res.json();
      setSyncConfig(cleanToken, created.id, onUpdate);
      return { ok: true, gistId: created.id };
    } catch (e) {
      return { ok: false, error: 'خطا در ارتباط با سرور گیت‌هاب' };
    }
  }

  async function pushCloud() {
    if (!isCloudConnected()) return false;
    try {
      const res = await fetch('https://api.github.com/gists/' + encodeURIComponent(syncConfig.gistId), {
        method: 'PATCH',
        headers: {
          'Authorization': 'Bearer ' + syncConfig.token,
          'Accept': 'application/vnd.github+json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          files: {
            [GIST_FILENAME]: { content: serializePayload() }
          }
        })
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  async function pullCloud(onUpdate) {
    if (!isCloudConnected()) return false;
    try {
      const res = await fetch('https://api.github.com/gists/' + encodeURIComponent(syncConfig.gistId), {
        headers: {
          'Authorization': 'Bearer ' + syncConfig.token,
          'Accept': 'application/vnd.github+json'
        },
        cache: 'no-store'
      });
      if (!res.ok) return false;
      const gist = await res.json();
      const fileObj = gist.files && gist.files[GIST_FILENAME];
      if (fileObj && fileObj.content) {
        const remote = JSON.parse(fileObj.content);
        if (Array.isArray(remote.habits)) data.habits = remote.habits;
        if (remote.logs) data.logs = remote.logs;
        if (remote.profiles) data.profiles = remote.profiles;
        if (Array.isArray(remote.cheerPresets)) data.cheerPresets = remote.cheerPresets;
        if (Array.isArray(remote.cheers)) data.cheers = remote.cheers;
        if (remote.pairCode) data.pairCode = remote.pairCode;
        saveLocal();
        if (typeof onUpdate === 'function') onUpdate();
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  }

  function setSyncConfig(token, gistId, onUpdate) {
    syncConfig = { token: (token || '').trim(), gistId: (gistId || '').trim() };
    try {
      if (syncConfig.token && syncConfig.gistId) {
        localStorage.setItem(SYNC_CFG_KEY, JSON.stringify(syncConfig));
      } else {
        localStorage.removeItem(SYNC_CFG_KEY);
      }
    } catch (e) {}
    startSyncPolling(onUpdate);
  }

  function startSyncPolling(onUpdate) {
    if (pollHandle) {
      clearInterval(pollHandle);
      pollHandle = null;
    }
    if (isCloudConnected()) {
      pullCloud(onUpdate);
      pollHandle = setInterval(() => pullCloud(onUpdate), 10000);
    }
  }

  function persist() {
    saveLocal();
    pushCloud();
  }

  return {
    load,
    persist,
    getData: () => data,
    getSyncConfig: () => syncConfig,
    isCloudConnected,
    setSyncConfig,
    startSyncPolling,
    createGithubSpace,
    pushCloud,
    pullCloud,
    formatDateKey,
    getOffsetDateKey
  };
})();
