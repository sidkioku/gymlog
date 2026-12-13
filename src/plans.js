import { generateId, normalizeDateISO, getCompletedSets } from './models.js';
import { convertWeight } from './weight.js';

export const PLAN_DAY_COLORS = ['#C3F400', '#00DBE9', '#FF571A', '#BF7AFF', '#FFDB58', '#FF6EA7', '#7DF4FF'];

function uniqueIds(list) {
  const out = [];
  const seen = new Set();
  (Array.isArray(list) ? list : []).forEach((id) => {
    const s = id == null ? '' : String(id);
    if (s && !seen.has(s)) {
      seen.add(s);
      out.push(s);
    }
  });
  return out;
}

export function createTrainingDay(raw = {}, index = 0) {
  const color = typeof raw.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.color)
    ? raw.color
    : PLAN_DAY_COLORS[index % PLAN_DAY_COLORS.length];
  return {
    id: raw.id ? String(raw.id) : generateId(),
    name: String(raw.name || `Tag ${index + 1}`).trim() || `Tag ${index + 1}`,
    color,
    notes: String(raw.notes ?? '').trim(),
    machineIds: uniqueIds(raw.machineIds),
  };
}

export function createTrainingPlan(raw = {}) {
  const now = new Date().toISOString();
  const days = (Array.isArray(raw.days) ? raw.days : []).map((d, i) => createTrainingDay(d, i));
  const lastId = raw.lastCompletedDayId ? String(raw.lastCompletedDayId) : null;
  return {
    id: raw.id ? String(raw.id) : generateId(),
    name: String(raw.name || 'Mein Plan').trim() || 'Mein Plan',
    description: String(raw.description ?? '').trim(),
    days,
    lastCompletedDayId: lastId,
    lastCompletedAt: raw.lastCompletedAt ? normalizeDateISO(raw.lastCompletedAt) : null,
    createdAt: raw.createdAt ? normalizeDateISO(raw.createdAt) : now,
    updatedAt: raw.updatedAt ? normalizeDateISO(raw.updatedAt) : now,
  };
}

/** Rotation (D1): next day after lastCompletedDayId, else first day. */
export function getNextSuggestedDay(plan) {
  if (!plan?.days?.length) return null;
  const idx = plan.lastCompletedDayId
    ? plan.days.findIndex((d) => d.id === plan.lastCompletedDayId)
    : -1;
  if (idx < 0) return plan.days[0];
  return plan.days[(idx + 1) % plan.days.length];
}

export const PLAN_TEMPLATES = [
  {
    id: 'ppl',
    name: 'Push / Pull / Legs',
    short: 'PPL',
    description: '3er-Split Rotation',
    days: [
      {
        name: 'Push Day',
        color: '#C3F400',
        notes: 'Brust, Schultern, Trizeps',
        machines: [
          ['Brustpresse', 'Brust'],
          ['Chest Incline', 'Brust'],
          ['Pectoral Machine', 'Brust'],
          ['Shoulder Press', 'Schultern'],
          ['Delts Machine', 'Schultern'],
          ['Arm Extension', 'Arme'],
        ],
      },
      {
        name: 'Pull Day',
        color: '#00DBE9',
        notes: 'Rücken, Bizeps',
        machines: [
          ['Latziehen', 'Rücken'],
          ['Low Row', 'Rücken'],
          ['Upper Back', 'Rücken'],
          ['Lower Back', 'Rücken'],
          ['Arm Curl einseitig', 'Arme'],
        ],
      },
      {
        name: 'Leg & Core Day',
        color: '#FF571A',
        notes: 'Beine, Bauch',
        machines: [
          ['Beinpresse', 'Beine'],
          ['Leg Extension', 'Beine'],
          ['Leg Curl', 'Beine'],
          ['Wadenheben', 'Beine'],
          ['Abdominal Crunch', 'Bauch'],
          ['Rotary Torso', 'Bauch'],
        ],
      },
    ],
  },
  {
    id: 'ok-uk',
    name: 'Oberkörper / Unterkörper',
    short: 'OK/UK',
    description: '2er-Split Rotation',
    days: [
      {
        name: 'Oberkörper',
        color: '#C3F400',
        notes: '',
        machines: [
          ['Brustpresse', 'Brust'],
          ['Latziehen', 'Rücken'],
          ['Shoulder Press', 'Schultern'],
          ['Low Row', 'Rücken'],
          ['Pectoral Machine', 'Brust'],
          ['Arm Curl einseitig', 'Arme'],
          ['Arm Extension', 'Arme'],
        ],
      },
      {
        name: 'Unterkörper & Core',
        color: '#FF571A',
        notes: '',
        machines: [
          ['Beinpresse', 'Beine'],
          ['Leg Extension', 'Beine'],
          ['Leg Curl', 'Beine'],
          ['Wadenheben', 'Beine'],
          ['Lower Back', 'Rücken'],
          ['Abdominal Crunch', 'Bauch'],
          ['Rotary Torso', 'Bauch'],
        ],
      },
    ],
  },
  {
    id: 'fullbody',
    name: 'Ganzkörper',
    short: 'Ganzkörper',
    description: 'A/B im Wechsel',
    days: [
      {
        name: 'Ganzkörper A',
        color: '#C3F400',
        notes: '',
        machines: [
          ['Beinpresse', 'Beine'],
          ['Brustpresse', 'Brust'],
          ['Latziehen', 'Rücken'],
          ['Shoulder Press', 'Schultern'],
          ['Leg Curl', 'Beine'],
          ['Abdominal Crunch', 'Bauch'],
        ],
      },
      {
        name: 'Ganzkörper B',
        color: '#00DBE9',
        notes: '',
        machines: [
          ['Leg Extension', 'Beine'],
          ['Chest Incline', 'Brust'],
          ['Low Row', 'Rücken'],
          ['Delts Machine', 'Schultern'],
          ['Wadenheben', 'Beine'],
          ['Arm Curl einseitig', 'Arme'],
          ['Arm Extension', 'Arme'],
        ],
      },
    ],
  },
];

