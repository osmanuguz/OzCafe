// OzCafe Başarım, Rekor ve Kayıt Yedekleme Sistemi (Saf ve Test Edilebilir Modül)

export const ACHIEVEMENTS = [
  {
    id: 'ilk_servis',
    title: 'İlk Çay Bardağı',
    desc: 'İlk müşterine servis yap',
    icon: '🫖',
    target: 1,
    metric: 'totalServed',
    rewardCoins: 80,
    rewardGems: 2,
  },
  {
    id: 'cay_ustasi',
    title: 'Kıraathane Ustası',
    desc: 'Toplam 25 müşteriye servis yap',
    icon: '👨‍🍳',
    target: 25,
    metric: 'totalServed',
    rewardCoins: 300,
    rewardGems: 5,
  },
  {
    id: 'altin_kasa',
    title: 'Altın Kasa',
    desc: 'Kasada 1.500 🪙 biriktir',
    icon: '🪙',
    target: 1500,
    metric: 'maxCoins',
    rewardCoins: 400,
    rewardGems: 6,
  },
  {
    id: 'populer_mekan',
    title: 'Mahallenin Gözdesi',
    desc: 'Popülerliği 60 puana çıkar',
    icon: '⭐',
    target: 60,
    metric: 'maxPop',
    rewardCoins: 350,
    rewardGems: 5,
  },
  {
    id: 'seviye_5',
    title: 'Usta İşletmeci',
    desc: 'Seviye 5 ol',
    icon: '🏆',
    target: 5,
    metric: 'level',
    rewardCoins: 500,
    rewardGems: 10,
  },
];

const RECORDS_KEY = 'ozcafe_records_v1';

export function getDefaultRecords() {
  return {
    maxCoins: 350,
    maxPop: 15,
    totalServed: 0,
    level: 1,
    claimedAchievements: [],
    updatedAt: null,
  };
}

export function loadRecords(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return getDefaultRecords();
  try {
    const raw = storage.getItem(RECORDS_KEY);
    if (!raw) return getDefaultRecords();
    return { ...getDefaultRecords(), ...JSON.parse(raw) };
  } catch {
    return getDefaultRecords();
  }
}

export function syncRecordsFromGame(gameState, currentRecords) {
  const prev = currentRecords || getDefaultRecords();
  return {
    ...prev,
    maxCoins: Math.max(prev.maxCoins || 0, Math.floor(gameState.coins || 0)),
    maxPop: Math.max(prev.maxPop || 0, Math.floor(gameState.popularity || 0)),
    totalServed: Math.max(prev.totalServed || 0, Math.floor(gameState.totalServed || gameState.servedCount || 0)),
    level: Math.max(prev.level || 1, Math.floor(gameState.level || 1)),
    updatedAt: new Date().toISOString(),
  };
}

export function evaluateAchievements(records) {
  return ACHIEVEMENTS.map((ach) => {
    const current = Number(records[ach.metric] || 0);
    const unlocked = current >= ach.target;
    const claimed = (records.claimedAchievements || []).includes(ach.id);
    const pct = Math.min(100, Math.round((current / ach.target) * 100));
    return { ...ach, current, unlocked, claimed, pct };
  });
}

export function claimAchievement(records, achievementId) {
  const evaluated = evaluateAchievements(records);
  const target = evaluated.find((a) => a.id === achievementId);
  if (!target || !target.unlocked || target.claimed) {
    return { ok: false, records, rewardCoins: 0, rewardGems: 0 };
  }
  const updated = {
    ...records,
    claimedAchievements: [...(records.claimedAchievements || []), achievementId],
  };
  return {
    ok: true,
    records: updated,
    rewardCoins: target.rewardCoins,
    rewardGems: target.rewardGems,
  };
}

export function saveRecords(records, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return;
  try {
    storage.setItem(RECORDS_KEY, JSON.stringify(records));
  } catch {}
}

export function exportAllSaveData(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return '{}';
  const snapshot = {};
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k && k.toLowerCase().includes('ozcafe')) {
      snapshot[k] = storage.getItem(k);
    }
  }
  return JSON.stringify({ app: 'OzCafe', exportedAt: new Date().toISOString(), data: snapshot }, null, 2);
}

export function importAllSaveData(jsonText, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || parsed.app !== 'OzCafe' || typeof parsed.data !== 'object') {
    throw new Error('Geçersiz OzCafe yedek dosyası');
  }
  if (storage) {
    for (const [k, v] of Object.entries(parsed.data)) {
      if (typeof v === 'string') storage.setItem(k, v);
    }
  }
  return Object.keys(parsed.data).length;
}
