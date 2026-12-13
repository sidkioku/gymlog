import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createMachine,
  createWorkoutSession,
  createWorkoutSet,
  getDefaultMachines,
  getSessionBest1RM,
  getSessionMaxWeight,
  getSessionTotalVolume,
  normalizeDateISO,
  prepareSessionForMachine,
} from '../src/models.js';
import {
  convertWeight,
  dualWeight,
  formatNumber,
  formatRestTime,
  parseDecimalInput,
  roundConvertedWeight,
} from '../src/weight.js';
import {
  computeMuscleHeatmapStats,
  evaluateAllOverloads,
  evaluateOverload,
  getPersonalRecord,
} from '../src/overload.js';
import {
  createFullBackupPayload,
  exportMachinesToCSV,
  exportWorkoutsToCSV,
  importMachinesFromCSV,
  importWorkoutsFromCSV,
  parseBackupJSON,
  SAMPLE_CSV_TEMPLATE,
} from '../src/csv.js';
import { GymLogStore } from '../src/store.js';
import { buildChartDataPoints, renderProgressionChartCard } from '../src/chart.js';

import { renderDashboardView } from '../src/views/dashboard.js';
import {
  renderMachineDetailView,
  renderMachineFormModal,
  renderMachinesListView,
} from '../src/views/machines.js';
import {
  renderActiveWorkoutMiniBar,
  renderActiveWorkoutSheet,
  renderRestFloatingBar,
  renderRestTimerModal,
} from '../src/views/workout.js';
import {
  renderHistoryView,
  renderManualSessionModal,
  renderSessionDetailModal,
} from '../src/views/history.js';
import {
  renderCSVImportModal,
  renderRestoreBackupModal,
  renderSettingsView,
} from '../src/views/settings.js';

test('Default machines contain 18 unique German gym machines without duplicates', () => {
  const defaults = getDefaultMachines();
  assert.equal(defaults.length, 18);
  const names = defaults.map((m) => m.name.toLowerCase());
  assert.equal(new Set(names).size, 18, 'No duplicate machine names');
  const chestPress = defaults.find((m) => m.name === 'Brustpresse');
  assert.ok(chestPress);
  assert.equal(chestPress.targetWeight, 36);
  assert.equal(chestPress.weightIncrement, 2.5);
});

test('Weight conversions, 2.5 & 1.25 formatting, and German comma decimal input', () => {
  assert.equal(parseDecimalInput('42,5'), 42.5);
  assert.equal(parseDecimalInput(' 82,75 kg '), 82.75);
  assert.equal(parseDecimalInput('100.0'), 100);
  assert.equal(parseDecimalInput('-5'), null);
  assert.equal(parseDecimalInput('abc'), null);

  assert.equal(formatNumber(50), '50');
  assert.equal(formatNumber(42.5), '42.5');
  assert.equal(formatNumber(1.25), '1.25');
  assert.equal(formatNumber(13.75), '13.75');

  const lbs = convertWeight(100, 'kg', 'lbs');
  assert.equal(roundConvertedWeight(lbs, 'lbs'), 220.5);
  const backToKg = convertWeight(225, 'lbs', 'kg');
  assert.equal(roundConvertedWeight(backToKg, 'kg'), 102.1);

  const dw = dualWeight(40, 'kg', 'lbs');
  assert.equal(dw.primaryUnit, 'lbs');
  assert.equal(dw.secondary, '40 kg');
  assert.equal(formatRestTime(95), '01:35');
});

test('Apple Swift reference date normalization converts 2026 iOS timestamps accurately', () => {
  // 2026-08-20T12:00:00Z in Unix seconds = 1787227200
  // Subtract Apple epoch 978307200 = 808920000
  const iso = normalizeDateISO(808920000);
  assert.equal(iso, '2026-08-20T12:00:00.000Z');
});

