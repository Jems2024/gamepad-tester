/* ============================================================
   GAMEPAD TESTER — app.js (Professional Diagnostic Station)
   - Streamlined Diagnostic UX for High-Volume Controller Testing
   - Pixel-accurate Scalable Interactive Overlay Map (CONTROLLER_PROFILES)
   - Live Multi-State Control Feedback (Inactive, Pressed, Validated Green, Stuck Red)
   - 5-Step Guided Progression Bar + Dynamic Single-Line Instruction Banner
   - Minimal Floating Language Selector with Flag Emojis (ES, EN, IT, FR, DE)
   - Instant Quality Certification Verdict (APTO / REVISIÓN / DEFECTUOSO)
   - Zero-Refresh Robust Gamepad API Lifecycle & Hot-Swapping
   - High-Precision Cartesian Stick Benchmarking (Drift, Jitter, Circularity, Snapback)
   - Analog Trigger Pressure Diagnostics (L2 / R2)
   - Diagnostic History Persistence & Official A4 Printable Quality Report
   ============================================================ */

'use strict';

// ─────────────────────────────────────────────────────────────
// 0. CONFIGURACIÓN DE TOLERANCIA DE DRIFT (MANDOS DE SEGUNDA MANO)
// Ajusta estos valores fácilmente según el criterio comercial:
// ─────────────────────────────────────────────────────────────
const DRIFT_CONFIG = {
  // 1. Stick suelto (reposo): zona de tolerancia radial (0.00 a 1.00)
  PERFECT_DEADZONE:     0.05,  // <= 0.05: "Perfecto" (Verde)
  VALID_DEADZONE:       0.12,  // 0.051 a 0.12: "Válido (drift leve)" (Amarillo, jugable)
                               // > 0.12: "Necesita reparación" (Rojo, el cursor se mueve solo)

  // 2. Estabilidad en reposo (ruido / oscilación sin tocar el stick)
  PERFECT_JITTER_MAX:   0.018, // <= 0.018 RMS: "Perfecto"
  VALID_JITTER_MAX:     0.042, // <= 0.042 RMS: "Válido"
  PERFECT_PEAK_TO_PEAK: 0.045, // < 0.045 amplitud máx en reposo: "Perfecto"
  REPAIR_PEAK_TO_PEAK:  0.110, // >= 0.110 oscilación/deriva sola en reposo: "Necesita reparación"

  // 3. Captura limpia en reposo (evita falsos positivos al soltar el stick)
  REST_SETTLE_DELAY_MS: 220,   // Espera tras soltar el stick antes de muestrear reposo
  REST_MAX_VELOCITY:    0.030, // Velocidad máx por frame para considerar el stick suelto
  MIN_REST_SAMPLES:     25,    // Muestras mínimas para evaluar reposo

  // 4. Al mover el stick: detección de saltos erráticos o ida a extremos sin control
  ERRATIC_JUMP_STEP:    0.50,  // Salto brusco >= 0.50 en < 35ms (movimiento errático)
  EXTREME_SNAP_STEP:    0.62,  // Latigazo súbito >= 0.62 directo al extremo (>= 0.96) sin control
  VALID_MAX_GLITCHES:   2,     // Hasta 2 micro-saltos puntuales -> sigue siendo "Válido"
  REPAIR_MIN_GLITCHES:  3,     // >= 3 saltos erráticos -> "Necesita reparación"
  REPAIR_MIN_DROPOUTS:  2,     // >= 2 caídas bruscas de pista -> "Necesita reparación"
  REPAIR_MIN_EXTREMES:  2      // >= 2 idas bruscas al extremo sin control -> "Necesita reparación"
};

// ─────────────────────────────────────────────────────────────
// 1. MULTILINGUAL DICTIONARY (i18n)
// ─────────────────────────────────────────────────────────────
const TRANSLATIONS = {
  es: {
    appTitle: "Gamepad Tester Pro",
    waitingGamepad: "Esperando mando…",
    emptyStateConnectMsg: "Conecta tu mando y pulsa cualquier botón",
    connectedMsg: "Mando conectado",
    itemCodeLabel: "Nº Art:",
    activeCtrlLabel: "Mando Activo:",
    none: "Ninguno",
    noConnectedGamepads: "Sin mandos conectados",
    modelAuto: "Auto",
    btnSaveDiag: "Guardar",
    btnPrintReport: "Imprimir",
    btnHistory: "Historial",
    btnDetails: "Avanzado",
    btnRumble: "Vibración",
    driftMeasuring: "Analizando centro…",
    driftStable: "Estable",
    driftMild: "Deriva leve",
    driftDetected: "Drift detectado",
    driftUnstable: "Inestable",
    stepButtons: "Botones",
    stepTriggers: "Gatillos",
    stepStickL: "Stick Izq.",
    stepStickR: "Stick Der.",
    stepCert: "Certificación",
    lblOverallVerdict: "CERTIFICACIÓN TÉCNICA:",
    chipConnected: "Conectado",
    stickTestTitle: "Sticks Analógicos",
    btnCalibrateCenter: "Calibrar centro",
    btnZoomCenter: "Zoom 5×",
    btnFullSuite: "Suite",
    btnDriftTest: "Reposo",
    btnClearTrace: "Limpiar",
    stickLeftLabel: "STICK IZQUIERDO",
    stickRightLabel: "STICK DERECHO",
    phaseRest: "Reposo",
    phaseMove: "Movimiento",
    phaseResult: "Resultado",
    metricOffset: "Desvío:",
    metricZones: "8 Zonas:",
    metricCircularity: "Circ:",
    triggersTestTitle: "Gatillos Analógicos (L2 / R2)",
    triggersPending: "Pendiente",
    lblLive: "Actual:",
    lblMax: "Máx:",
    buttonsTestTitle: "Matriz de Botones",
    btnResetValidation: "🔄",
    rawDiagTitle: "Detalles Técnicos (Hardware / Raw)",
    rawAxesTitle: "Ejes Crudos (Axes 0..N):",
    rawButtonsTitle: "Botones Crudos (Buttons 0..N):",
    historyModalTitle: "Historial de Revisiones Guardadas",
    btnExportJson: "💾 Exportar JSON",
    btnClearHistory: "🗑 Vaciar",
    historyFilterPlaceholder: "Filtrar por Nº Artículo o Mando...",
    thCode: "Nº Art.",
    thDate: "Fecha / Hora",
    thDevice: "Mando",
    thStickL: "Stick L",
    thStickR: "Stick R",
    thTriggers: "Gatillos",
    thButtons: "Botones",
    thResult: "Resultado",
    thActions: "Acción",
    verdictPass: "APTO",
    verdictReview: "REVISIÓN",
    verdictFail: "DEFECTUOSO",
    verdictPending: "PENDIENTE",
    verdictTesting: "EN PRUEBA",
    savedSuccess: "✓ Diagnóstico guardado para el artículo:",
    instructionStep1: "Paso 1: Pulsa todos los botones en el mando (3 toques cada uno).",
    instructionStep2: "Paso 2: Presiona a fondo ambos gatillos analógicos (L2 y R2).",
    instructionStep3: "Paso 3: Gira el Stick Izquierdo en círculo (8 direcciones).",
    instructionStep4: "Paso 4: Gira el Stick Derecho en círculo (8 direcciones).",
    instructionStep5: "Paso 5: Revisión completada. Pulsa Guardar o Imprimir informe.",
    promptStickRest: "Monitoreo silencioso en reposo...",
    promptStickMove: "Gira el stick en un círculo completo (8 direcciones)",
    printReportTitle: "INSPECCIÓN TÉCNICA DE CONTROL DE CALIDAD",
    printReportSubtitle: "Gamepad Quality Assurance & Diagnostic Certificate",
    printItemCodeLbl: "Nº de Artículo:",
    printDateLbl: "Fecha y Hora:",
    printStationLbl: "Estación:",
    printStationVal: "Banco Técnico #1",
    printDeviceLbl: "Dispositivo:",
    printProfileLbl: "Perfil:",
    printHwIdLbl: "Identificador Hardware:",
    printSectionSticks: "1. DIAGNÓSTICO DE STICKS ANALÓGICOS (DRIFT Y MOVIMIENTO)",
    printSectionTriggers: "2. VALIDACIÓN DE GATILLOS ANALÓGICOS (L2 / R2)",
    printSectionButtons: "3. MATRIZ DE BOTONES FÍSICOS",
    printThComponent: "Componente",
    printThDrift: "Deriva Reposo (Drift)",
    printThJitter: "Jitter / Ruido",
    printThZones: "Movimiento (8 Zonas)",
    printThTrigger: "Gatillo",
    printThRestVal: "Valor Reposo",
    printThMaxVal: "Recorrido Máximo",
    printThLinearity: "Linealidad de Presión",
    printThVerdict: "Veredicto",
    printTechnicalDetailsLbl: "Detalles Técnicos Stick L:",
    printTechnicalDetailsR: "Stick R:",
    printBtnCountLbl: "Botones Validados:",
    printBtnStuckLbl: "Botones Atascados:",
    printBtnVerdictLbl: "Veredicto Botonera:",
    printVerdictDetails: "El controlador cumple todas las especificaciones comerciales de funcionamiento para resale.",
    printNotesLbl: "Observaciones / Intervención realizada:",
    printSigLbl: "Firma del Técnico Responsable:",
    stickOk: "✓ Correcto",
    stickReview: "⚠ Revisión",
    stickBad: "✕ Defectuoso",
    stickPerfect: "Perfecto",
    stickValid: "Válido (drift leve)",
    stickRepair: "Necesita reparación",
    triggerOk: "✓ Progresivo",
    triggerRestFail: "✕ Fallo Reposo",
    triggerRangeFail: "⚠ Recorrido incompleto",
    noneWord: "Ninguno",
  },
  en: {
    appTitle: "Gamepad Tester Pro",
    waitingGamepad: "Waiting for controller…",
    emptyStateConnectMsg: "Connect your controller and press any button",
    connectedMsg: "Controller connected",
    itemCodeLabel: "Item #:",
    activeCtrlLabel: "Active Controller:",
    none: "None",
    noConnectedGamepads: "No connected controllers",
    modelAuto: "Auto",
    btnSaveDiag: "Save",
    btnPrintReport: "Print",
    btnHistory: "History",
    btnDetails: "Advanced",
    btnRumble: "Rumble",
    driftMeasuring: "Analyzing center…",
    driftStable: "Stable",
    driftMild: "Mild drift",
    driftDetected: "Drift detected",
    driftUnstable: "Unstable",
    stepButtons: "Buttons",
    stepTriggers: "Triggers",
    stepStickL: "Stick L",
    stepStickR: "Stick R",
    stepCert: "Certification",
    lblOverallVerdict: "TECHNICAL CERTIFICATION:",
    chipConnected: "Connected",
    stickTestTitle: "Analog Sticks",
    btnCalibrateCenter: "Calibrate center",
    btnZoomCenter: "5× Zoom",
    btnFullSuite: "Suite",
    btnDriftTest: "Rest",
    btnClearTrace: "Clear",
    stickLeftLabel: "LEFT STICK",
    stickRightLabel: "RIGHT STICK",
    phaseRest: "Rest",
    phaseMove: "Movement",
    phaseResult: "Result",
    metricOffset: "Offset:",
    metricZones: "8 Zones:",
    metricCircularity: "Circ:",
    triggersTestTitle: "Analog Triggers (L2 / R2)",
    triggersPending: "Pending",
    lblLive: "Live:",
    lblMax: "Max:",
    buttonsTestTitle: "Buttons Matrix",
    btnResetValidation: "🔄",
    rawDiagTitle: "Technical Details (Hardware / Raw)",
    rawAxesTitle: "Raw Axes (Axes 0..N):",
    rawButtonsTitle: "Raw Buttons (Buttons 0..N):",
    historyModalTitle: "Saved Diagnostic Records",
    btnExportJson: "💾 Export JSON",
    btnClearHistory: "🗑 Clear All",
    historyFilterPlaceholder: "Filter by Item Code or Controller...",
    thCode: "Item #",
    thDate: "Date / Time",
    thDevice: "Controller",
    thStickL: "Stick L",
    thStickR: "Stick R",
    thTriggers: "Triggers",
    thButtons: "Buttons",
    thResult: "Result",
    thActions: "Action",
    verdictPass: "PASS",
    verdictReview: "REVIEW",
    verdictFail: "DEFECTIVE",
    verdictPending: "PENDING",
    verdictTesting: "TESTING",
    savedSuccess: "✓ Diagnostic record saved for item:",
    instructionStep1: "Step 1: Press all physical buttons (3 presses each).",
    instructionStep2: "Step 2: Fully pull both analog triggers (L2 and R2).",
    instructionStep3: "Step 3: Rotate Left Stick in a full circle (8 directions).",
    instructionStep4: "Step 4: Rotate Right Stick in a full circle (8 directions).",
    instructionStep5: "Step 5: Inspection complete. Click Save or Print report.",
    promptStickRest: "Silent background rest monitoring...",
    promptStickMove: "Rotate the stick in a full circle (8 directions)",
    printReportTitle: "QUALITY CONTROL TECHNICAL INSPECTION",
    printReportSubtitle: "Gamepad Quality Assurance & Diagnostic Certificate",
    printItemCodeLbl: "Item Number:",
    printDateLbl: "Date and Time:",
    printStationLbl: "Station:",
    printStationVal: "Bench #1",
    printDeviceLbl: "Device:",
    printProfileLbl: "Profile:",
    printHwIdLbl: "Hardware Identifier:",
    printSectionSticks: "1. ANALOG STICKS DIAGNOSTIC (DRIFT & MOVEMENT)",
    printSectionTriggers: "2. ANALOG TRIGGERS VALIDATION (L2 / R2)",
    printSectionButtons: "3. PHYSICAL BUTTONS MATRIX",
    printThComponent: "Component",
    printThDrift: "Rest Drift",
    printThJitter: "Jitter / Noise",
    printThZones: "Movement (8 Zones)",
    printThTrigger: "Trigger",
    printThRestVal: "Rest Value",
    printThMaxVal: "Max Travel",
    printThLinearity: "Pressure Linearity",
    printThVerdict: "Verdict",
    printTechnicalDetailsLbl: "Technical Details Stick L:",
    printTechnicalDetailsR: "Stick R:",
    printBtnCountLbl: "Validated Buttons:",
    printBtnStuckLbl: "Stuck Buttons:",
    printBtnVerdictLbl: "Buttons Verdict:",
    printVerdictDetails: "Controller meets all commercial QA specifications for retail resale.",
    printNotesLbl: "Observations / Performed Service:",
    printSigLbl: "Technician Signature:",
    stickOk: "✓ Passed",
    stickReview: "⚠ Review",
    stickBad: "✕ Bad",
    stickPerfect: "Perfect",
    stickValid: "Valid (mild drift)",
    stickRepair: "Needs repair",
    triggerOk: "✓ Progressive",
    triggerRestFail: "✕ Rest Drift",
    triggerRangeFail: "⚠ Incomplete Travel",
    noneWord: "None",
  },
  it: {
    appTitle: "Gamepad Tester Pro",
    waitingGamepad: "In attesa del controller…",
    emptyStateConnectMsg: "Collega il controller e premi qualsiasi tasto",
    connectedMsg: "Controller connesso",
    itemCodeLabel: "Cod. Art:",
    activeCtrlLabel: "Controller Attivo:",
    none: "Nessuno",
    noConnectedGamepads: "Nessun controller connesso",
    modelAuto: "Auto",
    btnSaveDiag: "Salva",
    btnPrintReport: "Stampa",
    btnHistory: "Cronologia",
    btnDetails: "Avanzate",
    btnRumble: "Vibrazione",
    driftMeasuring: "Analisi centro…",
    driftStable: "Stabile",
    driftMild: "Deriva lieve",
    driftDetected: "Drift rilevato",
    driftUnstable: "Instabile",
    stepButtons: "Pulsanti",
    stepTriggers: "Grilletti",
    stepStickL: "Stick Sin.",
    stepStickR: "Stick Des.",
    stepCert: "Certificazione",
    lblOverallVerdict: "CERTIFICAZIONE TECNICA:",
    chipConnected: "Collegato",
    stickTestTitle: "Stick Analogici",
    btnCalibrateCenter: "Calibra centro",
    btnZoomCenter: "Zoom 5×",
    btnFullSuite: "Suite",
    btnDriftTest: "Riposo",
    btnClearTrace: "Pulisci",
    stickLeftLabel: "STICK SINISTRO",
    stickRightLabel: "STICK DESTRO",
    phaseRest: "Riposo",
    phaseMove: "Movimento",
    phaseResult: "Risultato",
    metricOffset: "Deriva:",
    metricZones: "8 Zone:",
    metricCircularity: "Circ:",
    triggersTestTitle: "Grilletti Analogici (L2 / R2)",
    triggersPending: "In sospeso",
    lblLive: "Attuale:",
    lblMax: "Max:",
    buttonsTestTitle: "Matrice di Pulsanti",
    btnResetValidation: "🔄",
    rawDiagTitle: "Dettagli Tecnici (Hardware / Raw)",
    rawAxesTitle: "Assi Grezzi (Axes 0..N):",
    rawButtonsTitle: "Pulsanti Grezzi (Buttons 0..N):",
    historyModalTitle: "Cronologia Revisioni Salvate",
    btnExportJson: "💾 Esporta JSON",
    btnClearHistory: "🗑 Svuota",
    historyFilterPlaceholder: "Filtra per Codice Articolo o Controller...",
    thCode: "Cod. Art.",
    thDate: "Data / Ora",
    thDevice: "Controller",
    thStickL: "Stick L",
    thStickR: "Stick R",
    thTriggers: "Grilletti",
    thButtons: "Pulsanti",
    thResult: "Risultato",
    thActions: "Azione",
    verdictPass: "CONFORME",
    verdictReview: "REVISIONE",
    verdictFail: "DIFETTOSO",
    verdictPending: "IN SOSPESO",
    verdictTesting: "IN PROVA",
    savedSuccess: "✓ Diagnostica salvata per l'articolo:",
    instructionStep1: "Passo 1: Premi tutti i pulsanti (3 volte ciascuno).",
    instructionStep2: "Passo 2: Premi a fondo entrambi i grilletti (L2 e R2).",
    instructionStep3: "Passo 3: Ruota lo Stick Sinistro in cerchio (8 direzioni).",
    instructionStep4: "Passo 4: Ruota lo Stick Destro in cerchio (8 direzioni).",
    instructionStep5: "Passo 5: Revisione completata. Clicca Salva o Stampa rapporto.",
    promptStickRest: "Monitoraggio silenzioso a riposo...",
    promptStickMove: "Ruota lo stick in cerchio completo (8 direzioni)",
    printReportTitle: "ISPEZIONE TECNICA DI CONTROLLO QUALITÀ",
    printReportSubtitle: "Gamepad Quality Assurance & Diagnostic Certificate",
    printItemCodeLbl: "Codice Articolo:",
    printDateLbl: "Data e Ora:",
    printStationLbl: "Postazione:",
    printStationVal: "Banco Tecnico #1",
    printDeviceLbl: "Dispositivo:",
    printProfileLbl: "Profilo:",
    printHwIdLbl: "Identificatore Hardware:",
    printSectionSticks: "1. DIAGNOSTICA STICK ANALOGICI (DRIFT E MOVIMENTO)",
    printSectionTriggers: "2. VALIDAZIONE GRILLETTI ANALOGICI (L2 / R2)",
    printSectionButtons: "3. MATRICE PULSANTI FISICI",
    printThComponent: "Componente",
    printThDrift: "Deriva Riposo (Drift)",
    printThJitter: "Jitter / Rumore",
    printThZones: "Movimento (8 Zone)",
    printThTrigger: "Grilletto",
    printThRestVal: "Valore Riposo",
    printThMaxVal: "Corsa Massima",
    printThLinearity: "Linearità Pressione",
    printThVerdict: "Verdetto",
    printTechnicalDetailsLbl: "Dettagli Tecnici Stick L:",
    printTechnicalDetailsR: "Stick R:",
    printBtnCountLbl: "Pulsanti Convalidati:",
    printBtnStuckLbl: "Pulsanti Bloccati:",
    printBtnVerdictLbl: "Verdetto Pulsanti:",
    printVerdictDetails: "Il controller soddisfa tutte le specifiche commerciali per la rivendita.",
    printNotesLbl: "Osservazioni / Intervento effettuato:",
    printSigLbl: "Firma del Tecnico:",
    stickOk: "✓ Corretto",
    stickReview: "⚠ Revisione",
    stickBad: "✕ Difettoso",
    stickPerfect: "Perfetto",
    stickValid: "Valido (lieve drift)",
    stickRepair: "Da riparare",
    triggerOk: "✓ Progressivo",
    triggerRestFail: "✕ Errore Riposo",
    triggerRangeFail: "⚠ Corsa Incompleta",
    noneWord: "Nessuno",
  },
  fr: {
    appTitle: "Gamepad Tester Pro",
    waitingGamepad: "En attente de la manette…",
    emptyStateConnectMsg: "Connectez votre manette et appuyez sur un bouton",
    connectedMsg: "Manette connectée",
    itemCodeLabel: "Code Art:",
    activeCtrlLabel: "Manette Active:",
    none: "Aucun",
    noConnectedGamepads: "Aucune manette connectée",
    modelAuto: "Auto",
    btnSaveDiag: "Sauvegarder",
    btnPrintReport: "Imprimer",
    btnHistory: "Historique",
    btnDetails: "Avancé",
    btnRumble: "Vibration",
    driftMeasuring: "Analyse du centre…",
    driftStable: "Stable",
    driftMild: "Dérive légère",
    driftDetected: "Drift détecté",
    driftUnstable: "Instable",
    stepButtons: "Boutons",
    stepTriggers: "Gâchettes",
    stepStickL: "Stick G",
    stepStickR: "Stick D",
    stepCert: "Certification",
    lblOverallVerdict: "CERTIFICATION TECHNIQUE :",
    chipConnected: "Connecté",
    stickTestTitle: "Sticks Analogiques",
    btnCalibrateCenter: "Calibrer centre",
    btnZoomCenter: "Zoom 5×",
    btnFullSuite: "Suite",
    btnDriftTest: "Repos",
    btnClearTrace: "Effacer",
    stickLeftLabel: "STICK GAUCHE",
    stickRightLabel: "STICK DROIT",
    phaseRest: "Repos",
    phaseMove: "Mouvement",
    phaseResult: "Résultat",
    metricOffset: "Déviation:",
    metricZones: "8 Zones:",
    metricCircularity: "Circ:",
    triggersTestTitle: "Gâchettes Analogiques (L2 / R2)",
    triggersPending: "En attente",
    lblLive: "Actuel:",
    lblMax: "Max:",
    buttonsTestTitle: "Matrice des Boutons",
    btnResetValidation: "🔄",
    rawDiagTitle: "Détails Techniques (Hardware / Raw)",
    rawAxesTitle: "Axes Bruts (Axes 0..N):",
    rawButtonsTitle: "Boutons Bruts (Buttons 0..N):",
    historyModalTitle: "Historique des Diagnostics Enregistrés",
    btnExportJson: "💾 Exporter JSON",
    btnClearHistory: "🗑 Vider",
    historyFilterPlaceholder: "Filtrer par Code Article ou Manette...",
    thCode: "Code Art.",
    thDate: "Date / Heure",
    thDevice: "Manette",
    thStickL: "Stick G",
    thStickR: "Stick D",
    thTriggers: "Gâchettes",
    thButtons: "Boutons",
    thResult: "Résultat",
    thActions: "Action",
    verdictPass: "CONFORME",
    verdictReview: "RÉVISION",
    verdictFail: "DÉFECTUEUX",
    verdictPending: "EN ATTENTE",
    verdictTesting: "EN COURS",
    savedSuccess: "✓ Diagnostic enregistré pour l'article:",
    instructionStep1: "Étape 1: Appuyez sur tous les boutons (3 fois chacun).",
    instructionStep2: "Étape 2: Pressez à fond les deux gâchettes (L2 et R2).",
    instructionStep3: "Étape 3: Tournez le Stick Gauche en cercle (8 directions).",
    instructionStep4: "Étape 4: Tournez le Stick Droit en cercle (8 directions).",
    instructionStep5: "Étape 5: Inspection terminée. Cliquez sur Sauvegarder ou Imprimer.",
    promptStickRest: "Surveillance silencieuse au repos...",
    promptStickMove: "Tournez le stick en cercle complet (8 directions)",
    printReportTitle: "INSPECTION TECHNIQUE DE CONTRÔLE QUALITÉ",
    printReportSubtitle: "Gamepad Quality Assurance & Diagnostic Certificate",
    printItemCodeLbl: "Code Article:",
    printDateLbl: "Date et Heure:",
    printStationLbl: "Poste:",
    printStationVal: "Banc Technique #1",
    printDeviceLbl: "Appareil:",
    printProfileLbl: "Profil:",
    printHwIdLbl: "Identifiant Matériel:",
    printSectionSticks: "1. DIAGNOSTIC DES STICKS ANALOGIQUES (DRIFT ET MOUVEMENT)",
    printSectionTriggers: "2. VALIDATION DES GÂCHETTES ANALOGIQUES (L2 / R2)",
    printSectionButtons: "3. MATRICE DES BOUTONS PHYSIQUES",
    printThComponent: "Composant",
    printThDrift: "Dérive Repos (Drift)",
    printThJitter: "Jitter / Bruit",
    printThZones: "Mouvement (8 Zones)",
    printThTrigger: "Gâchette",
    printThRestVal: "Valeur Repos",
    printThMaxVal: "Course Maximale",
    printThLinearity: "Linéarité Pression",
    printThVerdict: "Verdict",
    printTechnicalDetailsLbl: "Détails Techniques Stick G:",
    printTechnicalDetailsR: "Stick D:",
    printBtnCountLbl: "Boutons Validés:",
    printBtnStuckLbl: "Boutons Bloqués:",
    printBtnVerdictLbl: "Verdict Boutons:",
    printVerdictDetails: "La manette répond à toutes les spécifications de revente commerciale.",
    printNotesLbl: "Remarques / Intervention réalisée:",
    printSigLbl: "Signature du Technicien:",
    stickOk: "✓ Conforme",
    stickReview: "⚠ Révision",
    stickBad: "✕ Défectueux",
    stickPerfect: "Parfait",
    stickValid: "Valide (léger drift)",
    stickRepair: "Réparation requise",
    triggerOk: "✓ Progressif",
    triggerRestFail: "✕ Échec Repos",
    triggerRangeFail: "⚠ Course Incomplète",
    noneWord: "Aucun",
  },
  de: {
    appTitle: "Gamepad Tester Pro",
    waitingGamepad: "Warte auf Controller…",
    emptyStateConnectMsg: "Schließe deinen Controller an und drücke eine Taste",
    connectedMsg: "Controller verbunden",
    itemCodeLabel: "Art.-Nr:",
    activeCtrlLabel: "Aktiver Controller:",
    none: "Keiner",
    noConnectedGamepads: "Keine Controller verbunden",
    modelAuto: "Auto",
    btnSaveDiag: "Speichern",
    btnPrintReport: "Drucken",
    btnHistory: "Verlauf",
    btnDetails: "Erweitert",
    btnRumble: "Vibration",
    driftMeasuring: "Zentrum prüfen…",
    driftStable: "Stabil",
    driftMild: "Leichter Drift",
    driftDetected: "Drift erkannt",
    driftUnstable: "Instabil",
    stepButtons: "Tasten",
    stepTriggers: "Trigger",
    stepStickL: "Stick L",
    stepStickR: "Stick R",
    stepCert: "Zertifizierung",
    lblOverallVerdict: "TECHNISCHE ZERTIFIZIERUNG:",
    chipConnected: "Verbunden",
    stickTestTitle: "Analogsticks",
    btnCalibrateCenter: "Zentrum kalibrieren",
    btnZoomCenter: "5× Zoom",
    btnFullSuite: "Suite",
    btnDriftTest: "Ruhe",
    btnClearTrace: "Löschen",
    stickLeftLabel: "LINKER STICK",
    stickRightLabel: "RECHTER STICK",
    phaseRest: "Ruhe",
    phaseMove: "Bewegung",
    phaseResult: "Ergebnis",
    metricOffset: "Abweichung:",
    metricZones: "8 Zonen:",
    metricCircularity: "Rundheit:",
    triggersTestTitle: "Analoge Trigger (L2 / R2)",
    triggersPending: "Ausstehend",
    lblLive: "Aktuell:",
    lblMax: "Max:",
    buttonsTestTitle: "Tastenmatrix",
    btnResetValidation: "🔄",
    rawDiagTitle: "Technische Details (Hardware / Raw)",
    rawAxesTitle: "Rohe Achsen (Axes 0..N):",
    rawButtonsTitle: "Rohe Tasten (Buttons 0..N):",
    historyModalTitle: "Gespeicherter Prüfungsverlauf",
    btnExportJson: "💾 JSON exportieren",
    btnClearHistory: "🗑 Leeren",
    historyFilterPlaceholder: "Nach Artikel-Nr. oder Controller filtern...",
    thCode: "Art.-Nr.",
    thDate: "Datum / Zeit",
    thDevice: "Controller",
    thStickL: "Stick L",
    thStickR: "Stick R",
    thTriggers: "Trigger",
    thButtons: "Tasten",
    thResult: "Ergebnis",
    thActions: "Aktion",
    verdictPass: "BESTANDEN",
    verdictReview: "PRÜFUNG",
    verdictFail: "DEFEKT",
    verdictPending: "AUSSTEHEND",
    verdictTesting: "IN PRÜFUNG",
    savedSuccess: "✓ Prüfbericht gespeichert für Artikel:",
    instructionStep1: "Schritt 1: Alle Tasten drücken (je 3 Mal).",
    instructionStep2: "Schritt 2: Beide analogen Trigger voll durchdrücken (L2 und R2).",
    instructionStep3: "Schritt 3: Linken Stick im Kreis drehen (8 Richtungen).",
    instructionStep4: "Schritt 4: Rechten Stick im Kreis drehen (8 Richtungen).",
    instructionStep5: "Schritt 5: Prüfung abgeschlossen. Prüfbericht speichern oder drucken.",
    promptStickRest: "Automatische Ruhe-Überwachung...",
    promptStickMove: "Bewege den Stick im vollen Kreis (8 Richtungen)",
    printReportTitle: "TECHNISCHE QUALITÄTSPRÜFUNG",
    printReportSubtitle: "Gamepad Quality Assurance & Diagnostic Certificate",
    printItemCodeLbl: "Artikel-Nr.:",
    printDateLbl: "Datum und Uhrzeit:",
    printStationLbl: "Prüfplatz:",
    printStationVal: "Technik-Bank #1",
    printDeviceLbl: "Gerät:",
    printProfileLbl: "Profil:",
    printHwIdLbl: "Hardware-ID:",
    printSectionSticks: "1. ANALOGSTICKS-DIAGNOSE (DRIFT & BEWEGUNG)",
    printSectionTriggers: "2. ANALOG-TRIGGER VALIDIERUNG (L2 / R2)",
    printSectionButtons: "3. PHYSISCHE TASTENMATRIX",
    printThComponent: "Komponente",
    printThDrift: "Ruhe-Drift",
    printThJitter: "Jitter / Rauschen",
    printThZones: "Bewegung (8 Zonen)",
    printThTrigger: "Trigger",
    printThRestVal: "Ruhewert",
    printThMaxVal: "Maximalweg",
    printThLinearity: "Druck-Linearität",
    printThVerdict: "Urteil",
    printTechnicalDetailsLbl: "Technische Details Stick L:",
    printTechnicalDetailsR: "Stick R:",
    printBtnCountLbl: "Validierte Tasten:",
    printBtnStuckLbl: "Klemmende Tasten:",
    printBtnVerdictLbl: "Tasten-Urteil:",
    printVerdictDetails: "Der Controller entspricht allen Prüfvorgaben für den Wiederverkauf.",
    printNotesLbl: "Bemerkungen / Durchgeführte Arbeiten:",
    printSigLbl: "Unterschrift des Technikers:",
    stickOk: "✓ In Ordnung",
    stickReview: "⚠ Prüfung",
    stickBad: "✕ Defekt",
    stickPerfect: "Perfekt",
    stickValid: "Gültig (leichter Drift)",
    stickRepair: "Reparatur nötig",
    triggerOk: "✓ Progressiv",
    triggerRestFail: "✕ Ruhe-Fehler",
    triggerRangeFail: "⚠ Unvollständig",
    noneWord: "Keiner",
  }
};

