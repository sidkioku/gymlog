import { getCompletedSets } from './models.js';
import { convertWeight } from './weight.js';
import { isPlanBonusEarned } from './plans.js';

export const XP_RULES = {
  SET_XP: 10,
  MACHINE_XP: 20,
  PR_XP: 40,
  IMPROVEMENT_XP: 25,
  PLAN_BONUS_XP: 50,
  WEEKLY_GOAL_XP: 100,
  TODAY_XP_GOAL: 400,
};

export const MULTIPLIER_TIERS = [
  { id: 'base', label: 'Start', multiplier: 1.0, minMachines: 0, minSets: 0, color: '#848C7A' },
  { id: 'solid', label: 'Warmgelaufen', multiplier: 1.2, minMachines: 3, minSets: 7, color: '#00DBE9' },
  { id: 'strong', label: 'Stark', multiplier: 1.4, minMachines: 5, minSets: 12, color: '#C3F400' },
  { id: 'intense', label: 'Ausdauer', multiplier: 1.7, minMachines: 7, minSets: 18, color: '#FF9F1C' },
  { id: 'beast', label: 'Beast Mode', multiplier: 2.0, minMachines: 9, minSets: 24, color: '#FF571A' },
];

export const RANKS = [
  { minLevel: 1, name: 'Rookie', color: '#848C7A' },
  { minLevel: 3, name: 'Eisen', color: '#B8C0AE' },
  { minLevel: 6, name: 'Bronze', color: '#E09F5A' },
  { minLevel: 10, name: 'Silber', color: '#D7E2F2' },
  { minLevel: 15, name: 'Stahl', color: '#00DBE9' },
  { minLevel: 21, name: 'Gold', color: '#FFDB58' },
  { minLevel: 28, name: 'Platin', color: '#7DF4FF' },
  { minLevel: 36, name: 'Titan', color: '#BF7AFF' },
  { minLevel: 50, name: 'Apex', color: '#C3F400' },
];

export const BADGE_DEFINITIONS = [
  { id: 'tier-12', category: 'Trainingslänge', title: 'Warmgelaufen', description: '×1,2-Multiplikator erreicht', target: 1, color: '#00DBE9', icon: 'bolt' },
  { id: 'tier-14', category: 'Trainingslänge', title: 'Vollgas-Einheit', description: '×1,4-Multiplikator erreicht', target: 1, color: '#C3F400', icon: 'flame' },
  { id: 'tier-17', category: 'Trainingslänge', title: 'Ausdauer-Athlet', description: '×1,7-Multiplikator erreicht', target: 1, color: '#FF9F1C', icon: 'flame' },
  { id: 'tier-20', category: 'Trainingslänge', title: 'Beast Mode', description: '×2,0 (≥9 Geräte & ≥24 Sätze)', target: 1, color: '#FF571A', icon: 'crown' },
  { id: 'first-workout', category: 'Konstanz', title: 'Erster Schritt', description: '1. Training abgeschlossen', target: 1, color: '#C3F400', icon: 'flag' },
  { id: 'week-goal-1', category: 'Konstanz', title: 'Wochenziel', description: '1. Woche mit Wochenziel', target: 1, color: '#00DBE9', icon: 'calendar' },
  { id: 'streak-4', category: 'Konstanz', title: 'Im Rhythmus', description: '4-Wochen-Streak erreicht', target: 4, color: '#FF9F1C', icon: 'flame' },
  { id: 'streak-12', category: 'Konstanz', title: 'Unaufhaltbar', description: '12-Wochen-Streak erreicht', target: 12, color: '#FF571A', icon: 'crown' },
  { id: 'pr-1', category: 'Stärke & Pläne', title: 'Rekordjäger', description: '1. Rekord (PR) gebrochen', target: 1, color: '#C3F400', icon: 'trophy' },
  { id: 'pr-10', category: 'Stärke & Pläne', title: 'PR-Maschine', description: '10 Rekorde (PRs) gebrochen', target: 10, color: '#BF7AFF', icon: 'trophy' },
  { id: 'plan-complete-1', category: 'Stärke & Pläne', title: 'Plan-Treu', description: '1 Plan-Tag voll geschafft', target: 1, color: '#00DBE9', icon: 'layers' },
  { id: 'plan-complete-5', category: 'Stärke & Pläne', title: 'Split-Meister', description: '5 Plan-Tage voll geschafft', target: 5, color: '#C3F400', icon: 'medal' },
  { id: 'sets-100', category: 'Meilensteine', title: '100er-Club', description: '100 Sätze abgeschlossen', target: 100, color: '#00DBE9', icon: 'dumbbell' },
  { id: 'sets-500', category: 'Meilensteine', title: 'Eisen-Arbeiter', description: '500 Sätze abgeschlossen', target: 500, color: '#C3F400', icon: 'award' },
  { id: 'vol-25t', category: 'Meilensteine', title: '25-Tonnen-Club', description: '25.000 kg bewegt', target: 25000, color: '#FF571A', icon: 'sparkles' },
  { id: 'long-5', category: 'Meilensteine', title: 'Langstrecken-Lifter', description: '5× mind. ×1,4-Multiplikator', target: 5, color: '#FFDB58', icon: 'medal' },
];

