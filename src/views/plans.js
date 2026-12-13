import { getCompletedSets, getMuscleMeta, getSessionMaxWeight } from '../models.js';
import {
  PLAN_DAY_COLORS,
  PLAN_TEMPLATES,
  getNextSuggestedDay,
  getRunCompletedMachineIds,
  getRunMachineStatuses,
  isPlanBonusEarned,
} from '../plans.js';
import {
  convertWeight,
  dualWeight,
  formatDateDE,
  formatNumber,
  isSameLocalDay,
} from '../weight.js';
import {
  formatDurationHuman,
  formatElapsedShort,
  renderLiveXPStrip,
} from './gamification.js';
import { esc, icon } from '../icons.js';

export function renderActivePlanRunHomeCard(store, gState = null) {
  const run = store.activePlanRun;
  if (!run) return '';
  const state = gState || store.getGamificationState();
  const completedIds = getRunCompletedMachineIds(run, store.sessions);
  const plannedDone = run.plannedMachineIds.filter((id) => completedIds.includes(id)).length;
  const totalPlanned = run.plannedMachineIds.length;
  const pct = totalPlanned > 0 ? Math.min(100, Math.round((plannedDone / totalPlanned) * 100)) : 100;
  const olderDay = !isSameLocalDay(run.startedAt);
  const canFinish = completedIds.length > 0 || (store.activeSession && getCompletedSets(store.activeSession).length > 0);

  return `
    <section class="glass-card active-plan-home-card" style="--day-color:${esc(run.dayColor || '#C3F400')}">
      <div class="active-visit-head">
        <div class="active-visit-title">
          <span class="kicker-lime">
            <span class="live-dot"></span>
            AKTIVER TRAININGSTAG${olderDay ? ` • ${esc(formatDateDE(run.startedAt, false))}` : ''}
          </span>
          <strong>${esc(run.dayName)}</strong>
          <span class="muted-sm tabular">${esc(run.planName)} • ${plannedDone}/${totalPlanned} Übungen${
            run.extraMachineIds.length ? ` (+${run.extraMachineIds.length} Extra)` : ''
          }</span>
        </div>
        <span class="visit-elapsed-pill tabular" title="Dauer (Info)">
          ${icon('clock', 13)}
          <span data-visit-elapsed data-visit-started="${esc(run.startedAt)}">${formatElapsedShort(run.startedAt)}</span>
        </span>
      </div>

      <div class="plan-progress-bar">
        <div class="plan-progress-fill" style="width:${pct}%"></div>
      </div>

      ${renderLiveXPStrip(state.activeVisitSummary, { className: 'is-embedded' })}

      <div class="active-visit-actions">
        <button type="button" class="btn-secondary-lime" data-action="resume-plan-run">
          ${icon('plans', 16)}
          <span>Checkliste</span>
        </button>
        <button type="button" class="btn-cta-workout compact ${canFinish ? '' : 'is-disabled'}"
          data-action="finish-plan-run" ${canFinish ? '' : 'disabled'}>
          ${icon('check', 17)}
          <span>Tag abschließen</span>
        </button>
      </div>
    </section>
  `;
}