const LANG_FLAGS = {
  es: 'assets/flags/es.svg',
  en: 'assets/flags/en.svg',
  it: 'assets/flags/it.svg',
  fr: 'assets/flags/fr.svg',
  de: 'assets/flags/de.svg'
};

let currentLang = 'es';

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\//g, '&#x2F;');
}

function t(key) {
  const dict = TRANSLATIONS[currentLang] || TRANSLATIONS['es'];
  return dict[key] || TRANSLATIONS['es'][key] || key;
}

function getStickVerdictLabel(verdict) {
  if (verdict === 'PASS') return t('stickPerfect');
  if (verdict === 'REVIEW') return t('stickValid');
  if (verdict === 'FAIL') return t('stickRepair');
  return t('verdictPending');
}

function setLanguage(lang) {
  if (!TRANSLATIONS[lang]) lang = 'es';
  currentLang = lang;
  try {
    localStorage.setItem('gamepad_tester_lang', lang);
  } catch (e) {}

  // Update floating trigger button to show only the circular flag
  const flagSrc = LANG_FLAGS[lang] || 'assets/flags/es.svg';
  if (dom.langTrigger) {
    dom.langTrigger.innerHTML = `
      <img src="${flagSrc}" alt="${lang.toUpperCase()}" class="flag-icon-img">
    `;
    dom.langTrigger.title = `Idioma / Language (${lang.toUpperCase()})`;
  }

  // Update menu active button state
  document.querySelectorAll('#lang-menu .lang-opt').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });

  // Update DOM elements with data-i18n
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });

  // Update placeholders
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    el.placeholder = t(key);
  });

  if (state.activeGpIndex === null && dom.statusText) {
    dom.statusText.textContent = t('waitingGamepad');
  }

  updateVerdictBadgesUI();
  updateWorkflowProgress();
  updateOverallVerdict();
  if (typeof window !== 'undefined' && window.StickCenterCalibration) {
    window.StickCenterCalibration.renderModalStaticText();
  }
}

function initLanguage() {
  let saved = 'es';
  try {
    saved = localStorage.getItem('gamepad_tester_lang');
  } catch (e) {}
  // Default is always Spanish
  setLanguage(saved || 'es');
}

// ─────────────────────────────────────────────────────────────
// 2. CONFIGURATION & BENCHMARK THRESHOLDS
// ─────────────────────────────────────────────────────────────
const BENCHMARKS = {
  STICK: {
    // USED / SECOND-HAND CONTROLLER TOLERANCES (linked directly to DRIFT_CONFIG)
    // 1. Center / Resting Drift (sustained radial distance when untouched)
    DRIFT_PASS:        DRIFT_CONFIG.PERFECT_DEADZONE,
    DRIFT_REVIEW:      DRIFT_CONFIG.VALID_DEADZONE,
    DRIFT_FAIL:        DRIFT_CONFIG.VALID_DEADZONE,

    // 2. Resting noise / jitter
    JITTER_PASS:       DRIFT_CONFIG.PERFECT_JITTER_MAX,
    
    // 3. Directional Range (8 main compass sectors: GREEN >= 0.72, YELLOW >= 0.50, GRAY < 0.50)
    RANGE_PASS:        0.72,  // Reaching >= 0.72 = Healthy full usable range (GREEN)
    RANGE_REVIEW:      0.50,  // Reaching 0.50–0.71 = Moderate usable range (YELLOW)
    RANGE_FAIL:        0.50,  // Stays below 0.50 = Weak / unreached direction (GRAY / FAIL)
    
    // 4. Return to Center (Telemetry only for details / technical sheet; does NOT affect certification)
    RETURN_PASS:       0.085,
    RETURN_REVIEW:     0.130,
    RETURN_FAIL:       0.130,
  },
  TRIGGER: {
    REST_MAX: 0.04,         // Forgiving for used controller triggers
    MAX_MIN:  0.92,         // Reaches ~92%+ at full press
  },
  ACTIVITY_THRESHOLD_AXIS: 0.25,
  ACTIVITY_THRESHOLD_BTN:  0.35,
  ACTIVITY_DEBOUNCE_MS:    350,
};

const BTN_NAMES = [
  'A / Cross',       // 0
  'B / Circle',      // 1
  'X / Square',      // 2
  'Y / Triangle',    // 3
  'LB / L1',         // 4
  'RB / R1',         // 5
  'LT / L2',         // 6
  'RT / R2',         // 7
  'Select / Share',  // 8
  'Start / Options', // 9
  'L3 (Left Stick)', // 10
  'R3 (Right Stick)',// 11
  'D-Pad Up',        // 12
  'D-Pad Down',      // 13
  'D-Pad Left',      // 14
  'D-Pad Right',     // 15
  'Home / PS / Xbox',// 16
  'Touchpad / Share',// 17
];

function getButtonLabel(model, index) {
  const isXbox = model.startsWith('xbox');
  const isPs   = model.startsWith('ps');

  if (isPs) {
    const psNames = {
      0: 'Cross (✕)',
      1: 'Circle (○)',
      2: 'Square (□)',
      3: 'Triangle (△)',
      4: 'L1',
      5: 'R1',
      6: 'L2',
      7: 'R2',
      8: model === 'ps5' ? 'Create' : model === 'ps4' ? 'Share' : 'Select',
      9: model === 'ps5' || model === 'ps4' ? 'Options' : 'Start',
      10: 'L3 (Stick Izq.)',
      11: 'R3 (Stick Der.)',
      12: 'D-Pad Arriba',
      13: 'D-Pad Abajo',
      14: 'D-Pad Izquierda',
      15: 'D-Pad Derecha',
      16: 'PS Button',
      17: 'Touchpad',
    };
    return psNames[index] || `Botón ${index}`;
  }

  if (isXbox) {
    const xbNames = {
      0: 'A Button',
      1: 'B Button',
      2: 'X Button',
      3: 'Y Button',
      4: 'LB (Bumper Izq.)',
      5: 'RB (Bumper Der.)',
      6: 'LT (Gatillo Izq.)',
      7: 'RT (Gatillo Der.)',
      8: 'View / Back',
      9: 'Menu / Start',
      10: 'L3 (Stick Izq.)',
      11: 'R3 (Stick Der.)',
      12: 'D-Pad Arriba',
      13: 'D-Pad Abajo',
      14: 'D-Pad Izquierda',
      15: 'D-Pad Derecha',
      16: 'Xbox Guía',
      17: 'Share Button',
    };
    return xbNames[index] || `Botón ${index}`;
  }

  return BTN_NAMES[index] || `Botón ${index}`;
}

function getControllerFriendlyName(model) {
  const names = {
    'ps5': 'PlayStation 5 (DualSense)',
    'ps4': 'PlayStation 4 (DualShock 4)',
    'ps3': 'PlayStation 3 (DualShock 3)',
    'ps2': 'PlayStation 2 (DualShock 2)',
    'xbox': 'Xbox (Series / One / 360)',
    'xbox-series-s': 'Xbox Series X|S',
    'xbox-one': 'Xbox One',
    'generic': 'Mando Genérico'
  };
  return names[model] || model.toUpperCase();
}

// ─────────────────────────────────────────────────────────────
// 3. HARDWARE DETECTION & NORMALIZATION
// ─────────────────────────────────────────────────────────────
function detectControllerModel(id = '', mapping = '') {
  const s = id.toLowerCase();

  // PS5
  if (s.includes('dualsense') || s.includes('0ce6') || s.includes('0df2')) return 'ps5';

  // PS4
  if (s.includes('dualshock 4') || s.includes('wireless controller') || s.includes('05c4') || s.includes('09cc')) return 'ps4';

  // PS3
  if (s.includes('ps3') || s.includes('playstation 3') || s.includes('dualshock 3') || s.includes('0268') || s.includes('054c:0268')) return 'ps3';

  // PS2 & PS2-to-USB Adapters:
  // PS2 controllers use USB adapters with hardware IDs or generic names:
  // - "Twin USB Joystick" / "Twin USB" (VID: 0810, PID: 0001)
  // - "DragonRise Inc. Generic USB" (VID: 0079)
  // - "GreenAsia Inc. USB" (VID: 0e8f)
  // - "Mayflash" (VID: 11ff / 0b43)
  // - "ShanWan" / "PS Creator" / "TigerGame" / "Vibration Joystick"
  // - Hardware IDs: 0810, 0079, 0e8f, 11ff, 2563, 0b43, 1345
  if (
    s.includes('ps2') ||
    s.includes('playstation 2') ||
    s.includes('dualshock 2') ||
    s.includes('ps creator') ||
    s.includes('twin usb') ||
    s.includes('dragonrise') ||
    s.includes('greenasia') ||
    s.includes('mayflash') ||
    s.includes('shanwan') ||
    s.includes('tigergame') ||
    s.includes('vibration joystick') ||
    s.includes('0810') ||
    s.includes('0079') ||
    s.includes('0e8f') ||
    s.includes('11ff') ||
    s.includes('2563') ||
    s.includes('0b43') ||
    s.includes('1345')
  ) return 'ps2';

  // Xbox Detection: Series X|S vs Xbox One / 360
  if (s.includes('series') || s.includes('0b12') || s.includes('0b13')) {
    return 'xbox-series-s';
  }
  if (
    s.includes('xbox') ||
    s.includes('xinput') ||
    s.includes('360') ||
    s.includes('045e') ||
    s.includes('028e') ||
    s.includes('02d1') ||
    s.includes('02dd')
  ) {
    return 'xbox-one';
  }

  // Fallback for generic USB adapters (many cheap PS2-to-USB converters report as "usb gamepad" or "generic usb joystick")
  if (s.includes('usb gamepad') || s.includes('generic usb') || s.includes('usb joystick')) {
    return 'ps2';
  }

  return 'generic';
}

function getNormalizedAxes(gp, profile) {
  if (!gp || !gp.axes) return { lx: 0, ly: 0, rx: 0, ry: 0 };
  const a = gp.axes;

  if (gp.mapping === 'standard' || a.length >= 4) {
    return {
      lx: a[0] !== undefined ? a[0] : 0,
      ly: a[1] !== undefined ? a[1] : 0,
      rx: a[2] !== undefined ? a[2] : 0,
      ry: a[3] !== undefined ? a[3] : 0,
    };
  }

  if (profile === 'ps3' && a.length >= 6) {
    return {
      lx: a[0] || 0,
      ly: a[1] || 0,
      rx: a[2] || 0,
      ry: a[5] !== undefined ? a[5] : (a[3] || 0)
    };
  }

  return {
    lx: a[0] !== undefined ? a[0] : 0,
    ly: a[1] !== undefined ? a[1] : 0,
    rx: a[2] !== undefined ? a[2] : 0,
    ry: a[3] !== undefined ? a[3] : 0,
  };
}

