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
      deletedHabitIds: {},
      penaltySettlements: {},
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

  let pushTimer = null;
  let isPushing = false;
  let pendingPush = false;
  let lastLocalMutationAt = 0;

  function serializePayload() {
    return JSON.stringify({
      pairCode: data.pairCode,
      profiles: data.profiles,
      habits: data.habits,
      deletedHabitIds: data.deletedHabitIds || {},
      penaltySettlements: data.penaltySettlements || {},
      logs: data.logs,
      cheerPresets: data.cheerPresets,
      cheers: data.cheers,
      updatedAt: new Date().toISOString()
    }, null, 2);
  }

  function mergeRemoteData(remote) {
    if (!remote || typeof remote !== 'object') return;

    // 1. Merge deletedHabitIds (keep latest deletion timestamp)
    const delMap = Object.assign({}, data.deletedHabitIds || {});
    if (remote.deletedHabitIds && typeof remote.deletedHabitIds === 'object') {
      Object.keys(remote.deletedHabitIds).forEach((hid) => {
        const rTs = Number(remote.deletedHabitIds[hid]) || 0;
        const lTs = Number(delMap[hid]) || 0;
        if (rTs > lTs) delMap[hid] = rTs;
      });
    }
    data.deletedHabitIds = delMap;

    // 2. Merge habits by ID (union both spouses' habits, respect deletions & newer updatedAt)
    if (Array.isArray(remote.habits)) {
      const localMap = {};
      (data.habits || []).forEach((h) => { localMap[h.id] = h; });
      const mergedMap = Object.assign({}, localMap);

      remote.habits.forEach((rh) => {
        if (!rh || !rh.id) return;
        const delTs = Number(delMap[rh.id]) || 0;
        const rUpd = Number(rh.updatedAt) || 0;
        if (delTs > 0 && delTs >= rUpd) return;
        const lh = mergedMap[rh.id];
        if (!lh) {
          mergedMap[rh.id] = rh;
        } else {
          const lUpd = Number(lh.updatedAt) || 0;
          if (rUpd > lUpd) mergedMap[rh.id] = rh;
        }
      });

      const ordered = [];
      const seen = new Set();
      remote.habits.forEach((rh) => {
        if (rh && rh.id && mergedMap[rh.id] && !seen.has(rh.id)) {
          const delTs = Number(delMap[rh.id]) || 0;
          const upd = Number(mergedMap[rh.id].updatedAt) || 0;
          if (!(delTs > 0 && delTs >= upd)) {
            ordered.push(mergedMap[rh.id]);
            seen.add(rh.id);
          }
        }
      });
      (data.habits || []).forEach((lh) => {
        if (lh && lh.id && mergedMap[lh.id] && !seen.has(lh.id)) {
          const delTs = Number(delMap[lh.id]) || 0;
          const upd = Number(mergedMap[lh.id].updatedAt) || 0;
          if (!(delTs > 0 && delTs >= upd)) {
            ordered.push(mergedMap[lh.id]);
            seen.add(lh.id);
          }
        }
      });
      data.habits = ordered;
    }

    // 3. Merge logs per date -> user -> habit by newest timestamp (prevents count drop / overwrite!)
    if (remote.logs && typeof remote.logs === 'object') {
      if (!data.logs || typeof data.logs !== 'object') data.logs = {};
      Object.keys(remote.logs).forEach((dateKey) => {
        const rDay = remote.logs[dateKey];
        if (!rDay || typeof rDay !== 'object') return;
        if (!data.logs[dateKey]) data.logs[dateKey] = {};
        Object.keys(rDay).forEach((uid) => {
          const rUser = rDay[uid];
          if (!rUser || typeof rUser !== 'object') return;
          if (!data.logs[dateKey][uid]) data.logs[dateKey][uid] = {};
          Object.keys(rUser).forEach((hid) => {
            const rEntry = rUser[hid];
            const lEntry = data.logs[dateKey][uid][hid];
            if (!lEntry) {
              data.logs[dateKey][uid][hid] = rEntry;
            } else {
              const rTs = Number(rEntry && rEntry.ts) || 0;
              const lTs = Number(lEntry && lEntry.ts) || 0;
              if (rTs > lTs) {
                data.logs[dateKey][uid][hid] = rEntry;
              } else if (rTs === 0 && lTs === 0 && uid !== data.activeUserId) {
                data.logs[dateKey][uid][hid] = rEntry;
              }
            }
          });
        });
      });
    }

    // 4. Merge profiles per user
    if (remote.profiles && typeof remote.profiles === 'object') {
      ['u1', 'u2'].forEach((uid) => {
        if (!remote.profiles[uid]) return;
        if (!data.profiles[uid]) {
          data.profiles[uid] = remote.profiles[uid];
        } else {
          const rTs = Number(remote.profiles[uid].updatedAt) || 0;
          const lTs = Number(data.profiles[uid].updatedAt) || 0;
          if (rTs > lTs || (rTs === 0 && lTs === 0 && uid !== data.activeUserId)) {
            data.profiles[uid] = Object.assign({}, data.profiles[uid], remote.profiles[uid]);
          }
        }
      });
    }

    // 5. Merge cheerPresets (union)
    if (Array.isArray(remote.cheerPresets)) {
      const base = Array.isArray(data.cheerPresets) ? data.cheerPresets.slice() : [];
      remote.cheerPresets.forEach((txt) => {
        if (txt && !base.includes(txt)) base.push(txt);
      });
      data.cheerPresets = base;
    }

    // 6. Merge cheers by ID (union, keep newest 12)
    if (Array.isArray(remote.cheers)) {
      const byId = {};
      (data.cheers || []).forEach((c) => { if (c && c.id) byId[c.id] = c; });
      remote.cheers.forEach((c) => { if (c && c.id && !byId[c.id]) byId[c.id] = c; });
      data.cheers = Object.values(byId)
        .sort((a, b) => String(b.id).localeCompare(String(a.id)))
        .slice(0, 12);
    }

    // 7. Merge penaltySettlements per user -> habit by newest updatedAt
    if (remote.penaltySettlements && typeof remote.penaltySettlements === 'object') {
      if (!data.penaltySettlements) data.penaltySettlements = {};
      Object.keys(remote.penaltySettlements).forEach((uid) => {
        const rU = remote.penaltySettlements[uid];
        if (!rU || typeof rU !== 'object') return;
        if (!data.penaltySettlements[uid]) data.penaltySettlements[uid] = {};
        Object.keys(rU).forEach((hid) => {
          const rS = rU[hid];
          const lS = data.penaltySettlements[uid][hid];
          if (!lS || (Number(rS && rS.updatedAt) || 0) > (Number(lS && lS.updatedAt) || 0)) {
            data.penaltySettlements[uid][hid] = rS;
          }
        });
      });
    }

    if (remote.pairCode && !data.pairCode) data.pairCode = remote.pairCode;
  }

  async function fetchRemoteGistJson() {
    if (!isCloudConnected()) return null;
    try {
      const res = await fetch('https://api.github.com/gists/' + encodeURIComponent(syncConfig.gistId), {
        headers: {
          'Authorization': 'Bearer ' + syncConfig.token,
          'Accept': 'application/vnd.github+json'
        },
        cache: 'no-store'
      });
      if (!res.ok) return null;
      const gist = await res.json();
      const fileObj = gist.files && gist.files[GIST_FILENAME];
      if (fileObj && fileObj.content) {
        return JSON.parse(fileObj.content);
      }
      return null;
    } catch (e) {
      return null;
    }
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
    if (isPushing) {
      pendingPush = true;
      return true;
    }
    isPushing = true;
    pendingPush = false;
    try {
      try {
        const remote = await fetchRemoteGistJson();
        if (remote) {
          mergeRemoteData(remote);
          saveLocal();
        }
      } catch (e) {}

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
    } finally {
      isPushing = false;
      if (pendingPush) {
        pendingPush = false;
        schedulePush();
      }
    }
  }

  function schedulePush() {
    if (!isCloudConnected()) return;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushTimer = null;
      pushCloud();
    }, 800);
  }

  async function pullCloud(onUpdate, force) {
    if (!isCloudConnected()) return false;
    if (!force && (isPushing || pendingPush || pushTimer || Date.now() - lastLocalMutationAt < 4000)) {
      return false;
    }
    try {
      const remote = await fetchRemoteGistJson();
      if (remote) {
        mergeRemoteData(remote);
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
      pullCloud(onUpdate, true);
      pollHandle = setInterval(() => pullCloud(onUpdate, false), 10000);
    }
  }

  function persist() {
    lastLocalMutationAt = Date.now();
    pendingPush = true;
    saveLocal();
    schedulePush();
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