export function renderTodayPlanCard(store) {
  const plan = store.activePlan;
  if (!plan) {
    return `
      <section class="glass-card plan-cta-banner">
        <div class="plan-cta-copy">
          <span class="plan-cta-icon">${icon('plans', 18)}</span>
          <div>
            <strong>Trainingsplan nutzen</strong>
            <span>Vorlage wählen oder eigenen Split anlegen</span>
          </div>
        </div>
        <button type="button" class="btn-lime-pill" data-action="switch-tab" data-tab="plans">
          Pläne
        </button>
      </section>
    `;
  }

  const nextDay = getNextSuggestedDay(plan);
  if (!nextDay) {
    return `
      <section class="glass-card plan-cta-banner">
        <div class="plan-cta-copy">
          <span class="plan-cta-icon">${icon('plans', 18)}</span>
          <div>
            <strong>${esc(plan.name)}</strong>
            <span>Noch keine Trainingstage angelegt</span>
          </div>
        </div>
        <button type="button" class="btn-lime-pill" data-action="open-add-day" data-plan-id="${esc(plan.id)}">
          + Tag
        </button>
      </section>
    `;
  }

  const machines = nextDay.machineIds
    .map((id) => store.machines.find((m) => m.id === id))
    .filter(Boolean);
  const previewChips = machines
    .slice(0, 4)
    .map((m) => `<span class="plan-machine-chip">${esc(m.name)}</span>`)
    .join('');
  const extraCount = Math.max(0, machines.length - 4);

  return `
    <section class="glass-card today-plan-card" style="--day-color:${esc(nextDay.color)}">
      <div class="today-plan-top">
        <div>
          <span class="section-kicker" style="color:${esc(nextDay.color)}">
            ${icon('plans', 14)} HEUTE DRAN • ${esc(plan.name)}
          </span>
          <h2 class="today-day-title">${esc(nextDay.name)}</h2>
          <span class="muted-sm tabular">${machines.length} ${machines.length === 1 ? 'Übung' : 'Übungen'}${
            nextDay.notes ? ` • ${esc(nextDay.notes)}` : ''
          }</span>
        </div>
        <button type="button" class="pill-btn-ghost" data-action="switch-tab" data-tab="plans">
          Alle Tage
        </button>
      </div>

      ${
        machines.length
          ? `<div class="plan-preview-chips">
               ${previewChips}
               ${extraCount > 0 ? `<span class="plan-machine-chip is-more">+${extraCount}</span>` : ''}
             </div>`
          : ''
      }

      <button type="button" class="btn-cta-workout compact" data-action="start-plan-day"
        data-plan-id="${esc(plan.id)}" data-day-id="${esc(nextDay.id)}">
        ${icon('play', 16)}
        <span>${esc(nextDay.name)} starten</span>
      </button>
    </section>
  `;
}