export function getPlanTemplate(templateId) {
  return PLAN_TEMPLATES.find((t) => t.id === templateId) || null;
}

/**
 * Maps template machine names to existing machines (case-insensitive exact name),
 * falling back to an unused machine of the same muscle group.
 */
export function instantiatePlanFromTemplate(templateId, machines = []) {
  const tpl = getPlanTemplate(templateId);
  if (!tpl) return null;
  const list = Array.isArray(machines) ? machines : [];
  const byName = new Map();
  list.forEach((m) => {
    const key = String(m.name || '').trim().toLowerCase();
    if (key && !byName.has(key)) byName.set(key, m);
  });

  const days = tpl.days.map((day, i) => {
    const used = new Set();
    const ids = [];
    day.machines.forEach(([name, group]) => {
      let match = byName.get(name.toLowerCase());
      if (match && used.has(match.id)) match = null;
      if (!match) {
        match = list.find((m) => m.muscleGroup === group && !used.has(m.id) && !ids.includes(m.id)
          && !tpl.days.some((d) => d.machines.some(([n]) => n.toLowerCase() === String(m.name).trim().toLowerCase())));
      }
      if (match && !used.has(match.id)) {
        used.add(match.id);
        ids.push(match.id);
      }
    });
    return createTrainingDay({ name: day.name, color: day.color, notes: day.notes, machineIds: ids }, i);
  });

  return createTrainingPlan({ name: tpl.name, description: tpl.description, days });
}

export function createActivePlanRun(plan, day) {
  if (!plan || !day) return null;
  return {
    id: generateId(),
    planId: plan.id,
    planName: plan.name,
    dayId: day.id,
    dayName: day.name,
    dayColor: day.color || PLAN_DAY_COLORS[0],
    startedAt: new Date().toISOString(),
    plannedMachineIds: uniqueIds(day.machineIds),
    skippedMachineIds: [],
    extraMachineIds: [],
    sessionIds: [],
    notes: '',
  };
}

export function normalizeActivePlanRun(raw) {
  if (!raw || typeof raw !== 'object' || !raw.id) return null;
  return {
    id: String(raw.id),
    planId: raw.planId ? String(raw.planId) : null,
    planName: String(raw.planName || 'Plan'),
    dayId: raw.dayId ? String(raw.dayId) : null,
    dayName: String(raw.dayName || 'Trainingstag'),
    dayColor: typeof raw.dayColor === 'string' ? raw.dayColor : PLAN_DAY_COLORS[0],
    startedAt: normalizeDateISO(raw.startedAt || new Date().toISOString()),
    plannedMachineIds: uniqueIds(raw.plannedMachineIds),
    skippedMachineIds: uniqueIds(raw.skippedMachineIds),
    extraMachineIds: uniqueIds(raw.extraMachineIds),
    sessionIds: uniqueIds(raw.sessionIds),
    notes: String(raw.notes ?? ''),
  };
}

function sessionsOfRun(run, sessions) {
  const ids = new Set(run?.sessionIds || []);
  return (Array.isArray(sessions) ? sessions : []).filter(
    (s) => ids.has(s.id) || (run?.id && s.planRunId === run.id)
  );
}

export function getRunCompletedMachineIds(run, sessions) {
  const out = [];
  sessionsOfRun(run, sessions).forEach((s) => {
    if (getCompletedSets(s).length > 0 && !out.includes(s.machineId)) out.push(s.machineId);
  });
  return out;
}

/** Checklist statuses: planned first, then extras. */
export function getRunMachineStatuses(run, sessions) {
  if (!run) return [];
  const completed = new Set(getRunCompletedMachineIds(run, sessions));
  const skipped = new Set(run.skippedMachineIds || []);
  const planned = run.plannedMachineIds || [];
  const extras = (run.extraMachineIds || []).filter((id) => !planned.includes(id));
  const rows = [
    ...planned.map((id) => ({ machineId: id, isExtra: false })),
    ...extras.map((id) => ({ machineId: id, isExtra: true })),
  ].map((row) => {
    let status = 'open';
    if (completed.has(row.machineId)) status = 'completed';
    else if (skipped.has(row.machineId)) status = 'skipped';
    return { ...row, status, isNext: false };
  });
  const next = rows.find((r) => r.status === 'open');
  if (next) next.isNext = true;
  return rows;
}

