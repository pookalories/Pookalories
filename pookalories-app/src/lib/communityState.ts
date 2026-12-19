import type { CommunityState } from '../types';

const COMMUNITY_STORAGE_KEY = 'pookalories.community.v1';

export const defaultCommunityState = (): CommunityState => ({
  coins: 0,
  xp: 0,
  ownedItems: [],
  equippedItem: '',
  equippedItems: {},
  characterModel: 'pookie',
  bodyColor: '#A78BFA',
  dailyScores: {},
  actions: {},
});

export function getCommunityState(): CommunityState {
  try {
    const raw = localStorage.getItem(COMMUNITY_STORAGE_KEY);
    if (!raw) return defaultCommunityState();
    const value = JSON.parse(raw) as Partial<CommunityState>;
    return {
      coins: Math.max(0, Math.round(Number(value.coins) || 0)),
      xp: Math.max(0, Math.round(Number(value.xp) || 0)),
      ownedItems: Array.isArray(value.ownedItems) ? value.ownedItems.filter(item => typeof item === 'string').slice(0, 60) : [],
      equippedItem: typeof value.equippedItem === 'string' ? value.equippedItem : '',
      equippedItems: (() => {
        const raw = value.equippedItems && typeof value.equippedItems === 'object' ? value.equippedItems as unknown as Record<string, unknown> : {};
        const result: Record<string, string[]> = {};
        for (const slot of ['head', 'face', 'outfit', 'effect', 'aura']) {
          const item = raw[slot];
          if (Array.isArray(item)) result[slot] = item.filter((id): id is string => typeof id === 'string').slice(0, 30);
          else if (typeof item === 'string' && item) result[slot] = [item];
        }
        if (!Object.values(result).some(items => items.length) && value.equippedItem) {
          const slot = value.equippedItem === 'rainbow-scarf' ? 'outfit' : 'head';
          result[slot] = [value.equippedItem];
        }
        const legacyAuras = (result.effect ?? []).filter(id => id === 'sparkle-aura' || id === 'starlight-aura');
        if (legacyAuras.length) {
          result.effect = (result.effect ?? []).filter(id => id !== 'sparkle-aura' && id !== 'starlight-aura');
          result.aura = [...new Set([...(result.aura ?? []), ...legacyAuras])];
        }
        return result;
      })(),
      characterModel: typeof value.characterModel === 'string' && ['pookie', 'sahur', 'cappuccina', 'tralalero', 'patapim', 'chimpanzini'].includes(value.characterModel) ? value.characterModel : 'pookie',
      bodyColor: typeof value.bodyColor === 'string' && /^#[0-9a-f]{6}$/i.test(value.bodyColor) ? value.bodyColor : '#A78BFA',
      dailyScores: value.dailyScores && typeof value.dailyScores === 'object' ? value.dailyScores : {},
      actions: value.actions && typeof value.actions === 'object' ? value.actions : {},
    };
  } catch {
    return defaultCommunityState();
  }
}

export function saveCommunityState(state: CommunityState, announceChange = true): void {
  try { localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(state)); } catch { /* local session remains usable */ }
  if (announceChange && typeof window !== 'undefined') window.dispatchEvent(new Event('pookalories:data-changed'));
}

export function markCommunityAction(date: string, action: string): void {
  const current = getCommunityState();
  const actions = current.actions[date] ?? [];
  if (actions.includes(action)) return;
  saveCommunityState({ ...current, actions: { ...current.actions, [date]: [...actions, action].slice(0, 30) } });
}

export function resetCommunityState(): void {
  try { localStorage.removeItem(COMMUNITY_STORAGE_KEY); } catch { /* ignore restricted storage */ }
}