export function renderPlansView(store) {
  const unit = store.settings.preferredUnit;
  const activeRunBanner = store.activePlanRun
    ? `
      <button type="button" class="active-workout-hero" data-action="resume-plan-run">
        <div class="active-hero-pulse">${icon('plans', 20)}</div>
        <div class="active-hero-info">
          <span class="kicker-lime">LAUFENDER TRAININGSTAG</span>
          <strong>${esc(store.activePlanRun.dayName)}</strong>
          <span>Zur Checkliste zurückkehren</span>
        </div>
        <span class="active-hero-arrow">${icon('chevronRight', 20)}</span>
      </button>
    `
    : '';

  const templateCards = PLAN_TEMPLATES.map(
    (tpl) => `
      <button type="button" class="template-plan-card" data-action="create-template-plan" data-template-id="${esc(tpl.id)}">
        <div class="tpl-card-top">
          <strong>${esc(tpl.name)}</strong>
          <span class="chip-sm is-lime">${tpl.days.length} Tage</span>
        </div>
        <span class="tpl-card-sub">${esc(tpl.days.map((d) => d.name).join(' • '))}</span>
      </button>
    `
  ).join('');

  if (!store.plans.length) {
    return `
      <div class="view-container">
        <header class="page-top-bar">
          <h1 class="page-title">Pläne</h1>
          <button type="button" class="btn-lime-pill" data-action="open-create-plan">
            ${icon('plus', 15)} <span>Eigener Plan</span>
          </button>
        </header>

        ${activeRunBanner}

        <section class="glass-card plans-onboarding-card">
          <span class="section-kicker" style="color:#C3F400">${icon('sparkles', 15)} 1-KLICK-VORLAGEN</span>
          <h2 class="section-title">Schnellstart mit deinen Geräten</h2>
          <div class="template-cards-stack">
            ${templateCards}
          </div>
          <button type="button" class="btn-secondary-lime full-width" data-action="open-create-plan">
            ${icon('plus', 16)} <span>Leeren Plan manuell erstellen</span>
          </button>
        </section>
      </div>
    `;
  }

  const selectedPlan = store.selectedPlan;
  const isSelectedActive = selectedPlan && selectedPlan.id === store.activePlanId;
  const nextSuggested = selectedPlan ? getNextSuggestedDay(selectedPlan) : null;

  const planTabs = store.plans
    .map((p) => {
      const isSel = selectedPlan && p.id === selectedPlan.id;
      const isAct = p.id === store.activePlanId;
      return `
        <button type="button" class="plan-switcher-pill ${isSel ? 'is-selected' : ''}"
          data-action="select-plan" data-plan-id="${esc(p.id)}">
          <span>${esc(p.name)}</span>
          ${isAct ? '<em class="plan-active-dot" title="Aktiv"></em>' : ''}
        </button>
      `;
    })
    .join('');

  const daysHtml =
    selectedPlan && selectedPlan.days.length
      ? selectedPlan.days
          .map((day, idx) => {
            const isNext = isSelectedActive && nextSuggested && nextSuggested.id === day.id;
            const isRunningThis =
              store.activePlanRun &&
              store.activePlanRun.planId === selectedPlan.id &&
              store.activePlanRun.dayId === day.id;
            const dayMachines = day.machineIds
              .map((mId) => store.machines.find((m) => m.id === mId))
              .filter(Boolean);

            const machineRows = dayMachines.length
              ? `<div class="plan-day-machines">
                   ${dayMachines
                     .map((m) => {
                       const dual = dualWeight(m.targetWeight, m.weightUnit, unit);
                       return `
                         <span class="plan-day-machine-pill">
                           <b>${esc(m.name)}</b>
                           <small class="tabular">${esc(dual.primary)} • ${m.targetSets}×${m.targetReps}</small>
                         </span>
                       `;
                     })
                     .join('')}
                 </div>`
              : `<p class="muted-sm">Noch keine Geräte zugewiesen.</p>`;

            return `
              <article class="glass-card plan-day-card ${isNext ? 'is-next-day' : ''}" style="--day-color:${esc(day.color)}">
                <div class="plan-day-head">
                  <div class="plan-day-title-wrap">
                    <div class="plan-day-badges">
                      <span class="day-color-dot" style="background:${esc(day.color)}"></span>
                      <span class="day-index-label tabular">TAG ${idx + 1}</span>
                      ${isNext ? '<span class="next-day-pill">ALS NÄCHSTES</span>' : ''}
                    </div>
                    <h3>${esc(day.name)}</h3>
                    ${day.notes ? `<span class="muted-sm">${esc(day.notes)}</span>` : ''}
                  </div>

                  <div class="plan-day-tools">
                    ${
                      idx > 0
                        ? `<button type="button" class="icon-circle-btn sm" data-action="move-day-up"
                             data-plan-id="${esc(selectedPlan.id)}" data-day-id="${esc(day.id)}" aria-label="Tag nach oben">
                             ${icon('chevronUp', 15)}
                           </button>`
                        : ''
                    }
                    ${
                      idx < selectedPlan.days.length - 1
                        ? `<button type="button" class="icon-circle-btn sm" data-action="move-day-down"
                             data-plan-id="${esc(selectedPlan.id)}" data-day-id="${esc(day.id)}" aria-label="Tag nach unten">
                             ${icon('chevronDown', 15)}
                           </button>`
                        : ''
                    }
                    <button type="button" class="icon-circle-btn sm" data-action="open-edit-day"
                      data-plan-id="${esc(selectedPlan.id)}" data-day-id="${esc(day.id)}" aria-label="${esc(day.name)} bearbeiten">
                      ${icon('edit', 15)}
                    </button>
                    <button type="button" class="icon-circle-btn sm" data-action="delete-day"
                      data-plan-id="${esc(selectedPlan.id)}" data-day-id="${esc(day.id)}" aria-label="${esc(day.name)} löschen">
                      ${icon('trash', 15)}
                    </button>
                  </div>
                </div>

                ${machineRows}

                <div class="plan-day-footer">
                  <span class="muted-sm tabular">${dayMachines.length} ${dayMachines.length === 1 ? 'Gerät' : 'Geräte'}</span>
                  ${
                    isRunningThis
                      ? `<button type="button" class="btn-lime-pill" data-action="resume-plan-run">
                           ${icon('plans', 14)} <span>Läuft – öffnen</span>
                         </button>`
                      : `<button type="button" class="${isNext ? 'btn-lime-pill' : 'btn-start-chip'}"
                           data-action="start-plan-day" data-plan-id="${esc(selectedPlan.id)}" data-day-id="${esc(day.id)}">
                           ${icon('play', 13)} <span>Starten</span>
                         </button>`
                  }
                </div>
              </article>
            `;
          })
          .join('')
      : `
        <div class="glass-card empty-state-card">
          <h3>Noch keine Trainingstage</h3>
          <button type="button" class="btn-lime-pill" data-action="open-add-day" data-plan-id="${esc(selectedPlan.id)}">
            ${icon('plus', 15)} <span>Ersten Tag anlegen</span>
          </button>
        </div>
      `;

  return `
    <div class="view-container">
      <header class="page-top-bar">
        <h1 class="page-title">Pläne</h1>
        <button type="button" class="btn-lime-pill" data-action="open-create-plan">
          ${icon('plus', 15)} <span>Neu</span>
        </button>
      </header>

      ${activeRunBanner}

      <div class="chip-scroll-row">
        ${planTabs}
      </div>

      ${
        selectedPlan
          ? `
          <section class="glass-card selected-plan-header">
            <div class="selected-plan-top">
              <div>
                <div class="selected-plan-badges">
                  ${
                    isSelectedActive
                      ? '<span class="chip-sm is-lime">Aktiver Plan</span>'
                      : `<button type="button" class="btn-lime-pill" data-action="activate-plan" data-plan-id="${esc(selectedPlan.id)}">Aktivieren</button>`
                  }
                  <span class="muted-sm tabular">${selectedPlan.days.length} Tage</span>
                </div>
                <h2>${esc(selectedPlan.name)}</h2>
                ${selectedPlan.description ? `<p class="muted-sm">${esc(selectedPlan.description)}</p>` : ''}
              </div>
              <div class="plan-day-tools">
                <button type="button" class="icon-circle-btn sm" data-action="open-edit-plan" data-plan-id="${esc(selectedPlan.id)}" aria-label="Plan bearbeiten">
                  ${icon('edit', 16)}
                </button>
                <button type="button" class="icon-circle-btn sm" data-action="delete-plan" data-plan-id="${esc(selectedPlan.id)}" aria-label="Plan löschen">
                  ${icon('trash', 16)}
                </button>
              </div>
            </div>
          </section>

          <div class="card-stack">
            ${daysHtml}
          </div>

          <button type="button" class="btn-secondary-lime full-width" data-action="open-add-day" data-plan-id="${esc(selectedPlan.id)}">
            ${icon('plus', 16)} <span>Trainingstag hinzufügen</span>
          </button>
        `
          : ''
      }

      <section class="glass-card templates-compact-section">
        <span class="section-kicker">${icon('sparkles', 14)} VORLAGE HINZUFÜGEN</span>
        <div class="template-chips-row">
          ${PLAN_TEMPLATES.map(
            (tpl) => `
            <button type="button" class="pill-btn-ghost" data-action="create-template-plan" data-template-id="${esc(tpl.id)}">
              + ${esc(tpl.short)}
            </button>`
          ).join('')}
        </div>
      </section>
    </div>
  `;
}

