export type PixelBiomeId = 'sky' | 'castle' | 'camp' | 'forest' | 'sea';

export type PerchKind = 'card' | 'castle' | 'camp' | 'tree' | 'dock';

export interface KnightStrikeDetail {
  clientX: number;
  clientY: number;
  xp: number;
  dateLabel?: string;
  source: 'commit' | 'dummy';
}

export interface KnightPatrolDetail {
  clientX: number;
  clientY: number;
  weekIndex: number;
}

export interface SnowBurstDetail {
  clientX: number;
  clientY: number;
  width: number;
  count: number;
}

export const KNIGHT_STRIKE_EVENT = 'satria:knight-strike';
export const KNIGHT_PATROL_EVENT = 'satria:knight-patrol';
export const SNOW_BURST_EVENT = 'satria:snow-burst';

export function emitKnightStrike(detail: KnightStrikeDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<KnightStrikeDetail>(KNIGHT_STRIKE_EVENT, { detail }),
  );
}

export function emitKnightPatrol(detail: KnightPatrolDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<KnightPatrolDetail>(KNIGHT_PATROL_EVENT, { detail }),
  );
}

export function emitSnowBurst(detail: SnowBurstDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<SnowBurstDetail>(SNOW_BURST_EVENT, { detail }),
  );
}