test('Progressive Overload & Personal Record calculations', () => {
  const machine = createMachine({
    id: 'm-bench',
    name: 'Brustpresse',
    muscleGroup: 'Brust',
    targetWeight: 50,
    targetSets: 3,
    targetReps: 10,
    weightUnit: 'kg',
    weightIncrement: 2.5,
  });

  // Case 1: Only 2 of 3 sets met target reps -> NOT ready
  const partialSession = createWorkoutSession({
    machineId: 'm-bench',
    machineName: 'Brustpresse',
    muscleGroup: 'Brust',
    date: '2026-10-01T10:00:00.000Z',
    weightUnit: 'kg',
    sets: [
      { setNumber: 1, weight: 50, reps: 10, isCompleted: true },
      { setNumber: 2, weight: 50, reps: 10, isCompleted: true },
      { setNumber: 3, weight: 50, reps: 8, isCompleted: true },
    ],
  });

  const recNotReady = evaluateOverload(machine, [partialSession]);
  assert.equal(recNotReady.isReadyForIncrease, false);
  assert.equal(evaluateAllOverloads([machine], [partialSession]).length, 0);

  // Case 2: Newer session meets all 3 sets x 10+ reps @ 50 kg -> READY for +2.5 kg
  const successSession = createWorkoutSession({
    machineId: 'm-bench',
    machineName: 'Brustpresse',
    muscleGroup: 'Brust',
    date: '2026-10-05T10:00:00.000Z',
    weightUnit: 'kg',
    sets: [
      { setNumber: 1, weight: 50, reps: 12, isCompleted: true },
      { setNumber: 2, weight: 50, reps: 11, isCompleted: true },
      { setNumber: 3, weight: 50, reps: 10, isCompleted: true },
    ],
  });

  const recReady = evaluateOverload(machine, [partialSession, successSession]);
  assert.equal(recReady.isReadyForIncrease, true);
  assert.equal(recReady.suggestedWeight, 52.5);

  const pr = getPersonalRecord('m-bench', [partialSession, successSession], 'kg');
  assert.equal(pr.weight, 50);
  assert.equal(pr.reps, 12);
  // Epley 1RM: 50 * (1 + 12/30) = 70
  assert.equal(pr.best1RM, 70);

  const heatmap = computeMuscleHeatmapStats(
    [
      createWorkoutSession({
        machineId: 'm-bench',
        muscleGroup: 'Brust',
        date: new Date().toISOString(),
        weightUnit: 'kg',
        sets: [
          { setNumber: 1, weight: 50, reps: 10, isCompleted: true },
          { setNumber: 2, weight: 50, reps: 10, isCompleted: true },
          { setNumber: 3, weight: 50, reps: 10, isCompleted: true },
          { setNumber: 4, weight: 50, reps: 10, isCompleted: true },
          { setNumber: 5, weight: 50, reps: 10, isCompleted: true },
          { setNumber: 6, weight: 50, reps: 10, isCompleted: true },
        ],
      }),
    ],
    [machine],
    7,
    'kg'
  );
  const chestHeat = heatmap.find((h) => h.muscleGroup === 'Brust');
  assert.equal(chestHeat.setsCount, 6);
  assert.equal(chestHeat.intensityLevel, 2);
  assert.equal(chestHeat.volume, 3000);
});

test('Store full workout flow: 2.5 lbs steps, manual target weight save, set #2 check, bump open sets, add extra set, finish', () => {
  const savedSnapshots = [];
  const mockStorage = {
    status: { persisted: true, indexedDBAvailable: true, localStorageAvailable: true },
    saveState(snap) {
      savedSnapshots.push(snap);
    },
  };

  const store = new GymLogStore(mockStorage);
  store.ensureDefaultsIfEmpty();
  assert.equal(store.machines.length, 18);

  // Switch to LBS -> all machines convert & use 2.5 lbs increment!
  store.setPreferredUnit('lbs');
  const chest = store.machines.find((m) => m.name === 'Brustpresse');
  assert.equal(chest.weightUnit, 'lbs');
  assert.equal(chest.weightIncrement, 2.5);

  // Manual target weight adjustment must persist immediately (fixing old iOS bug #3 & #4)
  store.updateTargetWeight(chest.id, 132.5);
  assert.equal(store.machines.find((m) => m.id === chest.id).targetWeight, 132.5);
  assert.equal(
    savedSnapshots.at(-1).machines.find((m) => m.id === chest.id).targetWeight,
    132.5
  );

  // Start workout (3 sets @ 132.5 lbs)
  store.startWorkout(chest.id);
  assert.equal(store.activeSession.sets.length, 3);
  assert.equal(store.activeSession.sets[0].weight, 132.5);

  // Complete Set 1 and Set 2 (verifying Set 2 stays completed in store & triggers rest timer!)
  store.toggleSetCompleted(0);
  store.toggleSetCompleted(1);
  assert.equal(store.activeSession.sets[0].isCompleted, true);
  assert.equal(store.activeSession.sets[1].isCompleted, true);
  assert.equal(store.activeSession.sets[2].isCompleted, false);
  assert.equal(store.isRestTimerRunning(), true);

  // Bump open sets by +2.5 lbs -> Completed sets 1 & 2 MUST stay 132.5, open set 3 becomes 135!
  store.bumpOpenSetsWeight(2.5);
  assert.equal(store.activeSession.sets[0].weight, 132.5);
  assert.equal(store.activeSession.sets[1].weight, 132.5);
  assert.equal(store.activeSession.sets[2].weight, 135);

  // Complete Set 3, then decide to add a 4th bonus set (fixing old iOS bug #2)
  store.toggleSetCompleted(2);
  const bonus = store.addSetToActiveWorkout();
  assert.equal(store.activeSession.sets.length, 4);
  assert.equal(bonus.setNumber, 4);
  assert.equal(bonus.weight, 135);
  store.toggleSetCompleted(3);

  // Finish workout -> saves session to history & updates machine targetWeight to 135
  const finished = store.finishActiveWorkout();
  assert.ok(finished);
  assert.equal(store.activeSession, null);
  assert.equal(store.sessions.length, 1);
  assert.equal(store.machines.find((m) => m.id === chest.id).targetWeight, 135);
  assert.equal(getSessionTotalVolume(finished), 132.5 * 12 * 2 + 135 * 12 * 2);
  assert.equal(getSessionMaxWeight(finished), 135);
  assert.ok(getSessionBest1RM(finished) > 135);
});