export function renderActivePlanRunView(store) {
  const run = store.activePlanRun;
  if (!run) return '';
  const unit = store.settings.preferredUnit;
  const gState = store.getGamificationState();
  const rows = getRunMachineStatuses(run, store.sessions);
  const completedIds = getRunCompletedMachineIds(run, store.sessions);
  const plannedDone = run.plannedMachineIds.filter((id) => completedIds.includes(id)).length;
  const totalPlanned = run.plannedMachineIds.length;
  const pct = totalPlanned > 0 ? Math.min(100, Math.round((plannedDone / totalPlanned) * 100)) : 100;
  const liveDistinctCount = gState.activeVisitSummary?.machineCount || completedIds.length;
  const bonusReady = totalPlanned > 0 && (plannedDone === totalPlanned || liveDistinctCount >= totalPlanned);
  const canFinish =
    completedIds.length > 0 ||
    (store.activeSession && getCompletedSets(store.activeSession).length > 0);
  const olderDay = !isSameLocalDay(run.startedAt);

  const runSessions = store.sessions.filter(
    (s) => run.sessionIds.includes(s.id) || s.planRunId === run.id
  );

  const checklistHtml = rows.length
    ? rows
        .map((row) => {
          const machine = store.machines.find((m) => m.id === row.machineId);
          const machineSessions = runSessions.filter(
            (s) => s.machineId === row.machineId && getCompletedSets(s).length > 0
          );
          const fallbackName = machineSessions[0]?.machineName || 'Gelöschtes Gerät';
          const name = machine ? machine.name : fallbackName;
          const muscle = machine ? machine.muscleGroup : machineSessions[0]?.muscleGroup || 'Alle';
          const meta = getMuscleMeta(muscle);

          let subText = '';
          if (row.status === 'completed' && machineSessions.length) {
            const doneSets = machineSessions.reduce((sum, s) => sum + getCompletedSets(s).length, 0);
            const topW = Math.max(...machineSessions.map((s) => getSessionMaxWeight(s)));
            const sUnit = machineSessions[0].weightUnit || unit;
            const dual = dualWeight(topW, sUnit, unit);
            subText = `${doneSets} Sätze erledigt • Top ${dual.primary}`;
          } else if (machine) {
            const dual = dualWeight(machine.targetWeight, machine.weightUnit, unit);
            const setup = [
              machine.seatHeight ? `Sitz ${machine.seatHeight}` : '',
              machine.pinPosition ? `Pin ${machine.pinPosition}` : '',
            ]
              .filter(Boolean)
              .join(' • ');
            subText = `${dual.primary} • ${machine.targetSets}×${machine.targetReps}${setup ? ` • ${setup}` : ''}`;
          }

          const isActiveNow = store.activeSession && store.activeMachineId === row.machineId;

          return `
            <article class="checklist-item-card status-${row.status} ${row.isNext ? 'is-next' : ''}">
              <div class="checklist-item-main">
                <span class="checklist-status-icon" style="--m-color:${meta.color}">
                  ${
                    row.status === 'completed'
                      ? icon('check', 18)
                      : row.status === 'skipped'
                        ? icon('skip', 16)
                        : icon(meta.icon, 18)
                  }
                </span>
                <div class="checklist-item-copy">
                  <div class="checklist-title-row">
                    <strong>${esc(name)}</strong>
                    ${row.isNext ? '<span class="next-day-pill">ALS NÄCHSTES</span>' : ''}
                    ${row.isExtra ? '<span class="chip-sm">Extra</span>' : ''}
                    ${row.status === 'skipped' ? '<span class="chip-sm is-muted">Übersprungen</span>' : ''}
                  </div>
                  <span class="checklist-sub tabular">${esc(subText)}</span>
                </div>
              </div>

              <div class="checklist-item-actions">
                ${
                  isActiveNow
                    ? `<button type="button" class="btn-lime-pill" data-action="resume-workout">
                         ${icon('play', 13)} <span>Aktiv</span>
                       </button>`
                    : row.status === 'completed'
                      ? machine
                        ? `<button type="button" class="pill-btn-ghost" data-action="start-workout" data-machine-id="${esc(row.machineId)}">
                             + Satz
                           </button>`
                        : ''
                      : row.status === 'skipped'
                        ? `<button type="button" class="pill-btn-ghost" data-action="unskip-run-machine" data-machine-id="${esc(row.machineId)}">
                             Zurück
                           </button>
                           ${
                             machine
                               ? `<button type="button" class="btn-start-chip" data-action="start-workout" data-machine-id="${esc(row.machineId)}">
                                    ${icon('play', 12)} <span>Start</span>
                                  </button>`
                               : ''
                           }`
                        : `${
                            !row.isExtra
                              ? `<button type="button" class="icon-circle-btn sm" data-action="skip-run-machine"
                                   data-machine-id="${esc(row.machineId)}" title="Für heute überspringen" aria-label="${esc(name)} überspringen">
                                   ${icon('skip', 14)}
                                 </button>`
                              : ''
                          }
                          ${
                            machine
                              ? `<button type="button" class="${row.isNext ? 'btn-lime-pill' : 'btn-start-chip'}"
                                   data-action="start-workout" data-machine-id="${esc(row.machineId)}">
                                   ${icon('play', 13)} <span>Start</span>
                                 </button>`
                              : ''
                          }`
                }
              </div>
            </article>
          `;
        })
        .join('')
    : `<div class="empty-inline-card"><p>Keine Übungen in diesem Tag.</p></div>`;

  return `
    <div class="view-container checklist-view">
      <header class="detail-nav-header">
        <button type="button" class="back-nav-btn" data-action="minimize-plan-run">
          ${icon('chevronDown', 18)}
          <span>Minimieren</span>
        </button>
        <div class="detail-nav-actions">
          <button type="button" class="topbar-cancel-btn" data-action="cancel-plan-run">
            Verwerfen
          </button>
        </div>
      </header>

      <section class="glass-card checklist-hero-card" style="--day-color:${esc(run.dayColor || '#C3F400')}">
        <div class="active-visit-head">
          <div>
            <span class="section-kicker" style="color:${esc(run.dayColor || '#C3F400')}">
              <span class="live-dot"></span> ${esc(run.planName)}${olderDay ? ` • ${esc(formatDateDE(run.startedAt, false))}` : ''}
            </span>
            <h1 class="page-title">${esc(run.dayName)}</h1>
          </div>
          <span class="visit-elapsed-pill tabular">
            ${icon('clock', 13)}
            <span data-visit-elapsed data-visit-started="${esc(run.startedAt)}">${formatElapsedShort(run.startedAt)}</span>
          </span>
        </div>

        <div class="checklist-progress-meta tabular">
          <span>${plannedDone} / ${totalPlanned} geplant erledigt${run.extraMachineIds.length ? ` • +${run.extraMachineIds.length} Extra` : ''}</span>
          <span class="${bonusReady ? 'text-lime' : ''}">
            ${bonusReady ? '✓ +50 XP Plan-Bonus' : `Plan-Bonus +50 XP (${liveDistinctCount}/${totalPlanned})`}
          </span>
        </div>
        <div class="plan-progress-bar">
          <div class="plan-progress-fill" style="width:${pct}%"></div>
        </div>

        ${renderLiveXPStrip(gState.activeVisitSummary, { className: 'is-embedded' })}
      </section>

      <div class="card-stack">
        ${checklistHtml}
      </div>

      <button type="button" class="btn-secondary-lime full-width" data-action="open-add-extra-machine">
        ${icon('plus', 16)}
        <span>Übung für heute ergänzen</span>
      </button>

      <section class="glass-card checklist-notes-card">
        <div class="form-group">
          <label for="plan-run-notes">Tagesnotiz (optional)</label>
          <input id="plan-run-notes" type="text" value="${esc(run.notes)}" placeholder="z.B. Starkes Training, Schulter top" />
        </div>
      </section>

      <button type="button" class="btn-cta-workout finish-btn ${canFinish ? '' : 'is-disabled'}"
        data-action="finish-plan-run" ${canFinish ? '' : 'disabled'}>
        ${icon('trophy', 19)}
        <span>Trainingstag abschließen</span>
      </button>
    </div>
  `;
}