function aggregateSessions(sessionList) {
  let totalSets = 0;
  let totalVolumeKg = 0;
  sessionList.forEach((s) => {
    getCompletedSets(s).forEach((set) => {
      totalSets += 1;
      totalVolumeKg += convertWeight(set.weight, s.weightUnit || 'kg', 'kg') * set.reps;
    });
  });
  return { totalSets, totalVolumeKg: Math.round(totalVolumeKg * 10) / 10 };
}

function computeRunMetrics(base, runSessions) {
  const valid = runSessions.filter((s) => getCompletedSets(s).length > 0);
  const completedMachineIds = [];
  valid.forEach((s) => {
    if (!completedMachineIds.includes(s.machineId)) completedMachineIds.push(s.machineId);
  });
  const planned = base.plannedMachineIds || [];
  const plannedDone = planned.filter((id) => completedMachineIds.includes(id)).length;
  const { totalSets, totalVolumeKg } = aggregateSessions(valid);
  return {
    completedMachineIds,
    sessionIds: valid.map((s) => s.id),
    totalSets,
    totalVolumeKg,
    completionRatio: planned.length ? Math.round((plannedDone / planned.length) * 1000) / 1000 : 1,
    isFullyCompleted: planned.length > 0 && plannedDone === planned.length,
  };
}

export function createPlanRunFromActive(run, sessions, notes = '') {
  if (!run) return null;
  const runSessions = sessionsOfRun(run, sessions);
  const completedAt = new Date().toISOString();
  const metrics = computeRunMetrics(run, runSessions);
  const startedMs = new Date(run.startedAt).getTime();
  return createPlanRun({
    id: run.id,
    planId: run.planId,
    planName: run.planName,
    dayId: run.dayId,
    dayName: run.dayName,
    dayColor: run.dayColor,
    startedAt: run.startedAt,
    completedAt,
    durationSeconds: Number.isFinite(startedMs) ? Math.max(0, Math.round((Date.now() - startedMs) / 1000)) : 0,
    plannedMachineIds: run.plannedMachineIds,
    skippedMachineIds: (run.skippedMachineIds || []).filter((id) => !metrics.completedMachineIds.includes(id)),
    extraMachineIds: run.extraMachineIds,
    notes: String(notes ?? run.notes ?? '').trim(),
    ...metrics,
  });
}

export function createPlanRun(raw = {}) {
  const ratio = Number(raw.completionRatio);
  return {
    id: raw.id ? String(raw.id) : generateId(),
    planId: raw.planId ? String(raw.planId) : null,
    planName: String(raw.planName || 'Plan'),
    dayId: raw.dayId ? String(raw.dayId) : null,
    dayName: String(raw.dayName || 'Trainingstag'),
    dayColor: typeof raw.dayColor === 'string' ? raw.dayColor : PLAN_DAY_COLORS[0],
    startedAt: normalizeDateISO(raw.startedAt || raw.completedAt || new Date().toISOString()),
    completedAt: normalizeDateISO(raw.completedAt || new Date().toISOString()),
    durationSeconds: Math.max(0, Math.round(Number(raw.durationSeconds) || 0)),
    plannedMachineIds: uniqueIds(raw.plannedMachineIds),
    completedMachineIds: uniqueIds(raw.completedMachineIds),
    skippedMachineIds: uniqueIds(raw.skippedMachineIds),
    extraMachineIds: uniqueIds(raw.extraMachineIds),
    sessionIds: uniqueIds(raw.sessionIds),
    totalSets: Math.max(0, Math.round(Number(raw.totalSets) || 0)),
    totalVolumeKg: Math.max(0, Number(raw.totalVolumeKg) || 0),
    completionRatio: Number.isFinite(ratio) ? Math.max(0, Math.min(1, ratio)) : 0,
    isFullyCompleted: Boolean(raw.isFullyCompleted),
    notes: String(raw.notes ?? '').trim(),
  };
}

/** Recomputes aggregates from remaining sessions; returns null if none remain. */
export function recomputePlanRun(planRun, sessions) {
  if (!planRun) return null;
  const runSessions = sessionsOfRun(planRun, sessions).filter((s) => getCompletedSets(s).length > 0);
  if (!runSessions.length) return null;
  const metrics = computeRunMetrics(planRun, runSessions);
  return createPlanRun({
    ...planRun,
    ...metrics,
    skippedMachineIds: (planRun.skippedMachineIds || []).filter((id) => !metrics.completedMachineIds.includes(id)),
  });
}

/** A2: fair plan bonus incl. substitutes. */
export function isPlanBonusEarned(planRun, distinctMachineCount = null) {
  if (!planRun) return false;
  const planned = (planRun.plannedMachineIds || []).length;
  if (planned <= 0) return false;
  const count = distinctMachineCount ?? (planRun.completedMachineIds || []).length;
  return Boolean(planRun.isFullyCompleted) || count >= planned;
}
