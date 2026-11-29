export interface LeaderboardStats {
  bestErrorMl: number | null; // lowest abs error in mL
  bestStreak: number;
  bestShiftScore: number;
  totalPatientsSaved: number;
  perfectHits: number;
}

const STORAGE_KEY = 'blood-station-sim-stats-v1';

const DEFAULT_STATS: LeaderboardStats = {
  bestErrorMl: null,
  bestStreak: 0,
  bestShiftScore: 0,
  totalPatientsSaved: 0,
  perfectHits: 0,
};

export function loadStats(): LeaderboardStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    return { ...DEFAULT_STATS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STATS;
  }
}

export function saveStats(stats: LeaderboardStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}