// ─────────────────────────────────────────────────────────────
// 4. DOM REFERENCES
// ─────────────────────────────────────────────────────────────
const dom = {
  // Top Navbar
  statusDot:           document.getElementById('status-dot'),
  statusText:          document.getElementById('status-text'),
  itemCodeInput:       document.getElementById('item-code-input'),
  activeGamepadSelect: document.getElementById('active-gamepad-select'),
  modelSelect:         document.getElementById('model-select'),
  btnSaveDiag:         document.getElementById('btn-save-diag'),
  btnPrintReport:      document.getElementById('btn-print-report'),
  btnOpenHistory:      document.getElementById('btn-open-history'),
  btnToggleDetails:    document.getElementById('btn-toggle-details'),

  // Guided Workflow
  workflowBar:         document.querySelector('.workflow-bar'),
  stepBtn:             document.getElementById('step-btn'),
  checkBtn:            document.getElementById('check-btn'),
  stepTrig:            document.getElementById('step-trig'),
  checkTrig:           document.getElementById('check-trig'),
  stepStickL:          document.getElementById('step-stick-l'),
  checkStickL:         document.getElementById('check-stick-l'),
  stepStickR:          document.getElementById('step-stick-r'),
  checkStickR:         document.getElementById('check-stick-r'),
  stepCert:            document.getElementById('step-cert'),
  checkCert:           document.getElementById('check-cert'),
  guidedInstructionBanner: document.getElementById('guided-instruction-banner'),
  guidedInstructionText:   document.getElementById('guided-instruction-text'),

  // Stage Left
  emptyStateView:      document.getElementById('empty-state-view'),
  photoViewBox:        document.getElementById('photo-view-box'),
  photoImg:            document.getElementById('photo-img'),
  photoOverlaySvg:     document.getElementById('photo-overlay-svg'),

  // Compact Under-Controller Chip
  ctrlBottomChip:      document.getElementById('ctrl-bottom-chip'),
  chipModelName:       document.getElementById('chip-model-name'),
  chipStatusText:      document.getElementById('chip-status-text'),
  chipBtnProgress:     document.getElementById('chip-btn-progress'),
  chipPollHz:          document.getElementById('chip-poll-hz'),
  btnRumbleTest:       document.getElementById('btn-rumble-test'),

  // Large Stick Testing Center
  stickZoomBtn:        document.getElementById('stick-zoom-btn'),
  stickSuiteBtn:       document.getElementById('stick-suite-btn'),
  stickClearTraceBtn:  document.getElementById('stick-clear-trace-btn'),
  stickLCanvas:        document.getElementById('stick-l-canvas'),
  stickRCanvas:        document.getElementById('stick-r-canvas'),
  stickLDriftPill:     document.getElementById('stick-l-drift-pill'),
  stickRDriftPill:     document.getElementById('stick-r-drift-pill'),
  stickLStatusDot:     document.getElementById('stick-l-status-dot'),
  stickRStatusDot:     document.getElementById('stick-r-status-dot'),
  stickLVerdict:       document.getElementById('stick-l-verdict'),
  stickRVerdict:       document.getElementById('stick-r-verdict'),
  stickLX:             document.getElementById('stick-l-x'),
  stickLY:             document.getElementById('stick-l-y'),
  stickLDist:          document.getElementById('stick-l-dist'),
  stickRX:             document.getElementById('stick-r-x'),
  stickRY:             document.getElementById('stick-r-y'),
  stickRDist:          document.getElementById('stick-r-dist'),
  stickLCircVal:       document.getElementById('stick-l-circ-val'),
  stickRCircVal:       document.getElementById('stick-r-circ-val'),
  stickLDriftVal:      document.getElementById('stick-l-drift-val'),
  stickLJitterVal:     document.getElementById('stick-l-jitter-val'),
  stickLSnapVal:       document.getElementById('stick-l-snap-val'),
  stickRDriftVal:      document.getElementById('stick-r-drift-val'),
  stickRJitterVal:     document.getElementById('stick-r-jitter-val'),
  stickRSnapVal:       document.getElementById('stick-r-snap-val'),
  // Streamlined Stick Status Elements (Movimiento, Resultado)
  phaseLMoveItem:      document.getElementById('phase-l-move'),
  phaseLMoveVal:       document.getElementById('phase-l-move-val'),
  phaseLResultItem:    document.getElementById('phase-l-result'),
  phaseLResultVal:     document.getElementById('phase-l-result-val'),

  phaseRMoveItem:      document.getElementById('phase-r-move'),
  phaseRMoveVal:       document.getElementById('phase-r-move-val'),
  phaseRResultItem:    document.getElementById('phase-r-result'),
  phaseRResultVal:     document.getElementById('phase-r-result-val'),

  // Triggers
  triggersSummaryTag:  document.getElementById('triggers-summary-tag'),
  triggerL2Status:     document.getElementById('trigger-l2-status'),
  triggerR2Status:     document.getElementById('trigger-r2-status'),
  triggerL2Bar:        document.getElementById('trigger-l2-bar'),
  triggerR2Bar:        document.getElementById('trigger-r2-bar'),
  triggerL2Val:        document.getElementById('trigger-l2-val'),
  triggerL2Max:        document.getElementById('trigger-l2-max'),
  triggerL2Ramp:       document.getElementById('trigger-l2-ramp'),
  triggerR2Val:        document.getElementById('trigger-r2-val'),
  triggerR2Max:        document.getElementById('trigger-r2-max'),
  triggerR2Ramp:       document.getElementById('trigger-r2-ramp'),

  // Buttons Matrix
  buttonsGrid:         document.getElementById('buttons-grid'),
  buttonsSummaryBadge: document.getElementById('buttons-summary-badge'),
  btnResetButtonsTest: document.getElementById('btn-reset-buttons-test'),

  // Overall Quality Verdict Card
  cardVerdict:         document.getElementById('card-verdict'),
  overallVerdictStamp: document.getElementById('overall-verdict-stamp'),
  btnQuickSave:        document.getElementById('btn-quick-save'),

  // Raw Technical Drawer & Advanced Panel
  rawDiagCard:         document.getElementById('raw-diag-card'),
  advDiagCard:         document.getElementById('adv-diagnostics-card'),
  batchProdBar:        document.getElementById('batch-productivity-bar'),
  btnToggleBatchBar:   document.getElementById('btn-toggle-batch-bar'),
  btnCloseDetails:     document.getElementById('btn-close-details'),
  rawId:               document.getElementById('raw-id'),
  rawIndex:            document.getElementById('raw-index'),
  rawMapping:          document.getElementById('raw-mapping'),
  rawTotalBtns:        document.getElementById('raw-total-btns'),
  rawTotalAxes:        document.getElementById('raw-total-axes'),
  rawAxesList:         document.getElementById('raw-axes-list'),
  rawButtonsList:      document.getElementById('raw-buttons-list'),

  // Floating Language Selector
  floatingLang:        document.getElementById('floating-lang'),
  langTrigger:         document.getElementById('lang-trigger'),
  langMenu:            document.getElementById('lang-menu'),

  // History Modal
  historyModal:        document.getElementById('history-modal'),
  modalCloseBtn:       document.getElementById('modal-close-btn'),
  historySearchInput:  document.getElementById('history-search-input'),
  btnExportJson:       document.getElementById('btn-export-json'),
  btnClearHistory:     document.getElementById('btn-clear-history'),
  historyTableBody:    document.getElementById('history-table-body'),

  // Printable Report
  printableReport:     document.getElementById('printable-report'),
  printBarcodeSvg:     document.getElementById('print-barcode-svg'),
  printBarcodeText:    document.getElementById('print-barcode-text'),
  printItemCode:       document.getElementById('print-item-code'),
  printDate:           document.getElementById('print-date'),
  printDeviceName:     document.getElementById('print-device-name'),
  printDeviceProfile:  document.getElementById('print-device-profile'),
  printDeviceId:       document.getElementById('print-device-id'),
  printSlDrift:        document.getElementById('print-sl-drift'),
  printSlJitter:       document.getElementById('print-sl-jitter'),
  printSlCirc:         document.getElementById('print-sl-circ'),
  printSlSnap:         document.getElementById('print-sl-snap'),
  printSlVerdict:      document.getElementById('print-sl-verdict'),
  printSrDrift:        document.getElementById('print-sr-drift'),
  printSrJitter:       document.getElementById('print-sr-jitter'),
  printSrCirc:         document.getElementById('print-sr-circ'),
  printSrSnap:         document.getElementById('print-sr-snap'),
  printSrVerdict:      document.getElementById('print-sr-verdict'),
  printL2Rest:         document.getElementById('print-l2-rest'),
  printL2Max:          document.getElementById('print-l2-max'),
  printL2Ramp:         document.getElementById('print-l2-ramp'),
  printL2Verdict:      document.getElementById('print-l2-verdict'),
  printR2Rest:         document.getElementById('print-r2-rest'),
  printR2Max:          document.getElementById('print-r2-max'),
  printR2Ramp:         document.getElementById('print-r2-ramp'),
  printR2Verdict:      document.getElementById('print-r2-verdict'),
  printBtnCount:       document.getElementById('print-btn-count'),
  printBtnStuck:       document.getElementById('print-btn-stuck'),
  printBtnVerdict:     document.getElementById('print-btn-verdict'),
  printFinalStamp:     document.getElementById('print-final-stamp'),
};

// ─────────────────────────────────────────────────────────────
// 5. APPLICATION STATE
// ─────────────────────────────────────────────────────────────
let state = {
  activeGpIndex:        null,
  knownGamepads:        new Map(),
  model:                'ps4',
  centerZoom:           false,
  rawAccordionOpen:     false,
  batchBarOpen:         false,
  lastActiveSwitchTime: 0,
  rafId:                null,

  // Sticks Diagnostic Telemetry & Buffers
  stickHistoryL:        [],
  stickHistoryR:        [],
  stickMetrics: {
    l: { 
      phase: 'IDLE', // 'IDLE', 'REST', 'MOVE', 'RETURN', 'DONE'
      completed: false,
      verdict: 'PENDING',
      restTimerStart: 0,
      restSamples: [],
      restVerdict: null,
      drift: null, 
      jitter: null, 
      zones: new Array(8).fill(0),
      moveGlitches: 0,
      moveDropouts: 0,
      extremeSnaps: 0,
      lastMotionTime: 0,
      silentRestSamples: [],
      stationaryFrames: 0,
      lastDropTime: 0,
      peakToPeak: 0,
      prevRaw: null,
      moveVerdict: null,
      coverage: 0, 
      circularity: null, 
      range: null, 
      prevMovePos: null,
      returnStartTime: 0,
      returnStabilizeStart: 0,
      returnSamples: [],
      returnTime: null, 
      returnOffset: null,
      returnVerdict: null,
      tests: { center: null, range: null, noise: null, smoothness: null, coverage: null, circularity: null, returnToCenter: null },
      reviewReasons: [],
      failReasons: [],
    },
    r: { 
      phase: 'IDLE',
      completed: false,
      verdict: 'PENDING',
      restTimerStart: 0,
      restSamples: [],
      restVerdict: null,
      drift: null, 
      jitter: null, 
      zones: new Array(8).fill(0),
      moveGlitches: 0,
      moveDropouts: 0,
      extremeSnaps: 0,
      lastMotionTime: 0,
      silentRestSamples: [],
      stationaryFrames: 0,
      lastDropTime: 0,
      peakToPeak: 0,
      prevRaw: null,
      moveVerdict: null,
      coverage: 0, 
      circularity: null, 
      range: null, 
      prevMovePos: null,
      returnStartTime: 0,
      returnStabilizeStart: 0,
      returnSamples: [],
      returnTime: null, 
      returnOffset: null,
      returnVerdict: null,
      tests: { center: null, range: null, noise: null, smoothness: null, coverage: null, circularity: null, returnToCenter: null },
      reviewReasons: [],
      failReasons: [],
    },
  },
  forcedStep:           null,
  // Circular coverage radial bins (36 sectors = 10 deg each)
  circleBinsL:          new Array(36).fill(0),
  circleBinsR:          new Array(36).fill(0),
  
  // Return-to-center state machines (IDLE -> EXTREME_REACHED -> RETURNING -> STABILIZING -> COMPLETE)
  snapL: {
    state: 'IDLE',
    startTime: 0,
    peakDist: 0,
    lastDist: 0,
    stabilizeStartTime: 0,
    done: false
  },
  snapR: {
    state: 'IDLE',
    startTime: 0,
    peakDist: 0,
    lastDist: 0,
    stabilizeStartTime: 0,
    done: false
  },

  // Suite state
  suite: {
    running: false,
    step: 0,
    startTime: 0,
  },

  // Drift capture (3s)
  drift: {
    capturing: false,
    startTime: 0,
    samplesL:  [],
    samplesR:  [],
  },

  // Trigger Validation State
  triggers: {
    l2: { min: 1.0, max: 0.0, restOk: null, maxOk: null, smoothOk: true, samples: 0, verdict: 'PENDING' },
    r2: { min: 1.0, max: 0.0, restOk: null, maxOk: null, smoothOk: true, samples: 0, verdict: 'PENDING' },
  },

  // Button Validation Matrix
  buttonStates:         {}, // idx -> { pressed: false, clicks: 0, pressStartTime: 0, isStuck: false }

  // Overall Quality Certification
  overallVerdict:       'PENDING',

  // Operation Lock (prevents automatic controller switching during calibration/writes)
  operationLock: {
    locked: false,
    reason: null,
  },

  // Visual caches
  photoBtns:            {},
  photoStickL:          null,
  photoStickR:          null,
  photoLightbar:        null,
};

// Expose authoritative session & controller API (Fixes Defects H & I)
const GamepadSessionAPI = {
  getState() {
    return state;
  },
  getActiveControllerIndex() {
    return state.activeGpIndex;
  },
  getActiveGamepad() {
    if (state.activeGpIndex === null || state.activeGpIndex === undefined || state.activeGpIndex < 0) {
      return null;
    }
    const gps = (typeof navigator !== 'undefined' && navigator.getGamepads) ? navigator.getGamepads() : [];
    const gp = gps[state.activeGpIndex];
    return (gp && gp.connected) ? gp : null;
  },
  getModel() {
    return state.model;
  },
  getUnitIdentifier() {
    const skuEl = typeof document !== 'undefined' ? document.getElementById('batch-sku-input') : null;
    const itemEl = dom.itemCodeInput || (typeof document !== 'undefined' ? document.getElementById('item-code-input') : null);
    const sku = skuEl && skuEl.value ? skuEl.value.trim() : '';
    const item = itemEl && itemEl.value ? itemEl.value.trim() : '';
    return sku || item || null;
  },
  isOperationLocked() {
    const calibStickSampling = Boolean(
      typeof window !== 'undefined' &&
      window.StickCenterCalibration &&
      typeof window.StickCenterCalibration.isSamplingActive === 'function' &&
      window.StickCenterCalibration.isSamplingActive()
    );
    const webHidLocked = Boolean(
      typeof window !== 'undefined' &&
      window.WebHIDCalibrationModule &&
      typeof window.WebHIDCalibrationModule.isOperationLocked === 'function' &&
      window.WebHIDCalibrationModule.isOperationLocked()
    );
    return Boolean(state.operationLock.locked || calibStickSampling || webHidLocked);
  },
  setOperationLock(locked, reason) {
    state.operationLock.locked = Boolean(locked);
    state.operationLock.reason = locked ? (reason || 'Operation in progress') : null;
    if (dom.activeGamepadSelect) {
      dom.activeGamepadSelect.disabled = Boolean(locked);
    }
  },
  getNormalizedAxes(gp, profile) {
    return getNormalizedAxes(gp, profile || state.model);
  },
};

if (typeof window !== 'undefined') {
  window.state = state;
  window.GamepadSessionAPI = GamepadSessionAPI;
}

// ─────────────────────────────────────────────────────────────
// 6. GAMEPAD API LIFECYCLE & ZERO-REFRESH HOT-SWAPPING
// ─────────────────────────────────────────────────────────────
function initGamepadLifecycle() {
  window.addEventListener('gamepadconnected', (e) => {
    handleGamepadConnection(e.gamepad);
  });

  window.addEventListener('gamepaddisconnected', (e) => {
    handleGamepadDisconnection(e.gamepad);
  });

  // Start continuous 60fps telemetry loop
  if (!state.rafId) {
    state.rafId = requestAnimationFrame(pollGamepads);
  }
}

function handleGamepadConnection(gp) {
  if (!gp) return;
  state.knownGamepads.set(gp.index, {
    id: gp.id,
    mapping: gp.mapping,
    axesCount: gp.axes ? gp.axes.length : 0,
    btnCount: gp.buttons ? gp.buttons.length : 0
  });

  updateGamepadSelectorUI();

  // If no controller is active, auto-activate this one
  if (state.activeGpIndex === null || !state.knownGamepads.has(state.activeGpIndex)) {
    setActiveGamepad(gp.index);
  }
}

function handleGamepadDisconnection(gp) {
  if (!gp) return;
  state.knownGamepads.delete(gp.index);
  updateGamepadSelectorUI();

  if (state.activeGpIndex === gp.index) {
    // Switch to another connected gamepad if any exists
    const remaining = Array.from(state.knownGamepads.keys());
    if (remaining.length > 0) {
      setActiveGamepad(remaining[0]);
    } else {
      setActiveGamepad(null);
    }
  }
}

function updateGamepadSelectorUI() {
  const select = dom.activeGamepadSelect;
  if (!select) return;

  select.innerHTML = '';
  const list = Array.from(state.knownGamepads.entries()).sort((a, b) => a[0] - b[0]);

  if (list.length === 0) {
    const opt = document.createElement('option');
    opt.value = '-1';
    opt.textContent = t('noConnectedGamepads');
    select.appendChild(opt);
    return;
  }

  for (const [idx, info] of list) {
    const opt = document.createElement('option');
    opt.value = String(idx);
    const shortName = info.id.length > 24 ? info.id.slice(0, 24) + '…' : info.id;
    opt.textContent = `Mando ${idx} — ${shortName}`;
    select.appendChild(opt);
  }

  if (state.activeGpIndex !== null && state.knownGamepads.has(state.activeGpIndex)) {
    select.value = String(state.activeGpIndex);
  }
}

function setActiveGamepad(idx) {
  if (idx === null || idx === undefined || idx < 0) {
    state.activeGpIndex = null;
    if (dom.statusDot) dom.statusDot.className = 'status-dot disconnected';
    if (dom.statusText) dom.statusText.textContent = t('waitingGamepad');
    
    const choice = dom.modelSelect ? dom.modelSelect.value : 'auto';
    if (choice === 'auto') {
      if (dom.emptyStateView) dom.emptyStateView.style.display = 'flex';
      if (dom.photoViewBox) dom.photoViewBox.style.display   = 'none';
      if (dom.ctrlBottomChip) dom.ctrlBottomChip.style.display = 'none';
    } else {
      if (dom.emptyStateView) dom.emptyStateView.style.display = 'none';
      if (dom.photoViewBox) dom.photoViewBox.style.display   = 'flex';
      if (dom.ctrlBottomChip) dom.ctrlBottomChip.style.display = 'flex';
    }

    drawLargeStick(dom.stickLCanvas, 0, 0, true);
    drawLargeStick(dom.stickRCanvas, 0, 0, false);
    resetAllValidationStates();
    resolveModel();
    updateWorkflowProgress();
    updateOverallVerdict();
    if (typeof window !== 'undefined') {
      if (window.StickCenterCalibration) {
        if (typeof window.StickCenterCalibration.onControllerChanged === 'function') {
          window.StickCenterCalibration.onControllerChanged(null);
        }
        window.StickCenterCalibration.onFrameTick(null, state.model);
      }
      if (window.WebHIDCalibrationModule && typeof window.WebHIDCalibrationModule.onControllerChanged === 'function') {
        window.WebHIDCalibrationModule.onControllerChanged(null);
      }
    }
    return;
  }

  state.activeGpIndex = idx;
  const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = gamepads[idx];
  const id = gp ? gp.id : t('connectedMsg');

  if (dom.statusDot) dom.statusDot.className = 'status-dot connected';
  if (dom.statusText) dom.statusText.textContent = id.length > 28 ? id.slice(0, 28) + '…' : id;

  if (dom.emptyStateView) dom.emptyStateView.style.display = 'none';
  if (dom.photoViewBox) dom.photoViewBox.style.display   = 'flex';
  if (dom.ctrlBottomChip) dom.ctrlBottomChip.style.display = 'flex';

  if (dom.activeGamepadSelect && dom.activeGamepadSelect.value !== String(idx)) {
    dom.activeGamepadSelect.value = String(idx);
  }

  resetAllValidationStates();
  resolveModel();

  const btnCount = gp ? Math.min(gp.buttons.length, BTN_NAMES.length + 4) : BTN_NAMES.length;
  buildButtonChips(btnCount);
  updateWorkflowProgress();
  updateOverallVerdict();
  if (typeof window !== 'undefined') {
    if (window.StickCenterCalibration) {
      if (typeof window.StickCenterCalibration.onControllerChanged === 'function') {
        window.StickCenterCalibration.onControllerChanged(gp);
      }
      window.StickCenterCalibration.onFrameTick(gp, state.model);
    }
    if (window.WebHIDCalibrationModule && typeof window.WebHIDCalibrationModule.onControllerChanged === 'function') {
      window.WebHIDCalibrationModule.onControllerChanged(gp);
    }
  }
}

function resetAllValidationStates() {
  state.stickHistoryL = [];
  state.stickHistoryR = [];
  state.forcedStep = null;
  resetStickDiagnostics('l');
  resetStickDiagnostics('r');

  state.triggers = {
    l2: { min: 1.0, max: 0.0, restOk: null, maxOk: null, smoothOk: true, samples: 0, verdict: 'PENDING' },
    r2: { min: 1.0, max: 0.0, restOk: null, maxOk: null, smoothOk: true, samples: 0, verdict: 'PENDING' },
  };
  state.buttonStates = {};
  state.drift.capturing = false;
  state.suite.running = false;

  if (dom.stickLCircVal) dom.stickLCircVal.textContent = '0/8';
  if (dom.stickRCircVal) dom.stickRCircVal.textContent = '0/8';
  if (dom.stickLDriftVal) dom.stickLDriftVal.textContent = '—';
  if (dom.stickRDriftVal) dom.stickRDriftVal.textContent = '—';
  if (dom.stickLJitterVal) dom.stickLJitterVal.textContent = '—';
  if (dom.stickRJitterVal) dom.stickRJitterVal.textContent = '—';
  if (dom.stickLSnapVal) dom.stickLSnapVal.textContent = '—';
  if (dom.stickRSnapVal) dom.stickRSnapVal.textContent = '—';
  if (dom.driftResult) dom.driftResult.innerHTML = '';

  updateVerdictBadgesUI();
  updateButtonsSummaryBadge();
  updateTriggersUI();
  updateWorkflowProgress();
  updateOverallVerdict();
}