test('CSV Import/Export (UTF-8 BOM, German semicolons) & Legacy iOS JSON Restore', () => {
  const store = new GymLogStore();
  store.ensureDefaultsIfEmpty();

  // Sample CSV template import
  const sampleMachines = importMachinesFromCSV(SAMPLE_CSV_TEMPLATE);
  assert.equal(sampleMachines.length, 6);

  // Semicolon-separated Excel DE CSV with both quoted and unquoted German comma decimals
  const germanExcelCSV = [
    'Gerätename;Muskelgruppe;Gerätetyp;Zielgewicht;Einheit;Zielsätze;Ziel-Wdh;Sitzhöhe;Notizen',
    'Hackenschmidt;Beine;Hantelscheiben;"92,5";kg;3;10;Stufe 2;"Tief beugen, Knie stabil"',
    'Wadenheben stehend;Beine;Steckgewichte / Block;67,5;kg;4;15;Stufe 4;Volle Dehnung',
  ].join('\n');
  const parsedDE = importMachinesFromCSV(germanExcelCSV);
  assert.equal(parsedDE.length, 2);
  assert.equal(parsedDE[0].name, 'Hackenschmidt');
  assert.equal(parsedDE[0].targetWeight, 92.5);
  assert.equal(parsedDE[0].notes, 'Tief beugen, Knie stabil');
  assert.equal(parsedDE[1].name, 'Wadenheben stehend');
  assert.equal(parsedDE[1].targetWeight, 67.5);

  // Export & re-import workouts CSV roundtrip
  const chest = store.machines.find((m) => m.name === 'Brustpresse');
  const session = prepareSessionForMachine(chest);
  session.sets[0].isCompleted = true;
  session.sets[1].isCompleted = true;
  store.sessions = [session];

  const csvOut = exportWorkoutsToCSV(store.sessions, true);
  assert.equal(csvOut.charCodeAt(0), 0xfeff, 'Includes UTF-8 BOM for Excel');
  const reimported = importWorkoutsFromCSV(csvOut, store.machines);
  assert.equal(reimported.length, 1);
  assert.equal(reimported[0].sets.length, chest.targetSets);

  const machinesCsv = exportMachinesToCSV(store.machines, true);
  assert.equal(machinesCsv.charCodeAt(0), 0xfeff);

  // Full Backup JSON roundtrip
  const backupJson = createFullBackupPayload({
    machines: store.machines,
    sessions: store.sessions,
    settings: store.settings,
  });
  const parsedFull = parseBackupJSON(backupJson);
  assert.equal(parsedFull.machines.length, 18);
  assert.equal(parsedFull.sessions.length, 1);

  // Legacy iOS sessions-only JSON array (with old random machineId + Apple epoch timestamp)
  const legacySessionsJson = JSON.stringify([
    {
      id: 'legacy-sess-1',
      machineId: 'OLD-IOS-UUID-999',
      machineName: 'Brustpresse',
      muscleGroup: 'Brust',
      date: 808920000,
      weightUnit: 'kg',
      sets: [
        { id: 's1', setNumber: 1, weight: 40, reps: 12, isCompleted: true },
        { id: 's2', setNumber: 2, weight: 40, reps: 12, isCompleted: true },
      ],
    },
  ]);
  const parsedLegacy = parseBackupJSON(legacySessionsJson);
  const freshStore = new GymLogStore();
  freshStore.ensureDefaultsIfEmpty();
  freshStore.restoreBackup(parsedLegacy, 'replace');

  const freshChest = freshStore.machines.find((m) => m.name === 'Brustpresse');
  assert.equal(freshStore.sessions.length, 1);
  assert.equal(
    freshStore.sessions[0].machineId,
    freshChest.id,
    'Remaps legacy iOS session machineId to matching WebApp machine by name'
  );
});