export function renderPlanFormModal(store, existingPlan = null) {
  const isEdit = Boolean(existingPlan);
  const checkActive = !isEdit || store.activePlanId === existingPlan.id;

  return `
    <form id="plan-form" class="sheet-form" data-plan-id="${isEdit ? esc(existingPlan.id) : ''}">
      <div class="sheet-header">
        <div>
          <span class="kicker-lime">${isEdit ? 'PLAN BEARBEITEN' : 'NEUER PLAN'}</span>
          <h2>${isEdit ? esc(existingPlan.name) : 'Trainingsplan erstellen'}</h2>
        </div>
        <button type="button" class="icon-circle-btn" data-action="close-dialog" aria-label="Schließen">
          ${icon('close', 18)}
        </button>
      </div>

      <div class="sheet-scroll-body">
        <div class="form-group">
          <label for="pf-name">Plan-Name *</label>
          <input id="pf-name" name="name" type="text" required placeholder="z.B. Push / Pull / Legs" value="${esc(existingPlan?.name || '')}" />
        </div>

        <div class="form-group">
          <label for="pf-desc">Kurzbeschreibung (optional)</label>
          <input id="pf-desc" name="description" type="text" placeholder="z.B. 3er-Split Rotation" value="${esc(existingPlan?.description || '')}" />
        </div>

        <label class="checkbox-inline-row">
          <input type="checkbox" name="setAsActive" ${checkActive ? 'checked' : ''} />
          <span>Als aktiven Plan setzen</span>
        </label>
      </div>

      <div class="sheet-footer">
        <button type="submit" class="btn-cta-workout">
          ${icon('check', 18)}
          <span>${isEdit ? 'Speichern' : 'Plan anlegen'}</span>
        </button>
      </div>
    </form>
  `;
}