// ─────────────────────────────────────────────────────────────
// 7. CONTINUOUS LIVE TELEMETRY LOOP
// ─────────────────────────────────────────────────────────────
function pollGamepads() {
  const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
  let connectedIndices = [];

  for (let i = 0; i < gamepads.length; i++) {
    const gp = gamepads[i];
    if (gp && gp.connected) {
      connectedIndices.push(i);
      if (!state.knownGamepads.has(i)) {
        handleGamepadConnection(gp);
      }
    }
  }

  // Handle gamepads that disappeared without event
  for (const knownIdx of state.knownGamepads.keys()) {
    if (!connectedIndices.includes(knownIdx)) {
      handleGamepadDisconnection({ index: knownIdx });
    }
  }

  // Automatic activity-based controller switching (locked during active calibration or hardware write)
  const now = performance.now();
  if (
    !GamepadSessionAPI.isOperationLocked() &&
    connectedIndices.length > 1 &&
    (now - state.lastActiveSwitchTime > BENCHMARKS.ACTIVITY_DEBOUNCE_MS)
  ) {
    for (const idx of connectedIndices) {
      if (idx !== state.activeGpIndex) {
        const gp = gamepads[idx];
        if (hasSignificantInput(gp)) {
          state.lastActiveSwitchTime = now;
          setActiveGamepad(idx);
          break;
        }
      }
    }
  }

  // Process live data for active gamepad
  if (state.activeGpIndex !== null && gamepads[state.activeGpIndex]) {
    const gp = gamepads[state.activeGpIndex];
    processLiveGamepadInput(gp);
    if (typeof window !== 'undefined' && window.StickCenterCalibration) {
      window.StickCenterCalibration.onFrameTick(gp, state.model);
    }
  } else if (typeof window !== 'undefined' && window.StickCenterCalibration) {
    window.StickCenterCalibration.onFrameTick(null, state.model);
  }

  state.rafId = requestAnimationFrame(pollGamepads);
}

function hasSignificantInput(gp) {
  if (!gp) return false;
  if (gp.axes) {
    for (let i = 0; i < gp.axes.length; i++) {
      if (Math.abs(gp.axes[i]) > BENCHMARKS.ACTIVITY_THRESHOLD_AXIS) return true;
    }
  }
  if (gp.buttons) {
    for (let i = 0; i < gp.buttons.length; i++) {
      const b = gp.buttons[i];
      const val = typeof b === 'object' ? b.value : b;
      if (val > BENCHMARKS.ACTIVITY_THRESHOLD_BTN) return true;
    }
  }
  return false;
}

// ─────────────────────────────────────────────────────────────
// 8. LIVE INPUT PROCESSING (STICKS, TRIGGERS, BUTTONS, RAW)
// ─────────────────────────────────────────────────────────────
function processLiveGamepadInput(gp) {
  const axes = getNormalizedAxes(gp, state.model);
  const now = performance.now();

  // 1. Process Sticks (Raw controller input is 100% authoritative for all diagnostics)
  processStickData(axes, now);

  // 1B. Update Opt-In Software-Corrected Preview display if enabled (never alters raw diagnostic metrics)
  if (
    typeof window !== 'undefined' &&
    window.StickCenterCalibration &&
    typeof window.StickCenterCalibration.isSoftwarePreviewEnabled === 'function' &&
    window.StickCenterCalibration.isSoftwarePreviewEnabled()
  ) {
    const swAxes = window.StickCenterCalibration.getSoftwareCorrectedAxes(axes, gp);
    const swLiveEl = typeof document !== 'undefined' ? document.getElementById('stick-sw-preview-live') : null;
    if (swLiveEl && swAxes) {
      const fmt = (v) => (v >= 0 ? '+' : '') + Number(v || 0).toFixed(4);
      swLiveEl.textContent = `LX: ${fmt(swAxes.lx)} | LY: ${fmt(swAxes.ly)} | RX: ${fmt(swAxes.rx)} | RY: ${fmt(swAxes.ry)}`;
    }
  }

  // 2. Process Triggers (L2 / R2)
  processTriggersData(gp);

  // 3. Process Buttons
  processButtonsData(gp, now);

  // 4. Update Raw diagnostics if drawer is open
  if (state.rawAccordionOpen) {
    updateRawDiagnostics(gp);
  }

  // 5. Update Photo overlay interactive highlights
  highlightActiveOverlay(gp, axes);

  // 6. Notify Independent Diagnostic, WebHID & Batch Modules (reusing current frame's gp & axes)
  if (typeof window !== 'undefined') {
    if (window.TriggerFullTravelValidator) {
      window.TriggerFullTravelValidator.onFrameTick(gp);
    }
    if (window.AdvancedStickDiagnostics) {
      window.AdvancedStickDiagnostics.onFrameTick(gp, axes, now);
    }
    if (window.WebHIDCalibrationModule) {
      window.WebHIDCalibrationModule.onFrameTick(gp, axes);
    }
    if (window.BatchManager) {
      window.BatchManager.onFrameTick(gp, axes);
    }
  }
}

function processStickData(axes, now) {
  const { lx, ly, rx, ry } = axes;

  // Distances and angles
  const lDist = Math.sqrt(lx * lx + ly * ly);
  const lAngle = (Math.atan2(ly, lx) * 180 / Math.PI + 360) % 360;

  const rDist = Math.sqrt(rx * rx + ry * ry);
  const rAngle = (Math.atan2(ry, rx) * 180 / Math.PI + 360) % 360;

  // Real-time telemetry output (dirty-check to avoid redundant DOM writes)
  const prevCoords = state._prevStickCoords || {};
  if (Math.abs((prevCoords.lx ?? 999) - lx) > 0.0003 || Math.abs((prevCoords.ly ?? 999) - ly) > 0.0003) {
    if (dom.stickLX) dom.stickLX.textContent    = (lx >= 0 ? '+' : '') + lx.toFixed(4);
    if (dom.stickLY) dom.stickLY.textContent    = (ly >= 0 ? '+' : '') + ly.toFixed(4);
    if (dom.stickLDist) dom.stickLDist.textContent = lDist.toFixed(4);
  }

  if (Math.abs((prevCoords.rx ?? 999) - rx) > 0.0003 || Math.abs((prevCoords.ry ?? 999) - ry) > 0.0003) {
    if (dom.stickRX) dom.stickRX.textContent    = (rx >= 0 ? '+' : '') + rx.toFixed(4);
    if (dom.stickRY) dom.stickRY.textContent    = (ry >= 0 ? '+' : '') + ry.toFixed(4);
    if (dom.stickRDist) dom.stickRDist.textContent = rDist.toFixed(4);
  }

  // Status dots
  const lActive = lDist > 0.08;
  const rActive = rDist > 0.08;
  if (state._prevLActive !== lActive) {
    state._prevLActive = lActive;
    if (dom.stickLStatusDot) dom.stickLStatusDot.className = 'stick-status-dot' + (lActive ? ' active' : '');
  }
  if (state._prevRActive !== rActive) {
    state._prevRActive = rActive;
    if (dom.stickRStatusDot) dom.stickRStatusDot.className = 'stick-status-dot' + (rActive ? ' active' : '');
  }

  // Record path trace (only record when stick moved by > 0.002 to avoid GC / array thrashing when idle)
  if (Math.abs((prevCoords.lx ?? 999) - lx) > 0.002 || Math.abs((prevCoords.ly ?? 999) - ly) > 0.002) {
    state.stickHistoryL.push({ x: lx, y: ly });
    if (state.stickHistoryL.length > 350) state.stickHistoryL.shift();
  }

  if (Math.abs((prevCoords.rx ?? 999) - rx) > 0.002 || Math.abs((prevCoords.ry ?? 999) - ry) > 0.002) {
    state.stickHistoryR.push({ x: rx, y: ry });
    if (state.stickHistoryR.length > 350) state.stickHistoryR.shift();
  }

  state._prevStickCoords = { lx, ly, rx, ry };

  // Process 3-Phase Sequential State Machine for Sticks
  updateStickPhaseStateMachine('l', lx, ly, lDist, lAngle, now);
  updateStickPhaseStateMachine('r', rx, ry, rDist, rAngle, now);

  // Draw Canvases
  drawLargeStick(dom.stickLCanvas, lx, ly, true, state.stickHistoryL);
  drawLargeStick(dom.stickRCanvas, rx, ry, false, state.stickHistoryR);

  // Subtle live polling rate readout in controller chip (throttled to ~2Hz)
  if (dom.chipPollHz && (!state._lastHzUiTime || (now - state._lastHzUiTime) > 500)) {
    state._lastHzUiTime = now;
    if (typeof window !== 'undefined' && window.AdvancedStickDiagnostics && typeof window.AdvancedStickDiagnostics.getSnapshot === 'function') {
      const snap = window.AdvancedStickDiagnostics.getSnapshot();
      const hz = snap && snap.polling ? snap.polling.observedHz : null;
      if (hz && Number.isFinite(hz)) {
        dom.chipPollHz.textContent = `${Math.round(hz)} Hz`;
        dom.chipPollHz.style.display = 'inline-flex';
      }
    }
  }
}

// ─────────────────────────────────────────────────────────────
// 3-PHASE SEQUENTIAL STICK DIAGNOSTIC STATE MACHINE
// Phase 1: REPOSO (Rest Drift & Jitter)
// Phase 2: MOVIMIENTO (8 Directional Zones & Movement Drift)
// Phase 3: RETORNO (Return-to-Center & Stabilization)
// ─────────────────────────────────────────────────────────────
function getCurrentActiveStep() {
  if (state.forcedStep) return state.forcedStep;
  const totalBtns = Object.keys(state.buttonStates).length || 16;
  const passedBtns = Object.values(state.buttonStates).filter(b => b.clicks >= 3).length;
  const stuckBtns = Object.values(state.buttonStates).filter(b => b.isStuck).length;
  const buttonsDone = (totalBtns > 0 && passedBtns >= totalBtns && stuckBtns === 0);

  const tL = state.triggers.l2;
  const tR = state.triggers.r2;
  const triggersDone = (tL.verdict === 'PASS' && tR.verdict === 'PASS') || (tL.max >= 0.94 && tR.max >= 0.94);

  const sl = state.stickMetrics.l;
  const sr = state.stickMetrics.r;
  const stickLDone = (sl.completed === true);
  const stickRDone = (sr.completed === true);

  if (!buttonsDone) return 1;
  if (!triggersDone) return 2;
  if (!stickLDone) return 3;
  if (!stickRDone) return 4;
  return 5;
}

function startStickPhase(stick, newPhase) {
  const m = state.stickMetrics[stick];
  const isLeft = (stick === 'l');
  m.phase = newPhase;

  const moveItem = isLeft ? dom.phaseLMoveItem : dom.phaseRMoveItem;
  const moveVal  = isLeft ? dom.phaseLMoveVal  : dom.phaseRMoveVal;
  const badgeEl  = isLeft ? dom.stickLVerdict  : dom.stickRVerdict;

  if (badgeEl && !m.completed) {
    badgeEl.className = 'stick-verdict-badge badge-testing';
    badgeEl.textContent = t('verdictTesting') || 'EN PRUEBA';
  }

  if (moveItem) moveItem.className = 'stick-phase-item phase-active';
  if (moveVal)  moveVal.textContent = `${m.coverage || 0}/8`;
  if (dom.guidedInstructionText) {
    dom.guidedInstructionText.textContent = `${isLeft ? t('stickLeftLabel') : t('stickRightLabel')} — ${t('promptStickMove')}`;
  }
}

function finishStickDiagnostic(stick) {
  const m = state.stickMetrics[stick];
  const isLeft = (stick === 'l');
  m.phase = 'DONE';
  m.completed = true;

  const greenCount   = m.zones.filter(d => d >= BENCHMARKS.STICK.RANGE_PASS).length;
  const reachedCount = m.zones.filter(d => d >= BENCHMARKS.STICK.RANGE_REVIEW).length;
  const visitedRanges = m.zones.filter(d => d >= BENCHMARKS.STICK.RANGE_REVIEW);
  const avgRange = visitedRanges.length > 0 ? (visitedRanges.reduce((a, b) => a + b, 0) / visitedRanges.length) : 0;
  const maxRange = Math.max(...m.zones);
  const deadDirections = m.zones.filter(d => d < 0.40).length;

  m.range = parseFloat(maxRange.toFixed(3));
  m.circularity = Math.round((reachedCount / 8) * 100);

  // Evaluate Movement Quality according to SECOND-HAND CONTROLLER QC philosophy:
  // Playable movement (green/yellow) is PASS/REVIEW; erratic jumps, dropouts, or uncontrolled extreme snaps = FAIL
  let moveVerdict = 'PASS';
  if (
    m.extremeSnaps >= DRIFT_CONFIG.REPAIR_MIN_EXTREMES ||
    m.moveGlitches >= DRIFT_CONFIG.REPAIR_MIN_GLITCHES ||
    m.moveDropouts >= DRIFT_CONFIG.REPAIR_MIN_DROPOUTS ||
    reachedCount <= 4 ||
    deadDirections >= 3 ||
    (visitedRanges.length > 0 && avgRange < 0.52)
  ) {
    moveVerdict = 'FAIL';
  } else if (greenCount >= 7 && m.moveGlitches === 0 && m.moveDropouts === 0 && m.extremeSnaps === 0) {
    moveVerdict = 'PASS';
  } else if (greenCount >= 5 || (reachedCount >= 6 && avgRange >= 0.58)) {
    moveVerdict = 'REVIEW';
  } else {
    moveVerdict = 'FAIL';
  }

  m.moveVerdict = moveVerdict;
  m.tests.coverage = (reachedCount >= 7) ? 'PASS' : (reachedCount >= 5 ? 'REVIEW' : 'FAIL');
  m.tests.range = (avgRange >= BENCHMARKS.STICK.RANGE_PASS) ? 'PASS' : (avgRange >= 0.52 ? 'REVIEW' : 'FAIL');
  m.tests.smoothness = (m.moveGlitches === 0 && m.moveDropouts === 0 && m.extremeSnaps === 0)
    ? 'PASS'
    : (moveVerdict === 'FAIL' ? 'FAIL' : 'REVIEW');

  // Commercial Stick Verdict = Derived from Background Resting Drift & Movement Quality
  // Return-to-center data is technical telemetry only and NEVER affects PASS / REVIEW / FAIL
  const relevantPhases = [m.restVerdict, m.moveVerdict].filter(Boolean);
  if (relevantPhases.includes('FAIL')) {
    m.verdict = 'FAIL';
  } else if (relevantPhases.includes('REVIEW')) {
    m.verdict = 'REVIEW';
  } else {
    m.verdict = 'PASS';
  }

  // Update UI Elements
  const moveItem   = isLeft ? dom.phaseLMoveItem   : dom.phaseRMoveItem;
  const moveVal    = isLeft ? dom.phaseLMoveVal    : dom.phaseRMoveVal;
  const resultItem = isLeft ? dom.phaseLResultItem : dom.phaseRResultItem;
  const resultVal  = isLeft ? dom.phaseLResultVal  : dom.phaseRResultVal;
  const badgeEl    = isLeft ? dom.stickLVerdict    : dom.stickRVerdict;

  if (moveItem) {
    moveItem.className = `stick-phase-item phase-${m.moveVerdict.toLowerCase()}`;
  }
  if (moveVal) {
    moveVal.textContent = (greenCount === 8) ? '8/8 ✓' : (reachedCount === 8 ? '8/8' : `${reachedCount}/8`);
  }

  const label = getStickVerdictLabel(m.verdict);
  if (resultItem) {
    resultItem.className = `stick-phase-item phase-${m.verdict.toLowerCase()}`;
  }
  if (resultVal) {
    resultVal.textContent = label;
  }

  if (badgeEl) {
    if (m.verdict === 'PASS') {
      badgeEl.className = 'stick-verdict-badge badge-pass';
    } else if (m.verdict === 'REVIEW') {
      badgeEl.className = 'stick-verdict-badge badge-review';
    } else {
      badgeEl.className = 'stick-verdict-badge badge-fail';
    }
    badgeEl.textContent = label;
  }

  updateStickDriftPill(stick, m);
  updateWorkflowProgress();
  updateOverallVerdict();
}

function updateStickDriftPill(stick, m) {
  const pill = (stick === 'l') ? dom.stickLDriftPill : dom.stickRDriftPill;
  if (!pill) return;

  // If erratic movement or extreme snaps already flagged repair needed, show immediately
  if (m.moveVerdict === 'FAIL' && m.restVerdict !== 'FAIL') {
    pill.className = 'drift-live-pill drift-pill-fail';
    pill.textContent = `${t('stickRepair')} · ${m.drift !== null && m.drift !== undefined ? m.drift.toFixed(3) : '!'}`;
    return;
  }

  if (!m.restVerdict || m.drift === null || m.drift === undefined) {
    pill.className = 'drift-live-pill drift-pill-neutral';
    pill.textContent = t('driftMeasuring');
    return;
  }

  // Combine rest + movement level cleanly for the live pill
  const effectiveLevel = (m.restVerdict === 'FAIL' || m.moveVerdict === 'FAIL')
    ? 'FAIL'
    : ((m.restVerdict === 'REVIEW' || m.moveVerdict === 'REVIEW') ? 'REVIEW' : 'PASS');

  const dStr = m.drift.toFixed(3);
  if (effectiveLevel === 'FAIL') {
    pill.className = 'drift-live-pill drift-pill-fail';
    const isJitterFail = (m.drift <= DRIFT_CONFIG.VALID_DEADZONE && (m.peakToPeak >= DRIFT_CONFIG.REPAIR_PEAK_TO_PEAK || m.jitter > DRIFT_CONFIG.VALID_JITTER_MAX));
    pill.textContent = isJitterFail
      ? `${t('stickRepair')} · Δ${(m.peakToPeak || m.jitter).toFixed(3)}`
      : `${t('stickRepair')} · ${dStr}`;
  } else if (effectiveLevel === 'REVIEW') {
    pill.className = 'drift-live-pill drift-pill-review';
    pill.textContent = `${t('stickValid')} · ${dStr}`;
  } else {
    pill.className = 'drift-live-pill drift-pill-pass';
    pill.textContent = `${t('stickPerfect')} · ${dStr}`;
  }
}