test('All views & SVG Progression Charts render cleanly and escape XSS payloads', () => {
  const store = new GymLogStore();
  store.ensureDefaultsIfEmpty();

  const xssMachine = store.addMachine({
    name: '<script>alert("xss")</script> Rudern',
    muscleGroup: 'Rücken',
    targetWeight: 55,
    notes: '<img src=x onerror=alert(1)>',
  });

  // Add 2 sessions so interactive SVG progression chart renders full curve
  store.sessions = [
    createWorkoutSession({
      id: 'sess-1',
      machineId: xssMachine.id,
      machineName: xssMachine.name,
      muscleGroup: 'Rücken',
      date: new Date(Date.now() - 86400 * 1000 * 3).toISOString(),
      weightUnit: 'kg',
      sets: [{ setNumber: 1, weight: 50, reps: 10, isCompleted: true }],
    }),
    createWorkoutSession({
      id: 'sess-2',
      machineId: xssMachine.id,
      machineName: xssMachine.name,
      muscleGroup: 'Rücken',
      date: new Date().toISOString(),
      weightUnit: 'kg',
      sets: [{ setNumber: 1, weight: 55, reps: 10, isCompleted: true }],
    }),
  ];

  const points = buildChartDataPoints(xssMachine, store.sessions, 'maxWeight', 'all', 'kg');
  assert.equal(points.length, 2);

  const chartHtml = renderProgressionChartCard(xssMachine, store.sessions, 'maxWeight', 'all', 'kg');
  assert.ok(chartHtml.includes('<svg class="progression-svg"'));
  assert.ok(!chartHtml.includes('<script>alert'));

  store.startWorkout(xssMachine.id);
  store.startRestTimer(90, false);

  const detailHtml = renderMachineDetailView(store, xssMachine.id);
  const editModalHtml = renderMachineFormModal(xssMachine, 'kg');
  const sessionDetailHtml = renderSessionDetailModal(store, store.sessions[0].id);

  assert.ok(detailHtml.includes('LEISTUNGSKURVE'));
  assert.ok(detailHtml.includes('ZIELPLAN'));
  assert.ok(editModalHtml.includes('GERÄT BEARBEITEN'));
  assert.ok(sessionDetailHtml.includes('Ausgeführte Sätze'));

  const htmlOutputs = [
    renderDashboardView(store),
    renderMachinesListView(store),
    detailHtml,
    editModalHtml,
    renderActiveWorkoutSheet(store),
    (() => {
      store.isWorkoutOpen = false;
      const mini = renderActiveWorkoutMiniBar(store);
      store.isWorkoutOpen = true;
      return mini;
    })(),
    renderRestFloatingBar(store),
    renderRestTimerModal(store),
    renderHistoryView(store),
    sessionDetailHtml,
    renderManualSessionModal(store),
    renderSettingsView(store),
    renderRestoreBackupModal(),
    renderCSVImportModal(),
  ];

  for (const html of htmlOutputs) {
    assert.equal(typeof html, 'string');
    assert.ok(html.length > 40);
    assert.ok(!html.includes('<script>alert("xss")</script>'), 'Must escape script tags');
    assert.ok(!html.includes('<img src=x onerror=alert(1)>'), 'Must escape raw HTML tags');
  }
});

// ============================================================================
// GymLog v3 Tests: Trainingspläne & Gamification
// ============================================================================

import {
  getNextSuggestedDay,
  getRunMachineStatuses,
  instantiatePlanFromTemplate,
  isPlanBonusEarned,
} from '../src/plans.js';
import {
  BADGE_DEFINITIONS,
  RANKS,
  computeCompletionSummary,
  computeGamificationState,
  computeWeeklyStreak,
  getLevelInfo,
  getMultiplierStatus,
  xpForNextLevel,
} from '../src/gamification.js';
import { VISIT_INACTIVITY_TIMEOUT_MS } from '../src/store.js';
import {
  renderActivePlanRunView,
  renderDayFormModal,
  renderExtraMachinePickerModal,
  renderPlanFormModal,
  renderPlansView,
} from '../src/views/plans.js';
import { renderWorkoutCompletionModal } from '../src/views/gamification.js';

