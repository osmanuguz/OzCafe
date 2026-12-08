import { describe, it, expect } from 'vitest';
import {
  getDefaultRecords,
  syncRecordsFromGame,
  evaluateAchievements,
  claimAchievement,
  exportAllSaveData,
  importAllSaveData,
} from '../js/progression.js';

describe('OzCafe Başarım & Rekor Sistemi', () => {
  it('oyun verisinden rekorları doğru günceller ve başarım açar', () => {
    const initial = getDefaultRecords();
    const synced = syncRecordsFromGame(
      { coins: 1800, popularity: 70, totalServed: 30, level: 5 },
      initial
    );

    expect(synced.maxCoins).toBe(1800);
    expect(synced.maxPop).toBe(70);

    const achs = evaluateAchievements(synced);
    expect(achs.every((a) => a.unlocked)).toBe(true);

    const claim = claimAchievement(synced, 'altin_kasa');
    expect(claim.ok).toBe(true);
    expect(claim.rewardCoins).toBe(400);
    expect(claim.rewardGems).toBe(6);

    // Aynı başarım ikinci kez alınamaz
    const secondClaim = claimAchievement(claim.records, 'altin_kasa');
    expect(secondClaim.ok).toBe(false);
  });

  it('kayıt dışa/içe aktarma formatını doğrular', () => {
    const map = new Map([['ozcafe_records_v1', JSON.stringify({ maxCoins: 999 })]]);
    const fakeStorage = {
      get length() { return map.size; },
      key: (i) => Array.from(map.keys())[i],
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
    };

    const exported = exportAllSaveData(fakeStorage);
    const targetMap = new Map();
    const targetStorage = {
      setItem: (k, v) => targetMap.set(k, v),
    };

    const count = importAllSaveData(exported, targetStorage);
    expect(count).toBe(1);
    expect(targetMap.get('ozcafe_records_v1')).toContain('999');
  });
});