function updateStickPhaseStateMachine(stick, x, y, dist, angle, now) {
  const m = state.stickMetrics[stick];
  const isLeft = (stick === 'l');

  const moveItem   = isLeft ? dom.phaseLMoveItem   : dom.phaseRMoveItem;
  const moveVal    = isLeft ? dom.phaseLMoveVal    : dom.phaseRMoveVal;
  const badgeEl    = isLeft ? dom.stickLVerdict    : dom.stickRVerdict;

  // 0. Velocity, Erratic Jumps, Uncontrolled Extreme Snaps & Wiper Dropout Tracker
  let vel = 0;
  let dt = 16;
  if (m.prevRaw && m.prevRaw.time > 0) {
    vel = Math.hypot(x - m.prevRaw.x, y - m.prevRaw.y);
    dt = Math.max(1, now - m.prevRaw.time);

    if (dt < 45) {
      // Potentiometer wiper dropout: sudden collapse from rim to center and bounce-back
      if (m.prevRaw.dist >= 0.55 && dist < 0.18) {
        m.lastDropTime = now;
      } else if (m.lastDropTime && (now - m.lastDropTime) < 150 && dist >= 0.50) {
        m.moveDropouts++;
        m.lastDropTime = 0;
      }

      // Uncontrolled snap straight to extreme outer rail (>= 0.96)
      if (dt < 35 && m.prevRaw.dist < 0.45 && dist >= 0.96 && vel >= DRIFT_CONFIG.EXTREME_SNAP_STEP) {
        m.extremeSnaps = (m.extremeSnaps || 0) + 1;
      }

      // Erratic single-frame coordinate jump or instant >120° direction reversal during movement
      let dirReversal = false;
      if (dt < 30 && m.prevRaw.dist >= 0.45 && dist >= 0.45) {
        const dot = (x * m.prevRaw.x + y * m.prevRaw.y) / (dist * m.prevRaw.dist);
        if (dot < -0.5) dirReversal = true; // >120 deg snap reversal in one frame
      }
      if ((dt < 35 && vel >= DRIFT_CONFIG.ERRATIC_JUMP_STEP) || dirReversal) {
        m.moveGlitches++;
      }

      // Immediately flag erratic/uncontrolled movement if repair threshold reached
      if (
        m.moveVerdict !== 'FAIL' &&
        (m.moveDropouts >= DRIFT_CONFIG.REPAIR_MIN_DROPOUTS ||
         m.moveGlitches >= DRIFT_CONFIG.REPAIR_MIN_GLITCHES ||
         m.extremeSnaps >= DRIFT_CONFIG.REPAIR_MIN_EXTREMES)
      ) {
        m.moveVerdict = 'FAIL';
        updateStickDriftPill(stick, m);
        evaluateStickOverall(stick);
      }
    }
  }
  m.prevRaw = { x, y, dist, time: now };

  // Track active user motion so resting sampler waits for settle delay after stick release
  if (dist >= 0.32 || vel >= DRIFT_CONFIG.REST_MAX_VELOCITY) {
    m.lastMotionTime = now;
  }

  // Track stationary frames (enables catching severe static drift anywhere below 0.90!)
  if (vel < 0.015 && dist < 0.90) {
    m.stationaryFrames = (m.stationaryFrames || 0) + 1;
  } else if (vel >= 0.025) {
    m.stationaryFrames = 0;
  }

  // 1. Settled Silent Resting Drift & 2D RMS Jitter Monitoring
  const settledAfterMove = !m.lastMotionTime || (now - m.lastMotionTime >= DRIFT_CONFIG.REST_SETTLE_DELAY_MS);
  const canSampleRest = (settledAfterMove && vel <= DRIFT_CONFIG.REST_MAX_VELOCITY && dist < 0.90) || m.stationaryFrames >= 25;

  if (canSampleRest) {
    if (!m.silentRestSamples) m.silentRestSamples = [];
    m.silentRestSamples.push({ x, y, dist, time: now });
    if (m.silentRestSamples.length > 180) {
      m.silentRestSamples.shift();
    }

    if (m.silentRestSamples.length >= DRIFT_CONFIG.MIN_REST_SAMPLES) {
      const n = m.silentRestSamples.length;
      const sortedDists = m.silentRestSamples.map(pt => pt.dist).sort((a, b) => a - b);
      const p75Idx = Math.min(n - 1, Math.floor(n * 0.75));
      const sustainedDist = sortedDists[p75Idx];

      // True 2D RMS Jitter + Peak-to-Peak Span (catches symmetric oscillation across 0)
      let sumX = 0, sumY = 0;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (let i = 0; i < n; i++) {
        const pt = m.silentRestSamples[i];
        sumX += pt.x;
        sumY += pt.y;
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
      }
      const meanX = sumX / n;
      const meanY = sumY / n;
      let sumSq2D = 0;
      for (let i = 0; i < n; i++) {
        const dx = m.silentRestSamples[i].x - meanX;
        const dy = m.silentRestSamples[i].y - meanY;
        sumSq2D += dx * dx + dy * dy;
      }
      const jitter2D = Math.sqrt(sumSq2D / n);
      const peakToPeak = Math.max(maxX - minX, maxY - minY);

      m.drift = parseFloat(sustainedDist.toFixed(4));
      m.jitter = parseFloat(jitter2D.toFixed(4));
      m.peakToPeak = parseFloat(peakToPeak.toFixed(4));

      const prevRestVerdict = m.restVerdict;
      // Second-hand playable thresholds from DRIFT_CONFIG:
      // - FAIL ("Necesita reparación"): obvious resting drift > VALID_DEADZONE or unstable phantom oscillation
      // - PASS ("Perfecto"): tight center <= PERFECT_DEADZONE and very clean stability
      // - REVIEW ("Válido (drift leve)"): playable mild drift <= VALID_DEADZONE
      if (sustainedDist > DRIFT_CONFIG.VALID_DEADZONE || peakToPeak >= DRIFT_CONFIG.REPAIR_PEAK_TO_PEAK || jitter2D > DRIFT_CONFIG.VALID_JITTER_MAX) {
        m.restVerdict = 'FAIL';
      } else if (sustainedDist <= DRIFT_CONFIG.PERFECT_DEADZONE && jitter2D <= DRIFT_CONFIG.PERFECT_JITTER_MAX && peakToPeak < DRIFT_CONFIG.PERFECT_PEAK_TO_PEAK) {
        m.restVerdict = 'PASS';
      } else {
        m.restVerdict = 'REVIEW';
      }

      m.tests.center = m.restVerdict;
      m.tests.noise  = (jitter2D <= DRIFT_CONFIG.PERFECT_JITTER_MAX && peakToPeak < DRIFT_CONFIG.PERFECT_PEAK_TO_PEAK)
        ? 'PASS'
        : ((jitter2D > DRIFT_CONFIG.VALID_JITTER_MAX || peakToPeak >= DRIFT_CONFIG.REPAIR_PEAK_TO_PEAK) ? 'FAIL' : 'REVIEW');

      // Update silent telemetry for Technical Details drawer and Print report
      if (isLeft) {
        if (dom.stickLDriftVal) dom.stickLDriftVal.textContent = sustainedDist.toFixed(3);
        if (dom.stickLJitterVal) dom.stickLJitterVal.textContent = jitter2D.toFixed(3);
      } else {
        if (dom.stickRDriftVal) dom.stickRDriftVal.textContent = sustainedDist.toFixed(3);
        if (dom.stickRJitterVal) dom.stickRJitterVal.textContent = jitter2D.toFixed(3);
      }

      updateStickDriftPill(stick, m);

      if (prevRestVerdict !== m.restVerdict) {
        evaluateStickOverall(stick);
      }
    }
  }

  // 2. Silent Return-to-Center telemetry measurement (Technical details only)
  if (dist >= 0.65) {
    m.returnArmed = true;
    m.lastEdgeTime = now;
  } else if (dist <= 0.20 && m.returnArmed && !m.returnTime) {
    m.returnArmed = false;
    const elapsedReturn = m.lastEdgeTime ? Math.round(now - m.lastEdgeTime) : 60;
    m.returnTime = elapsedReturn;
    m.returnOffset = parseFloat(dist.toFixed(4));
    m.returnVerdict = (dist <= BENCHMARKS.STICK.RETURN_PASS) ? 'PASS' : (dist <= BENCHMARKS.STICK.RETURN_REVIEW ? 'REVIEW' : 'FAIL');
    m.tests.returnToCenter = m.returnVerdict;

    if (isLeft && dom.stickLSnapVal) dom.stickLSnapVal.textContent = `${elapsedReturn}ms (${dist.toFixed(3)})`;
    else if (!isLeft && dom.stickRSnapVal) dom.stickRSnapVal.textContent = `${elapsedReturn}ms (${dist.toFixed(3)})`;
  }

  // 3. Parallel Continuous Movement & 8 Directional Zones Analysis
  // Active from the very beginning for both sticks in parallel without step gating
  const dirAngles = [0, 45, 90, 135, 180, 225, 270, 315];

  if (dist >= 0.45) {
    m.hasMoved = true;
    m.lastActiveMoveTime = now;
    if (!m.moveStartTime) m.moveStartTime = now;
    if (m.phase === 'IDLE') {
      m.phase = 'TESTING';
      if (badgeEl && !m.completed && m.restVerdict !== 'FAIL') {
        badgeEl.className = 'stick-verdict-badge badge-testing';
        badgeEl.textContent = t('verdictTesting') || 'EN PRUEBA';
      }
      if (moveItem) moveItem.className = 'stick-phase-item phase-active';
    }

    // Register into overlapping directional zones with generous ±28° tolerance (56° cone, 11° overlap)
    for (let i = 0; i < 8; i++) {
      let diff = Math.abs(angle - dirAngles[i]);
      if (diff > 180) diff = 360 - diff;
      if (diff <= 28) {
        m.zones[i] = Math.max(m.zones[i] || 0, dist);
      }
    }
  }

  // Calculate live zone tallies:
  // GREEN (healthy usable range): >= 0.72
  // YELLOW (reached with reduced range): 0.50–0.71
  const greenCount   = m.zones.filter(d => d >= BENCHMARKS.STICK.RANGE_PASS).length;
  const reachedCount = m.zones.filter(d => d >= BENCHMARKS.STICK.RANGE_REVIEW).length;
  m.coverage   = reachedCount;
  m.greenCount = greenCount;

  // Real-time counter display
  if (moveVal) {
    if (greenCount === 8) {
      moveVal.textContent = '8/8 ✓';
    } else if (reachedCount === 8) {
      moveVal.textContent = '8/8';
    } else {
      moveVal.textContent = `${reachedCount}/8`;
    }
  }
  if (isLeft && dom.stickLCircVal) {
    dom.stickLCircVal.textContent = (greenCount === 8) ? '8/8 ✓' : `${reachedCount}/8`;
  } else if (!isLeft && dom.stickRCircVal) {
    dom.stickRCircVal.textContent = (greenCount === 8) ? '8/8 ✓' : `${reachedCount}/8`;
  }

  // Diagnostic completion evaluation:
  // Handles both normal sticks (released <= 0.28) AND heavily drifting sticks (stationary at drifted rest >= 35 frames)
  if (m.hasMoved && !m.completed) {
    const moveElapsed = now - m.moveStartTime;
    const released = (dist <= 0.28) || (m.stationaryFrames >= 35);
    const settledInCenter = ((dist <= 0.22 || m.stationaryFrames >= 40) && (now - m.lastActiveMoveTime >= 1400));
    const allReached = (reachedCount === 8 && released);
    const partialSettled = (reachedCount >= 6 && settledInCenter);
    const timeoutSettled = (moveElapsed >= 8000 && released);

    if (allReached || partialSettled || timeoutSettled) {
      finishStickDiagnostic(stick);
    }
  } else if (m.completed) {
    const visitedRanges = m.zones.filter(d => d >= BENCHMARKS.STICK.RANGE_REVIEW);
    const maxRange = Math.max(...m.zones);
    m.range = parseFloat(maxRange.toFixed(3));
    m.circularity = Math.round((reachedCount / 8) * 100);

    evaluateStickOverall(stick);
  }
}

function resetStickDiagnostics(stick) {
  const m = state.stickMetrics[stick];
  m.phase = 'IDLE';
  m.completed = false;
  m.verdict = 'PENDING';
  m.silentRestSamples = [];
  m.prevRaw = null;
  m.stationaryFrames = 0;
  m.lastDropTime = 0;
  m.peakToPeak = 0;
  m.restVerdict = null;
  m.drift = null;
  m.jitter = null;
  m.zones = new Array(8).fill(0);
  m.hasMoved = false;
  m.moveStartTime = 0;
  m.lastActiveMoveTime = 0;
  m.moveGlitches = 0;
  m.moveDropouts = 0;
  m.extremeSnaps = 0;
  m.lastMotionTime = 0;
  m.moveVerdict = null;
  m.coverage = 0;
  m.greenCount = 0;
  m.circularity = null;
  m.range = null;
  m.prevMovePos = null;
  m.returnStartTime = 0;
  m.returnStabilizeStart = 0;
  m.returnSamples = [];
  m.returnTime = null;
  m.returnOffset = null;
  m.returnVerdict = null;
  m.tests = { center: null, range: null, noise: null, smoothness: null, coverage: null, circularity: null, returnToCenter: null };
  m.reviewReasons = [];
  m.failReasons = [];

  const isLeft = (stick === 'l');
  const moveItem   = isLeft ? dom.phaseLMoveItem   : dom.phaseRMoveItem;
  const moveVal    = isLeft ? dom.phaseLMoveVal    : dom.phaseRMoveVal;
  const resultItem = isLeft ? dom.phaseLResultItem : dom.phaseRResultItem;
  const resultVal  = isLeft ? dom.phaseLResultVal  : dom.phaseRResultVal;
  const badgeEl    = isLeft ? dom.stickLVerdict    : dom.stickRVerdict;

  if (moveItem) moveItem.className = 'stick-phase-item phase-active';
  if (moveVal)  moveVal.textContent = '0/8';
  if (resultItem) resultItem.className = 'stick-phase-item';
  if (resultVal)  resultVal.textContent = '—';
  if (badgeEl) {
    badgeEl.className = 'stick-verdict-badge badge-pending';
    badgeEl.textContent = t('verdictPending');
  }
  updateStickDriftPill(stick, m);
}

function evaluateStickOverall(stick) {
  const m = state.stickMetrics[stick];
  const badgeEl = stick === 'l' ? dom.stickLVerdict : dom.stickRVerdict;
  const isLeft = (stick === 'l');
  const resultItem = isLeft ? dom.phaseLResultItem : dom.phaseRResultItem;
  const resultVal  = isLeft ? dom.phaseLResultVal  : dom.phaseRResultVal;

  if (!m.completed) {
    // Immediate Live 3-Level Feedback:
    // Surface clear resting drift OR uncontrolled movement faults immediately ("Necesita reparación"),
    // and show live resting level ("Perfecto" / "Válido (drift leve)") when untouched at rest.
    if (m.restVerdict === 'FAIL' || m.moveVerdict === 'FAIL') {
      m.verdict = 'FAIL';
      const label = getStickVerdictLabel('FAIL');
      if (badgeEl) {
        badgeEl.className = 'stick-verdict-badge badge-fail';
        badgeEl.textContent = label;
      }
      if (resultItem) resultItem.className = 'stick-phase-item phase-fail';
      if (resultVal)  resultVal.textContent = label;
      updateOverallVerdict();
      return;
    }
    if (m.phase === 'IDLE' && (m.restVerdict === 'PASS' || m.restVerdict === 'REVIEW')) {
      m.verdict = m.restVerdict;
      const label = getStickVerdictLabel(m.restVerdict);
      if (badgeEl) {
        badgeEl.className = m.restVerdict === 'PASS' ? 'stick-verdict-badge badge-pass' : 'stick-verdict-badge badge-review';
        badgeEl.textContent = label;
      }
      if (resultItem) resultItem.className = `stick-phase-item phase-${m.restVerdict.toLowerCase()}`;
      if (resultVal)  resultVal.textContent = label;
      updateOverallVerdict();
      return;
    }

    if (m.phase !== 'IDLE') {
      m.verdict = 'TESTING';
      if (badgeEl) {
        badgeEl.className = 'stick-verdict-badge badge-testing';
        badgeEl.textContent = t('verdictTesting') || 'EN PRUEBA';
      }
      if (resultItem) resultItem.className = 'stick-phase-item phase-active';
      if (resultVal)  resultVal.textContent = '…';
    } else {
      m.verdict = 'PENDING';
      if (badgeEl) {
        badgeEl.className = 'stick-verdict-badge badge-pending';
        badgeEl.textContent = t('verdictPending');
      }
      if (resultItem) resultItem.className = 'stick-phase-item';
      if (resultVal)  resultVal.textContent = '—';
    }
    return;
  }

  // Authoritative Stick Verdict: derived SOLELY from Rest and Movement quality
  // Return-to-center NEVER modifies commercial pass/review/fail
  const relevantPhases = [m.restVerdict, m.moveVerdict].filter(Boolean);
  if (relevantPhases.includes('FAIL')) {
    m.verdict = 'FAIL';
  } else if (relevantPhases.includes('REVIEW')) {
    m.verdict = 'REVIEW';
  } else {
    m.verdict = 'PASS';
  }

  const label = getStickVerdictLabel(m.verdict);
  if (resultItem) {
    resultItem.className = `stick-phase-item phase-${m.verdict.toLowerCase()}`;
  }
  if (resultVal) {
    resultVal.textContent = label;
  }

  if (badgeEl) {
    if (m.verdict === 'PASS') {
      badgeEl.className = 'stick-verdict-badge badge-pass';
    } else if (m.verdict === 'REVIEW') {
      badgeEl.className = 'stick-verdict-badge badge-review';
    } else {
      badgeEl.className = 'stick-verdict-badge badge-fail';
    }
    badgeEl.textContent = label;
  }

  updateStickDriftPill(stick, m);
  updateWorkflowProgress();
  updateOverallVerdict();
}

// ─────────────────────────────────────────────────────────────
// 9. TRIGGER ANALOG DIAGNOSTICS (L2 / R2)
// ─────────────────────────────────────────────────────────────
function processTriggersData(gp) {
  if (!gp || !gp.buttons) return;

  const btnL2 = gp.buttons[6];
  const btnR2 = gp.buttons[7];

  const l2Val = typeof btnL2 === 'object' ? btnL2.value : (btnL2 ? 1 : 0);
  const r2Val = typeof btnR2 === 'object' ? btnR2.value : (btnR2 ? 1 : 0);

  // L2
  const tL = state.triggers.l2;
  tL.min = Math.min(tL.min, l2Val);
  tL.max = Math.max(tL.max, l2Val);
  tL.samples++;

  if (dom.triggerL2Val)  dom.triggerL2Val.textContent = l2Val.toFixed(2);
  if (dom.triggerL2Bar)  dom.triggerL2Bar.style.width = `${Math.round(l2Val * 100)}%`;
  if (dom.triggerL2Rest) dom.triggerL2Rest.textContent = tL.min.toFixed(3);
  if (dom.triggerL2Max)  dom.triggerL2Max.textContent  = tL.max.toFixed(2);

  // R2
  const tR = state.triggers.r2;
  tR.min = Math.min(tR.min, r2Val);
  tR.max = Math.max(tR.max, r2Val);
  tR.samples++;

  if (dom.triggerR2Val)  dom.triggerR2Val.textContent = r2Val.toFixed(2);
  if (dom.triggerR2Bar)  dom.triggerR2Bar.style.width = `${Math.round(r2Val * 100)}%`;
  if (dom.triggerR2Rest) dom.triggerR2Rest.textContent = tR.min.toFixed(3);
  if (dom.triggerR2Max)  dom.triggerR2Max.textContent  = tR.max.toFixed(2);

  // Evaluate Triggers
  evaluateTrigger('l2', tL, dom.triggerL2Status, dom.triggerL2Ramp);
  evaluateTrigger('r2', tR, dom.triggerR2Status, dom.triggerR2Ramp);

  updateTriggersSummaryBadge();
  updateWorkflowProgress();
  updateOverallVerdict();
}

function evaluateTrigger(key, trig, badgeEl, rampEl) {
  if (trig.samples < 20) return;

  let restOk = trig.min <= BENCHMARKS.TRIGGER.REST_MAX;
  let maxOk  = trig.max >= BENCHMARKS.TRIGGER.MAX_MIN;

  let verdict = 'PENDING';
  let css = 'badge-neutral';
  let text = t('verdictPending');

  if (maxOk && restOk) {
    verdict = 'PASS';
    css = 'badge-pass';
    text = t('verdictPass');
    if (rampEl) rampEl.textContent = '100% Ok';
  } else if (!restOk) {
    verdict = 'FAIL';
    css = 'badge-fail';
    text = t('verdictFail');
    if (rampEl) rampEl.textContent = 'Fallo Reposo';
  } else if (trig.max > 0.4 && !maxOk) {
    verdict = 'REVIEW';
    css = 'badge-review';
    text = t('verdictReview');
    if (rampEl) rampEl.textContent = 'No llega al 100%';
  }

  trig.verdict = verdict;
  if (badgeEl) {
    badgeEl.className = `trigger-badge ${css}`;
    badgeEl.textContent = text;
  }
}

function updateTriggersSummaryBadge() {
  const l2 = state.triggers.l2.verdict;
  const r2 = state.triggers.r2.verdict;
  const tag = dom.triggersSummaryTag;
  if (!tag) return;

  if (l2 === 'PASS' && r2 === 'PASS') {
    tag.textContent = `✓ ${t('verdictPass')}`;
    tag.style.color = 'var(--green)';
    tag.style.borderColor = 'var(--green)';
  } else if (l2 === 'FAIL' || r2 === 'FAIL') {
    tag.textContent = `✕ ${t('verdictFail')}`;
    tag.style.color = 'var(--red)';
    tag.style.borderColor = 'var(--red)';
  } else if (l2 === 'REVIEW' || r2 === 'REVIEW') {
    tag.textContent = `! ${t('verdictReview')}`;
    tag.style.color = 'var(--yellow)';
    tag.style.borderColor = 'var(--yellow)';
  } else {
    tag.textContent = t('triggersPending');
    tag.style.color = 'var(--text-muted)';
    tag.style.borderColor = 'var(--border)';
  }
}

function updateTriggersUI() {
  if (dom.triggerL2Val)  dom.triggerL2Val.textContent = '0.00';
  if (dom.triggerL2Bar)  dom.triggerL2Bar.style.width = '0%';
  if (dom.triggerL2Max)  dom.triggerL2Max.textContent = '0.00';
  if (dom.triggerL2Ramp) dom.triggerL2Ramp.textContent = '—';
  if (dom.triggerL2Status) {
    dom.triggerL2Status.className = 'trigger-badge badge-neutral';
    dom.triggerL2Status.textContent = t('verdictPending');
  }

  if (dom.triggerR2Val)  dom.triggerR2Val.textContent = '0.00';
  if (dom.triggerR2Bar)  dom.triggerR2Bar.style.width = '0%';
  if (dom.triggerR2Max)  dom.triggerR2Max.textContent = '0.00';
  if (dom.triggerR2Ramp) dom.triggerR2Ramp.textContent = '—';
  if (dom.triggerR2Status) {
    dom.triggerR2Status.className = 'trigger-badge badge-neutral';
    dom.triggerR2Status.textContent = t('verdictPending');
  }

  updateTriggersSummaryBadge();
}

// ─────────────────────────────────────────────────────────────
// 10. FULL BUTTON TESTING MATRIX & STUCK DETECTION
// ─────────────────────────────────────────────────────────────
function buildButtonChips(count) {
  if (!dom.buttonsGrid) return;
  dom.buttonsGrid.innerHTML = '';

  for (let i = 0; i < count; i++) {
    const chip = document.createElement('div');
    chip.className = 'btn-chip';
    chip.id = `btn-chip-${i}`;

    const label = getButtonLabel(state.model, i);

    chip.innerHTML = `
      <div class="btn-chip-header">
        <span class="btn-name" title="${label}">${label}</span>
        <span class="chip-check" id="btn-check-${i}">0/3</span>
      </div>
      <span class="btn-val" id="btn-val-${i}">0.00</span>
      <div class="bar-wrap">
        <div class="bar-fill" id="btn-bar-${i}" style="width: 0%;"></div>
      </div>
    `;
    dom.buttonsGrid.appendChild(chip);

    if (!state.buttonStates[i]) {
      state.buttonStates[i] = { pressed: false, clicks: 0, pressStartTime: 0, isStuck: false };
    }
  }
  updateButtonsSummaryBadge();
}

function processButtonsData(gp, now) {
  if (!gp || !gp.buttons) return;

  let validatedCount = 0;
  let stuckCount = 0;
  const total = gp.buttons.length;

  for (let i = 0; i < total; i++) {
    const b = gp.buttons[i];
    const val = typeof b === 'object' ? b.value : (b ? 1 : 0);
    const isPressed = typeof b === 'object' ? b.pressed : (val > 0.4);

    const chip = document.getElementById(`btn-chip-${i}`);
    const valEl = document.getElementById(`btn-val-${i}`);
    const barEl = document.getElementById(`btn-bar-${i}`);
    const checkEl = document.getElementById(`btn-check-${i}`);

    if (valEl) valEl.textContent = val.toFixed(2);
    if (barEl) barEl.style.width = `${Math.round(val * 100)}%`;

    if (!state.buttonStates[i]) {
      state.buttonStates[i] = { pressed: false, clicks: 0, pressStartTime: 0, isStuck: false };
    }
    const bState = state.buttonStates[i];

    // Edge Detection:
    // Rising edge: false -> true = press
    if (isPressed && !bState.pressed) {
      bState.pressed = true;
      bState.pressStartTime = now;
    }
    // Falling edge: true -> false = release (increment count ONLY on complete release cycle)
    else if (!isPressed && bState.pressed) {
      bState.pressed = false;
      bState.isStuck = false;
      // Require 3 complete cycles
      if (bState.clicks < 3) {
        bState.clicks++;
      }
    }

    // Stuck button detection (> 3.5s held down)
    if (isPressed && (now - bState.pressStartTime > 3500)) {
      bState.isStuck = true;
    }

    const isValidated = bState.clicks >= 3;

    if (chip) {
      chip.classList.toggle('pressed', isPressed);
      chip.classList.toggle('testing', bState.clicks > 0 && !isValidated);
      chip.classList.toggle('passed', isValidated);
      chip.classList.toggle('validated', isValidated);
      chip.classList.toggle('stuck', bState.isStuck);
    }
    if (checkEl) {
      if (bState.isStuck) {
        checkEl.textContent = '⚠';
        checkEl.style.color = 'var(--red)';
      } else if (isValidated) {
        checkEl.textContent = '✓';
        checkEl.style.color = '#22c55e';
      } else if (bState.clicks > 0) {
        checkEl.textContent = `${bState.clicks}/3`;
        checkEl.style.color = 'var(--cyan)';
      } else {
        checkEl.textContent = '0/3';
        checkEl.style.color = 'var(--text-muted)';
      }
    }

    if (isValidated) validatedCount++;
    if (bState.isStuck) stuckCount++;
  }

  // Update compact progress chip under controller
  if (dom.chipBtnProgress) {
    dom.chipBtnProgress.textContent = `${validatedCount} / ${total} ✓`;
  }

  updateButtonsSummaryBadge();
  updateWorkflowProgress();
  updateOverallVerdict();
}