export function formatMultiplierDE(mult) {
  return `×${Number(mult || 1).toFixed(1).replace('.', ',')}`;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function getLocalDayKey(dateLike = new Date()) {
  const d = dateLike instanceof Date ? dateLike : new Date(dateLike);
  if (Number.isNaN(d.getTime())) return getLocalDayKey(new Date());
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function getLocalMonday(dateLike = new Date()) {
  const d = dateLike instanceof Date ? dateLike : new Date(dateLike);
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  const dow = safe.getDay();
  const offset = dow === 0 ? -6 : 1 - dow;
  return new Date(safe.getFullYear(), safe.getMonth(), safe.getDate() + offset, 0, 0, 0, 0);
}

export function getMondayWeekKey(dateLike = new Date()) {
  return getLocalDayKey(getLocalMonday(dateLike));
}

export function getVisitKeyForSession(session) {
  if (session?.planRunId) return `planRun:${session.planRunId}`;
  if (session?.visitId) return `visit:${session.visitId}`;
  return `day:${getLocalDayKey(session?.date || new Date())}`;
}

/** G2: Both minMachines AND minSets must be met. Never time-based. */
export function getMultiplierStatus(machineCount = 0, setCount = 0) {
  const m = Math.max(0, Math.floor(Number(machineCount) || 0));
  const s = Math.max(0, Math.floor(Number(setCount) || 0));
  let tierIdx = 0;
  for (let i = MULTIPLIER_TIERS.length - 1; i >= 0; i--) {
    if (m >= MULTIPLIER_TIERS[i].minMachines && s >= MULTIPLIER_TIERS[i].minSets) {
      tierIdx = i;
      break;
    }
  }
  const currentTier = MULTIPLIER_TIERS[tierIdx];
  const nextTier = MULTIPLIER_TIERS[tierIdx + 1] || null;
  if (!nextTier) {
    return {
      currentTier,
      nextTier: null,
      multiplier: currentTier.multiplier,
      machinesRemaining: 0,
      setsRemaining: 0,
      progressToNext: 1,
      nextHint: `Max. ${formatMultiplierDE(currentTier.multiplier)} aktiv`,
    };
  }
  const machinesRemaining = Math.max(0, nextTier.minMachines - m);
  const setsRemaining = Math.max(0, nextTier.minSets - s);
  const mProg = nextTier.minMachines > 0 ? Math.min(1, m / nextTier.minMachines) : 1;
  const sProg = nextTier.minSets > 0 ? Math.min(1, s / nextTier.minSets) : 1;
  const progressToNext = Math.max(0, Math.min(1, (mProg + sProg) / 2));

  const parts = [];
  if (machinesRemaining > 0) parts.push(`${machinesRemaining} ${machinesRemaining === 1 ? 'Gerät' : 'Geräte'}`);
  if (setsRemaining > 0) parts.push(`${setsRemaining} ${setsRemaining === 1 ? 'Satz' : 'Sätze'}`);
  const nextHint = `Noch ${parts.join(' & ')} bis ${formatMultiplierDE(nextTier.multiplier)}`;

  return {
    currentTier,
    nextTier,
    multiplier: currentTier.multiplier,
    machinesRemaining,
    setsRemaining,
    progressToNext,
    nextHint,
  };
}

export function xpForNextLevel(level = 1) {
  const safe = Math.max(1, Math.floor(Number(level) || 1));
  return 250 + (safe - 1) * 100;
}

export function getRankForLevel(level = 1) {
  let current = RANKS[0];
  let nextRank = null;
  for (let i = 0; i < RANKS.length; i++) {
    if (level >= RANKS[i].minLevel) {
      current = RANKS[i];
      nextRank = RANKS[i + 1] || null;
    }
  }
  return { rank: current, nextRank };
}

export function getLevelInfo(totalXP = 0) {
  let remaining = Math.max(0, Math.floor(Number(totalXP) || 0));
  let level = 1;
  while (remaining >= xpForNextLevel(level)) {
    remaining -= xpForNextLevel(level);
    level += 1;
  }
  const needed = xpForNextLevel(level);
  const { rank, nextRank } = getRankForLevel(level);
  return {
    level,
    totalXP: Math.max(0, Math.floor(Number(totalXP) || 0)),
    xpIntoLevel: remaining,
    xpForNext: needed,
    xpRemaining: Math.max(0, needed - remaining),
    progress: needed > 0 ? Math.min(1, remaining / needed) : 0,
    rank,
    nextRank,
  };
}

function clampGoal(goal) {
  const n = Math.round(Number(goal) || 3);
  return Math.max(1, Math.min(7, n));
}

function computeSessionKgStats(session) {
  const completed = getCompletedSets(session);
  const unit = session.weightUnit || 'kg';
  let maxWeightKg = 0;
  let best1RMKg = 0;
  let volumeKg = 0;
  let totalReps = 0;
  completed.forEach((set) => {
    const wKg = convertWeight(set.weight, unit, 'kg');
    const e1rm = wKg * (1 + set.reps / 30);
    if (wKg > maxWeightKg) maxWeightKg = wKg;
    if (e1rm > best1RMKg) best1RMKg = e1rm;
    volumeKg += wKg * set.reps;
    totalReps += set.reps;
  });
  return { setCount: completed.length, maxWeightKg, best1RMKg, volumeKg, totalReps };
}

export function computeWeeklyStreak(sessions = [], weeklyGoal = 3, now = new Date()) {
  const goal = clampGoal(weeklyGoal);
  const nowDate = now instanceof Date ? now : new Date(now);
  const currentMonday = getLocalMonday(nowDate);
  const currentWeekKey = getLocalDayKey(currentMonday);

  const weekDaysMap = new Map();
  let earliestMonday = null;

  (Array.isArray(sessions) ? sessions : []).forEach((s) => {
    if (!getCompletedSets(s).length) return;
    const d = new Date(s.date);
    if (Number.isNaN(d.getTime())) return;
    const monday = getLocalMonday(d);
    if (monday.getTime() > currentMonday.getTime()) return;
    const wKey = getLocalDayKey(monday);
    const dKey = getLocalDayKey(d);
    if (!weekDaysMap.has(wKey)) weekDaysMap.set(wKey, new Set());
    weekDaysMap.get(wKey).add(dKey);
    if (!earliestMonday || monday.getTime() < earliestMonday.getTime()) {
      earliestMonday = monday;
    }
  });

  const weekMetaByKey = new Map();
  const goalCompletionDays = new Set();
  let streak = 0;
  let bestStreak = 0;
  let freezesAvailable = 0;
  let weeksTowardFreeze = 0;
  let completedWeeksCount = 0;

  if (earliestMonday) {
    let cursor = new Date(earliestMonday);
    while (cursor.getTime() < currentMonday.getTime()) {
      const wKey = getLocalDayKey(cursor);
      const daySet = weekDaysMap.get(wKey);
      const days = daySet ? daySet.size : 0;
      let status = 'missed';
      if (days >= goal) {
        completedWeeksCount += 1;
        const sortedDays = [...daySet].sort();
        goalCompletionDays.add(sortedDays[goal - 1]);
        streak += 1;
        weeksTowardFreeze += 1;
        status = 'met';
        if (weeksTowardFreeze >= 4) {
          freezesAvailable = Math.min(2, freezesAvailable + 1);
          weeksTowardFreeze = 0;
        }
        if (streak > bestStreak) bestStreak = streak;
      } else if (streak > 0 && freezesAvailable > 0) {
        freezesAvailable -= 1;
        status = 'frozen';
      } else {
        streak = 0;
        status = 'missed';
      }
      weekMetaByKey.set(wKey, { daysCount: days, status });
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 7, 0, 0, 0, 0);
    }
  }

  const currentDaySet = weekDaysMap.get(currentWeekKey);
  const currentWeekDays = currentDaySet ? currentDaySet.size : 0;
  let currentStatus = 'active';
  if (currentWeekDays >= goal) {
    completedWeeksCount += 1;
    const sortedDays = [...currentDaySet].sort();
    goalCompletionDays.add(sortedDays[goal - 1]);
    streak += 1;
    weeksTowardFreeze += 1;
    currentStatus = 'met';
    if (weeksTowardFreeze >= 4) {
      freezesAvailable = Math.min(2, freezesAvailable + 1);
      weeksTowardFreeze = 0;
    }
    if (streak > bestStreak) bestStreak = streak;
  }
  weekMetaByKey.set(currentWeekKey, { daysCount: currentWeekDays, status: currentStatus });

  const recentWeeks = [];
  for (let offset = -5; offset <= 0; offset++) {
    const m = new Date(
      currentMonday.getFullYear(),
      currentMonday.getMonth(),
      currentMonday.getDate() + offset * 7,
      0, 0, 0, 0
    );
    const wKey = getLocalDayKey(m);
    const recorded = weekMetaByKey.get(wKey);
    const isBeforeStart = !earliestMonday || m.getTime() < earliestMonday.getTime();
    recentWeeks.push({
      weekKey: wKey,
      label: `${pad2(m.getDate())}.${pad2(m.getMonth() + 1)}.`,
      daysCount: recorded ? recorded.daysCount : 0,
      goal,
      status: offset === 0 ? currentStatus : isBeforeStart ? 'empty' : (recorded?.status || 'missed'),
      isCurrent: offset === 0,
    });
  }

  return {
    currentStreak: streak,
    bestStreak,
    currentWeekDays,
    weeklyGoal: goal,
    freezesAvailable,
    maxFreezes: 2,
    weeksUntilNextFreeze: 4 - weeksTowardFreeze,
    completedWeeksCount,
    weeklyBonusXP: completedWeeksCount * XP_RULES.WEEKLY_GOAL_XP,
    goalCompletionDays,
    recentWeeks,
  };
}

/**
 * Deterministic, retroactive gamification computation from sessions + planRuns.
 */
export function computeGamificationState(sessions = [], options = {}) {
  const {
    planRuns = [],
    weeklyGoal = 3,
    activeSession = null,
    activePlanRun = null,
    activeFreeVisit = null,
    now = new Date(),
  } = options;

  const nowDate = now instanceof Date ? now : new Date(now);
  const todayKey = getLocalDayKey(nowDate);
  const planRunsById = new Map();
  (Array.isArray(planRuns) ? planRuns : []).forEach((pr) => {
    if (pr?.id) planRunsById.set(pr.id, pr);
  });

  const activeContainerKey = activePlanRun?.id
    ? `planRun:${activePlanRun.id}`
    : activeFreeVisit?.id
      ? `visit:${activeFreeVisit.id}`
      : null;

  const baseSessions = (Array.isArray(sessions) ? sessions : []).filter(
    (s) => getCompletedSets(s).length > 0
  );

  // Include live activeSession completed sets for instant live feedback
  const workingSessions = [...baseSessions];
  if (activeSession && getCompletedSets(activeSession).length > 0 && !baseSessions.some((s) => s.id === activeSession.id)) {
    const liveCopy = { ...activeSession };
    if (!liveCopy.planRunId && activePlanRun?.id) liveCopy.planRunId = activePlanRun.id;
    else if (!liveCopy.visitId && !liveCopy.planRunId && activeFreeVisit?.id) liveCopy.visitId = activeFreeVisit.id;
    workingSessions.push(liveCopy);
  }

  const chronological = [...workingSessions].sort((a, b) => {
    const da = new Date(a.startedAt || a.date).getTime() || 0;
    const db = new Date(b.startedAt || b.date).getTime() || 0;
    return da - db;
  });

  const visitMap = new Map();
  chronological.forEach((s) => {
    const key = getVisitKeyForSession(s);
    if (!visitMap.has(key)) {
      visitMap.set(key, {
        key,
        planRunId: s.planRunId || null,
        visitId: s.visitId || null,
        startedAt: s.startedAt || s.date,
        endedAt: s.date,
        dayKey: getLocalDayKey(s.date),
        sessions: [],
      });
    }
    const v = visitMap.get(key);
    v.sessions.push(s);
    if (new Date(s.date).getTime() >= new Date(v.endedAt).getTime()) {
      v.endedAt = s.date;
      v.dayKey = getLocalDayKey(s.date);
    }
  });

  const visits = [...visitMap.values()].sort(
    (a, b) => (new Date(a.startedAt).getTime() || 0) - (new Date(b.startedAt).getTime() || 0)
  );

  // Machine history for PR & improvement tracking
  const machineHistory = new Map();
  let totalVisitXPAll = 0;
  let totalPRCount = 0;
  let planBonusVisitsCount = 0;
  let strongOrAboveVisitsCount = 0;
  let lifetimeSets = 0;
  let lifetimeVolumeKg = 0;

  const scoredVisits = visits.map((v) => {
    const perMachine = new Map();
    let setCount = 0;
    let volumeKg = 0;

    v.sessions.forEach((s) => {
      const st = computeSessionKgStats(s);
      setCount += st.setCount;
      volumeKg += st.volumeKg;
      const prevM = perMachine.get(s.machineId) || {
        machineId: s.machineId,
        machineName: s.machineName,
        maxWeightKg: 0,
        best1RMKg: 0,
        volumeKg: 0,
        totalReps: 0,
        sessions: [],
      };
      if (st.maxWeightKg > prevM.maxWeightKg) prevM.maxWeightKg = st.maxWeightKg;
      if (st.best1RMKg > prevM.best1RMKg) prevM.best1RMKg = st.best1RMKg;
      prevM.volumeKg += st.volumeKg;
      prevM.totalReps += st.totalReps;
      prevM.sessions.push({ session: s, stats: st });
      perMachine.set(s.machineId, prevM);
    });

    const machineCount = perMachine.size;
    const multStatus = getMultiplierStatus(machineCount, setCount);
    const baseSetXP = setCount * XP_RULES.SET_XP;
    const baseMachineXP = machineCount * XP_RULES.MACHINE_XP;
    const baseWorkXP = baseSetXP + baseMachineXP;
    const multipliedWorkXP = Math.round(baseWorkXP * multStatus.multiplier);
    const multiplierBonusXP = multipliedWorkXP - baseWorkXP;

    let prCount = 0;
    let improvementCount = 0;
    const prMachines = [];
    const improvedMachines = [];

    perMachine.forEach((mAgg, machineId) => {
      const hist = machineHistory.get(machineId);
      if (hist) {
        const isPR =
          mAgg.maxWeightKg > hist.bestWeightKg + 0.01 ||
          mAgg.best1RMKg > hist.best1RMKg + 0.05;
        if (isPR) {
          prCount += 1;
          prMachines.push(mAgg.machineName);
        }
        const isImproved =
          mAgg.maxWeightKg > hist.lastMaxWeightKg + 0.01 ||
          (mAgg.maxWeightKg >= hist.lastMaxWeightKg - 0.01 &&
            (mAgg.totalReps > hist.lastTotalReps || mAgg.volumeKg > hist.lastVolumeKg + 0.5));
        if (isImproved) {
          improvementCount += 1;
          improvedMachines.push(mAgg.machineName);
        }
      }

      // Advance history with each session in this visit
      const nextBestWeight = Math.max(hist?.bestWeightKg || 0, mAgg.maxWeightKg);
      const nextBest1RM = Math.max(hist?.best1RMKg || 0, mAgg.best1RMKg);
      const lastEntry = mAgg.sessions[mAgg.sessions.length - 1].stats;
      machineHistory.set(machineId, {
        bestWeightKg: nextBestWeight,
        best1RMKg: nextBest1RM,
        lastMaxWeightKg: lastEntry.maxWeightKg,
        lastTotalReps: lastEntry.totalReps,
        lastVolumeKg: lastEntry.volumeKg,
      });
    });

    const prXP = prCount * XP_RULES.PR_XP;
    const improvementXP = improvementCount * XP_RULES.IMPROVEMENT_XP;
    const linkedPlanRun = v.planRunId ? planRunsById.get(v.planRunId) : null;
    const earnedPlanBonus = linkedPlanRun ? isPlanBonusEarned(linkedPlanRun, machineCount) : false;
    const planBonusXP = earnedPlanBonus ? XP_RULES.PLAN_BONUS_XP : 0;
    const totalVisitXP = multipliedWorkXP + prXP + improvementXP + planBonusXP;

    totalVisitXPAll += totalVisitXP;
    totalPRCount += prCount;
    if (earnedPlanBonus) planBonusVisitsCount += 1;
    if (multStatus.multiplier >= 1.4) strongOrAboveVisitsCount += 1;
    lifetimeSets += setCount;
    lifetimeVolumeKg += volumeKg;

    return {
      ...v,
      machineIds: [...perMachine.keys()],
      machineCount,
      setCount,
      volumeKg: Math.round(volumeKg * 10) / 10,
      multiplier: multStatus.multiplier,
      tier: multStatus.currentTier,
      multiplierStatus: multStatus,
      baseSetXP,
      baseMachineXP,
      baseWorkXP,
      multipliedWorkXP,
      multiplierBonusXP,
      prCount,
      prMachines,
      prXP,
      improvementCount,
      improvedMachines,
      improvementXP,
      earnedPlanBonus,
      planBonusXP,
      totalVisitXP,
    };
  });

  const streak = computeWeeklyStreak(workingSessions, weeklyGoal, nowDate);
  const totalXP = totalVisitXPAll + streak.weeklyBonusXP;
  const levelInfo = getLevelInfo(totalXP);

  let todayXP = scoredVisits
    .filter((v) => v.dayKey === todayKey)
    .reduce((acc, v) => acc + v.totalVisitXP, 0);
  if (streak.goalCompletionDays.has(todayKey)) {
    todayXP += XP_RULES.WEEKLY_GOAL_XP;
  }

  const visitsById = new Map(scoredVisits.map((v) => [v.key, v]));

  let activeVisitSummary = null;
  if (activeContainerKey) {
    const existing = visitsById.get(activeContainerKey);
    if (existing) {
      activeVisitSummary = existing;
    } else {
      const zeroMult = getMultiplierStatus(0, 0);
      activeVisitSummary = {
        key: activeContainerKey,
        machineIds: [],
        machineCount: 0,
        setCount: 0,
        volumeKg: 0,
        multiplier: 1.0,
        tier: zeroMult.currentTier,
        multiplierStatus: zeroMult,
        baseSetXP: 0,
        baseMachineXP: 0,
        baseWorkXP: 0,
        multipliedWorkXP: 0,
        multiplierBonusXP: 0,
        prCount: 0,
        prMachines: [],
        prXP: 0,
        improvementCount: 0,
        improvedMachines: [],
        improvementXP: 0,
        earnedPlanBonus: false,
        planBonusXP: 0,
        totalVisitXP: 0,
      };
    }
  }

  const maxMult = scoredVisits.reduce((acc, v) => Math.max(acc, v.multiplier), 0);
  const badgeValues = {
    'tier-12': maxMult >= 1.2 ? 1 : 0,
    'tier-14': maxMult >= 1.4 ? 1 : 0,
    'tier-17': maxMult >= 1.7 ? 1 : 0,
    'tier-20': maxMult >= 2.0 ? 1 : 0,
    'first-workout': scoredVisits.length > 0 ? 1 : 0,
    'week-goal-1': streak.completedWeeksCount > 0 ? 1 : 0,
    'streak-4': streak.bestStreak,
    'streak-12': streak.bestStreak,
    'pr-1': totalPRCount,
    'pr-10': totalPRCount,
    'plan-complete-1': planBonusVisitsCount,
    'plan-complete-5': planBonusVisitsCount,
    'sets-100': lifetimeSets,
    'sets-500': lifetimeSets,
    'vol-25t': Math.round(lifetimeVolumeKg),
    'long-5': strongOrAboveVisitsCount,
  };

  const badges = BADGE_DEFINITIONS.map((def) => {
    const current = Math.max(0, badgeValues[def.id] || 0);
    const unlocked = current >= def.target;
    return {
      ...def,
      current: Math.min(def.target, current),
      rawCurrent: current,
      unlocked,
      progress: def.target > 0 ? Math.min(1, current / def.target) : 1,
    };
  });

  return {
    totalXP,
    todayXP,
    todayGoalXP: XP_RULES.TODAY_XP_GOAL,
    levelInfo,
    streak,
    badges,
    unlockedBadgesCount: badges.filter((b) => b.unlocked).length,
    visits: scoredVisits,
    visitsById,
    activeVisitSummary,
    stats: {
      totalVisits: scoredVisits.length,
      totalPRCount,
      planBonusVisitsCount,
      strongOrAboveVisitsCount,
      lifetimeSets,
      lifetimeVolumeKg: Math.round(lifetimeVolumeKg * 10) / 10,
    },
  };
}

/**
 * Computes exact before/after delta for the unified Workout/PlanRun completion modal.
 */
export function computeCompletionSummary(sessions = [], planRuns = [], options = {}) {
  const {
    visitKey,
    planRun = null,
    freeVisit = null,
    weeklyGoal = 3,
    now = new Date(),
  } = options;

  const targetKey = visitKey
    || (planRun?.id ? `planRun:${planRun.id}` : freeVisit?.id ? `visit:${freeVisit.id}` : null);

  const afterState = computeGamificationState(sessions, { planRuns, weeklyGoal, now });
  const sessionsBefore = targetKey
    ? sessions.filter((s) => getVisitKeyForSession(s) !== targetKey)
    : sessions;
  const planRunsBefore = planRun?.id
    ? planRuns.filter((pr) => pr.id !== planRun.id)
    : planRuns;
  const beforeState = computeGamificationState(sessionsBefore, {
    planRuns: planRunsBefore,
    weeklyGoal,
    now,
  });

  const visit = (targetKey && afterState.visitsById.get(targetKey)) || {
    key: targetKey || 'visit',
    machineIds: [],
    machineCount: 0,
    setCount: 0,
    volumeKg: 0,
    multiplier: 1.0,
    tier: MULTIPLIER_TIERS[0],
    multiplierStatus: getMultiplierStatus(0, 0),
    baseSetXP: 0,
    baseMachineXP: 0,
    baseWorkXP: 0,
    multipliedWorkXP: 0,
    multiplierBonusXP: 0,
    prCount: 0,
    prMachines: [],
    prXP: 0,
    improvementCount: 0,
    improvedMachines: [],
    improvementXP: 0,
    earnedPlanBonus: false,
    planBonusXP: 0,
    totalVisitXP: 0,
  };

  const startedAt = planRun?.startedAt || freeVisit?.startedAt || visit.startedAt;
  const endedAt = planRun?.completedAt || freeVisit?.endedAt || visit.endedAt || new Date().toISOString();
  const durationSeconds = planRun?.durationSeconds != null
    ? planRun.durationSeconds
    : Math.max(0, Math.round(((new Date(endedAt).getTime() || Date.now()) - (new Date(startedAt).getTime() || Date.now())) / 1000));

  const weeklyGoalJustCompleted = afterState.streak.completedWeeksCount > beforeState.streak.completedWeeksCount;
  const weeklyBonusXP = weeklyGoalJustCompleted ? XP_RULES.WEEKLY_GOAL_XP : 0;
  const totalEarnedXP = Math.max(0, afterState.totalXP - beforeState.totalXP);

  const prevUnlocked = new Set(beforeState.badges.filter((b) => b.unlocked).map((b) => b.id));
  const newlyUnlockedBadges = afterState.badges.filter((b) => b.unlocked && !prevUnlocked.has(b.id));

  return {
    mode: planRun ? 'plan' : 'free',
    planRun,
    freeVisit,
    durationSeconds,
    visit: {
      ...visit,
      durationSeconds,
      weeklyGoalJustCompleted,
      weeklyBonusXP,
      totalEarnedXP,
    },
    prevLevelInfo: beforeState.levelInfo,
    newLevelInfo: afterState.levelInfo,
    leveledUp: afterState.levelInfo.level > beforeState.levelInfo.level,
    rankedUp: afterState.levelInfo.rank.name !== beforeState.levelInfo.rank.name,
    newlyUnlockedBadges,
    streak: {
      ...afterState.streak,
      freezeJustEarned: afterState.streak.freezesAvailable > beforeState.streak.freezesAvailable,
    },
  };
}