test('Training plans: templates auto-map to 18 defaults, rotation & manual override, run checklist lifecycle & cleanup', () => {
  const store = new GymLogStore();
  store.ensureDefaultsIfEmpty();

  const ppl = store.createPlanFromTemplate('ppl');
  const okUk = instantiatePlanFromTemplate('ok-uk', store.machines);
  const full = instantiatePlanFromTemplate('fullbody', store.machines);

  assert.equal(ppl.days.length, 3);
  assert.equal(ppl.days[0].machineIds.length, 6); // Push
  assert.equal(ppl.days[1].machineIds.length, 5); // Pull
  assert.equal(ppl.days[2].machineIds.length, 6); // Legs & Core
  assert.equal(okUk.days.length, 2);
  assert.equal(full.days.length, 2);
  assert.equal(store.activePlanId, ppl.id);

  // Fallback mapping by muscleGroup when machine names are customized
  const customMachines = [
    createMachine({ id: 'c1', name: 'Custom Chest Press XL', muscleGroup: 'Brust' }),
    createMachine({ id: 'c2', name: 'Custom Lat Pulldown', muscleGroup: 'Rücken' }),
    createMachine({ id: 'c3', name: 'Custom Leg Press', muscleGroup: 'Beine' }),
  ];
  const mappedCustom = instantiatePlanFromTemplate('ppl', customMachines);
  assert.ok(mappedCustom.days[0].machineIds.includes('c1'));
  assert.ok(mappedCustom.days[1].machineIds.includes('c2'));
  assert.ok(mappedCustom.days[2].machineIds.includes('c3'));

  // Initial suggestion is Day 1 (Push Day)
  assert.equal(getNextSuggestedDay(store.activePlan).id, ppl.days[0].id);

  // Manual override: start Day 2 (Pull Day) directly instead of Day 1
  const run = store.startPlanDay(ppl.id, ppl.days[1].id);
  assert.ok(run);
  assert.equal(store.ui.activePlanRunOpen, true);

  const [mPull1, mPull2, mPull3] = run.plannedMachineIds;
  // Skip machine 2, then unskip, then skip again
  store.skipMachineInActiveRun(mPull2);
  assert.ok(store.activePlanRun.skippedMachineIds.includes(mPull2));
  store.unskipMachineInActiveRun(mPull2);
  assert.ok(!store.activePlanRun.skippedMachineIds.includes(mPull2));
  store.skipMachineInActiveRun(mPull2);

  // Complete machine 1
  store.startWorkout(mPull1);
  store.toggleSetCompleted(0);
  store.toggleSetCompleted(1);
  store.finishActiveWorkout();

  // Direct start of a non-planned machine (Brustpresse) auto-adds as Extra!
  const chest = store.machines.find((m) => m.name === 'Brustpresse');
  store.startWorkout(chest.id);
  assert.ok(store.activePlanRun.extraMachineIds.includes(chest.id));
  store.toggleSetCompleted(0);
  store.finishActiveWorkout();

  const statuses = getRunMachineStatuses(store.activePlanRun, store.sessions);
  assert.equal(statuses.find((r) => r.machineId === mPull1).status, 'completed');
  assert.equal(statuses.find((r) => r.machineId === mPull2).status, 'skipped');
  assert.equal(statuses.find((r) => r.machineId === mPull3).isNext, true);
  assert.equal(statuses.find((r) => r.machineId === chest.id).isExtra, true);
  assert.equal(statuses.find((r) => r.machineId === chest.id).status, 'completed');

  // Finish Pull Day -> rotation advances to Day 3 (Leg & Core Day)!
  const finished = store.finishActivePlanRun('Rücken lief top');
  assert.ok(finished.planRun);
  assert.equal(store.activePlanRun, null);
  assert.equal(store.planRuns.length, 1);
  assert.equal(getNextSuggestedDay(store.activePlan).id, ppl.days[2].id);

  // Start Day 3, do 1 exercise, then CANCEL -> rotation stays on Day 3, session preserved
  store.startPlanDay(ppl.id, ppl.days[2].id);
  const legM = store.activePlanRun.plannedMachineIds[0];
  store.startWorkout(legM);
  store.toggleSetCompleted(0);
  store.finishActiveWorkout();
  const countBeforeCancel = store.sessions.length;
  store.cancelActivePlanRun();
  assert.equal(store.activePlanRun, null);
  assert.equal(store.sessions.length, countBeforeCancel);
  assert.equal(getNextSuggestedDay(store.activePlan).id, ppl.days[2].id);

  // Deleting a machine removes it from plan days without deleting historical planRuns
  store.deleteMachine(mPull3);
  assert.ok(!store.activePlan.days[1].machineIds.includes(mPull3));
  assert.equal(store.planRuns.length, 1);

  // Deleting all sessions of a PlanRun removes the empty PlanRun cleanly
  for (const sid of [...finished.planRun.sessionIds]) {
    store.deleteSession(sid);
  }
  assert.equal(store.planRuns.length, 0);
});