function updateButtonsSummaryBadge() {
  if (!dom.buttonsSummaryBadge) return;
  const total = Object.keys(state.buttonStates).length;
  if (total === 0) {
    dom.buttonsSummaryBadge.textContent = '0 / 0 ✓';
    return;
  }

  let passed = 0;
  let stuck = 0;
  for (const s of Object.values(state.buttonStates)) {
    if (s.clicks >= 3) passed++;
    if (s.isStuck) stuck++;
  }

  if (stuck > 0) {
    dom.buttonsSummaryBadge.textContent = `⚠ ${stuck} Atascado(s) • ${passed}/${total} ✓`;
    dom.buttonsSummaryBadge.style.color = 'var(--red)';
  } else {
    dom.buttonsSummaryBadge.textContent = `${passed} / ${total} ✓`;
    dom.buttonsSummaryBadge.style.color = (passed === total) ? '#22c55e' : 'var(--cyan)';
  }
}

// ─────────────────────────────────────────────────────────────
// 11. ADVANCED DRIFT BENCHMARK & FULL DIAGNOSTIC SUITE
// ─────────────────────────────────────────────────────────────
function startDriftCapture() {
  resetStickDiagnostics('l');
  state.forcedStep = 3;
  startStickPhase('l', 'TESTING');
  updateWorkflowProgress();
}

function startFullSuite() {
  resetStickDiagnostics('l');
  resetStickDiagnostics('r');
  state.stickHistoryL = [];
  state.stickHistoryR = [];
  state.suite.running = true;
  state.forcedStep = null;
  if (typeof window !== 'undefined' && window.AdvancedStickDiagnostics) {
    window.AdvancedStickDiagnostics.resetAll();
  }
  startStickPhase('l', 'TESTING');
  startStickPhase('r', 'TESTING');
  updateWorkflowProgress();
}

