# Trainingspläne – Konzept & Architekturentscheidungen

> **Status:** Abgestimmte Spezifikation (Ergebnis der Grilling-Session) – noch nicht implementiert.  
> **Zweck dieses Dokuments:** Architektur- und Produktgrundlage für das Feature **Trainingspläne** sowie direkter Abgleichspunkt für die Kompatibilität mit dem Feature **Gamification**.

---

## 1. Überblick & Einordnung in GymLog

### Ziel des Features
GymLog verwaltet bisher einzelne Geräte (`Machine`) und isolierte Geräte-Sessions (`WorkoutSession`), kennt aber noch keine übergeordnete Struktur für **Splits und Trainingstage** (z. B. *Push / Pull / Legs*, *Oberkörper / Unterkörper* oder *Ganzkörper*).  
Mit **Trainingsplänen** erhält GymLog eine Trainingsplanungsschicht:
- Definition mehrerer Trainingspläne mit geordneten Trainingstagen und Geräten,
- automatische Rotation durch den aktiven Plan (*„Was ist heute dran?“*),
- geführter Studio-Workflow über eine interaktive Tages-Checkliste mit voller Flexibilität (Reihenfolge frei wählbar, Überspringen, spontane Extra-Übungen),
- gruppierte Auswertung im Verlauf (`Fortschritt`-Tab) inkl. Abschluss-Zusammenfassung pro Trainingstag.

### Technische Rahmenbedingungen der bestehenden Codebase
- **Architektur:** Vanilla JavaScript ES Modules ohne Build-Step oder Framework; Einstiegspunkt `src/app.js` mit Event-Delegation (`data-action`).
- **State-Management:** Zentraler `GymLogStore` in `src/store.js` mit `subscribe` / `notify(reason)`.
- **Persistenz:** Dreistufige Offline-First-Speicherung über `StorageEngine` (`src/storage.js`):
  1. `localStorage` (`gymlog_webapp_state_v2`) für synchronen 0ms-Boot,
  2. `IndexedDB` (`GymLogWebDB`) als primärer großer Speicher,
  3. optionaler lokaler Sync-Endpunkt `./api/sync` im LAN/localhost.
- **PWA & Offline:** Service Worker (`sw.js`, aktuell `CACHE_NAME = 'gymlog-pwa-v3'`) mit expliziter `PRECACHE_ASSETS`-Liste.
- **Datensicherung:** Vollständiges JSON-Backup und CSV-Export/Import in `src/csv.js` (inkl. Abwärtskompatibilität zu Legacy-iOS-Exports).

---

## 2. Abgestimmte Produkt- & Architekturentscheidungen (Decision Log)