test('Gamification multiplier tiers, XP formula, PR/improvement, fair plan bonus, and strict zero-time rule', () => {
  // Both thresholds required!
  assert.equal(getMultiplierStatus(10, 6).multiplier, 1.0);
  assert.equal(getMultiplierStatus(2, 20).multiplier, 1.0);
  assert.equal(getMultiplierStatus(3, 7).multiplier, 1.2);
  assert.equal(getMultiplierStatus(5, 12).multiplier, 1.4);
  assert.equal(getMultiplierStatus(7, 18).multiplier, 1.7);
  assert.equal(getMultiplierStatus(9, 24).multiplier, 2.0);

  const makeVisitSessions = (visitId, machineCount, totalSets, startIso, endIso, weight = 40, reps = 10) => {
    const out = [];
    let setsLeft = totalSets;
    for (let i = 0; i < machineCount; i++) {
      const sCount = i === machineCount - 1 ? setsLeft : Math.max(1, Math.floor(totalSets / machineCount));
      setsLeft -= sCount;
      out.push(
        createWorkoutSession({
          machineId: `m-${i}`,
          machineName: `Machine ${i}`,
          muscleGroup: 'Brust',
          startedAt: startIso,
          date: endIso,
          visitId,
          sets: Array.from({ length: sCount }, (_, idx) => ({
            setNumber: idx + 1,
            weight,
            reps,
            isCompleted: true,
          })),
        })
      );
    }
    return out;
  };

  // Spec example 1: 2 machines, 6 sets -> (60 + 40) * 1.0 = 100 XP
  const sShort = makeVisitSessions('v1', 2, 6, '2026-12-01T10:00:00Z', '2026-12-01T10:12:00Z');
  assert.equal(computeGamificationState(sShort, { weeklyGoal: 7 }).visits[0].totalVisitXP, 100);

  // Spec example 2: 4 machines, 10 sets -> (100 + 80) * 1.2 = 216 XP
  const sSolid = makeVisitSessions('v2', 4, 10, '2026-12-01T10:00:00Z', '2026-12-01T10:30:00Z');
  assert.equal(computeGamificationState(sSolid, { weeklyGoal: 7 }).visits[0].totalVisitXP, 216);

  // Zero-time rule (G1): 5 minutes vs 3 hours duration yields identical XP!
  const sSlow = makeVisitSessions('v2-slow', 4, 10, '2026-12-01T10:00:00Z', '2026-12-01T13:00:00Z');
  assert.equal(
    computeGamificationState(sSolid, { weeklyGoal: 7 }).totalXP,
    computeGamificationState(sSlow, { weeklyGoal: 7 }).totalXP
  );

  // Fair Plan Bonus with substitute extra machine (A2): 5 planned, 1 skipped + 1 extra = 5 distinct -> +50 XP!
  const planSessions = makeVisitSessions('v-plan', 5, 15, '2026-12-02T17:00:00Z', '2026-12-02T17:50:00Z').map(
    (s) => ({ ...s, visitId: null, planRunId: 'pr-1' })
  );
  const planRunWithSub = {
    id: 'pr-1',
    plannedMachineIds: ['m-0', 'm-1', 'm-2', 'm-3', 'm-skipped'],
    completedMachineIds: ['m-0', 'm-1', 'm-2', 'm-3', 'm-4'],
    extraMachineIds: ['m-4'],
    skippedMachineIds: ['m-skipped'],
    isFullyCompleted: false,
  };
  assert.equal(isPlanBonusEarned(planRunWithSub, 5), true);
  // Spec example 3: 5 machines, 15 sets + plan bonus -> (150 + 100) * 1.4 + 50 = 400 XP
  const gPlan = computeGamificationState(planSessions, {
    planRuns: [planRunWithSub],
    weeklyGoal: 7,
  });
  assert.equal(gPlan.visits[0].totalVisitXP, 400);

  // PR (+40 XP) & Improvement (+25 XP) chronological check
  const d1 = createWorkoutSession({
    machineId: 'm-bench',
    machineName: 'Brustpresse',
    startedAt: '2026-12-01T10:00:00Z',
    date: '2026-12-01T10:10:00Z',
    visitId: 'vis-a',
    sets: [{ setNumber: 1, weight: 50, reps: 10, isCompleted: true }],
  });
  const d2 = createWorkoutSession({
    machineId: 'm-bench',
    machineName: 'Brustpresse',
    startedAt: '2026-12-03T10:00:00Z',
    date: '2026-12-03T10:10:00Z',
    visitId: 'vis-b',
    sets: [{ setNumber: 1, weight: 52.5, reps: 10, isCompleted: true }],
  });
  const gPR = computeGamificationState([d1, d2], { weeklyGoal: 7 });
  assert.equal(gPR.visits[0].prXP, 0, 'First-ever session on a machine is baseline, not PR bonus');
  assert.equal(gPR.visits[1].prXP, 40);
  assert.equal(gPR.visits[1].improvementXP, 25);

  // Level curve & 9 ranks
  assert.equal(xpForNextLevel(1), 250);
  assert.equal(xpForNextLevel(2), 350);
  assert.equal(RANKS.length, 9);
  assert.equal(getLevelInfo(0).level, 1);
  assert.equal(getLevelInfo(0).rank.name, 'Rookie');
  assert.equal(getLevelInfo(250).level, 2);
  assert.equal(getLevelInfo(600).level, 3);
  assert.equal(getLevelInfo(600).rank.name, 'Eisen');
});