// ─────────────────────────────────────────────────────────────
// 12. CANVAS HIGH-DPI CARTESIAN STICK RENDERING WITH 8 ZONES
// ─────────────────────────────────────────────────────────────
function drawLargeStick(canvas, rawX, rawY, isLeft, history = []) {
  if (!canvas) return;

  const stickKey = isLeft ? 'l' : 'r';
  const stickData = state.stickMetrics[stickKey] || {};
  const zones = stickData.zones || [];
  const zoomOn = !!state.centerZoom;
  const restV = stickData.restVerdict || 'NONE';
  const zoneMask = zones.map(v => (v >= BENCHMARKS.STICK.RANGE_PASS ? 2 : (v >= BENCHMARKS.STICK.RANGE_REVIEW ? 1 : 0))).join('') + '|' + zoomOn + '|' + restV;

  // Performance optimization: skip redundant canvas clear & repaint when stick, zoom & zones are static
  if (
    canvas._lastX === rawX &&
    canvas._lastY === rawY &&
    canvas._lastHistoryLen === history.length &&
    canvas._lastZoneMask === zoneMask &&
    !canvas._forceRedraw
  ) {
    return;
  }
  canvas._lastX = rawX;
  canvas._lastY = rawY;
  canvas._lastHistoryLen = history.length;
  canvas._lastZoneMask = zoneMask;
  canvas._forceRedraw = false;

  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const r = (w / 2) * 0.64;

  ctx.clearRect(0, 0, w, h);

  // ── 5× MICRO-CENTER DRIFT ZOOM MODE ─────────────────────────
  if (zoomOn) {
    const zoomScale = 5.0; // 0.20 raw radius fills the full 1.0 dial
    const dialR = r * 1.18;

    // Obsidian precision lens background
    ctx.beginPath();
    ctx.arc(cx, cy, dialR, 0, Math.PI * 2);
    ctx.fillStyle = '#0c0c0f';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = restV === 'FAIL' ? 'rgba(255, 69, 58, 0.55)' : (restV === 'REVIEW' ? 'rgba(255, 214, 10, 0.45)' : 'rgba(10, 132, 255, 0.45)');
    ctx.stroke();

    // Precision concentric drift calibration rings: 0.02, 0.05, 0.08 (PASS), 0.14 (FAIL), 0.20
    const zoomRings = [
      { v: 0.02, color: 'rgba(255,255,255,0.06)', dash: [] },
      { v: 0.05, color: 'rgba(255,255,255,0.10)', dash: [] },
      { v: BENCHMARKS.STICK.DRIFT_PASS, color: 'rgba(48, 209, 88, 0.35)', dash: [4, 4] },
      { v: BENCHMARKS.STICK.DRIFT_FAIL, color: 'rgba(255, 69, 58, 0.45)', dash: [4, 4] },
      { v: 0.20, color: 'rgba(255,255,255,0.14)', dash: [] }
    ];
    zoomRings.forEach(ring => {
      const rr = ring.v * zoomScale * r;
      if (rr <= dialR) {
        ctx.beginPath();
        ctx.setLineDash(ring.dash);
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
    });
    ctx.setLineDash([]);

    // Ring labels (dynamically reflect DRIFT_CONFIG thresholds)
    ctx.font = '600 9px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(48, 209, 88, 0.75)';
    ctx.fillText(DRIFT_CONFIG.PERFECT_DEADZONE.toFixed(2), cx + BENCHMARKS.STICK.DRIFT_PASS * zoomScale * r + 3, cy - 8);
    ctx.fillStyle = 'rgba(255, 69, 58, 0.85)';
    ctx.fillText(DRIFT_CONFIG.VALID_DEADZONE.toFixed(2), cx + BENCHMARKS.STICK.DRIFT_FAIL * zoomScale * r + 3, cy - 8);

    // Crosshair
    ctx.beginPath();
    ctx.moveTo(cx, cy - dialR + 6);
    ctx.lineTo(cx, cy + dialR - 6);
    ctx.moveTo(cx - dialR + 6, cy);
    ctx.lineTo(cx + dialR - 6, cy);
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Recent resting drift cloud (shows exact micro-oscillation / jitter cluster!)
    const cloud = stickData.silentRestSamples || [];
    if (cloud.length > 0) {
      const startIdx = Math.max(0, cloud.length - 80);
      for (let i = startIdx; i < cloud.length; i++) {
        const pt = cloud[i];
        const px = cx + Math.max(-1.15, Math.min(1.15, pt.x * zoomScale)) * r;
        const py = cy + Math.max(-1.15, Math.min(1.15, pt.y * zoomScale)) * r;
        const alpha = 0.15 + 0.55 * ((i - startIdx) / Math.max(1, cloud.length - startIdx));
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = pt.dist > BENCHMARKS.STICK.DRIFT_FAIL
          ? `rgba(255, 69, 58, ${alpha})`
          : (pt.dist > BENCHMARKS.STICK.DRIFT_PASS ? `rgba(255, 214, 10, ${alpha})` : `rgba(10, 132, 255, ${alpha})`);
        ctx.fill();
      }
    }

    // Magnified Live Vector & Puck (clamped cleanly inside lens)
    const rawDist = Math.hypot(rawX, rawY);
    const clampedZoomR = Math.min(rawDist * zoomScale, 1.15);
    const angle = Math.atan2(rawY, rawX);
    const posX = cx + Math.cos(angle) * clampedZoomR * r;
    const posY = cy + Math.sin(angle) * clampedZoomR * r;
    const puckColor = rawDist > BENCHMARKS.STICK.DRIFT_FAIL ? '#FF453A' : (rawDist > BENCHMARKS.STICK.DRIFT_PASS ? '#FFD60A' : '#0A84FF');

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(posX, posY);
    ctx.strokeStyle = puckColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(posX, posY, 8, 0, Math.PI * 2);
    ctx.fillStyle = puckColor;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(posX, posY, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    // Subtle 5x badge inside top of lens
    ctx.fillStyle = 'rgba(245, 245, 247, 0.65)';
    ctx.font = '600 10px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('5× MICRO-CENTRO', cx, cy - dialR + 18);
    return;
  }

  // ── STANDARD FULL-RANGE PRECISION DIAL ──────────────────────
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.18, 0, Math.PI * 2);
  ctx.fillStyle = '#0c0c0f';
  ctx.fill();
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = restV === 'FAIL' ? 'rgba(255, 69, 58, 0.45)' : 'rgba(255, 255, 255, 0.08)';
  ctx.stroke();

  // Concentric Grid (25%, 50%, 75%)
  [0.25, 0.50, 0.75].forEach(s => {
    ctx.beginPath();
    ctx.arc(cx, cy, r * s, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  // Solid 1.00 Standard Reference Ring
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Over-travel 1.15 Guide Ring (dashed)
  ctx.beginPath();
  ctx.setLineDash([3, 4]);
  ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.setLineDash([]);

  // Center Drift Tolerance Ring (0.08 safe / 0.14 fail)
  ctx.beginPath();
  ctx.arc(cx, cy, r * BENCHMARKS.STICK.DRIFT_PASS, 0, Math.PI * 2);
  ctx.strokeStyle = restV === 'FAIL' ? 'rgba(255, 69, 58, 0.55)' : 'rgba(48, 209, 88, 0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (restV === 'FAIL' || restV === 'REVIEW') {
    ctx.beginPath();
    ctx.arc(cx, cy, r * BENCHMARKS.STICK.DRIFT_FAIL, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 69, 58, 0.40)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Cartesian Crosshair Axes
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 1.12);
  ctx.lineTo(cx, cy + r * 1.12);
  ctx.moveTo(cx - r * 1.12, cy);
  ctx.lineTo(cx + r * 1.12, cy);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 8 Directional Zones Indicators (GREEN / YELLOW / GRAY)
  const dirLabels = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const targetDist = (w / 2) * 0.84;

  for (let i = 0; i < 8; i++) {
    const angleRad = (i * 45) * Math.PI / 180;
    const zx = cx + Math.cos(angleRad) * targetDist;
    const zy = cy + Math.sin(angleRad) * targetDist;

    const val = zones[i] || 0;
    const isGreen  = (val >= BENCHMARKS.STICK.RANGE_PASS);
    const isYellow = (!isGreen && val >= BENCHMARKS.STICK.RANGE_REVIEW);

    ctx.beginPath();
    ctx.arc(zx, zy, 11, 0, Math.PI * 2);

    if (isGreen) {
      ctx.fillStyle = 'rgba(48, 209, 88, 0.18)';
      ctx.fill();
      ctx.strokeStyle = '#30D158';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 9.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✓', zx, zy);
    } else if (isYellow) {
      ctx.fillStyle = 'rgba(255, 214, 10, 0.16)';
      ctx.fill();
      ctx.strokeStyle = '#FFD60A';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#FFE566';
      ctx.font = '600 8.5px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(dirLabels[i], zx, zy);
    } else {
      ctx.fillStyle = 'rgba(24, 24, 28, 0.90)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = 'rgba(245, 245, 247, 0.38)';
      ctx.font = '600 8px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(dirLabels[i], zx, zy);
    }
  }

  // Trace Trajectory History (clean Apple blue line)
  if (history && history.length > 1) {
    ctx.beginPath();
    for (let i = 0; i < history.length; i++) {
      const px = cx + history[i].x * r;
      const py = cy + history[i].y * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(10, 132, 255, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Live Position Vector & Puck
  const posX = cx + rawX * r;
  const posY = cy + rawY * r;
  const liveDist = Math.hypot(rawX, rawY);
  const isDriftingAlert = (restV === 'FAIL' && liveDist > BENCHMARKS.STICK.DRIFT_PASS && liveDist < 0.90);
  const puckColor = isDriftingAlert ? '#FF453A' : '#0A84FF';

  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(posX, posY);
  ctx.strokeStyle = isDriftingAlert ? 'rgba(255, 69, 58, 0.75)' : 'rgba(10, 132, 255, 0.70)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(posX, posY, 8, 0, Math.PI * 2);
  ctx.fillStyle = puckColor;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(posX, posY, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
}

// ─────────────────────────────────────────────────────────────
// 12B. DUAL-RUMBLE HAPTIC MOTOR TEST
// ─────────────────────────────────────────────────────────────
function triggerRumbleTest() {
  const gps = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = state.activeGpIndex !== null ? gps[state.activeGpIndex] : null;
  if (!gp) return;

  const act = gp.vibrationActuator || (gp.hapticActuators && gp.hapticActuators[0]);
  if (!act || typeof act.playEffect !== 'function') {
    if (dom.btnRumbleTest) {
      const prev = dom.btnRumbleTest.textContent;
      dom.btnRumbleTest.textContent = 'N/A';
      setTimeout(() => { dom.btnRumbleTest.textContent = prev; }, 1200);
    }
    return;
  }

  if (dom.btnRumbleTest) dom.btnRumbleTest.classList.add('active');
  // Pulse Left (Heavy) then Right (Light)
  act.playEffect('dual-rumble', {
    startDelay: 0,
    duration: 320,
    weakMagnitude: 0.0,
    strongMagnitude: 0.85
  }).then(() => {
    return act.playEffect('dual-rumble', {
      startDelay: 80,
      duration: 320,
      weakMagnitude: 0.85,
      strongMagnitude: 0.0
    });
  }).catch(() => {}).finally(() => {
    if (dom.btnRumbleTest) dom.btnRumbleTest.classList.remove('active');
  });
}

// ─────────────────────────────────────────────────────────────
// 13. RAW INPUT TECHNICAL DIAGNOSTICS (DRAWER)
// ─────────────────────────────────────────────────────────────
function updateRawDiagnostics(gp) {
  if (!gp || !state.rawAccordionOpen) return;
  if (dom.rawId && dom.rawId.textContent !== gp.id) dom.rawId.textContent = gp.id || '—';
  if (dom.rawIndex && dom.rawIndex.textContent !== String(gp.index)) dom.rawIndex.textContent = String(gp.index);
  if (dom.rawMapping && dom.rawMapping.textContent !== (gp.mapping || 'non-standard')) dom.rawMapping.textContent = gp.mapping || 'non-standard';
  if (dom.rawTotalBtns && dom.rawTotalBtns.textContent !== String(gp.buttons.length)) dom.rawTotalBtns.textContent = String(gp.buttons.length);
  if (dom.rawTotalAxes && dom.rawTotalAxes.textContent !== String(gp.axes.length)) dom.rawTotalAxes.textContent = String(gp.axes.length);

  // Raw Axes list: cached elements to prevent DOM destruction / GC thrashing on every frame
  if (dom.rawAxesList) {
    if (!state._rawAxesEls || state._rawAxesEls.length !== gp.axes.length) {
      dom.rawAxesList.innerHTML = '';
      state._rawAxesEls = [];
      for (let i = 0; i < gp.axes.length; i++) {
        const row = document.createElement('div');
        row.className = 'raw-axis-row';
        row.innerHTML = `
          <span class="raw-axis-tag">Axis ${i}:</span>
          <span class="raw-axis-val">0.000</span>
          <div class="raw-axis-bar-bg">
            <div class="raw-axis-bar-fill" style="width:50%;"></div>
          </div>
        `;
        dom.rawAxesList.appendChild(row);
        state._rawAxesEls.push({
          valEl: row.querySelector('.raw-axis-val'),
          fillEl: row.querySelector('.raw-axis-bar-fill'),
          lastVal: null,
        });
      }
    }
    for (let i = 0; i < gp.axes.length; i++) {
      const val = gp.axes[i] || 0;
      const elObj = state._rawAxesEls[i];
      if (elObj && (elObj.lastVal === null || Math.abs(elObj.lastVal - val) > 0.001)) {
        elObj.lastVal = val;
        const pct = Math.round(((val + 1) / 2) * 100);
        elObj.valEl.textContent = (val >= 0 ? '+' : '') + val.toFixed(3);
        elObj.fillEl.style.width = pct + '%';
      }
    }
  }

  // Raw Buttons list: cached elements
  if (dom.rawButtonsList) {
    if (!state._rawBtnEls || state._rawBtnEls.length !== gp.buttons.length) {
      dom.rawButtonsList.innerHTML = '';
      state._rawBtnEls = [];
      for (let i = 0; i < gp.buttons.length; i++) {
        const row = document.createElement('div');
        row.className = 'raw-btn-row';
        row.innerHTML = `
          <span class="raw-btn-tag">Btn ${i}:</span>
          <span class="raw-btn-val">0.00</span>
          <div class="raw-btn-indicator"></div>
        `;
        dom.rawButtonsList.appendChild(row);
        state._rawBtnEls.push({
          valEl: row.querySelector('.raw-btn-val'),
          indEl: row.querySelector('.raw-btn-indicator'),
          lastVal: null,
          lastOn: null,
        });
      }
    }
    for (let i = 0; i < gp.buttons.length; i++) {
      const b = gp.buttons[i];
      const val = typeof b === 'object' ? b.value : (b ? 1 : 0);
      const on = typeof b === 'object' ? b.pressed : (val > 0.5);
      const elObj = state._rawBtnEls[i];
      if (elObj) {
        if (elObj.lastVal === null || Math.abs(elObj.lastVal - val) > 0.005) {
          elObj.lastVal = val;
          elObj.valEl.textContent = val.toFixed(2);
        }
        if (elObj.lastOn !== on) {
          elObj.lastOn = on;
          elObj.indEl.classList.toggle('on', on);
        }
      }
    }
  }
}

// ─────────────────────────────────────────────────────────────
// 14. PHOTO OVERLAY & REAL-TIME CONTROLS FEEDBACK
// ─────────────────────────────────────────────────────────────
function buildPhotoOverlay(model) {
  const allProfiles = (typeof CONTROLLER_PROFILES !== 'undefined' && CONTROLLER_PROFILES)
    || (typeof window !== 'undefined' && window.CONTROLLER_PROFILES)
    || {};
  const profile = allProfiles[model] || allProfiles['generic'] || { controls: {} };

  if (dom.photoOverlaySvg) {
    dom.photoOverlaySvg.setAttribute('viewBox', profile.viewBox || '0 0 1024 1024');
    dom.photoOverlaySvg.setAttribute('preserveAspectRatio', 'none');
  }
  fitPhotoStage();

  let svgHtml = `
    <defs>
      <filter id="photo-glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="8" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  `;

  if (profile.lightbar) {
    const lb = profile.lightbar;
    svgHtml += `<rect id="photo-lightbar" x="${lb.x}" y="${lb.y}" width="${lb.w}" height="${lb.h}" rx="${lb.rx || 4}" class="photo-lightbar" />`;
  }

  if (profile.controls) {
    for (const [idxStr, c] of Object.entries(profile.controls)) {
      const i = parseInt(idxStr, 10);
      const title = c.name || `Botón ${i}`;
      const isAnalogTrig = !!c.isAnalog;

      if (c.type === 'circle') {
        svgHtml += `<circle id="photo-btn-${i}" cx="${c.cx}" cy="${c.cy}" r="${c.r}" class="photo-btn" data-btn="${i}" data-title="${title}"><title>${title}</title></circle>`;
      } else if (c.type === 'rect') {
        svgHtml += `<rect id="photo-btn-${i}" x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="${c.rx || 8}" class="photo-btn" data-btn="${i}" data-title="${title}"><title>${title}</title></rect>`;
      } else if (c.type === 'trigger') {
        svgHtml += `<rect id="photo-btn-${i}" x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="${c.rx || 10}" class="photo-btn photo-trigger" data-btn="${i}" data-analog="${isAnalogTrig}" data-title="${title}"><title>${title}</title></rect>`;
      } else if (c.type === 'pill') {
        svgHtml += `<ellipse id="photo-btn-${i}" cx="${c.cx}" cy="${c.cy}" rx="${c.rx}" ry="${c.ry}" class="photo-btn photo-pill" data-btn="${i}" data-title="${title}"><title>${title}</title></ellipse>`;
      } else if (c.type === 'dpad') {
        const x = c.cx - (c.w / 2);
        const y = c.cy - (c.h / 2);
        svgHtml += `<rect id="photo-btn-${i}" x="${x}" y="${y}" width="${c.w}" height="${c.h}" rx="6" class="photo-btn photo-dpad" data-btn="${i}" data-dir="${c.dir || ''}" data-title="${title}"><title>${title}</title></rect>`;
      } else if (c.type === 'stick') {
        const stickId = (i === 10) ? 'photo-stick-l' : 'photo-stick-r';
        svgHtml += `
          <circle id="photo-btn-${i}" cx="${c.cx}" cy="${c.cy}" r="${c.r}" class="photo-btn photo-stick" data-btn="${i}" stroke-dasharray="4 4" data-title="${title}"><title>${title}</title></circle>
          <circle id="${stickId}" cx="${c.cx}" cy="${c.cy}" r="${c.r * 0.55}" class="photo-stick-puck" style="transform-origin:${c.cx}px ${c.cy}px;" />
        `;
      }
    }
  }

  if (dom.photoOverlaySvg) {
    dom.photoOverlaySvg.innerHTML = svgHtml;
  }

  state.photoBtns = {};
  for (let i = 0; i <= 20; i++) {
    const el = document.getElementById(`photo-btn-${i}`);
    if (el) {
      state.photoBtns[i] = el;
      // Re-apply passed / stuck status if already checked
      const bState = state.buttonStates[i];
      if (bState) {
        if (bState.isStuck) el.classList.add('stuck');
        else if (bState.clicks >= 3) el.classList.add('passed');
      }
    }
  }
  state.photoStickL   = document.getElementById('photo-stick-l');
  state.photoStickR   = document.getElementById('photo-stick-r');
  state.photoLightbar = document.getElementById('photo-lightbar');

  if (typeof OVERLAY_CALIBRATION_MODE !== 'undefined' && OVERLAY_CALIBRATION_MODE) {
    initOverlayCalibration(model, profile);
  }
}

// ─────────────────────────────────────────────────────────────
// DEVELOPER OVERLAY CALIBRATION TOOL
// Set OVERLAY_CALIBRATION_MODE = true in console or config to enable
// ─────────────────────────────────────────────────────────────
let OVERLAY_CALIBRATION_MODE = false;

function initOverlayCalibration(model, profile) {
  let hud = document.getElementById('calibration-hud');
  if (!hud) {
    hud = document.createElement('div');
    hud.id = 'calibration-hud';
    hud.style.cssText = 'position:fixed;bottom:16px;left:16px;background:rgba(10,14,23,0.95);border:1px solid #00e5ff;color:#fff;padding:12px;border-radius:8px;font-family:monospace;font-size:12px;z-index:999999;box-shadow:0 8px 24px rgba(0,0,0,0.8);max-width:320px;';
    hud.innerHTML = `
      <div style="font-weight:bold;color:#00e5ff;margin-bottom:6px;">🛠 Overlay Calibration (${model})</div>
      <div id="calib-selected" style="color:#aaa;margin-bottom:6px;">Click any button hotspot to select</div>
      <div id="calib-coords" style="color:#22c55e;margin-bottom:8px;">-</div>
      <div style="display:flex;gap:6px;">
        <button id="calib-btn-copy" style="background:#00e5ff;color:#000;border:none;padding:4px 8px;border-radius:4px;cursor:pointer;font-weight:bold;">Copy JSON</button>
        <button id="calib-btn-log" style="background:#334155;color:#fff;border:none;padding:4px 8px;border-radius:4px;cursor:pointer;">Log Profile</button>
      </div>
      <div style="font-size:10px;color:#64748b;margin-top:6px;">Arrows: 1px | Shift+Arrows: 5px</div>
    `;
    document.body.appendChild(hud);

    document.getElementById('calib-btn-copy').addEventListener('click', () => {
      navigator.clipboard.writeText(JSON.stringify(profile.controls, null, 2));
      alert('Profile controls copied to clipboard!');
    });
    document.getElementById('calib-btn-log').addEventListener('click', () => {
      console.log('CONTROLLER_PROFILES["' + model + '"]:', profile);
    });
  }

  let selectedIdx = null;

  function updateHud() {
    const selEl = document.getElementById('calib-selected');
    const coordEl = document.getElementById('calib-coords');
    if (selectedIdx === null || !profile.controls[selectedIdx]) {
      if (selEl) selEl.textContent = 'Click any button hotspot to select';
      if (coordEl) coordEl.textContent = '-';
      return;
    }
    const c = profile.controls[selectedIdx];
    if (selEl) selEl.textContent = `[${selectedIdx}] ${c.name || 'Btn'}`;
    if (coordEl) {
      if (c.cx !== undefined) {
        coordEl.textContent = `cx: ${c.cx}, cy: ${c.cy}` + (c.r ? `, r: ${c.r}` : (c.rx ? `, rx: ${c.rx}, ry: ${c.ry}` : ''));
      } else {
        coordEl.textContent = `x: ${c.x}, y: ${c.y}, w: ${c.w}, h: ${c.h}`;
      }
    }
  }

  for (const [idxStr, c] of Object.entries(profile.controls)) {
    const el = document.getElementById(`photo-btn-${idxStr}`);
    if (el) {
      el.style.pointerEvents = 'auto';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedIdx = parseInt(idxStr, 10);
        document.querySelectorAll('.photo-btn').forEach(b => b.style.outline = 'none');
        el.style.outline = '2px dashed #ffff00';
        updateHud();
      });
    }
  }

  window.onkeydown = (e) => {
    if (!OVERLAY_CALIBRATION_MODE || selectedIdx === null) return;
    const c = profile.controls[selectedIdx];
    if (!c) return;
    const step = e.shiftKey ? 5 : 1;
    let dx = 0, dy = 0;
    if (e.key === 'ArrowLeft') dx = -step;
    else if (e.key === 'ArrowRight') dx = step;
    else if (e.key === 'ArrowUp') dy = -step;
    else if (e.key === 'ArrowDown') dy = step;
    else return;

    e.preventDefault();
    if (c.cx !== undefined) {
      c.cx += dx;
      c.cy += dy;
    } else {
      c.x += dx;
      c.y += dy;
    }
    buildPhotoOverlay(model);
    const newEl = document.getElementById(`photo-btn-${selectedIdx}`);
    if (newEl) newEl.style.outline = '2px dashed #ffff00';
    updateHud();
  };
}

function highlightActiveOverlay(gp, axes) {
  if (!gp) return;

  for (let i = 0; i < gp.buttons.length; i++) {
    const b = gp.buttons[i];
    const val = typeof b === 'object' ? b.value : (b ? 1 : 0);
    const isPressed = typeof b === 'object' ? b.pressed : (val > 0.4);
    const el = state.photoBtns[i];
    const bState = state.buttonStates[i];

    if (el) {
      if (el._wasPressed !== isPressed) {
        el._wasPressed = isPressed;
        if (isPressed) {
          el.classList.add('pressed');
        } else {
          el.classList.remove('pressed');
        }
      }

      if (bState) {
        const isStuck = !!bState.isStuck;
        const isPassed = bState.clicks >= 3;
        if (el._wasStuck !== isStuck || el._wasPassed !== isPassed) {
          el._wasStuck = isStuck;
          el._wasPassed = isPassed;
          if (isStuck) {
            el.classList.add('stuck');
            el.classList.remove('passed');
          } else if (isPassed) {
            el.classList.add('passed');
            el.classList.remove('stuck');
          } else {
            el.classList.remove('stuck', 'passed');
          }
        }
      }
    }
  }

  // Move stick pucks on photo overlay (with threshold to avoid micro-recalculation)
  if (state.photoStickL) {
    const tx = axes.lx * 20;
    const ty = axes.ly * 20;
    if (state._lastPuckLTx === undefined || Math.abs(state._lastPuckLTx - tx) > 0.05 || Math.abs(state._lastPuckLTy - ty) > 0.05) {
      state._lastPuckLTx = tx;
      state._lastPuckLTy = ty;
      state.photoStickL.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px)`;
    }
    const btn10 = gp.buttons[10];
    const isL3 = btn10 ? (typeof btn10 === 'object' ? btn10.pressed : btn10 > 0.5) : false;
    if (state._lastL3Pressed !== isL3) {
      state._lastL3Pressed = isL3;
      state.photoStickL.classList.toggle('pressed', isL3);
    }
  }
  if (state.photoStickR) {
    const tx = axes.rx * 20;
    const ty = axes.ry * 20;
    if (state._lastPuckRTx === undefined || Math.abs(state._lastPuckRTx - tx) > 0.05 || Math.abs(state._lastPuckRTy - ty) > 0.05) {
      state._lastPuckRTx = tx;
      state._lastPuckRTy = ty;
      state.photoStickR.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px)`;
    }
    const btn11 = gp.buttons[11];
    const isR3 = btn11 ? (typeof btn11 === 'object' ? btn11.pressed : btn11 > 0.5) : false;
    if (state._lastR3Pressed !== isR3) {
      state._lastR3Pressed = isR3;
      state.photoStickR.classList.toggle('pressed', isR3);
    }
  }
}

function resolveModel() {
  const choice = dom.modelSelect ? dom.modelSelect.value : 'auto';
  if (choice !== 'auto') {
    state.model = choice;
    if (dom.emptyStateView) dom.emptyStateView.style.display = 'none';
    if (dom.photoViewBox) dom.photoViewBox.style.display   = 'flex';
    if (dom.ctrlBottomChip) dom.ctrlBottomChip.style.display = 'flex';
  } else {
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = state.activeGpIndex !== null ? gamepads[state.activeGpIndex] : null;
    state.model = gp ? detectControllerModel(gp.id, gp.mapping) : 'ps4';
    if (!gp) {
      if (dom.emptyStateView) dom.emptyStateView.style.display = 'flex';
      if (dom.photoViewBox) dom.photoViewBox.style.display   = 'none';
      if (dom.ctrlBottomChip) dom.ctrlBottomChip.style.display = 'none';
    }
  }

  if (dom.chipModelName) {
    dom.chipModelName.textContent = getControllerFriendlyName(state.model);
  }

  // Load photo
  if (dom.photoImg) {
    const imgName = (state.model === 'xbox' || state.model === 'xbox-one')
      ? 'xbox-one'
      : (state.model === 'generic' ? 'ps4' : state.model);
    dom.photoImg.src = `assets/controllers/${imgName}.png`;
  }
  buildPhotoOverlay(state.model);
  fitPhotoStage();
}

// ─────────────────────────────────────────────────────────────
// 15. GUIDED WORKFLOW PROGRESSION & REAL-TIME CERTIFICATION
// ─────────────────────────────────────────────────────────────
function updateWorkflowProgress() {
  if (state.activeGpIndex === null) {
    // Empty state
    if (dom.stepBtn)    { dom.stepBtn.className = 'step-chip'; if (dom.checkBtn) dom.checkBtn.textContent = '○'; }
    if (dom.stepTrig)   { dom.stepTrig.className = 'step-chip'; if (dom.checkTrig) dom.checkTrig.textContent = '○'; }
    if (dom.stepStickL) { dom.stepStickL.className = 'step-chip'; if (dom.checkStickL) dom.checkStickL.textContent = '○'; }
    if (dom.stepStickR) { dom.stepStickR.className = 'step-chip'; if (dom.checkStickR) dom.checkStickR.textContent = '○'; }
    if (dom.stepCert)   { dom.stepCert.className = 'step-chip'; if (dom.checkCert) dom.checkCert.textContent = '○'; }

    if (dom.guidedInstructionText) {
      dom.guidedInstructionText.textContent = t('emptyStateConnectMsg');
    }
    return;
  }

  const totalBtns = Object.keys(state.buttonStates).length || 16;
  const passedBtns = Object.values(state.buttonStates).filter(b => b.clicks >= 3).length;
  const stuckBtns = Object.values(state.buttonStates).filter(b => b.isStuck).length;
  const buttonsDone = (totalBtns > 0 && passedBtns >= totalBtns && stuckBtns === 0);

  const tL = state.triggers.l2;
  const tR = state.triggers.r2;
  const triggersDone = (tL.verdict === 'PASS' && tR.verdict === 'PASS') || (tL.max >= 0.94 && tR.max >= 0.94);

  const sl = state.stickMetrics.l;
  const sr = state.stickMetrics.r;
  const stickLDone = (sl.completed === true);
  const stickRDone = (sr.completed === true);

  const certDone = buttonsDone && triggersDone && stickLDone && stickRDone;

  // Determine current active step
  let activeStep = 1;
  if (state.forcedStep) {
    if (state.forcedStep === 3 && stickLDone && !stickRDone) {
      state.forcedStep = 4;
      if (sr.phase === 'IDLE') startStickPhase('r', 'TESTING');
    } else if (state.forcedStep === 4 && stickRDone && stickLDone) {
      state.forcedStep = 5;
      state.suite.running = false;
    }
    activeStep = state.forcedStep;
  } else if (!buttonsDone) {
    activeStep = 1;
  } else if (!triggersDone) {
    activeStep = 2;
  } else if (!stickLDone) {
    activeStep = 3;
    if (sl.phase === 'IDLE') startStickPhase('l', 'TESTING');
  } else if (!stickRDone) {
    activeStep = 4;
    if (sr.phase === 'IDLE') startStickPhase('r', 'TESTING');
  } else {
    activeStep = 5;
  }

  // Step 1: Buttons
  if (dom.stepBtn) {
    dom.stepBtn.className = buttonsDone ? 'step-chip passed' : (activeStep === 1 ? 'step-chip active' : 'step-chip');
    if (dom.checkBtn) dom.checkBtn.textContent = buttonsDone ? '✓' : '○';
  }
  // Step 2: Triggers
  if (dom.stepTrig) {
    dom.stepTrig.className = triggersDone ? 'step-chip passed' : (activeStep === 2 ? 'step-chip active' : 'step-chip');
    if (dom.checkTrig) dom.checkTrig.textContent = triggersDone ? '✓' : '○';
  }
  // Step 3: Stick L (Separate completion from verdict so user is never trapped)
  if (dom.stepStickL) {
    dom.stepStickL.className = stickLDone ? 'step-chip passed' : (activeStep === 3 ? 'step-chip active' : 'step-chip');
    if (dom.checkStickL) {
      dom.checkStickL.textContent = stickLDone ? (sl.verdict === 'PASS' ? '✓' : (sl.verdict === 'REVIEW' ? '!' : '✕')) : '○';
    }
  }
  // Step 4: Stick R
  if (dom.stepStickR) {
    dom.stepStickR.className = stickRDone ? 'step-chip passed' : (activeStep === 4 ? 'step-chip active' : 'step-chip');
    if (dom.checkStickR) {
      dom.checkStickR.textContent = stickRDone ? (sr.verdict === 'PASS' ? '✓' : (sr.verdict === 'REVIEW' ? '!' : '✕')) : '○';
    }
  }
  // Step 5: Cert
  if (dom.stepCert) {
    dom.stepCert.className = certDone ? 'step-chip passed' : (activeStep === 5 ? 'step-chip active' : 'step-chip');
    if (dom.checkCert) dom.checkCert.textContent = certDone ? '✓' : '○';
  }

  // Dynamic instruction banner (Clean, concise, multilingual)
  if (dom.guidedInstructionText) {
    if (activeStep === 1) {
      dom.guidedInstructionText.textContent = `${t('instructionStep1')} (${passedBtns}/${totalBtns})`;
    } else if (activeStep === 2) {
      dom.guidedInstructionText.textContent = t('instructionStep2');
    } else if (activeStep === 3) {
      if (sl.phase === 'TESTING' || sl.phase === 'MOVE' || sl.phase === 'REST') {
        const countTxt = (sl.greenCount === 8) ? '8/8 ✓' : `${sl.coverage || 0}/8`;
        dom.guidedInstructionText.textContent = `${t('stickLeftLabel')} — ${t('promptStickMove')} (${countTxt})`;
      } else {
        dom.guidedInstructionText.textContent = t('instructionStep3');
      }
    } else if (activeStep === 4) {
      if (sr.phase === 'TESTING' || sr.phase === 'MOVE' || sr.phase === 'REST') {
        const countTxt = (sr.greenCount === 8) ? '8/8 ✓' : `${sr.coverage || 0}/8`;
        dom.guidedInstructionText.textContent = `${t('stickRightLabel')} — ${t('promptStickMove')} (${countTxt})`;
      } else {
        dom.guidedInstructionText.textContent = t('instructionStep4');
      }
    } else {
      dom.guidedInstructionText.textContent = t('instructionStep5');
    }
  }
}

// ─────────────────────────────────────────────────────────────
// 15. AUTHORITATIVE QUALITY CERTIFICATION & WORKFLOW
// ─────────────────────────────────────────────────────────────
function calculateAuthoritativeOverallVerdict() {
  const sl = state.stickMetrics.l;
  const sr = state.stickMetrics.r;
  const tL = state.triggers.l2;
  const tR = state.triggers.r2;

  const totalBtns = Object.keys(state.buttonStates).length || 16;
  const passedBtns = Object.values(state.buttonStates).filter(b => b.clicks >= 3).length;
  const stuckBtns = Object.values(state.buttonStates).filter(b => b.isStuck).length;

  let btnVerdict = 'PENDING';
  if (stuckBtns > 0) {
    btnVerdict = 'FAIL';
  } else if (totalBtns > 0 && passedBtns >= totalBtns) {
    btnVerdict = 'PASS';
  } else if (passedBtns > 0) {
    btnVerdict = 'TESTING';
  }

  // Check Failures first
  if (sl.verdict === 'FAIL' || sr.verdict === 'FAIL' || tL.verdict === 'FAIL' || tR.verdict === 'FAIL' || btnVerdict === 'FAIL') {
    return 'FAIL';
  }

  // Only triggers trigger REVIEW; sticks at 'REVIEW' represent "Válido (drift leve)" (playable for second-hand sale)
  if (tL.verdict === 'REVIEW' || tR.verdict === 'REVIEW') {
    return 'REVIEW';
  }

  // Check all PASS (both Perfecto and Válido sticks are commercially playable PASS)
  const triggersPassed = (tL.verdict === 'PASS' || tL.samples < 2) && (tR.verdict === 'PASS' || tR.samples < 2);
  const stickLPlayable = (sl.verdict === 'PASS' || sl.verdict === 'REVIEW');
  const stickRPlayable = (sr.verdict === 'PASS' || sr.verdict === 'REVIEW');
  if (btnVerdict === 'PASS' && triggersPassed && stickLPlayable && stickRPlayable) {
    return 'PASS';
  }

  // If any testing is happening
  if (passedBtns > 0 || sl.verdict === 'TESTING' || sr.verdict === 'TESTING' || btnVerdict === 'TESTING') {
    return 'TESTING';
  }

  return 'PENDING';
}

function updateOverallVerdict() {
  const overall = calculateAuthoritativeOverallVerdict();
  state.overallVerdict = overall;

  let stampText = t('verdictPending');
  let stampClass = 'stamp-pending';

  if (overall === 'FAIL') {
    stampText = `✕ ${t('verdictFail')}`;
    stampClass = 'stamp-fail';
  } else if (overall === 'REVIEW') {
    stampText = `! ${t('verdictReview')}`;
    stampClass = 'stamp-review';
  } else if (overall === 'PASS') {
    stampText = `✓ ${t('verdictPass')}`;
    stampClass = 'stamp-pass';
  } else if (overall === 'TESTING') {
    stampText = `⏳ ${t('verdictTesting') || 'EN PRUEBA'}`;
    stampClass = 'stamp-pending';
  }

  if (dom.overallVerdictStamp) {
    dom.overallVerdictStamp.className = `verdict-stamp ${stampClass}`;
    dom.overallVerdictStamp.textContent = stampText;
  }
}

// ─────────────────────────────────────────────────────────────
// 16. PERSISTENCE & HISTORY STORE (DiagnosticStore)
// ─────────────────────────────────────────────────────────────
const DiagnosticStore = {
  KEY: 'gamepad_diagnostics_records',

  getAll() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  },

  save(record) {
    const list = this.getAll();
    list.unshift(record);
    if (list.length > 100) list.pop(); // Keep last 100
    try {
      localStorage.setItem(this.KEY, JSON.stringify(list));
    } catch (e) {}
    return record;
  },

  delete(id) {
    let list = this.getAll();
    list = list.filter(r => r.id !== id);
    try {
      localStorage.setItem(this.KEY, JSON.stringify(list));
    } catch (e) {}
  },

  clear() {
    try {
      localStorage.removeItem(this.KEY);
    } catch (e) {}
  }
};

function saveCurrentSessionDiagnostic() {
  const itemCode = (dom.itemCodeInput && dom.itemCodeInput.value ? dom.itemCodeInput.value : '18427').trim();
  const dateStr = new Date().toLocaleString();

  const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = state.activeGpIndex !== null ? gamepads[state.activeGpIndex] : null;
  const devName = gp ? gp.id : 'Mando Genérico';

  const sl = state.stickMetrics.l;
  const sr = state.stickMetrics.r;
  const tL = state.triggers.l2;
  const tR = state.triggers.r2;

  const totalBtns = Object.keys(state.buttonStates).length || 16;
  const passedBtns = Object.values(state.buttonStates).filter(b => b.clicks >= 3).length;
  const stuckBtns = Object.values(state.buttonStates).filter(b => b.isStuck).length;
  const btnVerdict = stuckBtns > 0 ? 'FAIL' : (passedBtns >= totalBtns ? 'PASS' : 'REVIEW');

  // Authoritative Overall Verdict
  const overall = calculateAuthoritativeOverallVerdict();

  const record = {
    id: 'DIAG-' + Date.now(),
    itemCode,
    date: dateStr,
    timestamp: Date.now(),
    device: devName,
    profile: state.model,
    stickL: { 
      drift: sl.drift, 
      jitter: sl.jitter, 
      coverage: sl.coverage, 
      circularity: sl.circularity, 
      range: sl.range, 
      returnTime: sl.returnTime, 
      verdict: sl.verdict 
    },
    stickR: { 
      drift: sr.drift, 
      jitter: sr.jitter, 
      coverage: sr.coverage, 
      circularity: sr.circularity, 
      range: sr.range, 
      returnTime: sr.returnTime, 
      verdict: sr.verdict 
    },
    triggers: { l2Verdict: tL.verdict, r2Verdict: tR.verdict },
    buttons: { passed: passedBtns, total: totalBtns, stuck: stuckBtns, verdict: btnVerdict },
    overallVerdict: overall
  };

  DiagnosticStore.save(record);
  alert(`${t('savedSuccess')} ${itemCode}\nResultado: ${overall}`);
}

function renderHistoryTable(filter = '') {
  const records = DiagnosticStore.getAll();
  const f = filter.toLowerCase();

  let filtered = records;
  if (f) {
    filtered = records.filter(r => 
      (r.itemCode && String(r.itemCode).toLowerCase().includes(f)) ||
      (r.device && String(r.device).toLowerCase().includes(f)) ||
      (r.id && String(r.id).toLowerCase().includes(f))
    );
  }

  if (!dom.historyTableBody) return;
  dom.historyTableBody.innerHTML = '';

  if (filtered.length === 0) {
    dom.historyTableBody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--text-muted);padding:14px;">No hay diagnósticos guardados</td></tr>`;
    return;
  }

  filtered.forEach(r => {
    const tr = document.createElement('tr');
    const safeItemCode = escapeHtml(r.itemCode || '—');
    const safeDate = escapeHtml(r.date || '—');
    const safeDevice = escapeHtml(r.device || '—');
    const sl = r.stickL || {};
    const sr = r.stickR || {};
    const trigs = r.triggers || {};
    const btns = r.buttons || {};
    const safeLVerdict = escapeHtml(sl.verdict || '—');
    const safeRVerdict = escapeHtml(sr.verdict || '—');
    const safeL2Verdict = escapeHtml(trigs.l2Verdict || '—');
    const safeBtns = escapeHtml(`${btns.passed || 0}/${btns.total || 0}`);
    const safeOverall = escapeHtml(r.overallVerdict || '—');
    const safeId = escapeHtml(r.id || '');

    tr.innerHTML = `
      <td><strong>${safeItemCode}</strong></td>
      <td>${safeDate}</td>
      <td style="max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${safeDevice}">${safeDevice}</td>
      <td><span class="stick-verdict-badge badge-${(sl.verdict || 'pending').toLowerCase()}">${safeLVerdict}</span></td>
      <td><span class="stick-verdict-badge badge-${(sr.verdict || 'pending').toLowerCase()}">${safeRVerdict}</span></td>
      <td><span class="stick-verdict-badge badge-${(trigs.l2Verdict || 'pending').toLowerCase()}">${safeL2Verdict}</span></td>
      <td>${safeBtns}</td>
      <td><span class="stick-verdict-badge badge-${(r.overallVerdict || 'pending').toLowerCase()}">${safeOverall}</span></td>
      <td>
        <button class="mini-btn btn-history-print" data-record-id="${safeId}" title="Imprimir este informe">🖨</button>
        <button class="mini-btn-danger btn-history-delete" data-record-id="${safeId}" title="Eliminar">✕</button>
      </td>
    `;
    dom.historyTableBody.appendChild(tr);
  });
}

// Bind delegation listener on dom.historyTableBody once
if (dom.historyTableBody && !dom.historyTableBody._hasActionListener) {
  dom.historyTableBody._hasActionListener = true;
  dom.historyTableBody.addEventListener('click', (e) => {
    const printBtn = e.target.closest('.btn-history-print');
    if (printBtn && printBtn.dataset.recordId) {
      window.printSavedRecord(printBtn.dataset.recordId);
      return;
    }
    const delBtn = e.target.closest('.btn-history-delete');
    if (delBtn && delBtn.dataset.recordId) {
      window.deleteSavedRecord(delBtn.dataset.recordId);
    }
  });
}

window.printSavedRecord = function(id) {
  const records = DiagnosticStore.getAll();
  const r = records.find(rec => rec.id === id);
  if (!r) return;
  state._printingSavedRecord = true;
  populatePrintReport(r);
  window.print();
  setTimeout(() => { state._printingSavedRecord = false; }, 500);
};

window.deleteSavedRecord = function(id) {
  if (confirm('¿Eliminar este registro del historial?')) {
    DiagnosticStore.delete(id);
    renderHistoryTable(dom.historySearchInput ? dom.historySearchInput.value : '');
  }
};

// ─────────────────────────────────────────────────────────────
// 17. A4 PRINTABLE REPORT GENERATOR & SVG BARCODE
// ─────────────────────────────────────────────────────────────
function generateSvgBarcode(code) {
  const clean = String(code).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  let bars = '';
  let x = 10;
  for (let i = 0; i < clean.length; i++) {
    const charCode = clean.charCodeAt(i);
    const pattern = [(charCode % 3) + 1, ((charCode >> 1) % 2) + 1, ((charCode >> 2) % 3) + 1, 2];
    pattern.forEach((w, idx) => {
      if (idx % 2 === 0) {
        bars += `<rect x="${x}" y="5" width="${w * 1.5}" height="35" fill="#000" />`;
      }
      x += w * 2.2;
    });
  }
  return `<svg width="${x + 10}" height="45" xmlns="http://www.w3.org/2000/svg">
    <rect x="2" y="5" width="2" height="35" fill="#000"/>
    <rect x="6" y="5" width="2" height="35" fill="#000"/>
    ${bars}
    <rect x="${x}" y="5" width="2" height="35" fill="#000"/>
    <rect x="${x + 4}" y="5" width="2" height="35" fill="#000"/>
  </svg>`;
}

function populatePrintReport(record) {
  const itemCode = record ? record.itemCode : ((dom.itemCodeInput && dom.itemCodeInput.value) || '18427').trim();
  const dateStr  = record ? record.date : new Date().toLocaleString();
  const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = state.activeGpIndex !== null ? gamepads[state.activeGpIndex] : null;
  const devName  = record ? record.device : (gp ? gp.id : 'Mando Genérico');
  const profile  = record ? record.profile : state.model;

  if (dom.printBarcodeSvg)  dom.printBarcodeSvg.innerHTML = generateSvgBarcode(itemCode);
  if (dom.printBarcodeText) dom.printBarcodeText.textContent = `ART-${itemCode}`;
  if (dom.printItemCode)    dom.printItemCode.textContent = itemCode;
  if (dom.printDate)        dom.printDate.textContent = dateStr;
  if (dom.printDeviceName)  dom.printDeviceName.textContent = devName;
  if (dom.printDeviceProfile) dom.printDeviceProfile.textContent = profile.toUpperCase();
  if (dom.printDeviceId)    dom.printDeviceId.textContent = devName;

  const sl = record ? record.stickL : state.stickMetrics.l;
  const sr = record ? record.stickR : state.stickMetrics.r;

  const slSnap = sl.returnTime !== undefined ? sl.returnTime : (sl.snap !== undefined ? sl.snap : null);
  const srSnap = sr.returnTime !== undefined ? sr.returnTime : (sr.snap !== undefined ? sr.snap : null);

  const formatVerdict = (v) => {
    if (v === 'PASS') return t('stickOk');
    if (v === 'REVIEW') return t('stickReview');
    if (v === 'FAIL') return t('stickBad');
    return '—';
  };
  const formatStickPrintVerdict = (v) => {
    if (v === 'PASS') return `✓ ${t('stickPerfect')}`;
    if (v === 'REVIEW') return `✓ ${t('stickValid')}`;
    if (v === 'FAIL') return `✕ ${t('stickRepair')}`;
    return '—';
  };
  const getBadgeClass = (v) => {
    if (v === 'PASS') return 'print-badge badge-pass';
    if (v === 'REVIEW') return 'print-badge badge-review';
    if (v === 'FAIL') return 'print-badge badge-fail';
    return 'print-badge';
  };

  // Left Stick Commercial Metrics
  if (dom.printSlDrift) {
    dom.printSlDrift.textContent = sl.drift !== null && sl.drift !== undefined
      ? (sl.drift <= BENCHMARKS.STICK.DRIFT_PASS ? `✓ ${sl.drift.toFixed(3)}` : (sl.drift <= BENCHMARKS.STICK.DRIFT_REVIEW ? `! ${sl.drift.toFixed(3)}` : `✕ ${sl.drift.toFixed(3)}`))
      : '—';
  }
  if (dom.printSlJitter) {
    dom.printSlJitter.textContent = sl.jitter !== null && sl.jitter !== undefined
      ? (sl.jitter <= BENCHMARKS.STICK.JITTER_PASS ? `✓ ${sl.jitter.toFixed(3)}` : `! ${sl.jitter.toFixed(3)}`)
      : '—';
  }
  if (dom.printSlCirc) {
    dom.printSlCirc.textContent = sl.coverage !== null && sl.coverage !== undefined
      ? `${sl.coverage}/8 ✓`
      : '—';
  }
  if (dom.printSlSnap) {
    dom.printSlSnap.textContent = slSnap !== null && slSnap !== undefined ? `${slSnap}ms (${sl.returnOffset ? sl.returnOffset.toFixed(3) : 'OK'})` : '—';
  }
  if (dom.printSlVerdict) {
    dom.printSlVerdict.textContent = formatStickPrintVerdict(sl.verdict);
    dom.printSlVerdict.className = getBadgeClass(sl.verdict);
  }

  // Right Stick Commercial Metrics
  if (dom.printSrDrift) {
    dom.printSrDrift.textContent = sr.drift !== null && sr.drift !== undefined
      ? (sr.drift <= BENCHMARKS.STICK.DRIFT_PASS ? `✓ ${sr.drift.toFixed(3)}` : (sr.drift <= BENCHMARKS.STICK.DRIFT_REVIEW ? `! ${sr.drift.toFixed(3)}` : `✕ ${sr.drift.toFixed(3)}`))
      : '—';
  }
  if (dom.printSrJitter) {
    dom.printSrJitter.textContent = sr.jitter !== null && sr.jitter !== undefined
      ? (sr.jitter <= BENCHMARKS.STICK.JITTER_PASS ? `✓ ${sr.jitter.toFixed(3)}` : `! ${sr.jitter.toFixed(3)}`)
      : '—';
  }
  if (dom.printSrCirc) {
    dom.printSrCirc.textContent = sr.coverage !== null && sr.coverage !== undefined
      ? `${sr.coverage}/8 ✓`
      : '—';
  }
  if (dom.printSrSnap) {
    dom.printSrSnap.textContent = srSnap !== null && srSnap !== undefined ? `${srSnap}ms (${sr.returnOffset ? sr.returnOffset.toFixed(3) : 'OK'})` : '—';
  }
  if (dom.printSrVerdict) {
    dom.printSrVerdict.textContent = formatStickPrintVerdict(sr.verdict);
    dom.printSrVerdict.className = getBadgeClass(sr.verdict);
  }

  // Trigger metrics
  const tL = record ? record.triggers.l2Verdict : state.triggers.l2.verdict;
  const tR = record ? record.triggers.r2Verdict : state.triggers.r2.verdict;
  if (dom.printL2Verdict) {
    dom.printL2Verdict.textContent = formatVerdict(tL);
    dom.printL2Verdict.className = getBadgeClass(tL);
  }
  if (dom.printR2Verdict) {
    dom.printR2Verdict.textContent = formatVerdict(tR);
    dom.printR2Verdict.className = getBadgeClass(tR);
  }

  // Button matrix metrics
  const btnTotal = record ? record.buttons.total : Object.keys(state.buttonStates).length || 16;
  const btnPassed= record ? record.buttons.passed : Object.values(state.buttonStates).filter(b => b.clicks >= 3).length;
  const btnStuck = record ? record.buttons.stuck : Object.values(state.buttonStates).filter(b => b.isStuck).length;

  if (dom.printBtnCount)   dom.printBtnCount.textContent = `${btnPassed} / ${btnTotal}`;
  if (dom.printBtnStuck)   dom.printBtnStuck.textContent = `${btnStuck} (${btnStuck === 0 ? t('noneWord') : 'Defecto'})`;
  if (dom.printBtnVerdict) {
    const bVerdict = btnStuck > 0 ? 'FAIL' : (btnPassed >= btnTotal ? 'PASS' : 'REVIEW');
    dom.printBtnVerdict.textContent = formatVerdict(bVerdict);
    dom.printBtnVerdict.className = getBadgeClass(bVerdict);
  }

  // Exact Authoritative Overall Verdict
  const overall = record ? record.overallVerdict : calculateAuthoritativeOverallVerdict();
  if (dom.printFinalStamp) {
    if (overall === 'PASS') {
      dom.printFinalStamp.textContent = `✓ ${t('verdictPass')}`;
      dom.printFinalStamp.className = 'verdict-stamp stamp-pass';
    } else if (overall === 'REVIEW') {
      dom.printFinalStamp.textContent = `⚠ ${t('verdictReview')}`;
      dom.printFinalStamp.className = 'verdict-stamp stamp-review';
    } else if (overall === 'FAIL') {
      dom.printFinalStamp.textContent = `✕ ${t('verdictFail')}`;
      dom.printFinalStamp.className = 'verdict-stamp stamp-fail';
    } else {
      dom.printFinalStamp.textContent = t('verdictPending');
      dom.printFinalStamp.className = 'verdict-stamp stamp-pending';
    }
  }
}

function updateVerdictBadgesUI() {
  evaluateStickOverall('l');
  evaluateStickOverall('r');
  updateTriggersSummaryBadge();
}

// ─────────────────────────────────────────────────────────────
// 18. INITIALIZATION & EVENT LISTENERS
// ─────────────────────────────────────────────────────────────
function initEventListeners() {
  // Floating Language Switcher: trigger click/tap toggle for mobile & click outside
  if (dom.langTrigger) {
    dom.langTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      if (dom.floatingLang) dom.floatingLang.classList.toggle('open');
    });
  }
  document.addEventListener('click', (e) => {
    if (dom.floatingLang && !dom.floatingLang.contains(e.target)) {
      dom.floatingLang.classList.remove('open');
    }
  });

  // Floating Language Switcher menu items
  document.querySelectorAll('#lang-menu button[data-lang]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const target = e.currentTarget || e.target;
      const lang = target.dataset.lang || target.closest('button').dataset.lang;
      if (lang) setLanguage(lang);
      if (dom.floatingLang) dom.floatingLang.classList.remove('open');
    });
  });

  // Active Gamepad Select
  if (dom.activeGamepadSelect) {
    dom.activeGamepadSelect.addEventListener('change', (e) => {
      const val = parseInt(e.target.value, 10);
      setActiveGamepad(val >= 0 ? val : null);
    });
  }

  // Model Profile Select
  if (dom.modelSelect) {
    dom.modelSelect.addEventListener('change', () => {
      resolveModel();
    });
  }

  // Toggle Technical Details & Advanced Diagnostics Drawer (Circularity, WebHID, Raw)
  if (dom.btnToggleDetails) {
    dom.btnToggleDetails.addEventListener('click', () => {
      state.rawAccordionOpen = !state.rawAccordionOpen;
      if (dom.rawDiagCard) {
        dom.rawDiagCard.style.display = state.rawAccordionOpen ? 'flex' : 'none';
      }
      if (dom.advDiagCard) {
        dom.advDiagCard.style.display = state.rawAccordionOpen ? 'flex' : 'none';
      }
      dom.btnToggleDetails.classList.toggle('active', state.rawAccordionOpen);
      if (state.rawAccordionOpen && dom.advDiagCard) {
        dom.advDiagCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  if (dom.btnCloseDetails) {
    dom.btnCloseDetails.addEventListener('click', () => {
      state.rawAccordionOpen = false;
      if (dom.rawDiagCard) {
        dom.rawDiagCard.style.display = 'none';
      }
      if (dom.advDiagCard) {
        dom.advDiagCard.style.display = 'none';
      }
      if (dom.btnToggleDetails) {
        dom.btnToggleDetails.classList.remove('active');
      }
    });
  }

  // Toggle Batch Productivity Bar on demand (keeps main bench uncluttered)
  if (dom.btnToggleBatchBar) {
    dom.btnToggleBatchBar.addEventListener('click', () => {
      state.batchBarOpen = !state.batchBarOpen;
      if (dom.batchProdBar) {
        dom.batchProdBar.style.display = state.batchBarOpen ? 'flex' : 'none';
      }
      dom.btnToggleBatchBar.classList.toggle('active', state.batchBarOpen);
    });
  }

  // Dual-Rumble Haptic Motor Test button
  if (dom.btnRumbleTest) {
    dom.btnRumbleTest.addEventListener('click', triggerRumbleTest);
  }

  // Micro-Center 5x Zoom button (forces immediate canvas redraw)
  if (dom.stickZoomBtn) {
    dom.stickZoomBtn.addEventListener('click', () => {
      state.centerZoom = !state.centerZoom;
      dom.stickZoomBtn.classList.toggle('active', state.centerZoom);
      if (dom.stickLCanvas) {
        dom.stickLCanvas._forceRedraw = true;
        const c = state._prevStickCoords || { lx: 0, ly: 0 };
        drawLargeStick(dom.stickLCanvas, c.lx || 0, c.ly || 0, true, state.stickHistoryL);
      }
      if (dom.stickRCanvas) {
        dom.stickRCanvas._forceRedraw = true;
        const c = state._prevStickCoords || { rx: 0, ry: 0 };
        drawLargeStick(dom.stickRCanvas, c.rx || 0, c.ry || 0, false, state.stickHistoryR);
      }
    });
  }

  // Diagnostic Stick Suite & Drift buttons
  if (dom.stickSuiteBtn) dom.stickSuiteBtn.addEventListener('click', startFullSuite);
  if (dom.driftBtn)      dom.driftBtn.addEventListener('click', startDriftCapture);
  if (dom.stickClearTraceBtn) {
    dom.stickClearTraceBtn.addEventListener('click', () => {
      resetStickDiagnostics('l');
      resetStickDiagnostics('r');
      state.stickHistoryL = [];
      state.stickHistoryR = [];
      state.suite.running = false;
      if (typeof window !== 'undefined' && window.AdvancedStickDiagnostics) {
        window.AdvancedStickDiagnostics.resetAll();
      }
      if (dom.stickLCircVal) dom.stickLCircVal.textContent = '0/8';
      if (dom.stickRCircVal) dom.stickRCircVal.textContent = '0/8';
      if (dom.stickLSnapVal) dom.stickLSnapVal.textContent = '—';
      if (dom.stickRSnapVal) dom.stickRSnapVal.textContent = '—';
      if (dom.stickLCanvas) drawLargeStick(dom.stickLCanvas, 0, 0, true, []);
      if (dom.stickRCanvas) drawLargeStick(dom.stickRCanvas, 0, 0, false, []);
      updateWorkflowProgress();
      updateOverallVerdict();
    });
  }

  // Clickable Workflow Step Chips for immediate navigation
  if (dom.stepBtn) {
    dom.stepBtn.addEventListener('click', () => {
      state.forcedStep = 1;
      updateWorkflowProgress();
    });
  }
  if (dom.stepTrig) {
    dom.stepTrig.addEventListener('click', () => {
      state.forcedStep = 2;
      updateWorkflowProgress();
    });
  }
  if (dom.stepStickL) {
    dom.stepStickL.addEventListener('click', () => {
      state.forcedStep = 3;
      resetStickDiagnostics('l');
      startStickPhase('l', 'TESTING');
      updateWorkflowProgress();
    });
  }
  if (dom.stepStickR) {
    dom.stepStickR.addEventListener('click', () => {
      state.forcedStep = 4;
      resetStickDiagnostics('r');
      startStickPhase('r', 'TESTING');
      updateWorkflowProgress();
    });
  }
  if (dom.stepCert) {
    dom.stepCert.addEventListener('click', () => {
      state.forcedStep = 5;
      updateWorkflowProgress();
    });
  }

  // Reset button testing matrix
  if (dom.btnResetButtonsTest) {
    dom.btnResetButtonsTest.addEventListener('click', () => {
      for (const b of Object.values(state.buttonStates)) {
        b.clicks = 0;
        b.isStuck = false;
      }
      if (dom.photoOverlaySvg) {
        dom.photoOverlaySvg.querySelectorAll('.photo-btn').forEach(btn => {
          btn.classList.remove('passed', 'stuck', 'pressed');
        });
      }
      buildButtonChips(Object.keys(state.buttonStates).length || 16);
      updateWorkflowProgress();
      updateOverallVerdict();
    });
  }

  // Session Actions
  if (dom.btnSaveDiag)  dom.btnSaveDiag.addEventListener('click', saveCurrentSessionDiagnostic);
  if (dom.btnQuickSave) dom.btnQuickSave.addEventListener('click', saveCurrentSessionDiagnostic);
  if (dom.btnPrintReport) {
    dom.btnPrintReport.addEventListener('click', () => {
      populatePrintReport(null);
      window.print();
    });
  }
  window.addEventListener('beforeprint', () => {
    if (!state._printingSavedRecord) {
      populatePrintReport(null);
    }
  });

  // History Modal
  if (dom.btnOpenHistory) {
    dom.btnOpenHistory.addEventListener('click', () => {
      if (dom.historyModal) dom.historyModal.style.display = 'flex';
      renderHistoryTable();
    });
  }
  if (dom.modalCloseBtn) {
    dom.modalCloseBtn.addEventListener('click', () => {
      if (dom.historyModal) dom.historyModal.style.display = 'none';
    });
  }
  if (dom.historyModal) {
    dom.historyModal.addEventListener('click', (e) => {
      if (e.target === dom.historyModal) dom.historyModal.style.display = 'none';
    });
  }

  if (dom.historySearchInput) {
    dom.historySearchInput.addEventListener('input', (e) => {
      renderHistoryTable(e.target.value);
    });
  }

  if (dom.btnExportJson) {
    dom.btnExportJson.addEventListener('click', () => {
      const records = DiagnosticStore.getAll();
      const blob = new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `gamepad_diagnostics_${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  if (dom.btnClearHistory) {
    dom.btnClearHistory.addEventListener('click', () => {
      if (confirm('¿Vaciar todo el historial de diagnósticos locales?')) {
        DiagnosticStore.clear();
        renderHistoryTable();
      }
    });
  }
}

function fitPhotoStage() {
  const container = dom.photoViewBox;
  const wrapper = document.querySelector('.photo-stage-wrapper');
  if (!container || !wrapper) return;
  if (window.innerWidth <= 1024 || window.innerHeight <= 560) {
    wrapper.style.width = '100%';
    wrapper.style.height = '100%';
    return;
  }
  const rect = container.getBoundingClientRect();
  const size = Math.floor(Math.min(rect.width, rect.height));
  if (size > 50) {
    wrapper.style.width = `${size}px`;
    wrapper.style.height = `${size}px`;
  }
}

// ─────────────────────────────────────────────────────────────
// 19. DOM CONTENT LOADED ENTRY POINT
// ─────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initLanguage();
  initEventListeners();
  initGamepadLifecycle();
  resolveModel();
  buildButtonChips(16);
  drawLargeStick(dom.stickLCanvas, 0, 0, true);
  drawLargeStick(dom.stickRCanvas, 0, 0, false);
  updateWorkflowProgress();
  updateOverallVerdict();
  fitPhotoStage();

  window.addEventListener('resize', fitPhotoStage);
  if (window.ResizeObserver && dom.photoViewBox) {
    new ResizeObserver(fitPhotoStage).observe(dom.photoViewBox);
  }
});