export function renderDayFormModal(store, plan, existingDay = null) {
  const isEdit = Boolean(existingDay);
  const selectedIds = existingDay ? [...existingDay.machineIds] : [];
  const selectedSet = new Set(selectedIds);
  const activeColor = existingDay?.color || PLAN_DAY_COLORS[(plan?.days?.length || 0) % PLAN_DAY_COLORS.length];

  // Show already selected machines in their exact order first, then remaining sorted
  const orderedSelected = selectedIds
    .map((id) => store.machines.find((m) => m.id === id))
    .filter(Boolean);
  const remaining = store.machines
    .filter((m) => !selectedSet.has(m.id))
    .sort((a, b) => a.muscleGroup.localeCompare(b.muscleGroup, 'de') || a.name.localeCompare(b.name, 'de'));
  const allOrdered = [...orderedSelected, ...remaining];

  const colorRadios = PLAN_DAY_COLORS.map(
    (col) => `
      <label class="color-swatch-option" style="--swatch:${col}">
        <input type="radio" name="color" value="${col}" ${activeColor.toLowerCase() === col.toLowerCase() ? 'checked' : ''} />
        <span></span>
      </label>
    `
  ).join('');

  const machineOptions = allOrdered
    .map((m) => {
      const idx = selectedIds.indexOf(m.id);
      const checked = idx >= 0;
      const meta = getMuscleMeta(m.muscleGroup);
      return `
        <label class="day-machine-pick-row ${checked ? 'is-picked' : ''}" data-pick-machine-id="${esc(m.id)}">
          <input type="checkbox" name="machineIds" value="${esc(m.id)}" ${checked ? 'checked' : ''} />
          <span class="day-pick-order tabular" data-order-badge>${checked ? idx + 1 : ''}</span>
          <span class="day-pick-info">
            <strong>${esc(m.name)}</strong>
            <small style="color:${meta.color}">${esc(m.muscleGroup)} • ${m.targetSets}×${m.targetReps}</small>
          </span>
        </label>
      `;
    })
    .join('');

  return `
    <form id="day-form" class="sheet-form" data-plan-id="${esc(plan.id)}" data-day-id="${isEdit ? esc(existingDay.id) : ''}">
      <div class="sheet-header">
        <div>
          <span class="kicker-lime">${esc(plan.name)}</span>
          <h2>${isEdit ? 'Tag bearbeiten' : 'Neuer Trainingstag'}</h2>
        </div>
        <button type="button" class="icon-circle-btn" data-action="close-dialog" aria-label="Schließen">
          ${icon('close', 18)}
        </button>
      </div>

      <div class="sheet-scroll-body">
        <div class="form-group">
          <label for="df-name">Bezeichnung *</label>
          <input id="df-name" name="name" type="text" required placeholder="z.B. Push Day" value="${esc(existingDay?.name || '')}" />
        </div>

        <div class="form-group">
          <label>Akzentfarbe</label>
          <div class="color-swatch-row">
            ${colorRadios}
          </div>
        </div>

        <div class="form-group">
          <label for="df-notes">Fokus / Notiz (optional)</label>
          <input id="df-notes" name="notes" type="text" placeholder="z.B. Brust, Schultern, Trizeps" value="${esc(existingDay?.notes || '')}" />
        </div>

        <input type="hidden" name="orderedMachineIds" value="${esc(selectedIds.join(','))}" />

        <div class="form-group">
          <label>Geräte wählen (Antipp-Reihenfolge = Liste)</label>
          <div class="day-machine-picker-list">
            ${machineOptions}
          </div>
        </div>
      </div>

      <div class="sheet-footer">
        <button type="submit" class="btn-cta-workout">
          ${icon('check', 18)}
          <span>Tag speichern</span>
        </button>
      </div>
    </form>
  `;
}

