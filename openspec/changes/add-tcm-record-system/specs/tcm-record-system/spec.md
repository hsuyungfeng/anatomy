# TCM Structured Medical Record System Specification

## ADDED Requirements

### Requirement: TCM System Navigation & Sub-Tab Switching
The system SHALL provide a fifth primary clinical tab labeled "中醫系統" (`data-system="tcm"`) with five sub-tabs: `tongue`, `pulse`, `inquiry`, `constitution`, and `blueprint`.

#### Scenario: Switching to TCM system reveals TCM sub-tabs
- **WHEN** the user clicks `.system-tab[data-system="tcm"]` via real mouse click
- **THEN** `#tcm-sub-tabs` SHALL become visible, other system sub-tabs (`#teeth-sub-tabs`, `#face-sub-tabs`) SHALL be hidden, and the default active sub-tab SHALL be `tongue`.

#### Scenario: Switching between TCM sub-tabs preserves state
- **WHEN** the user clicks each sub-tab button inside `#tcm-sub-tabs` via real mouse click
- **THEN** the corresponding TCM workspace panel SHALL render, `window.app.currentTcmSubTab` SHALL update to that sub-tab ID, and previously saved TCM records SHALL remain intact in `RecordManager`.

---

### Requirement: Interactive Tongue Map, Medical Image PHI Hygiene & Multi-Visit Photo Comparison
The system SHALL provide an interactive SVG tongue map divided into five clinical zones (舌尖心肺、舌中脾胃、舌邊肝膽、舌根腎、舌下絡脈), standardized ISO 23961-1 feature selection, and an IndexedDB-backed multi-visit photo comparison slider using anonymous `caseGroupId` linkage.

#### Scenario: Clicking a tongue zone opens structured annotation and saves to RecordManager
- **WHEN** the user clicks a tongue zone (e.g., `tongue-center`) via real mouse click, selects ISO 23961-1 features (body color, shape, coating color/texture), and clicks save
- **THEN** `RecordManager` SHALL persist a record with `system: "tcm"`, `tcmDomain: "tongue"`, and `tongueZoneId: "tongue-center"`, and the SVG zone SHALL display an active indicator.

#### Scenario: Uploading tongue photos strips EXIF metadata, avoids original filenames, and enables cross-visit slider comparison
- **WHEN** the user uploads or captures tongue photos for an initial visit and a follow-up visit linked under the same anonymous `caseGroupId`
- **THEN** `TcmMediaStore` SHALL re-encode the image via offscreen Canvas (stripping EXIF/GPS metadata), discard the original filename, store the binary blob only in IndexedDB (`anatomy-tcm-media`), store only `mediaRef.mediaId` in `localStorage['medicalRecords']` (zero raw Base64 in `localStorage`), and allow dragging a before/after comparison slider.

#### Scenario: Fail-closed cascade deletion and orphan GC prevent medical image PHI residue
- **WHEN** the user deletes a tongue record referencing a `mediaId` (with no other referencing records) OR invokes `RecordManager.clearAll()`
- **THEN** `TcmMediaStore` SHALL remove the corresponding photo blob (or clear all blobs on `clearAll()`), `gcOrphans()` SHALL remove any unreferenced blobs, and if `TcmMediaStore` is unavailable or fails while TCM media records exist, `clearAll()` SHALL fail-closed (return `{ ok: false, mediaCleared: false }` and surface an explicit user warning rather than silently leaving orphaned medical image PHI).

#### Scenario: Untrusted or malformed caseGroupId from ANATOMY_INIT is rejected
- **WHEN** `ClinicalBridge` receives an `ANATOMY_INIT` message from a disallowed origin OR with a `caseGroupId` failing `/^[A-Za-z0-9_-]{1,64}$/` (such as containing HTML tags or exceeding 64 characters)
- **THEN** the system SHALL reject the message/value, SHALL NOT store the malformed `caseGroupId`, and SHALL fall back to the safe anonymous `encounterId`.

#### Scenario: Graceful degradation when IndexedDB is unavailable
- **WHEN** IndexedDB is unavailable or throws an access error
- **THEN** the system SHALL fall back to in-memory `ObjectURL` preview for the current session, display a clear user-facing notice that photos will not persist across reload, and SHALL NOT write dangling `mediaId` references into `localStorage['medicalRecords']`.

---

### Requirement: Two-Tier Pulse Matrix (Cun-Guan-Chi) & Energy Visualization
The system SHALL provide a two-tier pulse diagnosis interface: a default 30-second quick matrix for left/right Cun-Guan-Chi (depth, 1–5 energy bars, common pulse tags) and an expandable advanced panel for ISO 23961-2 eight elements and ISO 22894 JSON import.