test('Weekly streak, shield freeze jokers (cap 2), and all 16 trophies', () => {
  assert.equal(BADGE_DEFINITIONS.length, 16);

  // Build 4 consecutive weeks with 3 training days each (Mon, Wed, Fri), then 1 missed week, then current week active
  const sessions = [];
  // Anchor Monday in local time: 2026-11-02 12:00 local
  const baseMon = new Date(2026, 10, 2, 12, 0, 0);
  for (let w = 0; w < 4; w++) {
    for (const dayOffset of [0, 2, 4]) {
      const dt = new Date(
        baseMon.getFullYear(),
        baseMon.getMonth(),
        baseMon.getDate() + w * 7 + dayOffset,
        12, 0, 0
      );
      sessions.push(
        createWorkoutSession({
          machineId: 'm1',
          machineName: 'Brustpresse',
          date: dt.toISOString(),
          sets: [{ setNumber: 1, weight: 50, reps: 10, isCompleted: true }],
        })
      );
    }
  }
  // Week 4 (index 4: Nov 30) is MISSED (0 sessions) -> consumes the 1 earned freeze joker!
  // Current week (index 5: Dec 7, checked on Wed Dec 9): 1 day so far -> streak preserved at 4!
  const wedCurrent = new Date(2026, 11, 9, 15, 0, 0);
  sessions.push(
    createWorkoutSession({
      machineId: 'm1',
      machineName: 'Brustpresse',
      date: new Date(2026, 11, 7, 12, 0, 0).toISOString(),
      sets: [{ setNumber: 1, weight: 50, reps: 10, isCompleted: true }],
    })
  );

  const streak = computeWeeklyStreak(sessions, 3, wedCurrent);
  assert.equal(streak.completedWeeksCount, 4);
  assert.equal(streak.weeklyBonusXP, 400);
  assert.equal(streak.freezesAvailable, 0, 'Joker was consumed on missed week 5');
  assert.equal(streak.currentStreak, 4, 'Streak preserved by shield joker');
  assert.equal(streak.bestStreak, 4);
  assert.equal(streak.recentWeeks.at(-2).status, 'frozen');
  assert.equal(streak.recentWeeks.at(-1).status, 'active');

  // If ANOTHER week is missed without any remaining joker, streak resets to 0 while bestStreak stays 4
  const nextWeekWed = new Date(2026, 11, 16, 15, 0, 0);
  const streakAfterSecondMiss = computeWeeklyStreak(sessions, 3, nextWeekWed);
  assert.equal(streakAfterSecondMiss.currentStreak, 0);
  assert.equal(streakAfterSecondMiss.bestStreak, 4);
});

test('Free visit lifecycle: auto-start, ghost cleanup on cancel, 3h inactivity timeout, free->plan transition, and completion summary delta', () => {
  const store = new GymLogStore();
  store.ensureDefaultsIfEmpty();
  const [m1, m2, m3] = store.machines;

  // 1. Auto-starts free visit on startWorkout; canceling first workout cleans up ghost visit
  store.startWorkout(m1.id);
  assert.ok(store.activeFreeVisit);
  store.cancelActiveWorkout();
  assert.equal(store.activeFreeVisit, null, 'No ghost visit after canceling empty first exercise');

  // 2. Complete 2 machines in a free visit and finish -> delta summary works
  store.startWorkout(m1.id);
  const visitId = store.activeFreeVisit.id;
  store.toggleSetCompleted(0);
  store.toggleSetCompleted(1);
  store.finishActiveWorkout();

  store.startWorkout(m2.id);
  assert.equal(store.activeSession.visitId, visitId, 'Groups 2nd machine into same free visit');
  store.toggleSetCompleted(0);
  store.finishActiveWorkout();

  const fin = store.finishActiveFreeVisit();
  assert.equal(fin.sessions.length, 2);
  assert.equal(store.activeFreeVisit, null);

  const summary = computeCompletionSummary(store.sessions, store.planRuns, {
    freeVisit: fin.visit,
    weeklyGoal: store.settings.weeklyGoal,
  });
  assert.equal(summary.visit.machineCount, 2);
  assert.equal(summary.visit.setCount, 3);
  assert.equal(summary.visit.totalEarnedXP, 3 * 10 + 2 * 20); // 70 XP
  assert.ok(summary.newlyUnlockedBadges.some((b) => b.id === 'first-workout'));

  // 3. 3h inactivity auto-close (only when no activeSession is open)
  store.startWorkout(m3.id);
  const oldTs = new Date(Date.now() - VISIT_INACTIVITY_TIMEOUT_MS - 60_000).toISOString();
  store.activeFreeVisit = { ...store.activeFreeVisit, startedAt: oldTs, lastActivityAt: oldTs };
  assert.equal(
    store.reconcileActiveFreeVisit(),
    false,
    'Must NOT expire while an activeSession is still open'
  );
  store.toggleSetCompleted(0);
  store.finishActiveWorkout();
  store.activeFreeVisit = { ...store.activeFreeVisit, lastActivityAt: oldTs };
  assert.equal(store.reconcileActiveFreeVisit(), true, 'Auto-closes after >3h inactivity');
  assert.equal(store.activeFreeVisit, null);

  // 4. Transition free visit -> plan day cleanly closes free visit without losing sessions
  store.startWorkout(m1.id);
  store.toggleSetCompleted(0);
  store.finishActiveWorkout();
  assert.ok(store.activeFreeVisit);
  const tpl = store.createPlanFromTemplate('ok-uk');
  store.startPlanDay(tpl.id, tpl.days[0].id);
  assert.equal(store.activeFreeVisit, null);
  assert.ok(store.activePlanRun);
});