export function renderExtraMachinePickerModal(store) {
  const run = store.activePlanRun;
  const already = new Set([...(run?.plannedMachineIds || []), ...(run?.extraMachineIds || [])]);
  const available = store.machines
    .filter((m) => !already.has(m.id))
    .sort((a, b) => a.muscleGroup.localeCompare(b.muscleGroup, 'de') || a.name.localeCompare(b.name, 'de'));

  return `
    <div class="sheet-form">
      <div class="sheet-header">
        <div>
          <span class="kicker-lime">NUR FÜR HEUTE</span>
          <h2>Extra-Übung ergänzen</h2>
        </div>
        <button type="button" class="icon-circle-btn" data-action="close-dialog" aria-label="Schließen">
          ${icon('close', 18)}
        </button>
      </div>

      <div class="sheet-scroll-body">
        ${
          available.length
            ? `<div class="extra-picker-stack">
                 ${available
                   .map((m) => {
                     const meta = getMuscleMeta(m.muscleGroup);
                     return `
                       <button type="button" class="extra-machine-pick-btn" data-action="pick-extra-machine" data-machine-id="${esc(m.id)}">
                         <span class="muscle-icon-box" style="--m-color:${meta.color}">${icon(meta.icon, 18)}</span>
                         <span class="extra-pick-copy">
                           <strong>${esc(m.name)}</strong>
                           <small>${esc(m.muscleGroup)} • ${m.targetSets}×${m.targetReps}</small>
                         </span>
                         ${icon('plus', 17)}
                       </button>
                     `;
                   })
                   .join('')}
               </div>`
            : `<p class="muted-sm">Alle vorhandenen Geräte sind bereits in der heutigen Liste.</p>`
        }
      </div>
    </div>
  `;
}