| ID | Thema | Entscheidung | Begründung | Bewusst abgelehnte Alternative |
| :--- | :--- | :--- | :--- | :--- |
| **D1** | **Scheduling & Rotation** | **Automatische Rotation** über die Tage des aktiven Plans (z. B. *Push → Pull → Legs → Push*), basierend auf dem zuletzt abgeschlossenen Tag. Jederzeit manuell übersteuerbar. | Studio-Besuche verschieben sich im Alltag häufig (Krankheit, Arbeit, Pausentag). Eine Rotation verhindert, dass Tage ausfallen oder Wochentage neu geschoben werden müssen. | Feste Wochentage (Mo/Mi/Fr) oder reine lose Vorlagen ohne Vorschlag. |
| **D2** | **Plan-Hierarchie** | **2 Ebenen:** Mehrere `TrainingPlan`-Objekte speicherbar, genau einer ist über `activePlanId` aktiv. Jeder Plan besitzt geordnete `TrainingDay`-Einträge mit geordneten `machineIds`. | Ermöglicht späteres Wechseln zwischen Splits (z. B. *PPL* ↔ *OK/UK* ↔ *Ganzkörper*), ohne bestehende Pläne zu löschen. | Flache Liste einzelner Trainingstage ohne übergeordneten Plan. |
| **D3** | **Navigation & Dashboard** | Eigener Tab **„Pläne“** in der unteren Navigationsleiste (**5 Tabs insgesamt:** *Home, Pläne, Geräte, Fortschritt, Einstellungen/Setup*) + prominente **„Heute dran“-Karte** auf `Home`. | Trainingspläne sind ein zentraler Einstiegspunkt neben den Geräten; auf `Home` genügt ein Tap zum Start des heutigen Tags. | Alles in `Geräte` verstecken oder reines Modal ab `Home`. |
| **D4** | **Studio-Workflow** | **Aktiver Trainingstag als interaktive Checkliste mit freier Reihenfolge.** Antippen eines Geräts öffnet das gewohnte `workout-fullscreen-sheet`. Nach *„Übung abschließen & speichern“* kehrt man automatisch in die Tages-Checkliste zurück (nächstes offenes Gerät hervorgehoben). | Im vollen Studio sind Geräte oft belegt. Man muss sofort ein anderes Gerät des Tages antippen können, ohne den Überblick über offene Übungen zu verlieren. | Strikte lineare Zwangsanleitung oder reine passive Dashboard-Anzeige ohne aktiven Tageszustand. |
| **D5** | **Flexibilität & Abschluss-Regel** | Einzelne Geräte für heute **überspringbar**, spontane **Extra-Geräte** für heute ergänzbar (auch Starts über *Geräte* / *Favoriten* zählen automatisch zum laufenden Tag). Bewusster Abschluss per **„Trainingstag abschließen“** (auch bei Teil-Abschluss z. B. 4/5). Erst dann rückt die Rotation weiter. | Verhindert Datenverlust bei Pause/Abbruch, erlaubt Teiltrainings bei Zeitmangel und vermeidet unbewusstes Weiterdrehen der Rotation nach nur einem Gerät. | Automatisches Beenden beim letzten geplanten Gerät oder starre Bindung ohne Extra-Übungen. |
| **D6** | **Zielwerte (Single Source of Truth)** | `targetWeight`, `targetSets`, `targetReps`, `weightIncrement` und Ergonomie (`seatHeight`, `pinPosition`, etc.) sowie Progressive Overload (`src/overload.js`) bleiben **zentral am Gerät** (`src/models.js`). | Vermeidet doppelte Pflege und Inkonsistenzen zwischen Plan-Konfiguration, Geräte-Detailansicht und Overload-Empfehlungen. | Plan-spezifische Überschreibungen pro Übung. |
| **D7** | **Starter-Vorlagen & Erstellung** | **Optionale 1-Klick-Vorlagen** (*Push/Pull/Legs*, *Oberkörper/Unterkörper*, *Ganzkörper*) mit automatischem Mapping auf vorhandene Geräte + komplett freie manuelle Erstellung/Bearbeitung. | Schneller Einstieg direkt auf Basis der 18 Standard-Geräte aus `getDefaultMachines()`, ohne neuen oder bestehenden Nutzern einen ungewollten Plan aufzuzwingen. | Zwangsbefüllung beim Start oder komplett fehlende Vorlagen. |
| **D8** | **Verlauf (`Fortschritt`-Tab)** | **Gruppierte Trainingstag-Karten** (`PlanRun`) im Tab `Fortschritt` mit den zugehörigen Geräte-Sessions darunter; freie Trainings ohne Plan bleiben Einzelkarten. Alle bestehenden Filter, Charts, PRs, Heatmap und CSV-Exporte bleiben voll funktionsfähig. | Macht komplette Trainingstage im Rückblick sichtbar, ohne das bestehende Geräte-zentrierte Analysemodell (1RM, Charts, Overload) zu brechen. | Flache Einzelliste nur mit Badge oder separater zweiter Verlauf. |
| **D9** | **Abschluss-Erlebnis** | Kompaktes **Abschluss-Modal** nach *„Trainingstag abschließen“* mit Dauer, Gesamtvolumen, Sätzen, erledigten/übersprungenen/Extra-Übungen, PR-/Overload-Hinweisen und optionaler Tagesnotiz. | Belohnt den Abschluss des Trainingstags und bietet später die natürliche UI-Schnittstelle für Gamification-Feedback (XP/Punkte, Boni, Streak). | Nur ein kurzer Toast ohne Zusammenfassung. |

---

## 3. Datenmodell & Persistenz-Architektur

### 3.1 Neue Domain-Objekte