test('v2 -> v3 snapshot migration, Backup v3 merge with machineIdRemap, and XSS escaping on all new views', () => {
  // v2 snapshot without plans/planRuns/weeklyGoal
  const v2Snap = {
    version: 2,
    machines: getDefaultMachines(),
    sessions: [],
    settings: { preferredUnit: 'kg', defaultRestDuration: 90 },
  };
  const store = new GymLogStore();
  store.hydrateFromSnapshot(v2Snap);
  assert.deepEqual(store.plans, []);
  assert.deepEqual(store.planRuns, []);
  assert.equal(store.settings.weeklyGoal, 3);
  assert.equal(store.toPersistedSnapshot().version, 3);

  // XSS payloads in plan name, day name, notes, and machine name
  const xss = '<script>alert("pwn")</script><img src=x onerror=alert(2)>';
  const plan = store.addPlan({ name: `Plan ${xss}`, description: xss });
  const day = store.savePlanDay(plan.id, {
    name: `Day ${xss}`,
    notes: xss,
    machineIds: [store.machines[0].id, store.machines[1].id],
  });

  store.startPlanDay(plan.id, day.id);
  store.updateActivePlanRunNotes(xss);
  store.startWorkout(store.machines[0].id);
  store.toggleSetCompleted(0);
  store.finishActiveWorkout();

  const checklistHtml = renderActivePlanRunView(store);
  const extraPickerHtml = renderExtraMachinePickerModal(store);
  const finRes = store.finishActivePlanRun();
  const sum = computeCompletionSummary(store.sessions, store.planRuns, {
    planRun: finRes.planRun,
    weeklyGoal: 3,
  });

  const viewOutputs = [
    renderPlansView(store),
    renderPlanFormModal(store, plan),
    renderDayFormModal(store, plan, day),
    checklistHtml,
    extraPickerHtml,
    renderWorkoutCompletionModal(store, sum),
    renderDashboardView(store),
    renderHistoryView(store),
    renderSettingsView(store),
  ];

  for (const html of viewOutputs) {
    assert.ok(html.length > 40);
    assert.ok(!html.includes('<script>alert("pwn")</script>'), 'Escapes script tags in new views');
    assert.ok(!html.includes('<img src=x onerror=alert(2)>'), 'Escapes img onerror in new views');
  }

  // Backup v3 export -> parse -> merge restore into fresh store with different machine IDs (remapped by name!)
  const backupStr = createFullBackupPayload({
    machines: store.machines,
    sessions: store.sessions,
    settings: store.settings,
    plans: store.plans,
    planRuns: store.planRuns,
    activePlanId: store.activePlanId,
  });
  assert.equal(JSON.parse(backupStr).version, 3);

  const parsed = parseBackupJSON(backupStr);
  const targetStore = new GymLogStore();
  targetStore.ensureDefaultsIfEmpty(); // Fresh UUIDs for the 18 machines!
  const targetFirstId = targetStore.machines.find((m) => m.name === store.machines[0].name).id;
  assert.notEqual(targetFirstId, store.machines[0].id);

  targetStore.restoreBackup(parsed, 'merge');
  assert.equal(targetStore.plans.length, 1);
  assert.equal(targetStore.planRuns.length, 1);
  assert.equal(
    targetStore.plans[0].days[0].machineIds[0],
    targetFirstId,
    'Remaps TrainingDay.machineIds to target store machine IDs during merge restore'
  );
});