#### Scenario: Adjusting Cun-Guan-Chi energy updates live bar chart and patient metaphor
- **WHEN** the user clicks/adjusts Left Guan (`left_guan`) to energy `5` with quality `wiry (弦)` and Right Chi (`right_chi`) to energy `1` with depth `deep (沉)` and clicks save
- **THEN** the 6-position energy bar chart SHALL reflect the updated values, `RecordManager` SHALL save a `tcmDomain: "pulse"` record, and the translation preview SHALL generate modern metaphors.

#### Scenario: Expanding advanced ISO panel allows eight-element entry and JSON import
- **WHEN** the user clicks to expand the advanced ISO pulse section and inputs valid ISO 22894 summary JSON
- **THEN** the system SHALL parse and attach the structured pulse parameters to the saved `tcmDomain: "pulse"` record without throwing errors.

---

### Requirement: Inquiry & Cross-System Symptom Chain Detection
The system SHALL provide structured Ten-Inquiry (十問) and Auscultation (聞診) symptom cards and automatically detect cross-system symptom chains.

#### Scenario: Selecting linked symptoms triggers cross-system chain suggestion
- **WHEN** the user clicks afternoon fatigue, difficulty falling asleep, and frequent sighing via real mouse clicks
- **THEN** the system SHALL highlight the detected cross-system chain ("氣機鬱滯連鎖反應") and allow one-click insertion into both the clinical assessment and patient-friendly explanation.

---

### Requirement: Dual-Track Constitution Radar (CCMQ-9 + Taiwan BCQ-3), Yin-Yang & Five Elements
The system SHALL visualize Wang Qi's 9 constitutions (CCMQ 0–100 conversion scores, ZYYXH/T157-2009) as a native SVG radar chart alongside Taiwan BCQ 3-axis indicators (陽虛／陰虛／痰瘀), a Yin-Yang energy/recovery gauge, and an interactive Five Elements interaction graph.

#### Scenario: Dual-track scoring via sliders or questionnaire modal
- **WHEN** the user either adjusts constitution sliders directly OR clicks to open and complete the built-in CCMQ-30 / BCQ questionnaire modal via real mouse clicks
- **THEN** the SVG radar chart and BCQ 3-axis bars SHALL update immediately, compute conversion scores accurately, display the clinical-reference disclaimer, and persist a `tcmDomain: "constitution"` record.

#### Scenario: Marking Five Elements interaction updates systemic explanation
- **WHEN** the user clicks Wood (肝膽) and Earth (脾胃) to mark an overacting (相剋) relationship
- **THEN** the SVG Five Elements diagram SHALL render a highlighted directional arrow and populate the modern department-collaboration explanation.

---

### Requirement: Compliant Translation Engine, Three-Page Executive Blueprint Report & Security
The system SHALL translate structured TCM findings into a calm, modern, non-promotional patient-facing health blueprint across four clinical focus presets (全方位健管與抗衰調理、睡眠與自律神經調理、體重與代謝管理、備孕與婦科調理), supporting A4 three-page print/PDF layout, single-page Zero-PHI PNG summary card, clinic/physician branding, toggleable subtle TCM tags, XSS escaping, and FHIR TWCM IG Bundle JSON export.

#### Scenario: Generating, customizing, and exporting the three-page blueprint report
- **WHEN** the user clicks the `blueprint` sub-tab, toggles the subtle TCM tags option, and clicks export PNG card and export FHIR JSON via real mouse clicks
- **THEN** the system SHALL render a three-section layout (Page 1: Executive Summary with radar & tongue comparison; Page 2: Four-diagnosis & Five-Elements plain-language analysis; Page 3: Action Plan with treatment strategy, Green/Yellow/Red diet traffic light, lifestyle & acupoints, plus clinical-reference disclaimer), export a valid Zero-PHI PNG DataURL summary card, and generate a valid FHIR R4 Bundle (`resourceType: "Bundle"`, `type: "collection"`, `Observation` with TWCM profile & ISO coding, `Condition` with ICD-11 TM1 URI).

#### Scenario: Stored XSS payloads in TCM text fields are safely escaped
- **WHEN** a user saves a TCM record or blueprint branding field containing `<img src=x onerror="window.__xss=1">`
- **THEN** all rendered DOM views (record list, blueprint preview, SOAP summary) SHALL escape the string via `escapeHtml()` and `window.__xss` SHALL remain undefined.

#### Scenario: Zero-regression integration with RecordManager and ClinicalBridge
- **WHEN** the user exports SOAP/HIS summary or triggers `ANATOMY_SAVE` via `ClinicalBridge`
- **THEN** the payload SHALL include structured TCM SOAP sections while all existing `teeth`, `eye`, `body`, and `face` records and automated tests remain 100% unaffected.