export function renderPlanRunHistoryCard(store, planRun, gState = null) {
  const unit = store.settings.preferredUnit;
  const state = gState || store.getGamificationState();
  const visit = state.visitsById.get(`planRun:${planRun.id}`);
  const expanded = store.ui.expandedPlanRunIds.has(planRun.id);
  const runSessions = store.sessions.filter(
    (s) => planRun.sessionIds.includes(s.id) || s.planRunId === planRun.id
  );
  const volDisplay = Math.round(convertWeight(planRun.totalVolumeKg, 'kg', unit)).toLocaleString('de-DE');
  const plannedDone = planRun.completedMachineIds.filter((id) =>
    planRun.plannedMachineIds.includes(id)
  ).length;
  const bonus = isPlanBonusEarned(planRun);

  const collapsedChips = runSessions
    .map((s) => `<span class="mini-set-badge">${esc(s.machineName)}</span>`)
    .join('');

  const expandedList = expanded
    ? `<div class="plan-run-sessions-list">
         ${runSessions
           .map((s) => {
             const done = getCompletedSets(s);
             const topW = getSessionMaxWeight(s);
             const dual = dualWeight(topW, s.weightUnit, unit);
             return `
               <button type="button" class="plan-run-session-row" data-action="open-session-detail" data-session-id="${esc(s.id)}">
                 <div>
                   <strong>${esc(s.machineName)}</strong>
                   <small class="tabular">${done.length} Sätze • ${done.map((st) => `${formatNumber(st.weight)}×${st.reps}`).join(', ')}</small>
                 </div>
                 <span class="tabular text-lime">${esc(dual.primary)}</span>
               </button>
             `;
           })
           .join('')}
       </div>`
    : `<div class="history-mini-sets">${collapsedChips}</div>`;

  return `
    <article class="glass-card plan-run-history-card" style="--day-color:${esc(planRun.dayColor || '#C3F400')}">
      <button type="button" class="plan-run-card-toggle" data-action="toggle-plan-run-detail" data-run-id="${esc(planRun.id)}"
        aria-expanded="${expanded}">
        <div class="session-card-head">
          <div class="session-head-left">
            <span class="muscle-dot" style="background:${esc(planRun.dayColor || '#C3F400')}"></span>
            <strong>${esc(planRun.dayName)}</strong>
          </div>
          <div class="plan-run-head-right tabular">
            ${visit ? `<span class="xp-history-pill">+${visit.totalVisitXP} XP</span>` : ''}
            ${icon(expanded ? 'chevronUp' : 'chevronDown', 16)}
          </div>
        </div>

        <div class="session-card-meta tabular">
          <span>${esc(planRun.planName)}</span>
          <span>•</span>
          <span>${esc(formatDateDE(planRun.completedAt, false))}</span>
          <span>•</span>
          <span class="${bonus ? 'text-lime' : ''}">${plannedDone}/${planRun.plannedMachineIds.length}${
            planRun.extraMachineIds.length ? `+${planRun.extraMachineIds.length}` : ''
          } Üb.</span>
          <span>•</span>
          <span>${planRun.totalSets} Sätze</span>
          <span>•</span>
          <span>${volDisplay} ${esc(unit)}</span>
          ${planRun.durationSeconds > 0 ? `<span>• ${esc(formatDurationHuman(planRun.durationSeconds))}</span>` : ''}
        </div>
      </button>

      ${expandedList}
      ${planRun.notes ? `<p class="history-mini-note">„${esc(planRun.notes)}“</p>` : ''}
    </article>
  `;
}
