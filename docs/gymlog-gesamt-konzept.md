# GymLog v3 – Finale Gesamtspezifikation: Trainingspläne & Gamification

> **Status:** Final abgestimmte Master-Spezifikation (beide Features integriert, alle Zielkonflikte gelöst – bereit zur direkten autonomen Umsetzung).  
> **Bezug & Vorgänger:** Kombiniert und finalisiert [trainingsplaene-konzept.md](./trainingsplaene-konzept.md) mit dem abgestimmten Gamification-Konzept. Dieses Dokument löst alle in Abschnitt 6 von `trainingsplaene-konzept.md` offenen Abgleichpunkte (`A1`–`A4`) verbindlich auf.

---

## 1. Überblick & Technische Leitplanken

### 1.1 Zielbild von GymLog v3
GymLog wird um zwei nahtlos ineinandergreifende Schichten erweitert, ohne den schnellen, ablenkungsfreien Studio-Workflow zu verlangsamen:
1. **Trainingspläne:** Mehrere 2-stufige Pläne (*Plan → Trainingstage → Geräte*), automatische Tagesrotation, optionale 1-Klick-Vorlagen, interaktive Tages-Checkliste mit freier Übungsreihenfolge, Überspringen/Extra-Übungen und gruppierte Verlaufsauswertung (`PlanRun`).
2. **Gamification:** Motivationssystem rein auf Basis geleisteter Arbeit (**Sätze & Geräte** – niemals Stoppuhrzeit!), bestehend aus **Umfangs-Multiplikator** für längere Trainings, **XP & Level-/Rangsystem**, **Wochen-Streak mit verdientem Schutz-Joker**, **Live-Fortschritt** im Workout, **16 Trophäen** und einem **gemeinsamen sportlich-hochwertigen Abschluss-Modal**.

### 1.2 Verbindliche Architektur- & Stilvorgaben der Codebase
- **Stack:** Vanilla JavaScript ES Modules ohne Build-Step; Einstieg `src/app.js` mit globaler Event-Delegation über `data-action="..."`.
- **State-Management:** Zentraler `GymLogStore` (`src/store.js`) mit `subscribe` / `notify(reason)`.
- **Persistenz (`StorageEngine` in `src/storage.js`):**
  1. `localStorage` (`gymlog_webapp_state_v2` Key beibehalten für nahtlose Altdaten-Migration, Inhalt `version: 3`),
  2. `IndexedDB` (`GymLogWebDB`),
  3. optionaler lokaler Sync-Endpunkt `./api/sync` (`server.mjs`).
- **PWA & Offline (`sw.js`):** Classic-Script Service Worker (keine ES-`import`/`export`), aktualisierte `PRECACHE_ASSETS`-Liste und `CACHE_NAME = 'gymlog-pwa-v4'`.
- **UI-Sprache & Design (vgl. Commit `a76c40a`):**
  - Dunkles Obsidian/Liquid-Glass-Theme (`--bg-void: #0B0C0E`, `--lime: #C3F400`, `--cyan: #00DBE9`, `--orange: #FF571A`).
  - **Knappe, präzise deutsche UI-Texte** ohne lange Erklärabsätze oder Fülltext.
  - Konsequentes XSS-Escaping über `esc()` (`src/icons.js`) für alle Nutzereingaben in Templates.
  - Touch-Ziele mindestens `38–44 px`, Eingabefelder `>= 16px` (`1rem`) gegen iOS-Safari-Zoom, iPhone-Viewport-Breite `375–390 px` ohne horizontalen Overflow.
- **Test-Vertrag (`tests/server-e2e.test.mjs`):**
  - Alle neuen `.js`-Dateien müssen in `jsFiles` (`node --check`) und in `sw.js` `PRECACHE_ASSETS` stehen.
  - Jedes statische `data-action="..."` in Views/Templates **muss** ein passendes `case '...':` in `src/app.js` besitzen.

---

## 2. Abgestimmtes Gesamt-Decision-Log

### 2.1 Trainingspläne (`D1`–`D9`)