Alle IDs werden wie bisher über `generateId()` (`src/models.js`) erzeugt; Zeitstempel nutzen ISO-8601-Strings (`normalizeDateISO`).

#### `TrainingPlan` & `TrainingDay`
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

#### `ActivePlanRun` (während des laufenden Trainingstags persistiert)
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
  "notes": "Gute Progression bei Brustpresse"
}
```
*Hinweis zu Einheiten:* `totalVolumeKg` (oder normiert auf `preferredUnit` bei Anzeige) wird beim Abschließen berechnet bzw. dynamisch über die verknüpften `sessions` abgeglichen, falls später eine Einzel-Session bearbeitet/gelöscht wird.

#### Rückwärtskompatible Erweiterung an `WorkoutSession` (`src/models.js`)
Bestehende Felder bleiben unverändert; folgende optionalen Referenzfelder werden ergänzt (Standard `null` bei freien Einheiten und Alt-Daten):
```json
{
  "planRunId": "run-uuid",
  "planId": "plan-uuid",
  "planDayId": "day-push",
  "planDayName": "Push Day"
}
```

### 3.2 Erweiterungen in `GymLogStore` (`src/store.js`)
- **Persistierter Domain-State:**
  - `plans: TrainingPlan[]` (Default `[]`)
  - `activePlanId: string | null` (Default `null`)
  - `activePlanRun: ActivePlanRun | null` (Default `null`)
  - `planRuns: PlanRun[]` (Default `[]`, absteigend nach `completedAt` sortiert)
- **Ephemerer UI-State (`store.ui`):**
  - `activeTab`: `'home' | 'plans' | 'machines' | 'history' | 'settings'`
  - `activePlanRunOpen: boolean` (steuert die Vollbild-Checkliste des laufenden Trainingstags analog zu `selectedMachineDetailId`)
  - `selectedPlanId: string | null` (aktuell im Tab `Pläne` betrachteter/bearbeiteter Plan)
  - `editingPlanId: string | null` / `editingDayId: string | null`

### 3.3 Snapshot-Schema, Backup & Abwärtskompatibilität
- **Snapshot-Version:** `toPersistedSnapshot()` (`src/store.js`) und `createFullBackupPayload()` (`src/csv.js`) werden von `version: 2` auf **`version: 3`** angehoben.
- **Hydration (`hydrateFromSnapshot`):**
  - Ältere Snapshots (`version: 1` oder `2`, ohne `plans`/`planRuns`) werden fehlerfrei mit leeren Defaults (`plans: []`, `activePlanId: null`, `activePlanRun: null`, `planRuns: []`) geladen.
- **Backup & Restore (`src/csv.js` & `store.restoreBackup`):**
  - `parseBackupJSON` liest optional `plans`, `activePlanId`, `planRuns` mit (Legacy-iOS-JSON-Arrays werden weiterhin unterstützt).
  - `restoreBackup(..., 'merge' | 'replace')` übernimmt Pläne und `planRuns` dedupliziert anhand der ID und behält beim Remapping umbenannter/gematchter Geräte die `machineIds` konsistent bei.
- **CSV-Export/Import:** Bestehende CSV-Exporte (`exportMachinesToCSV`, `exportWorkoutsToCSV`) behalten ihr Spaltenformat bei (ggf. optionale Plan-Spalten am Ende nur bei Bedarf), sodass keine bestehenden Importe brechen.

---

## 4. Ablauflogik, Zustandsübergänge & Edge Cases

### 4.1 Rotations-Algorithmus
Für den aktiven Plan `plan` (`days.length > 0`):
1. Wenn `plan.lastCompletedDayId` leer ist oder dieser Tag im Plan nicht mehr existiert → schlage `plan.days[0]` vor.
2. Sonst sei `idx = plan.days.findIndex(d => d.id === plan.lastCompletedDayId)`:
   - Vorgeschlagener nächster Tag = `plan.days[(idx + 1) % plan.days.length]`.
3. **Manuelle Abweichung:** Startet und beendet der Nutzer statt des Vorschlags bewusst einen anderen Tag (z. B. *Leg Day* statt *Pull Day*), wird `plan.lastCompletedDayId = 'day-legs'` gesetzt – die nächste Empfehlung setzt sauber danach fort (*Push Day*).

### 4.2 View- & Overlay-Architektur (keine verschachtelten Modals)
Die App arbeitet mobil auf dem iPhone mit genau einer primären Ebene (`mainEl`), einem Geräte-Workout-Sheet (`workoutOverlaySlot`), einer `mini-workout-bar` und einem `<dialog>` (`modalDialog`). Daraus ergibt sich folgender sauberer Ablauf:

1. **Tages-Checkliste als Fokus-View in `mainEl`:**
   - Ist `store.activePlanRun` vorhanden und `store.ui.activePlanRunOpen === true`, rendert `renderMainContent()` die **Aktive-Tag-Checkliste** (analog zu `renderMachineDetailView` – mit Top-Bar *„Zurück / Minimieren“*, Fortschritts-Ring/-Balken, Checkliste der geplanten & Extra-Geräte, Button *„+ Übung für heute“* und *„Trainingstag abschließen“*).
2. **Geräte-Workout liegt sauber darüber:**
   - Tippt man auf ein Gerät in der Checkliste, ruft `store` `startWorkout(machineId)` auf und öffnet `workout-fullscreen-sheet` in `workoutOverlaySlot`.
   - Nach *„Übung abschließen & speichern“* (`finishActiveWorkout`) wird die Session gespeichert, ihre ID an `activePlanRun.sessionIds` angehängt und das Overlay geschlossen – der Nutzer landet **sofort wieder in der Checkliste** (`activePlanRunOpen === true`), in der das Gerät nun als erledigt markiert ist und das nächste offene Gerät hervorgehoben wird.
3. **Minimieren & Floating Mini-Bar (`src/views/workout.js`):**
   - Läuft eine Geräte-Session (`activeSession` offen & minimiert): `mini-workout-bar` zeigt wie gewohnt das aktive Gerät + Rest-Timer.
   - Läuft keine Geräte-Session, aber ein Trainingstag (`activePlanRun` aktiv & Checkliste minimiert): `mini-workout-bar` zeigt den aktiven Trainingstag (z. B. *„Push Day • 2/5 erledigt • Öffnen“*).
4. **iPhone Swipe-Back (`popstate` in `src/app.js`):**
   - Reihenfolge beim Zurück-Wischen: zuerst offenes Geräte-Workout minimieren (`isWorkoutOpen`), danach ggf. Checklisten-Fokusansicht minimieren (`activePlanRunOpen`), danach Maschinendetail schließen (`selectedMachineDetailId`).

### 4.3 Definierte Edge Cases

| Szenario | Verhalten |
| :--- | :--- |
| **Gerät im Studio belegt** | Beliebiges anderes Gerät aus der Checkliste zuerst antippen, oder per *„Überspringen“* ans Ende/als übersprungen markieren (jederzeit rückgängig machbar). |
| **Spontane Extra-Übung** | Über *„+ Übung für heute“* in der Checkliste (oder beim direkten Start eines Geräts über *Geräte*/*Favoriten* während `activePlanRun` läuft) wird das Gerät temporär in `activePlanRun.extraMachineIds` aufgenommen, **ohne** die dauerhafte Plan-Vorlage zu verändern. |
| **Gerät wird gelöscht (`deleteMachine`)** | `machineId` wird aus allen `TrainingDay.machineIds` bereinigt (oder in UI sauber ausgefiltert); historische `PlanRun`- und `WorkoutSession`-Einträge behalten Namen/Daten aus der Vergangenheit. |
| **Ein Gerät in mehreren Tagen** | Erlaubt (z. B. Bauch/Waden in mehreren Tagen). Der Erledigt-Status innerhalb eines `ActivePlanRun` wird über die im aktuellen `ActivePlanRun` geloggten `sessionIds` geprüft, nicht global über die Geräte-Historie. |
| **Offener Tag vom Vortag** | Ein gestarteter `ActivePlanRun` verfällt niemals stillschweigend. Auf `Home` und in der Mini-Bar bleibt er sichtbar mit Hinweis auf das Startdatum und der Wahl: *Fortsetzen*, *Abschließen* oder *Verwerfen*. |
| **Abschluss mit 0 erledigten Übungen** | *„Trainingstag abschließen“* verlangt mindestens 1 abgeschlossene Übung (Session in `sessionIds`); bei 0 Übungen gibt es stattdessen *„Trainingstag abbrechen / verwerfen“* (mit Bestätigungsdialog), wobei die Rotation **nicht** weiterrückt. |
| **Aktiver Plan wird bearbeitet** | Änderungen an `TrainingDay.machineIds` betreffen zukünftige Starts; ein bereits laufender `ActivePlanRun` arbeitet mit seiner beim Start kopierten `plannedMachineIds`-Liste stabil weiter (oder bietet optional Synchronisation). |
| **Training ohne Plan (Freies Training)** | Jederzeit möglich: Geräte über *Favoriten* oder *Geräte* starten, wenn kein `ActivePlanRun` aktiv ist. `planRunId` bleibt `null`; im Verlauf als normale Einzelkarte dargestellt. |

---

## 5. Geplante Modul- & Dateiänderungen

### Neue Dateien
- `src/plans.js` – Reine Domain-Logik ohne DOM-Abhängigkeiten:
  - Fabriken: `createTrainingPlan`, `createTrainingDay`, `createActivePlanRun`, `createPlanRun`
  - Rotationsberechnung (`getNextSuggestedDay`)
  - 1-Klick-Vorlagen & Auto-Mapping auf bestehende Geräte (`PLAN_TEMPLATES`, `instantiatePlanFromTemplate(templateId, machines)`)
  - Status-Helfer für `ActivePlanRun` (erledigt / offen / übersprungen / extra) und Aggregation für `PlanRun`
- `src/views/plans.js` – UI-Komponenten:
  - Tab **„Pläne“**: Aktiver Plan, Tages-Reihenfolge, Vorschlag „Als Nächstes dran“, Übersicht aller Pläne, Vorlagen-Auswahl
  - Plan-/Tag-Editor-Modal (Name, Tage anlegen/sortieren/löschen, Geräte per Multi-Auswahl & Reihenfolge zuordnen)
  - Vollbild-Checkliste **Aktiver Trainingstag**
  - **Abschluss-Modal** (`renderPlanRunSummaryModal`) inkl. vorgesehenem Bereich für Gamification-Zusammenfassung

### Anpassungen an bestehenden Dateien
- `src/models.js`: Optionale Plan-Referenzen in `createWorkoutSession` (`planRunId`, `planId`, `planDayId`, `planDayName`).
- `src/store.js`: `plans`, `activePlanId`, `activePlanRun`, `planRuns`, CRUD für Pläne/Tage, Lifecycle-Methoden (`startPlanDay`, `skipMachineInActiveRun`, `addExtraMachineToActiveRun`, `finishActivePlanRun`, `cancelActivePlanRun`), `version: 3`-Hydration und `restoreBackup`.
- `src/app.js`: 5. Tab in `renderBottomNav()`, Actions für Pläne & aktiven Tag, Kopplung in `finish-workout` (Rückkehr in Checkliste + Verknüpfung an `activePlanRun`), Abschluss-Modal, `popstate`-Handling.
- `src/views/dashboard.js`: Prominente **„Heute dran“-Karte** (zeigt aktiven Plan-Tag oder laufenden `ActivePlanRun` bzw. kompakten CTA-Hinweis, falls noch kein Plan existiert).
- `src/views/workout.js`: `renderActiveWorkoutMiniBar` unterstützt Fallback-Anzeige für minimierten `ActivePlanRun`.
- `src/views/history.js`: Gruppierte `PlanRun`-Karten im Verlauf neben freien Einzel-Sessions; bestehende Filter & Charts bleiben unverändert.
- `src/csv.js`: `version: 3` in `createFullBackupPayload` und `parseBackupJSON`.
- `styles/components.css`: `.bottom-tab-bar` auf `repeat(5, 1fr)` (kompakte Abstände für schmale iPhones), Styling für Plan-Karten, „Heute dran“-Card, Tages-Checkliste und Abschluss-Modal.
- `sw.js`: `./src/plans.js` und `./src/views/plans.js` in `PRECACHE_ASSETS` ergänzen und `CACHE_NAME` auf `gymlog-pwa-v4` hochzählen.
- `tests/core.test.mjs`: Unit-Tests für Rotation, Vorlagen-Mapping, `ActivePlanRun`-Lebenszyklus, `finishActivePlanRun`, Backup-Migration `v2 → v3`.

---

## 6. Schnittstellen & Kompatibilitäts-Checkliste für Gamification

Dieser Abschnitt dient direkt dem Abgleich mit dem **Gamification-Konzept** aus der anderen Konversation.

### 6.1 Store-Events & Domain-Hooks für Gamification
Gamification kann sich sauber auf bestehende und neue `store.notify(...)`-Events bzw. Store-Methoden aufsetzen, ohne UI-Logik mit Trainingsplänen zu vermischen:

| Event / Auslöser | Wann wird es ausgelöst? | Wichtige Daten / Kontext | Mögliche Nutzung für Gamification |
| :--- | :--- | :--- | :--- |
| `'workout-set'` | Ein Satz im Workout wird abgehakt (`toggleSetCompleted`) | `activeSession`, Satzanzahl, Gewicht × Wdh. | Optionales Mikro-Feedback; Vorsicht wegen Doppelzählung beim Ab-/An-Haken |
| `'workout-finished'` | Eine Geräte-Session wird gespeichert (`finishActiveWorkout`) | `finalizedSession`, `machine`, `evaluateOverload`, `getPersonalRecord`, `planRunId` | Basis-XP pro abgeschlossener Übung/Satz, PR-Bonus, Overload-Bonus – **funktioniert sowohl mit als auch ohne Trainingsplan** |
| `'plan-run-finished'` *(NEU)* | Ein Trainingstag wird abgeschlossen (`finishActivePlanRun`) | `PlanRun` mit `isFullyCompleted`, `completionRatio`, `completedMachineIds`, `skippedMachineIds`, `extraMachineIds`, `durationSeconds`, `totalSets`, `totalVolumeKg` | **Trainingstag-/Plan-Abschluss-Bonus** (z. B. extra XP bei `isFullyCompleted === true` oder ab Mindest-`completionRatio`), Streak-Wertung auf Tagesbasis |
| `'history'` (Nachtragen / Edit / Delete) | `manual-session`, `updateSession`, `deleteSession`, `clearAllSessions` | Geänderte/gelöschte Session | Klären, ob Gamification nachträglich neu berechnet (event-sourced aus `sessions` + `planRuns`) oder inkrementell gespeichert wird |

### 6.2 Gemeinsame UI-Flächen & Konfliktpotenzial

1. **Bottom-Tab-Bar (`index.html`, `src/app.js`, `styles/components.css`)**
   - Trainingspläne belegt den 5. Slot in der Bottom-Tab-Bar (`Home`, `Pläne`, `Geräte`, `Fortschritt`, `Einst.`).
   - **Wichtig für Gamification:** Auf iPhone-Breiten (375–390 px) sind **5 Tabs das Maximum**. Ein 6. Tab für Gamification ist nicht sinnvoll.
   - **Empfehlung:** Gamification ohne eigenen Tab über eine kompakte Leiste/Badge auf `Home` + einen Bereich im Tab `Fortschritt` (z. B. Rang/Level/Badges über oder unter den Lifetime-Stats) oder ein Profil-/Gamification-Sheet abbilden.

2. **Dashboard / `Home` (`src/views/dashboard.js`)**
   - Aktuelle Reihenfolge auf `Home`:
     1. Hero-Card mit Begrüßung + 3 Ringen (*Zeit, Volumen, Sätze heute*)
     2. *(Falls aktiv)* `active-workout-hero` (laufendes Gerät bzw. laufender Trainingstag)
     3. **„Heute dran“-Karte** *(NEU durch Trainingspläne)*
     4. Overload-Karussell (*„Erhöhung bereit“*)
     5. Favoriten
     6. Zuletzt trainiert
     7. Muskel-Heatmap
   - **Abgleichpunkt:** Wenn Gamification auf `Home` erscheint (z. B. Streak-Flamme, Level/XP-Balken oder Tages-Challenge), sollte es **kompakt in die Hero-Card integriert** werden (z. B. als Pill neben dem `KG/LBS`-Toggle oder schmale XP/Streak-Leiste unter den Ringen), damit die **„Heute dran“-Karte** weiter *above the fold* bleibt.

3. **Abschluss-Modal nach dem Trainingstag (`renderPlanRunSummaryModal`)**
   - Das Trainingsplan-Konzept sieht nach *„Trainingstag abschließen“* genau ein Abschluss-Modal vor.
   - **Abgleichpunkt:** Dieses Modal bekommt einen expliziten **Gamification-Slot** (z. B. *„+120 XP verdient • 100%-Plan-Bonus • Streak: 4 Wochen“*), damit nach dem Training nicht zwei getrennte Popups nacheinander aufpoppen.
   - **Sonderfall freies Training:** Wenn jemand ohne Plan trainiert (`planRunId === null`), gibt es kein `PlanRun`-Abschluss-Modal. Gamification sollte dafür Toast/Inline-Feedback nach `finish-workout` liefern (oder ein leichtes Feedback direkt im Workout/Dashboard).

4. **`Fortschritt`-Tab (`src/views/history.js`)**
   - Trainingspläne ergänzt dort gruppierte `PlanRun`-Karten in der Verlaufsliste.
   - Die `bento-lifetime-card` und der Bereich darüber bieten Platz für kompakte Gamification-KPIs (Level, XP, aktuelle Streak, verdiente Badges), ohne die Filter- und Chart-Logik zu stören.

### 6.3 Fachliche & Datenmodell-Fragen zum direkten Vergleich

Bitte prüfe beim Vergleich mit dem Gamification-Konzept insbesondere diese 6 Punkte:

- [ ] **Was zählt als „Trainingstag“ für Streaks / Anwesenheitspunkte?**  
  Reicht *mindestens 1 abgeschlossene `WorkoutSession` an einem Kalendertag* (funktioniert auch für freie Trainings und bestehende Historie), oder zählt nur ein *abgeschlossener `PlanRun`*? *(Empfehlung: Kalendertag mit mindestens 1 `WorkoutSession` zählt für Anwesenheit/Streak; `PlanRun` mit `isFullyCompleted` oder `>= 80%` gibt einen zusätzlichen Plan-Abschluss-Bonus.)*
- [ ] **Wie wird Doppel-Belohnung vermieden?**  
  Wenn Gamification XP pro `WorkoutSession` vergibt **und** beim `PlanRun`-Abschluss einen Bonus vergibt: Sind beide sauber getrennt (z. B. Basis-XP pro Satz/Übung + PR-Bonus in `workout-finished` und *zusätzlicher* Plan-Vollständigkeits-Bonus in `plan-run-finished`)?
- [ ] **Berechnung vs. Persistenz von Punkten/Streaks:**  
  Werden Punkte/XP/Badges rein **deterministisch aus `sessions` + `planRuns` berechnet** oder als eigener State (z. B. `gamification: { xp, unlockedBadges, streakShields }`) im Snapshot gespeichert?  
  *(Falls letzteres: gemeinsame Snapshot-`version: 3` abstimmen und `toPersistedSnapshot` / `restoreBackup` gemeinsam erweitern.)*
- [ ] **Umgang mit bestehenden Altdaten & Nachträgen:**  
  Bestehende `WorkoutSession`-Einträge haben `planRunId: null`. Zählen historische Sessions rückwirkend für Gamification (Level/XP/Badges), und was passiert bei `manual-session` oder dem Löschen einer Session?
- [ ] **Extra-Übungen & übersprungene Übungen im Plan:**  
  Wenn in einem 5-Übungen-Tag 1 Gerät im Studio defekt/besetzt war (`skippedMachineIds: 1`, `extraMachineIds: 1`), gilt der Tag für Gamification als „erfolgreich absolviert“ oder greift der Bonus strikt nur bei `skippedMachineIds.length === 0`?
- [ ] **Navigation & UI-Budget auf dem iPhone:**  
  Passt das Gamification-UI ohne 6. Tab in `Home` (Hero-Card), `Fortschritt` und den vorgesehenen Slot im `PlanRun`-Abschluss-Modal?
