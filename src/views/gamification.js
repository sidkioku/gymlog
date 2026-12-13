import { RANKS, formatMultiplierDE } from '../gamification.js';
import { evaluateAllOverloads } from '../overload.js';
import { convertWeight } from '../weight.js';
import { esc, icon } from '../icons.js';

export function formatDurationHuman(totalSeconds = 0) {
  const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const mins = Math.floor(sec / 60);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) return `${hrs}h ${String(mins % 60).padStart(2, '0')}m`;
  if (mins > 0) return `${mins} Min.`;
  return `${sec}s`;
}

export function formatElapsedShort(startedAtIso, nowMs = Date.now()) {
  const start = new Date(startedAtIso).getTime();
  if (!Number.isFinite(start)) return '00:00';
  const sec = Math.max(0, Math.floor((nowMs - start) / 1000));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function renderHeroGamificationStrip(store, gState = null) {
  const state = gState || store.getGamificationState();
  const { levelInfo, streak } = state;
  const pct = Math.round(levelInfo.progress * 100);

  return `
    <button type="button" class="hero-gamification-strip" data-action="jump-gamification" aria-label="Level ${levelInfo.level} ${esc(levelInfo.rank.name)} – Fortschritt öffnen">
      <span class="hero-rank-pill" style="--rank-color:${levelInfo.rank.color}">
        ${icon('crown', 13)}
        <strong class="tabular">Lv.${levelInfo.level}</strong>
        <span>${esc(levelInfo.rank.name)}</span>
      </span>

      <span class="hero-xp-track" aria-hidden="true">
        <span class="hero-xp-fill" style="width:${pct}%;background:${levelInfo.rank.color}"></span>
      </span>

      <span class="hero-streak-cluster tabular">
        <span class="hero-streak-fire ${streak.currentStreak > 0 ? 'is-lit' : ''}">
          ${icon('flame', 13)} ${streak.currentStreak} Wo.
        </span>
        <span class="hero-week-pill ${streak.currentWeekDays >= streak.weeklyGoal ? 'is-met' : ''}">
          ${streak.currentWeekDays}/${streak.weeklyGoal}
        </span>
        ${
          streak.freezesAvailable > 0
            ? `<span class="hero-freeze-pill" title="Schutz-Joker">${icon('shield', 11)}${streak.freezesAvailable}</span>`
            : ''
        }
      </span>
    </button>
  `;
}

export function renderLiveXPStrip(visitSummary, { className = '' } = {}) {
  if (!visitSummary) return '';
  const ms = visitSummary.multiplierStatus;
  const tier = ms.currentTier;
  const pct = Math.round(ms.progressToNext * 100);
  const nextColor = ms.nextTier ? ms.nextTier.color : tier.color;

  return `
    <div class="live-xp-strip ${esc(className)}" style="--tier-color:${tier.color}">
      <div class="live-xp-top">
        <span class="mult-tier-pill" style="--tier-color:${tier.color}">
          ${icon('bolt', 12)}
          <strong class="tabular">${esc(formatMultiplierDE(ms.multiplier))}</strong>
          <span>${esc(tier.label)}</span>
        </span>
        <div class="live-xp-right tabular">
          ${
            visitSummary.prCount > 0
              ? `<span class="live-bonus-chip is-pr">${visitSummary.prCount} PR</span>`
              : ''
          }
          ${
            visitSummary.improvementCount > 0
              ? `<span class="live-bonus-chip is-up">+${visitSummary.improvementCount} ↑</span>`
              : ''
          }
          <strong class="live-xp-total">+${visitSummary.totalVisitXP} XP</strong>
        </div>
      </div>
      <div class="live-mult-progress">
        <div class="live-mult-track">
          <div class="live-mult-fill" style="width:${pct}%;background:${nextColor}"></div>
        </div>
        <span class="live-mult-hint">${esc(ms.nextHint)}</span>
      </div>
    </div>
  `;
}

export function renderActiveFreeVisitCard(store, gState = null) {
  if (!store.activeFreeVisit || store.activePlanRun) return '';
  const state = gState || store.getGamificationState();
  const v = state.activeVisitSummary;
  if (!v) return '';
  const canFinish = v.setCount > 0;

  return `
    <section class="glass-card active-visit-card">
      <div class="active-visit-head">
        <div class="active-visit-title">
          <span class="kicker-lime"><span class="live-dot"></span> LAUFENDES TRAINING</span>
          <strong class="tabular">${v.machineCount} ${v.machineCount === 1 ? 'Gerät' : 'Geräte'} • ${v.setCount} Sätze</strong>
        </div>
        <span class="visit-elapsed-pill tabular" title="Trainingsdauer (Info)">
          ${icon('clock', 13)}
          <span data-visit-elapsed data-visit-started="${esc(store.activeFreeVisit.startedAt)}">${formatElapsedShort(store.activeFreeVisit.startedAt)}</span>
        </span>
      </div>

      ${renderLiveXPStrip(v, { className: 'is-embedded' })}

      <div class="active-visit-actions">
        ${
          store.activeSession
            ? `<button type="button" class="btn-secondary-lime" data-action="resume-workout">
                 ${icon('play', 15)} <span>${esc(store.activeSession.machineName)}</span>
               </button>`
            : ''
        }
        <button type="button" class="btn-cta-workout compact ${canFinish ? '' : 'is-disabled'}"
          data-action="finish-gym-visit" ${canFinish ? '' : 'disabled'}>
          ${icon('trophy', 17)}
          <span>Training abschließen</span>
        </button>
      </div>
    </section>
  `;
}

export function renderWorkoutCompletionModal(store, summary) {
  const unit = store.settings.preferredUnit;
  const v = summary.visit;
  const pr = summary.planRun;
  const volDisplay = Math.round(convertWeight(v.volumeKg, 'kg', unit)).toLocaleString('de-DE');
  const fromPct = summary.leveledUp ? 0 : Math.round(summary.prevLevelInfo.progress * 100);
  const toPct = Math.round(summary.newLevelInfo.progress * 100);

  const readyOverloads = evaluateAllOverloads(store.machines, store.sessions).filter((rec) =>
    v.machineIds.includes(rec.machineId)
  );

  const particles = Array.from({ length: 12 }, (_, i) => `<span class="vp vp-${i + 1}"></span>`).join('');

  return `
    <div class="sheet-form victory-modal ${summary.leveledUp ? 'is-level-up' : ''}">
      <div class="victory-particles" aria-hidden="true">${particles}</div>

      <div class="sheet-header victory-header">
        <div>
          <span class="kicker-lime">${
            summary.leveledUp
              ? 'LEVEL UP!'
              : summary.mode === 'plan'
                ? 'TRAININGSTAG ABGESCHLOSSEN'
                : 'TRAINING ABGESCHLOSSEN'
          }</span>
          <h2>${pr ? esc(pr.dayName) : 'Starke Einheit!'}</h2>
          ${pr ? `<span class="muted-sm">${esc(pr.planName)}</span>` : ''}
        </div>
        <button type="button" class="icon-circle-btn" data-action="close-dialog" aria-label="Schließen">
          ${icon('close', 18)}
        </button>
      </div>

      <div class="sheet-scroll-body victory-body">
        <div class="victory-xp-hero" style="--tier-color:${v.tier.color}">
          <div class="victory-xp-number tabular">
            +<span data-countup-target="${v.totalEarnedXP}">${v.totalEarnedXP}</span>
            <small>XP</small>
          </div>
          <div class="victory-hero-tags">
            <span class="mult-tier-pill" style="--tier-color:${v.tier.color}">
              ${icon('bolt', 12)}
              <strong class="tabular">${esc(formatMultiplierDE(v.multiplier))}</strong>
              <span>${esc(v.tier.label)}</span>
            </span>
            ${
              summary.leveledUp
                ? `<span class="levelup-ribbon">
                     ${icon('sparkles', 13)}
                     Lv.${summary.prevLevelInfo.level} → Lv.${summary.newLevelInfo.level}${
                       summary.rankedUp ? ` • ${esc(summary.newLevelInfo.rank.name)}` : ''
                     }
                   </span>`
                : ''
            }
          </div>
        </div>

        <div class="bento-four-grid">
          <div class="bento-metric-tile">
            <span class="micro-label">GERÄTE</span>
            <strong class="tabular">${v.machineCount}</strong>
          </div>
          <div class="bento-metric-tile">
            <span class="micro-label">SÄTZE</span>
            <strong class="tabular text-lime">${v.setCount}</strong>
          </div>
          <div class="bento-metric-tile">
            <span class="micro-label">VOLUMEN</span>
            <strong class="tabular text-cyan">${volDisplay} ${esc(unit)}</strong>
          </div>
          <div class="bento-metric-tile">
            <span class="micro-label">DAUER</span>
            <strong class="tabular">${esc(formatDurationHuman(summary.durationSeconds))}</strong>
          </div>
        </div>

        ${
          pr
            ? `<div class="victory-plan-chips">
                 <span class="chip-sm is-lime">${pr.completedMachineIds.filter((id) => pr.plannedMachineIds.includes(id)).length}/${pr.plannedMachineIds.length} geplant</span>
                 ${pr.extraMachineIds.length ? `<span class="chip-sm">+${pr.extraMachineIds.length} Extra</span>` : ''}
                 ${pr.skippedMachineIds.length ? `<span class="chip-sm is-muted">${pr.skippedMachineIds.length} übersprungen</span>` : ''}
               </div>`
            : ''
        }

        ${
          readyOverloads.length
            ? `<div class="victory-overload-hint">
                 ${icon('bolt', 14)}
                 <span>Erhöhung bereit: <strong>${readyOverloads.map((r) => esc(r.machineName)).join(', ')}</strong></span>
               </div>`
            : ''
        }

        <div class="xp-breakdown-card tabular">
          <div class="xp-break-row">
            <span>Sätze & Geräte (${v.setCount}×10 + ${v.machineCount}×20)</span>
            <strong>+${v.baseWorkXP} XP</strong>
          </div>
          ${
            v.multiplierBonusXP > 0
              ? `<div class="xp-break-row is-accent">
                   <span>Umfangs-Bonus (${esc(formatMultiplierDE(v.multiplier))} ${esc(v.tier.label)})</span>
                   <strong>+${v.multiplierBonusXP} XP</strong>
                 </div>`
              : ''
          }
          ${
            v.prXP > 0
              ? `<div class="xp-break-row is-lime">
                   <span>Neue Rekorde (${v.prCount}× PR)</span>
                   <strong>+${v.prXP} XP</strong>
                 </div>`
              : ''
          }
          ${
            v.improvementXP > 0
              ? `<div class="xp-break-row is-cyan">
                   <span>Steigerung (${v.improvementCount}×)</span>
                   <strong>+${v.improvementXP} XP</strong>
                 </div>`
              : ''
          }
          ${
            v.planBonusXP > 0
              ? `<div class="xp-break-row is-lime">
                   <span>Plan-Bonus</span>
                   <strong>+${v.planBonusXP} XP</strong>
                 </div>`
              : ''
          }
          ${
            v.weeklyBonusXP > 0
              ? `<div class="xp-break-row is-orange">
                   <span>Wochenziel erreicht!</span>
                   <strong>+${v.weeklyBonusXP} XP</strong>
                 </div>`
              : ''
          }
        </div>

        <div class="victory-level-box">
          <div class="victory-level-top tabular">
            <strong style="color:${summary.newLevelInfo.rank.color}">
              ${icon('crown', 14)} Lv. ${summary.newLevelInfo.level} • ${esc(summary.newLevelInfo.rank.name)}
            </strong>
            <span>${summary.newLevelInfo.xpIntoLevel} / ${summary.newLevelInfo.xpForNext} XP</span>
          </div>
          <div class="victory-level-track">
            <div class="victory-level-fill"
              data-level-bar-from="${fromPct}"
              data-level-bar-to="${toPct}"
              style="width:${toPct}%;background:${summary.newLevelInfo.rank.color}"></div>
          </div>
          <div class="victory-streak-line tabular">
            <span>${icon('flame', 14)} ${summary.streak.currentStreak} Wo. Streak</span>
            <span>•</span>
            <span>Woche ${summary.streak.currentWeekDays}/${summary.streak.weeklyGoal}</span>
            ${summary.streak.freezeJustEarned ? `<span class="text-cyan">• +1 Schutz-Joker!</span>` : ''}
          </div>
        </div>

        ${
          summary.newlyUnlockedBadges.length
            ? `<div class="victory-new-badges">
                 <span class="micro-label">NEU FREIGESCHALTET</span>
                 <div class="victory-badge-list">
                   ${summary.newlyUnlockedBadges
                     .map(
                       (b) => `
                       <div class="victory-badge-pill" style="--badge-color:${b.color}">
                         <span class="vb-icon">${icon(b.icon, 16)}</span>
                         <div>
                           <strong>${esc(b.title)}</strong>
                           <small>${esc(b.description)}</small>
                         </div>
                       </div>`
                     )
                     .join('')}
                 </div>
               </div>`
            : ''
        }
      </div>

      <div class="sheet-footer">
        <button type="button" class="btn-cta-workout" data-action="close-dialog">
          ${icon('check', 18)}
          <span>Stark! Weiter</span>
        </button>
      </div>
    </div>
  `;
}

export function renderGamificationProgressSection(store, gState = null) {
  const state = gState || store.getGamificationState();
  const { levelInfo, streak, badges, unlockedBadgesCount, totalXP } = state;
  const lvlPct = Math.round(levelInfo.progress * 100);

  const rankLadder = RANKS.map((r) => {
    const unlocked = levelInfo.level >= r.minLevel;
    const isCurrent = levelInfo.rank.name === r.name;
    return `
      <div class="rank-step-chip ${isCurrent ? 'is-current' : unlocked ? 'is-unlocked' : 'is-locked'}" style="--rank-color:${r.color}">
        <strong class="tabular">Lv.${r.minLevel}</strong>
        <span>${esc(r.name)}</span>
      </div>
    `;
  }).join('');

  const weekBars = streak.recentWeeks
    .map((w) => {
      const ratio = w.goal > 0 ? Math.min(1, w.daysCount / w.goal) : 0;
      const hPct = Math.max(12, Math.round(ratio * 100));
      return `
        <div class="streak-week-col status-${esc(w.status)} ${w.isCurrent ? 'is-current' : ''}">
          <div class="streak-bar-wrap">
            <div class="streak-bar-fill" style="height:${w.daysCount === 0 && w.status !== 'frozen' ? 8 : hPct}%"></div>
          </div>
          <strong class="tabular">${w.status === 'frozen' ? '🛡' : `${w.daysCount}/${w.goal}`}</strong>
          <span>${w.isCurrent ? 'Aktuell' : esc(w.label)}</span>
        </div>
      `;
    })
    .join('');

  const badgeTiles = badges
    .map((b) => {
      const pct = Math.round(b.progress * 100);
      const countText =
        b.target >= 1000
          ? `${(b.current / 1000).toFixed(1).replace('.', ',')}t / ${(b.target / 1000).toFixed(0)}t`
          : `${b.current}/${b.target}`;
      return `
        <article class="trophy-tile ${b.unlocked ? 'is-unlocked' : 'is-locked'}" style="--badge-color:${b.color}">
          <div class="trophy-tile-top">
            <span class="trophy-icon-box">
              ${icon(b.unlocked ? b.icon : 'lock', 17)}
            </span>
            <span class="trophy-count tabular">${b.unlocked ? '✓' : esc(countText)}</span>
          </div>
          <strong class="trophy-title">${esc(b.title)}</strong>
          <span class="trophy-desc">${esc(b.description)}</span>
          <div class="trophy-bar">
            <div class="trophy-bar-fill" style="width:${pct}%"></div>
          </div>
        </article>
      `;
    })
    .join('');

  return `
    <div id="gamification-progress-section" class="gamification-progress-stack">
      <section class="glass-card rank-progress-card" style="--rank-color:${levelInfo.rank.color}">
        <div class="rank-card-head">
          <div class="rank-emblem">
            ${icon('crown', 22)}
          </div>
          <div class="rank-head-copy">
            <span class="section-kicker" style="color:${levelInfo.rank.color}">RANG & LEVEL</span>
            <h2>Level ${levelInfo.level} • ${esc(levelInfo.rank.name)}</h2>
          </div>
          <div class="rank-total-xp tabular">
            <strong>${totalXP.toLocaleString('de-DE')}</strong>
            <small>XP</small>
          </div>
        </div>

        <div class="rank-xp-bar-block">
          <div class="rank-xp-labels tabular">
            <span>${levelInfo.xpIntoLevel} / ${levelInfo.xpForNext} XP</span>
            <span>Noch ${levelInfo.xpRemaining} XP bis Lv. ${levelInfo.level + 1}</span>
          </div>
          <div class="victory-level-track">
            <div class="victory-level-fill" style="width:${lvlPct}%;background:${levelInfo.rank.color}"></div>
          </div>
        </div>

        <div class="rank-ladder-scroll">
          ${rankLadder}
        </div>
      </section>

      <section class="glass-card streak-progress-card">
        <div class="section-header-inline">
          <span class="section-kicker" style="color:#FF9F1C">${icon('flame', 15)} WOCHEN-STREAK</span>
          <span class="shield-count-pill tabular">
            ${icon('shield', 13)} ${streak.freezesAvailable}/${streak.maxFreezes} Joker
          </span>
        </div>

        <div class="streak-metrics-row tabular">
          <div class="streak-metric">
            <strong>${streak.currentStreak} Wo.</strong>
            <span>Aktuell</span>
          </div>
          <div class="streak-metric">
            <strong>${streak.bestStreak} Wo.</strong>
            <span>Rekord</span>
          </div>
          <div class="streak-metric">
            <strong class="${streak.currentWeekDays >= streak.weeklyGoal ? 'text-lime' : ''}">${streak.currentWeekDays}/${streak.weeklyGoal}</strong>
            <span>Diese Woche</span>
          </div>
        </div>

        <div class="streak-timeline-grid">
          ${weekBars}
        </div>

        <p class="streak-footnote tabular">
          Mo–So • +100 XP je Ziel-Woche • Noch ${streak.weeksUntilNextFreeze} Ziel-${streak.weeksUntilNextFreeze === 1 ? 'Woche' : 'Wochen'} bis +1 Joker
        </p>
      </section>

      <section class="glass-card trophy-showcase-card">
        <div class="section-header-inline">
          <span class="section-kicker" style="color:#C3F400">${icon('trophy', 15)} TROPHÄEN</span>
          <span class="count-pill tabular">${unlockedBadgesCount} / ${badges.length}</span>
        </div>
        <div class="trophy-grid">
          ${badgeTiles}
        </div>
      </section>
    </div>
  `;
}