| ID | Thema | Verbindliche Entscheidung |
| :--- | :--- | :--- |
| **D1** | **Scheduling & Rotation** | **Automatische Rotation** über die Tage des aktiven Plans (z. B. *Push → Pull → Legs → Push*) anhand von `lastCompletedDayId`. Jederzeit manuell übersteuerbar. |
| **D2** | **Plan-Hierarchie** | **2 Ebenen:** Mehrere `TrainingPlan`-Objekte speicherbar, genau einer aktiv (`activePlanId`). Jeder Plan besitzt geordnete `TrainingDay`-Einträge mit geordneten `machineIds`. |
| **D3** | **Navigation & Tab-Bar** | Eigener Tab **„Pläne“** – exakt **5 Tabs** insgesamt: `Home`, `Pläne`, `Geräte`, `Fortschritt`, `Einst.` |
| **D4** | **Studio-Workflow** | **Interaktive Tages-Checkliste mit freier Reihenfolge.** Antippen eines Geräts öffnet `workout-fullscreen-sheet`; nach *„Übung abschließen & speichern“* automatische Rückkehr in die Checkliste (nächstes offenes Gerät hervorgehoben). |
| **D5** | **Flexibilität & Abschluss** | Einzelne Geräte für heute **überspringbar**, spontane **Extra-Geräte** ergänzbar (auch Starts über *Geräte*/*Favoriten* während eines laufenden Plan-Tags zählen automatisch dazu). Bewusster Abschluss über **„Trainingstag abschließen“**; erst dann rückt die Rotation weiter. |
| **D6** | **Single Source of Truth** | `targetWeight`, `targetSets`, `targetReps`, `weightIncrement`, Ergonomie-Werte und Progressive Overload (`src/overload.js`) bleiben **zentral am Gerät** (`src/models.js`). |
| **D7** | **Vorlagen & Erstellung** | **Optionale 1-Klick-Vorlagen** (*Push / Pull / Legs*, *Oberkörper / Unterkörper*, *Ganzkörper*) mit Auto-Mapping auf vorhandene Geräte + komplette manuelle Erstellung/Bearbeitung. Kein Zwang beim App-Start. |
| **D8** | **Verlauf (`Fortschritt`)** | **Gruppierte `PlanRun`-Karten** mit den zugehörigen Geräte-Sessions im Verlauf; freie Trainings ohne Plan als normale Einzelkarten (bzw. gruppierter freier Besuch im Abschluss-Moment). Bestehende Filter, Charts, PRs, Heatmap und CSV-Exporte bleiben voll funktionsfähig. |
| **D9** | **Abschluss-Erlebnis** | Genau **ein** kompaktes, gemeinsames **Abschluss-Modal** nach Beenden des Trainingstags (oder freien Trainings) mit Trainingsdaten + Gamification-Auswertung. |

### 2.2 Gamification (`G1`–`G7`)

| ID | Thema | Verbindliche Entscheidung |
| :--- | :--- | :--- |
| **G1** | **Keine Zeitpunkte** | Die laufende Stoppuhr / Trainingsdauer ist **reine Info** (damit längere Satzpausen niemals belohnt werden). XP und Multiplikator berechnen sich **ausschließlich** über absolvierte Sätze, distinct Geräte, Leistung (PR/Steigerung), Plan-Treue und Wochenziel. |
| **G2** | **Umfangs-Multiplikator** | **Ausgewogene 5-Stufen-Staffelung** (beide Schwellenwerte `Geräte` UND `Sätze` müssen erreicht sein): `×1,0` Start (`<3` oder `<7`) → `×1,2` Warmgelaufen (`≥3` & `≥7`) → `×1,4` Stark (`≥5` & `≥12`) → `×1,7` Ausdauer (`≥7` & `≥18`) → `×2,0` Beast Mode (`≥9` & `≥24`). |
| **G3** | **XP-Formel** | Basis-Arbeit: `+10 XP` pro abgeschlossenem Satz + `+20 XP` pro distinct abgeschlossenem Gerät im Training. Diese Basis-Arbeit wird mit dem erreichten Umfangs-Multiplikator multipliziert (`Math.round((setsXP + machinesXP) * multiplier)`). Darauf addieren sich Leistungs-/Kontinuitätsboni: `+40 XP` pro neuem Allzeit-PR, `+25 XP` pro Gerät mit Steigerung ggü. der letzten Einheit, `+50 XP` fairer Plan-Bonus, `+100 XP` je geschafftem Wochenziel. |
| **G4** | **4 Säulen** | 1) **Level & 9 Ränge** (`xpNeeded(L) = 250 + (L - 1) * 100`), 2) **Wochen-Streak** (Mo–So, Standard `3` Trainings/Woche, `1–7` einstellbar, `1` verdienter Schutz-Joker alle `4` geschafften Wochen, max. `2` gespeichert), 3) **Live-Fortschritt** (Multiplikator-Balken & `+XP`-Pop beim Satz-Abhaken), 4) **16 Trophäen** (4×4 Vitrine mit Fortschrittsbalken). |
| **G5** | **Stil & Feedback** | **Sportlich-hochwertig** im dunklen GymLog-Design. Dezentes `+XP`-Pop + optionaler kurzer Mikro-Ton pro Satz; starkes Abschluss-Modal mit animiertem XP-Zähler, Level-Balken, neuen Trophäen, subtilem Glow/Partikel-Effekt (`prefers-reduced-motion`-konform) & Erfolgs-Fanfare (`soundEnabled`-konform). |
| **G6** | **Platzierung ohne 6. Tab** | Integration in die 5 bestehenden Tabs: **Home** (kompakte Level/Streak-Leiste + Live-Training), **Checkliste & Workout-Sheet** (Live-XP/Multiplikator), **Abschluss-Modal**, **Fortschritt** (Rang-, Streak- & Trophäen-Vitrine) und **Einstellungen** (`Wochenziel`). |
| **G7** | **Deterministisch & rückwirkend** | Alle XP, Level, Streaks, Ränge & Trophäen werden **deterministisch (event-sourced)** aus `store.sessions` + `store.planRuns` berechnet. Bestehende Historie, JSON/CSV-Importe, manuelle Nachträge sowie Session-Edits/-Löschungen wirken automatisch rückwirkend und bleiben jederzeit zu 100 % konsistent. |

### 2.3 Verbindliche Integrationsentscheidungen (`A1`–`A4`)

| ID | Konfliktpunkt | Verbindliche Lösung |
| :--- | :--- | :--- |
| **A1** | **Laufendes Training (`ActivePlanRun` vs. `activeFreeVisit`) & Timeout** | **Einheitlicher Flow, sauber getrennt:**<br>• Läuft ein **Plan-Tag (`ActivePlanRun`)**, ist er der **alleinige** Trainings-Container (Checkliste, Live-Multiplikator, „Trainingstag abschließen“, gemeinsames Abschluss-Modal). Ein `ActivePlanRun` verfällt **niemals** automatisch.<br>• Trainiert man **ohne aktiven Plan-Tag** (`activePlanRun === null`), startet beim ersten Geräte-Start automatisch ein leichter **`activeFreeVisit`** (`{ id, startedAt, lastActivityAt }`), der alle freien Geräte bis zum Klick auf **„Training abschließen“** zusammenfasst (dasselbe Abschluss-Modal ohne Plan-Checkliste). Vergisst man das Beenden, schließt `activeFreeVisit` nach **3 Stunden Inaktivität** automatisch still (nur wenn keine `activeSession` offen ist; alle gespeicherten Übungen behalten ihre `visitId` und XP voll).<br>• **Übergang:** Startet der Nutzer einen Plan-Tag, während noch ein `activeFreeVisit` läuft, wird ein leerer `activeFreeVisit` (0 abgeschlossene Übungen) verworfen bzw. ein befüllter automatisch sauber beendet (Sessions behalten ihre `visitId`), bevor `activePlanRun` startet. |
| **A2** | **Plan-Abschluss-Bonus & Ersatz-Geräte** | **Fairer Plan-Bonus (`+50 XP`) inkl. Ersatz-Geräte:** Der Bonus gilt als erreicht, wenn der Plan-Tag mindestens 1 geplantes Gerät hatte und gilt: `isFullyCompleted === true || completedDistinctMachinesCount >= plannedMachineIds.length`. Überspringt man im vollen Studio z. B. 1 von 5 geplanten Geräten und macht dafür 1 Extra-Gerät (`5 >= 5`), gibt es den vollen `+50 XP`-Bonus. Keine Doppelzählung mit Basis-XP (`+10/Satz`, `+20/Gerät`). |
| **A3** | **Home *above the fold* & 3 Activity-Ringe** | Die Hero-Card bekommt zwischen Header und Ringen eine **kompakte 1-zeilige Gamification-Leiste** (Rang-Badge + `Lv. X`, Mini-XP-Balken, rechts `🔥 X Wo.` + `2/3`). Die 3 Ringe zeigen **„Heute XP“** (`+XP`, Ziel `400 XP`, Lime `#C3F400`, ersetzt den geschätzten `Sätze × 3 Min.`-Ring), **„Volumen“** (`Cyan`) und **„Sätze“** (`Orange`). Direkt unter der Hero-Card steht **genau EINE Primärkarte *above the fold***:<br>1. falls `activePlanRun` aktiv → **Aktiver Trainingstag** (Fortschritt, Live-Multiplikator, Live-XP, *Fortsetzen* / *Trainingstag abschließen*),<br>2. sonst falls `activeFreeVisit` aktiv → **Laufendes freies Training** (Dauer-Info, Geräte/Sätze, Live-Multiplikator, Live-XP, Nächstes-Tier-Balken, *Training abschließen*),<br>3. sonst falls `activePlan` vorhanden → **„Heute dran“-Karte** (nächster rotierter Plan-Tag mit 1-Tap-Start),<br>4. sonst falls kein Plan existiert → kompakter Einzeiler *„Plan erstellen“* (Link zu Tab `Pläne`). |
| **A4** | **Gemeinsame Versionierung** | Einheitliches Snapshot- & Backup-Schema **`version: 3`** (`src/store.js` & `src/csv.js`) und Service-Worker-Cache **`gymlog-pwa-v4`** (`sw.js`). |

---

## 3. Vollständiges Datenmodell & Persistenz (`version: 3`)

### 3.1 Domain-Objekte

Alle IDs werden über `generateId()` (`src/models.js`) erzeugt; alle Zeitstempel über `normalizeDateISO()` als ISO-8601-UTC-Strings gespeichert.

#### `TrainingPlan` & `TrainingDay` (`src/plans.js`)
```json
{
  "id": "plan-uuid",
  "name": "Push / Pull / Legs",
  "description": "3er-Split Rotation",
  "days": [
    {
      "id": "day-push",
      "name": "Push Day",
      "color": "#C3F400",
      "notes": "Brust, Schultern, Trizeps",
      "machineIds": ["m-brustpresse", "m-shoulder-press", "m-pectoral", "m-arm-extension"]
    }
  ],
  "lastCompletedDayId": "day-push",
  "lastCompletedAt": "2026-12-12T17:45:00.000Z",
  "createdAt": "2026-12-12T10:00:00.000Z",
  "updatedAt": "2026-12-12T17:45:00.000Z"
}
```

#### `ActivePlanRun` (während des laufenden Plan-Trainingstags persistiert)
```json
{
  "id": "run-uuid",
  "planId": "plan-uuid",
  "planName": "Push / Pull / Legs",
  "dayId": "day-push",
  "dayName": "Push Day",
  "startedAt": "2026-12-12T17:00:00.000Z",
  "plannedMachineIds": ["m-brustpresse", "m-shoulder-press", "m-pectoral", "m-arm-extension"],
  "skippedMachineIds": [],
  "extraMachineIds": ["m-abdominal-crunch"],
  "sessionIds": ["session-1", "session-2"],
  "notes": ""
}
```

#### `PlanRun` (abgeschlossener Trainingstag in `store.planRuns`)
```json
{
  "id": "run-uuid",
  "planId": "plan-uuid",
  "planName": "Push / Pull / Legs",
  "dayId": "day-push",
  "dayName": "Push Day",
  "startedAt": "2026-12-12T17:00:00.000Z",
  "completedAt": "2026-12-12T17:52:00.000Z",
  "durationSeconds": 3120,
  "plannedMachineIds": ["m-brustpresse", "m-shoulder-press", "m-pectoral", "m-arm-extension"],
  "completedMachineIds": ["m-brustpresse", "m-shoulder-press", "m-pectoral", "m-arm-extension"],
  "skippedMachineIds": [],
  "extraMachineIds": [],
  "sessionIds": ["session-1", "session-2", "session-3", "session-4"],
  "totalSets": 11,
  "totalVolumeKg": 4280,
  "completionRatio": 1.0,
  "isFullyCompleted": true,
  "notes": ""
}
```

#### `ActiveFreeVisit` (nur während eines freien Trainings ohne Plan)
```json
{
  "id": "visit-uuid",
  "startedAt": "2026-12-12T17:00:00.000Z",
  "lastActivityAt": "2026-12-12T17:28:00.000Z"
}
```

#### Erweiterte `WorkoutSession` (`src/models.js`)
Alle bestehenden Felder bleiben exakt erhalten; folgende optionalen Felder werden mit Default `null` ergänzt:
```json
{
  "startedAt": "2026-12-12T17:00:00.000Z",
  "visitId": "visit-uuid-oder-null",
  "planRunId": "run-uuid-oder-null",
  "planId": "plan-uuid-oder-null",
  "planDayId": "day-push-oder-null",
  "planDayName": "Push Day-oder-null"
}
```
- `prepareSessionForMachine(machine, context = {})` setzt `startedAt = nowIso`, `date = nowIso`, sowie optional `visitId`, `planRunId`, `planId`, `planDayId`, `planDayName`. (Signatur bleibt abwärtskompatibel für bestehende Tests: `prepareSessionForMachine(machine)` funktioniert ohne 2. Parameter mit `null`-Defaults.)

#### Erweiterte `settings` (`src/store.js`)
- Alle bestehenden Settings bleiben erhalten; ergänzt wird:
  - `weeklyGoal: 3` (auf Ganzzahl `1..7` geclampt in `hydrateFromSnapshot`, `updateSettings` und `setWeeklyGoal`).

### 3.2 `GymLogStore`-Erweiterungen (`src/store.js`)

#### Persistierter State (`toPersistedSnapshot()` mit `version: 3`)
- Bestehend: `machines`, `sessions`, `activeSession`, `activeMachineId`, `isWorkoutOpen`, `restEndTime`, `restTotalDuration`, `settings` (inkl. `weeklyGoal`).
- Neu für Trainingspläne: `plans: []`, `activePlanId: null`, `activePlanRun: null`, `planRuns: []` (absteigend nach `completedAt`).
- Neu für freies Training: `activeFreeVisit: null`.
- Exportierte Konstante: `VISIT_INACTIVITY_TIMEOUT_MS = 3 * 60 * 60 * 1000` (3 Stunden).

#### Ephemerer UI-State (`this.ui`)
- `activeTab`: `'home' | 'plans' | 'machines' | 'history' | 'settings'`
- `selectedMachineDetailId`: `string | null`
- `selectedSessionDetailId`: `string | null`
- `activePlanRunOpen`: `boolean` (steuert die Checklisten-Ansicht in `mainEl`)
- `selectedPlanId`: `string | null` (im Tab `Pläne` angezeigter Plan)
- Übrige bestehende UI-Filter (`selectedMuscleFilter`, `searchQuery`, `onlyFavoritesFilter`, `historyMuscleFilter`, `historyMachineFilter`, `heatmapDays`, `heatmapSelectedMuscle`, `chartMetric`, `chartRange`).

#### Store-Methoden & Zustandsübergänge
1. **Plan- & Tag-CRUD:**
   - `addPlan(rawPlan)` (erzeugt Plan; falls noch kein `activePlanId` gesetzt ist, aktiviert es diesen Plan automatisch)
   - `createPlanFromTemplate(templateId)` (nutzt `instantiatePlanFromTemplate` aus `src/plans.js`, aktiviert den neuen Plan falls noch keiner aktiv)
   - `updatePlan(planId, updates)`
   - `deletePlan(planId)` (setzt `activePlanId` ggf. auf ersten verbleibenden Plan oder `null`)
   - `setActivePlan(planId)`
   - `savePlanDay(planId, dayRaw)` (hinzufügen/aktualisieren eines Tags)
   - `deletePlanDay(planId, dayId)`
   - `movePlanDay(planId, dayId, direction)` (`-1` hoch / `+1` runter)
2. **Plan-Run-Lifecycle:**
   - `startPlanDay(planId, dayId)`:
     - Falls `this.activeSession` noch läuft: wenn ≥1 erledigter Satz existiert → vorher finalisieren, sonst verwerfen.
     - Falls `this.activeFreeVisit` läuft: wenn ≥1 gespeicherte Session mit `s.visitId === activeFreeVisit.id` existiert → `activeFreeVisit = null` (Sessions bleiben als eigener freier Besuch gruppiert); sonst einfach auf `null` setzen.
     - Erzeugt `this.activePlanRun` über `createActivePlanRun(plan, day)` und setzt `this.ui.activePlanRunOpen = true`.
   - `openActivePlanRun()` / `minimizeActivePlanRun()` (`ui.activePlanRunOpen = true | false`).
   - `skipMachineInActiveRun(machineId)` / `unskipMachineInActiveRun(machineId)`.
   - `addExtraMachineToActiveRun(machineId)` (fügt `machineId` zu `extraMachineIds` hinzu, falls weder in `plannedMachineIds` noch bereits in `extraMachineIds`).
   - `finishActivePlanRun(notes = '')`:
     - Finalisiert ggf. noch offene `this.activeSession` mit erledigten Sätzen (oder verwirft eine mit 0 erledigten Sätzen).
     - Verlangt mindestens 1 abgeschlossene Übung (`sessionIds` mit ≥1 abgeschlossenem Satz); sonst `null`.
     - Berechnet `PlanRun` über `createPlanRunFromActive(this.activePlanRun, this.sessions, notes)` und fügt ihn vorn in `this.planRuns` ein.
     - Aktualisiert auf dem zugehörigen Plan `lastCompletedDayId = activePlanRun.dayId`, `lastCompletedAt = planRun.completedAt`, `updatedAt`.
     - Setzt `this.activePlanRun = null` und `this.ui.activePlanRunOpen = false`, persistiert und ruft `notify('plan-run-finished')`. Gibt `{ planRun, sessions }` zurück.
   - `cancelActivePlanRun()`: setzt `this.activePlanRun = null`, `this.ui.activePlanRunOpen = false` (Rotation rückt **nicht** weiter; bereits abgeschlossene `WorkoutSession`s bleiben im Verlauf erhalten), persistiert und ruft `notify('plan-run')`.
3. **Free-Visit-Lifecycle:**
   - `reconcileActiveFreeVisit(nowMs = Date.now())`:
     - Prüft: wenn `this.activeFreeVisit && !this.activeSession`:
       - Falls `nowMs - lastActivityMs > VISIT_INACTIVITY_TIMEOUT_MS` → setzt `this.activeFreeVisit = null` (bereits gespeicherte Sessions behalten ihre `visitId`), gibt `true` zurück.
     - Sonst `false`.
   - `ensureActiveFreeVisit(nowMs = Date.now())`:
     - Ruft `this.reconcileActiveFreeVisit(nowMs)`.
     - Falls `!this.activeFreeVisit && !this.activePlanRun`: erzeugt `{ id: generateId(), startedAt: nowIso, lastActivityAt: nowIso }`.
   - `finishActiveFreeVisit()`:
     - Falls `!this.activeFreeVisit` → `null`.
     - Falls `this.activeSession`: wenn ≥1 erledigter Satz → finalisieren, sonst `activeSession = null`.
     - Sammelt `visitSessions = this.sessions.filter(s => s.visitId === this.activeFreeVisit.id)`.
     - Erzeugt `finishedVisit = { ...this.activeFreeVisit, endedAt: new Date().toISOString() }`, setzt `this.activeFreeVisit = null`, persistiert und ruft `notify('visit-finished')`. Gibt `{ visit: finishedVisit, sessions: visitSessions }` zurück (falls 0 Sessions: leert nur sauber ohne Summary-Crash).
4. **Kopplung im bestehenden Workout-Lifecycle (`startWorkout`, `toggleSetCompleted`, `finishActiveWorkout`, `cancelActiveWorkout`):**
   - `startWorkout(machineId)`:
     - Falls `this.activePlanRun` aktiv ist: prüft, ob `machineId` in `plannedMachineIds` oder `extraMachineIds` liegt – falls **nein**, ergänzt es automatisch in `activePlanRun.extraMachineIds` (und entfernt es aus `skippedMachineIds`, falls es dort war); setzt Plan-Kontext (`planRunId`, `planId`, `planDayId`, `planDayName`) in `prepareSessionForMachine`.
     - Falls `this.activePlanRun === null`: ruft `const visit = this.ensureActiveFreeVisit()` auf, setzt `visitId: visit.id` und aktualisiert `lastActivityAt`.
   - `toggleSetCompleted(setIndex, forceValue)`:
     - Aktualisiert bei `activeFreeVisit` `lastActivityAt = nowIso`.
   - `finishActiveWorkout()`:
     - Speichert `finalizedSession` inkl. aller Plan- und Visit-Referenzen.
     - Falls `this.activePlanRun` aktiv und `finalizedSession.planRunId === this.activePlanRun.id`: hängt `finalizedSession.id` an `activePlanRun.sessionIds` an und entfernt `machineId` ggf. aus `skippedMachineIds`. `ui.activePlanRunOpen` bleibt `true`, damit der Nutzer nach Schließen des Overlays direkt wieder in der Checkliste landet!
     - Falls `this.activeFreeVisit` aktiv: aktualisiert `activeFreeVisit.lastActivityAt = nowIso`.
   - `cancelActiveWorkout()`:
     - Bereinigt `activeSession`, `activeMachineId`, `isWorkoutOpen`, Rest-Timer.
     - Falls `this.activeFreeVisit` aktiv ist und **keine** gespeicherte Session in `this.sessions` zu `activeFreeVisit.id` gehört → setzt `this.activeFreeVisit = null` (kein Geister-Besuch!).
5. **Konsistenz bei Löschung & Bearbeitung (`deleteMachine`, `deleteSession`, `updateSession`, `clearAllSessions`):**
   - `deleteMachine(id)`: entfernt `id` aus allen `TrainingDay.machineIds` und aus `activePlanRun.plannedMachineIds` / `skippedMachineIds` / `extraMachineIds` (falls nicht schon erledigt). Historische `PlanRun`s & `WorkoutSession`s bleiben erhalten.
   - `deleteSession(sessionId)` / `updateSession(sessionId, raw)`: aktualisiert betroffene `PlanRun`s (berechnet `totalSets`, `totalVolumeKg`, `completedMachineIds`, `completionRatio`, `isFullyCompleted` aus verbleibenden Sessions neu; hat ein `PlanRun` 0 verbleibende Sessions, wird er entfernt) sowie `activePlanRun.sessionIds`.
   - `clearAllSessions()`: setzt `sessions = []` und `planRuns = []` (sowie `activePlanRun.sessionIds = []`, falls offen, bzw. `activeFreeVisit = null`), sodass Gamification sofort konsistent auf 0 steht.
   - `setWeeklyGoal(goal)`: clampt `1..7`, speichert, `notify('settings')`.

### 3.3 Snapshot-Migration (`v2 → v3`) & Backup/Restore
- `hydrateFromSnapshot(snap)`:
  - Version 1 & 2 Snapshots ohne `plans`/`planRuns`/`activeFreeVisit`/`weeklyGoal` laden fehlerfrei mit Defaults (`plans: []`, `activePlanId: null`, `activePlanRun: null`, `planRuns: []`, `activeFreeVisit: null`, `weeklyGoal: 3`).
  - Nach Hydration: `this.reconcileActiveFreeVisit()` aufrufen.
- `createFullBackupPayload` (`src/csv.js`) speichert `version: 3` inkl. `plans`, `activePlanId`, `planRuns` und `settings` (inkl. `weeklyGoal`).
- `parseBackupJSON` liest `plans`, `activePlanId`, `planRuns` optional mit; Legacy-iOS-JSON-Arrays funktionieren weiterhin unverändert.
- `restoreBackup(..., 'merge' | 'replace')` übernimmt Pläne & `planRuns` dedupliziert nach ID und wendet `machineIdRemap` auch auf `TrainingDay.machineIds` sowie `PlanRun`-Arrays an.
- Bestehende CSV-Exporte/Importe (`exportMachinesToCSV`, `exportWorkoutsToCSV`) bleiben im Spaltenformat unverändert abwärtskompatibel; importierte Sessions fließen rückwirkend in Gamification ein.

---

## 4. Detail-Spezifikation: Trainingspläne (`src/plans.js`, `src/views/plans.js`)

### 4.1 Rotations-Algorithmus (`getNextSuggestedDay(plan)`)
1. Hat `plan` keine Tage (`!plan?.days?.length`) → `null`.
2. Ist `plan.lastCompletedDayId` leer oder in `plan.days` nicht vorhanden → `plan.days[0]`.
3. Sonst mit `idx = plan.days.findIndex(d => d.id === plan.lastCompletedDayId)` → `plan.days[(idx + 1) % plan.days.length]`.
4. **Manuelle Abweichung:** Wird ein anderer Tag als der Vorschlag gestartet und abgeschlossen, wird `plan.lastCompletedDayId = completedDayId` gesetzt; der nächste Vorschlag rotiert sauber ab dort weiter.

### 4.2 Starter-Vorlagen & Auto-Mapping (`PLAN_TEMPLATES`)
Alle Vorlagen mappen per exaktem Namen (case-insensitiv) auf die 18 Standard-Geräte aus `getDefaultMachines()` (`src/models.js`), mit Fallback über `muscleGroup`, falls Nutzer eigene Geräte umbenannt haben:

1. **Push / Pull / Legs (`ppl`)**:
   - **Push Day** (`#C3F400`): `Brustpresse`, `Chest Incline`, `Pectoral Machine`, `Shoulder Press`, `Delts Machine`, `Arm Extension`
   - **Pull Day** (`#00DBE9`): `Latziehen`, `Low Row`, `Upper Back`, `Lower Back`, `Arm Curl einseitig`
   - **Leg & Core Day** (`#FF571A`): `Beinpresse`, `Leg Extension`, `Leg Curl`, `Wadenheben`, `Abdominal Crunch`, `Rotary Torso`
2. **Oberkörper / Unterkörper (`ok-uk`)**:
   - **Oberkörper** (`#C3F400`): `Brustpresse`, `Latziehen`, `Shoulder Press`, `Low Row`, `Pectoral Machine`, `Arm Curl einseitig`, `Arm Extension`
   - **Unterkörper & Core** (`#FF571A`): `Beinpresse`, `Leg Extension`, `Leg Curl`, `Wadenheben`, `Lower Back`, `Abdominal Crunch`, `Rotary Torso`
3. **Ganzkörper (`fullbody`)**:
   - **Ganzkörper A** (`#C3F400`): `Beinpresse`, `Brustpresse`, `Latziehen`, `Shoulder Press`, `Leg Curl`, `Abdominal Crunch`
   - **Ganzkörper B** (`#00DBE9`): `Leg Extension`, `Chest Incline`, `Low Row`, `Delts Machine`, `Wadenheben`, `Arm Curl einseitig`, `Arm Extension`

### 4.3 Checklisten-Status & Mini-Bar-/Back-Prioritäten
- **Geräte-Status in `ActivePlanRun`:**
  - `completed`: mindestens 1 Session in `activePlanRun.sessionIds` mit `session.machineId === machineId` und `getCompletedSets(session).length > 0`.
  - `skipped`: `machineId` in `skippedMachineIds` und nicht `completed`.
  - `open`: weder `completed` noch `skipped`.
  - Angezeigte Liste: zuerst `plannedMachineIds`, danach `extraMachineIds` (mit Badge `Extra`). Erstes offenes Gerät wird visuell hervorgehoben (`Als Nächstes`).
- **Mini-Bar-Priorität (`renderActiveWorkoutMiniBar` in `src/views/workout.js`):**
  1. `store.activeSession && !store.isWorkoutOpen` → aktives Gerät + Satz-Stand + Rest-Timer.
  2. sonst `store.activePlanRun && !store.ui.activePlanRunOpen` → aktiver Plan-Tag (`dayName • X/Y erledigt • Öffnen`).
  3. sonst `store.activeFreeVisit && store.ui.activeTab !== 'home'` → laufendes freies Training (`X Geräte • Y Sätze • ×M • Home`).
- **`popstate` (iPhone Swipe-Back in `src/app.js`) Reihenfolge:**
  1. `store.isWorkoutOpen` → `store.minimizeWorkout()`
  2. `store.ui.activePlanRunOpen` → `store.minimizeActivePlanRun()`
  3. `store.ui.selectedMachineDetailId` → Detailansicht schließen

### 4.4 Edge Cases Trainingspläne

| Szenario | Verhalten |
| :--- | :--- |
| **Gerät im Studio belegt** | Anderes Gerät aus der Checkliste direkt antippen oder als *„Überspringen“* markieren (jederzeit rückgängig). |
| **Spontane Extra-Übung** | Über *„+ Übung für heute“* in der Checkliste oder Direktstart über *Geräte*/*Favoriten* → landet in `extraMachineIds`, Vorlage bleibt unverändert. |
| **Ein Gerät in mehreren Tagen** | Erledigt-Status wird ausschließlich über `activePlanRun.sessionIds` geprüft, nie über die globale Geräte-Historie. |
| **Offener Plan-Tag vom Vortag** | Verfällt nie automatisch; bleibt auf `Home` & Mini-Bar mit Datumshinweis sichtbar (*Fortsetzen*, *Abschließen*, *Verwerfen*). |
| **Abschluss mit 0 Übungen** | *„Trainingstag abschließen“* erfordert ≥1 abgeschlossene Übung; bei 0 Übungen nur *„Verwerfen“* (mit Bestätigung, Rotation rückt nicht weiter). |
| **Plan während laufendem Tag bearbeitet** | Betrifft erst zukünftige Starts; `ActivePlanRun` nutzt stabil seine Start-Kopie `plannedMachineIds`. |

---

## 5. Detail-Spezifikation: Gamification-Engine (`src/gamification.js`)

Die gesamte Engine besteht aus **reinen, DOM-freien Funktionen** und verwendet konsequent **lokale Datumsbestandteile** (`getFullYear()`, `getMonth()`, `getDate()` — niemals UTC `.toISOString().slice(0, 10)`) wie `isSameLocalDay` in `src/weight.js`.

### 5.1 Gruppierung der Trainingsbesuche (`Visits`)
Alle Sessions mit ≥1 abgeschlossenem Satz werden chronologisch in Besuche gruppiert:
1. Besitzt `session.planRunId`: Key = `planRun:<planRunId>`.
2. Sonst besitzt `session.visitId`: Key = `visit:<visitId>`.
3. Sonst (Altdaten, manuelle Nachträge, CSV-Imports): Key = `day:<YYYY-MM-DD>` (lokaler Kalendertag von `session.date`).
4. **Live-Preview:** Läuft gerade `activeSession` mit mindestens 1 bereits abgehaktem Satz, fließen diese abgehakten Sätze temporär in den aktuellen aktiven Besuch (`activePlanRun` oder `activeFreeVisit`) mit ein, sodass Multiplikator & Live-XP bereits während des Satz-Abhakens steigen.
5. Mehrere Sessions desselben Geräts innerhalb desselben Besuchs zählen als **1 distinct Gerät**, ihre abgeschlossenen Sätze werden summiert.

### 5.2 Umfangs-Multiplikator (`MULTIPLIER_TIERS`)
Ein höheres Tier wird erreicht, sobald **sowohl** die Mindestanzahl distinct abgeschlossener Geräte **als auch** die Mindestanzahl abgeschlossener Sätze im Besuch erreicht sind:

| Tier ID | Label | Multiplikator | Min. Geräte | Min. Sätze | Akzentfarbe |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `base` | `Start` | **×1,0** | 0 | 0 | `#848C7A` |
| `solid` | `Warmgelaufen` | **×1,2** | 3 | 7 | `#00DBE9` |
| `strong` | `Stark` | **×1,4** | 5 | 12 | `#C3F400` |
| `intense` | `Ausdauer` | **×1,7** | 7 | 18 | `#FF9F1C` |
| `beast` | `Beast Mode` | **×2,0** | 9 | 24 | `#FF571A` |

- `getMultiplierStatus(machineCount, setCount)` liefert:
  - `currentTier`, `nextTier` (`null` ab `beast`), `multiplier`
  - `machinesRemaining = Math.max(0, nextTier.minMachines - machineCount)`
  - `setsRemaining = Math.max(0, nextTier.minSets - setCount)`
  - `progressToNext` (0..1, gewichtetes Mittel aus `min(1, machineCount / next.minMachines)` und `min(1, setCount / next.minSets)`)
  - `nextHint` (z. B. *„Noch 1 Gerät & 3 Sätze bis ×1,4“* oder *„Maximaler Multiplikator ×2,0 aktiv!“*)

### 5.3 Exakte XP-Berechnung pro Besuch & Leistungs-Boni
Für jeden Besuch in chronologischer Reihenfolge (`totalSets`, `distinctMachines`, `machineIds`):
- **Basis-XP:**
  - `baseSetXP = setCount * 10`
  - `baseMachineXP = machineCount * 20`
  - `baseWorkXP = baseSetXP + baseMachineXP`
- **Multiplizierte Arbeits-XP:**
  - `multipliedWorkXP = Math.round(baseWorkXP * multiplier)`
  - `multiplierBonusXP = multipliedWorkXP - baseWorkXP`
- **Chronologische Leistungs-Boni je distinct Gerät im Besuch** (alle Gewichte über `convertWeight(..., 'kg')` normiert):
  - **Allzeit-PR (`+40 XP` pro Gerät):** Zählt erst, wenn für diese `machineId` bereits mindestens eine frühere abgeschlossene Session existiert (die allererste Session eines Geräts setzt zwar den Start-Rekord, löst aber noch keinen PR-Bonus aus). Ein PR liegt vor, wenn im aktuellen Besuch `visitMaxWeightKg > priorBestWeightKg + 0.01` **oder** `visitBest1RMKg > priorBest1RMKg + 0.05`.
  - **Steigerung (`+25 XP` pro Gerät):** Vergleich zur unmittelbar vorherigen Session derselben `machineId`: liegt vor, wenn `visitMaxWeightKg > prevMaxWeightKg + 0.01` **oder** (`visitMaxWeightKg >= prevMaxWeightKg - 0.01` und (`visitTotalReps > prevTotalReps` oder `visitVolumeKg > prevVolumeKg + 0.5`)). *(Hinweis: Schafft man an einem Gerät sowohl einen neuen PR als auch eine Steigerung, gibt es beide Boni = `+65 XP` für dieses Gerät.)*
- **Fairer Plan-Bonus (`+50 XP` pro Plan-Besuch):**
  - Nur wenn der Besuch einem `PlanRun` mit `plannedMachineIds.length > 0` gehört **und** gilt: `planRun.isFullyCompleted === true || machineCount >= planRun.plannedMachineIds.length`.
- **Gesamt-XP des Besuchs:**
  - `totalVisitXP = baseWorkXP + multiplierBonusXP + prXP + improvementXP + planBonusXP`

**Rechenbeispiele (ohne PR/Steigerung):**
- Kurz (2 Geräte, 6 Sätze): `(60 + 40) × 1,0 = 100 XP`
- Warmgelaufen (4 Geräte, 10 Sätze): `(100 + 80) × 1,2 = 216 XP`
- Stark + Plan (5 Geräte, 15 Sätze, Plan-Bonus): `(150 + 100) × 1,4 + 50 = 400 XP`
- Ausdauer (7 Geräte, 20 Sätze): `(200 + 140) × 1,7 = 578 XP`
- Beast Mode + Plan + 2 PRs + 2 Steigerungen (9 Geräte, 26 Sätze): `(260 + 180) × 2,0 + 50 + 80 + 50 = 1.060 XP`

### 5.4 Level-Kurve & 9 Ränge
- XP für Level-Aufstieg von `L` auf `L + 1`: `xpForNextLevel(L) = 250 + (L - 1) * 100` (Lv. 1→2 = 250 XP, Lv. 2→3 = 350 XP, Lv. 10→11 = 1.150 XP usw., nach oben unbegrenzt).
- **Ränge (`RANKS`):**

| Min. Level | Rang-Name | Farbe |
| :---: | :--- | :--- |
| 1 | `Rookie` | `#848C7A` |
| 3 | `Eisen` | `#B8C0AE` |
| 6 | `Bronze` | `#E09F5A` |
| 10 | `Silber` | `#D7E2F2` |
| 15 | `Stahl` | `#00DBE9` |
| 21 | `Gold` | `#FFDB58` |
| 28 | `Platin` | `#7DF4FF` |
| 36 | `Titan` | `#BF7AFF` |
| 50 | `Apex` | `#C3F400` |

### 5.5 Wochen-Streak & Schutz-Joker
- **Kalenderwoche:** Montag `00:00` bis Sonntag `23:59` Ortszeit (`getMondayWeekKey(date)`).
- **Zählung:** Pro Woche wird die Anzahl **distinct lokaler Kalendertage** mit ≥ 1 abgeschlossener `WorkoutSession` gezählt (unabhängig davon, ob mit Plan, frei oder nachgetragen).
- **Wochenziel-Bonus:** Jede Woche mit `daysCount >= weeklyGoal` (Standard `3`, in Einstellungen `1–7` wählbar) zählt als geschaffte Ziel-Woche und vergibt einmalig **`+100 XP`** (`completedWeeksCount * 100`).
- **Chronologischer Durchlauf ab der frühesten Trainingswoche bis zur Vorwoche (`lastCompletedWeek`):**
  - Woche geschafft (`days >= weeklyGoal`): `streak++`, `weeksTowardFreeze++`, Status `'met'`. Erreicht `weeksTowardFreeze === 4`, gibt es `+1` Schutz-Joker (gedeckelt auf max. `2` verfügbare Joker, `weeksTowardFreeze = 0`).
  - Woche verpasst (`days < weeklyGoal`):
    - Ist `streak > 0 && freezesAvailable > 0`: `freezesAvailable--`, Status `'frozen'`, **Streak bleibt erhalten** (zählt aber nicht als +1).
    - Sonst: `streak = 0`, Status `'missed'`.
- **Aktuelle laufende Woche:**
  - Ist sie bereits geschafft (`currentWeekDays >= weeklyGoal`): `currentStreak++` und Status `'met'`; sonst behält sie den laufenden `streak` (noch kein Abbruch vor Sonntagabend!) mit Status `'active'`.
- Ergebnis liefert u. a. `currentStreak`, `bestStreak`, `currentWeekDays`, `weeklyGoal`, `freezesAvailable` (0..2), `weeksUntilNextFreeze` (`4 - weeksTowardFreeze`), `completedWeeksCount`, `weeklyBonusXP`, `recentWeeks` (letzte 6 Wochen für die Balken-Timeline).

### 5.6 16 Trophäen (4×4-Vitrine, `BADGE_DEFINITIONS`)

| ID | Kategorie | Titel | Bedingung | Zielwert | Akzent |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `tier-12` | Trainingslänge | `Warmgelaufen` | Mind. `×1,2`-Multiplikator in einem Training | `1` | `#00DBE9` |
| `tier-14` | Trainingslänge | `Vollgas-Einheit` | Mind. `×1,4`-Multiplikator in einem Training | `1` | `#C3F400` |
| `tier-17` | Trainingslänge | `Ausdauer-Athlet` | Mind. `×1,7`-Multiplikator in einem Training | `1` | `#FF9F1C` |
| `tier-20` | Trainingslänge | `Beast Mode` | `×2,0`-Multiplikator (`≥9` Geräte & `≥24` Sätze) | `1` | `#FF571A` |
| `first-workout` | Konstanz | `Erster Schritt` | Erstes abgeschlossenes Training | `1` | `#C3F400` |
| `week-goal-1` | Konstanz | `Wochenziel` | Erste Woche mit erreichtem Wochenziel | `1` | `#00DBE9` |
| `streak-4` | Konstanz | `Im Rhythmus` | `4`-Wochen-Streak erreicht (`bestStreak >= 4`) | `4` | `#FF9F1C` |
| `streak-12` | Konstanz | `Unaufhaltbar` | `12`-Wochen-Streak erreicht (`bestStreak >= 12`) | `12` | `#FF571A` |
| `pr-1` | Stärke & Pläne | `Rekordjäger` | Ersten persönlichen Rekord (PR) gebrochen | `1` | `#C3F400` |
| `pr-10` | Stärke & Pläne | `PR-Maschine` | `10` persönliche Rekorde gebrochen | `10` | `#BF7AFF` |
| `plan-complete-1` | Stärke & Pläne | `Plan-Treu` | `1` Plan-Trainingstag mit Plan-Bonus abgeschlossen | `1` | `#00DBE9` |
| `plan-complete-5` | Stärke & Pläne | `Split-Meister` | `5` Plan-Trainingstage mit Plan-Bonus abgeschlossen | `5` | `#C3F400` |
| `sets-100` | Meilensteine | `100er-Club` | `100` Sätze insgesamt abgeschlossen | `100` | `#00DBE9` |
| `sets-500` | Meilensteine | `Eisen-Arbeiter` | `500` Sätze insgesamt abgeschlossen | `500` | `#C3F400` |
| `vol-25t` | Meilensteine | `25-Tonnen-Club` | `25.000 kg` Gesamtvolumen bewegt | `25000` | `#FF571A` |
| `long-5` | Meilensteine | `Langstrecken-Lifter` | `5` Trainings mit mindestens `×1,4`-Multiplikator | `5` | `#FFDB58` |

### 5.7 Delta-Auswertung für das Abschluss-Modal (`computeCompletionSummary`)
Vergleicht `computeGamificationState(sessionsOhneAktuellenBesuch, planRunsOhne)` mit `computeGamificationState(alleSessions, allePlanRuns)` für den abgeschlossenen `PlanRun` oder `FreeVisit` und liefert exakt:
- `visit`: Geräteanzahl, Satzanzahl, Gesamtvolumen, Dauer-Info (rein informativ), `tier` (`multiplier`, `label`), komplette XP-Aufschlüsselung (`baseSetXP`, `baseMachineXP`, `multiplierBonusXP`, `prCount`, `prXP`, `improvementCount`, `improvementXP`, `planBonusXP`, `weeklyGoalJustCompleted`, `weeklyBonusXP`, `totalEarnedXP`), sowie bei Plan-Abschluss die erledigten/übersprungenen/Extra-Übungen und erreichte Overload-Hinweise.
- `prevLevelInfo`, `newLevelInfo`, `leveledUp`, `rankedUp`.
- `newlyUnlockedBadges`: alle Trophäen, die nachher `unlocked === true` und vorher `false` waren.
- `streak`: aktueller Streak, Wochenfortschritt, `freezeJustEarned`.

---

## 6. Gemeinsame UI-, Animations-, Audio- & Action-Architektur

### 6.1 Untere Navigation (5 Tabs, `375–390 px` sicher)
```
[ Home ]   [ Pläne ]   [ Geräte ]   [ Fortschritt ]   [ Einst. ]
```
- CSS: `.bottom-tab-bar` nutzt `grid-template-columns: repeat(5, 1fr)`, kompakte Schrift `0.64rem` und `min-width: 0` pro Button, damit auch auf einem 375px iPhone nichts abgeschnitten wird.

### 6.2 Screen-für-Screen-Blaupause

1. **`Home` (`src/views/dashboard.js`)**
   - **Hero-Card:**
     - Begrüßung + `GymLog` + `KG/LBS`-Toggle.
     - **1-zeilige Gamification-Leiste** (`data-action="jump-gamification"`): Rang-Icon + `Lv. X • Rang`, schmaler XP-Fortschrittsbalken, rechts `🔥 X Wo.` + `2/3` + ggf. Schutz-Schild-Pill.
     - **3 Activity-Ringe:** **Heute XP** (`+XP`, Lime), **Volumen** (`Cyan`), **Sätze** (`Orange`).
   - **Genau EINE Primärkarte direkt darunter (*above the fold*):**
     - Läuft `activePlanRun` → **Aktiver Trainingstag** (Tagname, `X/Y Übungen`, Live-Multiplikator-Pill, Live-XP, *Fortsetzen* / *Trainingstag abschließen*).
     - Sonst läuft `activeFreeVisit` → **Laufendes Training** (Dauer-Info `data-visit-elapsed`, Multiplikator-Pill, `X Geräte • Y Sätze • +XP`, Fortschrittsbalken bis nächstes Tier, *Training abschließen*).
     - Sonst `activePlan` existiert → **„Heute dran“-Karte** (Vorschlag des rotierenden Tags + Geräte-Preview + *Training starten*-Button).
     - Sonst → kompakter 1-Zeiler-CTA *„Plan erstellen“* (wechselt in `Pläne`).
   - Falls zudem gerade eine einzelne Geräte-Session minimiert läuft (`activeSession`), kompakter Hinweis/Resume.
   - Darunter unverändert: Overload-Karussell → Favoriten → Zuletzt trainiert → Muskel-Heatmap.

2. **`Pläne` (`src/views/plans.js`)**
   - Aktiver Plan hervorgehoben mit Tages-Reihenfolge, Kennzeichnung *„Als Nächstes“*, Buttons für jeden Tag (*Starten*, *Bearbeiten*), Plan-Auswahl-/Erstell-Liste inkl. der 3 1-Klick-Vorlagen (*PPL*, *OK/UK*, *Ganzkörper*).
   - Plan- & Tag-Editor-Modals (`#app-modal`).
   - **Aktive-Tag-Checkliste** (`activePlanRunOpen === true` in `mainEl`): Top-Bar (*Minimieren* / *Verwerfen*), Fortschrittsbalken + **Live-Multiplikator-/XP-Zeile**, Checkliste der geplanten & Extra-Geräte (Status *Erledigt* / *Als Nächstes* / *Offen* / *Übersprungen*, jeweils mit direktem Start/Skip), Button *„+ Übung für heute“*, Tagesnotiz und **„Trainingstag abschließen“**.

3. **Aktive Übung (`src/views/workout.js`)**
   - Direkt unter `.workout-meta-strip` eine schlanke **Live-XP & Multiplikator-Leiste** (`renderWorkoutLiveXPStrip`): aktives Multiplikator-Badge (`×1,4`), `+ZZZ XP`, Mini-Fortschrittsbalken + Hinweis bis zur nächsten Multiplikator-Stufe.
   - `<div id="workout-xp-pop-layer" class="xp-pop-layer" aria-hidden="true"></div>` im `.workout-fullscreen-sheet` für das schwebende `+12 XP`-Pop beim Satz-Abhaken.
   - **Wichtiges Rendering-Detail:** `store.toggleSetCompleted()` löst synchron `renderAll('workout-set')` aus und ersetzt `workoutOverlaySlot.innerHTML`. Das `+XP`-Pop wird deshalb erst **nach** `store.toggleSetCompleted()` (bzw. in `requestAnimationFrame`) in `#workout-xp-pop-layer` eingefügt, damit es nicht sofort überschrieben wird! Bei Multiplikator-Stufenaufstieg erscheint zusätzlich ein kompakter Toast (`Multiplikator: ×1,4 Stark!`).

4. **Gemeinsames Abschluss- & Sieges-Modal (`renderWorkoutCompletionModal` in `src/views/gamification.js`)**
   - Einheitliches Modal in `#app-modal` sowohl nach `finish-plan-run` als auch nach `finish-gym-visit` (freies Training):
     - Subtile CSS-Glow-/Partikel-Ebene (`.victory-particles`, ausschließlich unter `@media (prefers-reduced-motion: no-preference)`).
     - `LEVEL UP!`-Ribbon bei Aufstieg, animierter XP-Zähler (`data-countup-target`), leuchtende Multiplikator-Pill.
     - 4er-Bento: **Geräte**, **Sätze**, **Volumen**, **Dauer** (Info).
     - Bei Plan-Abschluss: kompakte Übersicht geschaffter/übersprungener/Extra-Übungen + ggf. Overload-Bereit-Hinweise.
     - Transparente XP-Aufschlüsselung: *Sätze & Geräte*, *Umfangs-Multiplikator-Bonus*, *PR / Steigerung*, *Plan-Bonus (+50 XP)*, *Wochenziel-Bonus (+100 XP)*.
     - Animierter **Level-Fortschrittsbalken** (`data-level-bar-from` → `data-level-bar-to`), Streak-Status-Zeile und ggf. neu freigeschaltete Trophäen.
     - Abschluss-Button: `Stark! Weiter`.

5. **`Fortschritt` (`src/views/history.js`)**
   - Reihenfolge: Lifetime Bento → **Gamification-Bereich (`#gamification-progress-section`)**:
     1. **Level & Rang Card** (Rang-Emblem, Level, Gesamt-XP, Balken, horizontale Rang-Leiter),
     2. **Wochen-Streak Card** (`🔥 X Wochen`, Rekord, diese Woche `X/Y`, Schutz-Joker `X/2`, 6-Wochen-Timeline Mo–So),
     3. **Trophäen-Vitrine** (`X / 16`, 2-Spalten-Grid)
     → Muskel-Heatmap → Filter & Charts → **Verlauf** (gruppierte `PlanRun`-Karten aufklappbar/mit enthaltenen Sessions + freie Einzel-Sessions).

6. **`Einstellungen` (`src/views/settings.js`)**
   - In der Sektion `TRAINING` ein kompakter **Wochenziel (Streak)**-Picker mit `1` bis `7` Buttons (`data-action="set-weekly-goal" data-goal="N"`) und knapper Statuszeile (`Mo–So • 1 Joker je 4 Wochen, max. 2`).

### 6.3 Audio & Haptik (`src/audio.js`)
- `playSetCompleteTick()`: sehr kurzer, dezenter UI-Pop (`660 Hz → 880 Hz`, ~90 ms) + `triggerHaptic('light')`.
- `playWorkoutVictoryFanfare(isLevelUp = false)`: sportliches aufsteigendes 4-Ton- bzw. 5-Ton-Arpeggio + `triggerHaptic('success')`.
- Beachtet konsequent `store.settings.soundEnabled` und enthält SSR/Node-Guards wie `playRestFinishedChime()`.

### 6.4 Vollständiger `data-action`-Vertrag (`src/app.js` ↔ Views)
Jedes dieser statischen Attribute in den Views **muss** ein `case '...'` in `src/app.js` besitzen (wird durch `tests/server-e2e.test.mjs` geprüft):
- **Pläne & Checkliste:** `open-create-plan`, `create-template-plan`, `select-plan`, `activate-plan`, `open-edit-plan`, `delete-plan`, `open-add-day`, `open-edit-day`, `delete-day`, `move-day-up`, `move-day-down`, `start-plan-day`, `resume-plan-run`, `minimize-plan-run`, `cancel-plan-run`, `skip-run-machine`, `unskip-run-machine`, `open-add-extra-machine`, `pick-extra-machine`, `finish-plan-run`, `toggle-plan-run-detail`.
- **Gamification & Streak:** `jump-gamification`, `finish-gym-visit`, `set-weekly-goal`.

---

## 7. Vollständige Datei-Änderungsliste & Autonomer Umsetzungsplan

### Neue Dateien (4)
1. `src/plans.js` – Plan-/Tag-/Run-Fabriken, Rotation (`getNextSuggestedDay`), 3 Starter-Vorlagen + Auto-Mapping, Checklisten-Status-Helfer, `PlanRun`-Aggregation.
2. `src/gamification.js` – Multiplikator-Tiers, XP- & Leistungs-Engine (PR/Steigerung/Plan-Bonus), Level & 9 Ränge, Wochen-Streak + Schutz-Joker, 16 Trophäen, Delta-Auswertung für Abschluss-Modal.
3. `src/views/plans.js` – Tab `Pläne`, Plan-/Tag-Editor-Modals, Checklisten-Fokusansicht `Aktiver Trainingstag`, Extra-Geräte-Picker.
4. `src/views/gamification.js` – Hero-XP/Streak-Leiste, Live-Besuchs-Karte für freies Training, Workout-XP-Leiste, gemeinsames Sieges-/Abschluss-Modal, Rang-/Streak-/16-Trophäen-Sektion für `Fortschritt`.

### Zu aktualisierende Dateien (14)
1. `src/models.js` – Optionale Felder `startedAt`, `visitId`, `planRunId`, `planId`, `planDayId`, `planDayName` in `createWorkoutSession` & `prepareSessionForMachine`.
2. `src/store.js` – State (`plans`, `activePlanId`, `activePlanRun`, `planRuns`, `activeFreeVisit`, `settings.weeklyGoal`), alle CRUD-/Lifecycle-/Reconcile-/Konsistenzmethoden, Snapshot `version: 3`, `restoreBackup`-Erweiterung.
3. `src/csv.js` – `version: 3` in `createFullBackupPayload`, optionales Parsen von `plans`, `activePlanId`, `planRuns` in `parseBackupJSON`.
4. `src/audio.js` – `playSetCompleteTick`, `playWorkoutVictoryFanfare`.
5. `src/icons.js` – Neue Icons (`calendar`/`plans`, `medal`, `crown`, `sparkles`, `flag`, `award`, `lock`, `layers`).
6. `src/views/dashboard.js` – Kompakte Level/Streak-Leiste, 3 Ringe (`Heute XP`, `Volumen`, `Sätze`), genau 1 Primärkarte *above the fold* (`ActivePlanRun` / `ActiveFreeVisit` / `Heute dran` / Plan-CTA).
7. `src/views/workout.js` – Live-XP-Leiste + `+XP`-Pop-Layer; `renderActiveWorkoutMiniBar` um `ActivePlanRun` & `activeFreeVisit` erweitert.
8. `src/views/history.js` – Rang-/Streak-/Trophäen-Sektion + gruppierte `PlanRun`-Karten im Verlauf neben freien Einzel-Sessions.
9. `src/views/settings.js` – `Wochenziel (1–7)`-Picker in `TRAINING`.
10. `src/app.js` – 5-Tab-Navigation, neue `data-action`-Handler, Live-Timer (`[data-visit-elapsed]`), `+XP`-Pop-Timing nach `renderAll`, Count-up-/Balken-Animationen im Abschluss-Modal, `popstate`-Reihenfolge.
11. `styles/components.css` – `repeat(5, 1fr)` Bottom-Tab-Bar, Styles für Pläne, Checkliste, Gamification-Karten, XP-Pop, Abschluss-Modal + `prefers-reduced-motion`-Schutz.
12. `sw.js` – `CACHE_NAME = 'gymlog-pwa-v4'`, `./src/plans.js`, `./src/gamification.js`, `./src/views/plans.js`, `./src/views/gamification.js` in `PRECACHE_ASSETS`.
13. `tests/server-e2e.test.mjs` – Neue Dateien in `jsFiles` und `templateFiles` ergänzen.
14. `tests/core.test.mjs` – Umfassende Unit- & Integrations-Tests für beide Features.

### Autonome Umsetzungsphasen
- **Phase 1 (Domain-Logik, DOM-frei):** `src/models.js`, `src/plans.js`, `src/gamification.js`.
- **Phase 2 (Store & Persistenz `v3`):** `src/store.js`, `src/csv.js`.
- **Phase 3 (Audio, Icons & Views):** `src/audio.js`, `src/icons.js`, `src/views/plans.js`, `src/views/gamification.js`, `src/views/dashboard.js`, `src/views/workout.js`, `src/views/history.js`, `src/views/settings.js`.
- **Phase 4 (Orchestrierung & Styles):** `src/app.js`, `styles/components.css`.
- **Phase 5 (PWA, Tests & Visuelle Verifikation):** `sw.js`, `tests/server-e2e.test.mjs`, `tests/core.test.mjs` → `npm test` ausführen → per Browser auf `390×844` iPhone-Viewport prüfen (5 Tabs ohne Umbruch, Home *above the fold*, Plan-Vorlage starten & abschließen, freies Training mit `+XP`-Pop & Multiplikator, gemeinsames Abschluss-Modal, `Fortschritt` Rang/Streak/16 Trophäen, `Einstellungen` Wochenziel).

### Pflicht-Testfälle in `tests/core.test.mjs`
1. **Trainingspläne:** Rotations-Algorithmus inkl. manuellem Override; 3 Vorlagen-Mappings gegen die 18 Standard-Geräte; `ActivePlanRun`-Start, freie Reihenfolge, Überspringen/Rückgängig, Extra-Gerät (sowohl explizit als auch über Direktstart), automatische `sessionIds`-Zuordnung, `finishActivePlanRun`, `cancelActivePlanRun` (Rotation unverändert); `deleteMachine` bereinigt Plan-Tage.
2. **Gamification-Formel:** Umfangs-Multiplikator-Grenzen (`3&7→1,2`, `5&12→1,4`, `7&18→1,7`, `9&24→2,0`, sowie z. B. `10 Geräte & 6 Sätze → 1,0` und `2 Geräte & 20 Sätze → 1,0`); **Beweis, dass längere Uhrzeit/Pausen 0 XP-Unterschied machen**; chronologische PR (`+40`) & Steigerung (`+25`); fairer Plan-Bonus (`+50` auch mit Überspringen + Ersatz-Gerät); keine Doppelzählung.
3. **Streaks, Level & Trophäen:** Wochen-Streak (Mo–So lokal), Verdienen von 1 Schutz-Joker alle 4 geschafften Wochen (Cap bei 2), Joker-Rettung bei verpasster Woche vs. Reset auf 0; Level-Kurve & Ränge; alle 16 Trophäen & Fortschrittszähler; rückwirkende Berechnung inkl. Edits/Löschungen an Sessions.
4. **Integration & Resilienz:** `activeFreeVisit`-Auto-Start, Geister-Besuch-Bereinigung bei Abbruch, 3h-Inaktivitäts-Timeout ohne Datenverlust, Übergang `activeFreeVisit → ActivePlanRun`, `computeCompletionSummary` Delta-Check (Level-Up + neue Trophäen), `v2 → v3` Hydration & Backup-Roundtrip, XSS-Escaping aller neuen Views.
