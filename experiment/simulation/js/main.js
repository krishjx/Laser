/**
 * main.js
 * Guided 6-Step Wizard Virtual Lab Controller with:
 *  - Interactive Hover Tooltips for all devices & terminals
 *  - Dynamic Next-Click Hints & Pulsing Target Terminals
 *  - True One-Step-At-A-Time Wizard Progression ("Proceed to Next Step →")
 *  - Real-time Physics, L-I & OSA Charts, CSV Export, and Pretest/Posttest Quizzes
 */

(() => {
  const REQUIRED_WIRES = [
    { id: "ld_pos",    from: "ctrl_ld_pos", to: "mnt_anode",   color: "#ef4444", label: "LD (+) → Anode (+)",             hint: "Click LD (+) (Red) on the Controller, then click Anode (+) on the Laser Mount." },
    { id: "ld_neg",    from: "ctrl_ld_neg", to: "mnt_cathode", color: "#111827", strokeOutline: "#94a3b8", label: "LD (−) → Cathode (−)", hint: "Click LD (−) (Black) on the Controller, then click Cathode (−) on the Laser Mount." },
    { id: "tec_ctrl",  from: "ctrl_tec",    to: "mnt_tec",     color: "#38bdf8", label: "TEC → TEC In",                   hint: "Click TEC (Blue) on the Controller, then click TEC In on the Laser Mount." },
    { id: "fiber_opm", from: "mnt_opt",     to: "opm_in",      color: "#facc15", label: "Opt Out → OPM In (Fiber)",       hint: "Click Opt Out (Yellow) on the Laser Mount, then click OPM In on the Optical Power Meter." },
    { id: "fiber_osa", from: "opm_tap",     to: "osa_in",      color: "#f59e0b", label: "Coupler Tap → OSA In (Fiber)",   hint: "Click the orange Coupler Tap on the Power Meter, then click OSA In on the OSA." }
  ];

  const TERMINALS = {
    ctrl_ld_pos: { x: 215, y: 118, label: "LD (+)" },
    ctrl_ld_neg: { x: 215, y: 158, label: "LD (−)" },
    ctrl_tec:    { x: 215, y: 205, label: "TEC" },
    mnt_anode:   { x: 350, y: 118, label: "Anode (+)" },
    mnt_cathode: { x: 350, y: 158, label: "Cathode (−)" },
    mnt_tec:     { x: 350, y: 205, label: "TEC In" },
    mnt_opt:     { x: 505, y: 160, label: "Opt Out" },
    opm_in:      { x: 615, y: 108, label: "OPM In" },
    opm_tap:     { x: 615, y: 172, label: "Coupler Tap" },
    osa_in:      { x: 615, y: 245, label: "OSA In" }
  };

  const NEXT_BTN_LABELS = {
    1: "Proceed to Step 2: Safety & Power-On →",
    2: "Proceed to Step 3: L-I Sweep →",
    3: "Proceed to Step 4: OSA Spectral Profile →",
    4: "Proceed to Step 5: Thermal Shift Study →",
    5: "Proceed to Step 6: Final Results & Report →",
    6: "Experiment Complete ✓ (Go to Posttest →)"
  };

  const state = {
    activeSection: "simulation",
    viewStep: 1,            // Which wizard stage is currently displayed (1..6)
    maxUnlockedStep: 1,     // Highest step unlocked so far
    selectedTerminal: null,
    wires: [],
    wiringVerified: false,
    interlockOn: false,
    mainPowerOn: false,
    tecOn: false,
    laserEnabled: false,
    diodeId: "ld650",
    currentMa: 0,
    tempC: 25,
    osaScale: "dbm",
    observations: [],
    spectralSnapshots: [],
    thermalCurves: []
  };

  // -------------------- Quiz Data --------------------
  const PRETEST_DATA = [
    {
      question: "Which fundamental optical process dominates the light output of a semiconductor laser diode above its threshold current?",
      answers: { a: "Spontaneous emission", b: "Stimulated emission", c: "Photoelectric absorption", d: "Rayleigh scattering" },
      explanations: {
        a: "Spontaneous emission dominates below threshold (LED regime) and produces incoherent light.",
        b: "Correct! Above threshold, population inversion enables stimulated emission to overcome cavity losses.",
        c: "Photoelectric absorption removes photons rather than amplifying them.",
        d: "Rayleigh scattering is an elastic scattering loss mechanism."
      },
      correctAnswer: "b"
    },
    {
      question: "Before the injection current reaches the threshold current (I < Ith), a laser diode behaves primarily like which optoelectronic device?",
      answers: { a: "A Light-Emitting Diode (LED)", b: "A PIN Photodiode", c: "A Zener Diode", d: "A Solar Cell" },
      explanations: {
        a: "Correct! Below threshold, optical gain is insufficient for lasing, so it emits weak, incoherent broad-spectrum light like an LED.",
        b: "A PIN photodiode detects light rather than emitting it.",
        c: "A Zener diode is used for reverse-breakdown voltage regulation.",
        d: "A solar cell converts incident light into electrical power."
      },
      correctAnswer: "a"
    },
    {
      question: "Why are direct-bandgap semiconductors (such as GaAs, AlGaInP, or InGaAsP) required to fabricate laser diodes rather than silicon?",
      answers: {
        a: "They have lower electrical conductivity than silicon",
        b: "They allow efficient radiative recombination without requiring a phonon to conserve momentum",
        c: "They cannot be cleaved to form optical mirrors",
        d: "They only operate at cryogenic temperatures"
      },
      explanations: {
        a: "Electrical conductivity is not the reason direct-bandgap materials are chosen.",
        b: "Correct! Conduction band minimum and valence band maximum align in k-space for efficient radiative recombination.",
        c: "Direct-bandgap III-V crystals cleave cleanly along crystal planes to form Fabry-Perot facets.",
        d: "Modern III-V laser diodes operate reliably at room temperature."
      },
      correctAnswer: "b"
    },
    {
      question: "What is the primary purpose of the Fabry-Perot resonant cavity formed by the cleaved facets of a laser diode?",
      answers: {
        a: "To block all forward current flow",
        b: "To provide optical feedback and select discrete longitudinal resonant wavelengths",
        c: "To cool the p-n junction via convection",
        d: "To convert AC power into DC current"
      },
      explanations: {
        a: "The facets do not block forward current.",
        b: "Correct! Partially reflecting facets trap photons inside the active region, giving optical feedback and mode selection.",
        c: "A Thermoelectric Cooler (TEC) handles temperature stabilization.",
        d: "Power conversion is handled by the external DC power supply."
      },
      correctAnswer: "b"
    },
    {
      question: "Why must a laser diode always be driven by a constant-current source rather than a simple constant-voltage source?",
      answers: {
        a: "Because a tiny change in forward voltage causes an exponential surge in current that can destroy the diode facets",
        b: "Because laser diodes have infinite series resistance",
        c: "Because constant-voltage sources cannot supply DC power",
        d: "Because laser diodes only operate under reverse bias"
      },
      explanations: {
        a: "Correct! Due to the exponential I-V curve and thermal runaway, slight voltage changes can cause catastrophic optical damage (COD).",
        b: "Forward-biased laser diodes have very low dynamic series resistance.",
        c: "Constant-voltage supplies provide DC power, but are unsafe for laser diodes.",
        d: "Laser diodes must be forward-biased."
      },
      correctAnswer: "a"
    },
    {
      question: "What is the function of the Thermoelectric Cooler (TEC) and thermistor inside a laser diode mount?",
      answers: {
        a: "To increase the optical beam divergence",
        b: "To maintain a constant laser junction/case temperature for stable threshold current and emission wavelength",
        c: "To measure the optical output power directly",
        d: "To reverse-bias the laser diode"
      },
      explanations: {
        a: "Beam divergence is governed by waveguide geometry.",
        b: "Correct! A Peltier TEC with thermistor feedback prevents thermal drift in Ith and peak wavelength.",
        c: "Optical output power is measured using an Optical Power Meter.",
        d: "The TEC operates on a separate thermal control loop."
      },
      correctAnswer: "b"
    },
    {
      question: "Which instrument is used to measure the optical power distribution across wavelength (spectral profile) of a laser diode?",
      answers: { a: "Digital Multimeter (DMM)", b: "Optical Spectrum Analyzer (OSA)", c: "Function Generator", d: "LCR Meter" },
      explanations: {
        a: "A DMM measures electrical voltage, current, and resistance.",
        b: "Correct! An Optical Spectrum Analyzer (OSA) resolves optical power vs. wavelength.",
        c: "A function generator produces electrical test waveforms.",
        d: "An LCR meter measures inductance, capacitance, and resistance."
      },
      correctAnswer: "b"
    },
    {
      question: "Which laboratory safety precaution is mandatory before enabling optical output from a laser diode?",
      answers: {
        a: "Viewing the fiber end-face directly with the naked eye to check alignment",
        b: "Verifying electrical polarity, engaging the safety interlock key, and wearing wavelength-appropriate laser safety goggles",
        c: "Setting the injection current to maximum before turning on power",
        d: "Disconnecting the optical fiber while the laser is at full power"
      },
      explanations: {
        a: "Never look directly into a laser aperture or fiber end-face.",
        b: "Correct! Wiring verification, interlocks, and laser safety eyewear protect both operator and diode.",
        c: "Current should always start at 0 mA and be ramped up gradually.",
        d: "Optical connections must be secured before enabling the laser."
      },
      correctAnswer: "b"
    }
  ];

  const POSTTEST_DATA = [
    {
      question: "A laser diode has a threshold current Ith = 25 mA and emits 18 mW of optical power at an injection current of 65 mA. What is its slope efficiency?",
      answers: { a: "0.28 mW/mA", b: "0.45 mW/mA", c: "0.72 mW/mA", d: "1.25 mW/mA" },
      explanations: {
        a: "0.28 mW/mA results from dividing 18 mW by 65 mA without subtracting Ith.",
        b: "Correct! Slope efficiency eta_d = 18 mW / (65 mA - 25 mA) = 0.45 mW/mA.",
        c: "0.72 mW/mA results from dividing 18 mW by 25 mA.",
        d: "Use eta_d = (P2 - P1) / (I2 - I1) above threshold."
      },
      correctAnswer: "b"
    },
    {
      question: "How does the optical emission spectrum (measured on an OSA) change when injection current crosses from below threshold (I < Ith) to well above threshold (I > Ith)?",
      answers: {
        a: "The spectral width (FWHM) broadens and peak power decreases",
        b: "The spectral width (FWHM) narrows dramatically and sharp longitudinal lasing modes dominate",
        c: "The spectrum remains completely unchanged in shape and width",
        d: "All optical emission stops completely above threshold"
      },
      explanations: {
        a: "Stimulated emission concentrates optical energy into narrow resonant modes.",
        b: "Correct! Crossing threshold causes dramatic spectral narrowing and a sharp rise in peak modal power.",
        c: "Spontaneous and stimulated emission have very different spectral widths.",
        d: "Optical power increases steeply above threshold."
      },
      correctAnswer: "b"
    },
    {
      question: "What happens to threshold current (Ith) and peak wavelength (lambda_p) when case temperature increases from 25°C to 45°C?",
      answers: {
        a: "Ith decreases and lambda_p shifts to a shorter wavelength (blue-shift)",
        b: "Ith increases exponentially and lambda_p shifts to a longer wavelength (red-shift)",
        c: "Ith increases while lambda_p stays strictly constant",
        d: "Both Ith and lambda_p remain unaffected by temperature"
      },
      explanations: {
        a: "Higher temperature increases carrier leakage and narrows the bandgap.",
        b: "Correct! Threshold current rises exponentially and bandgap shrinkage causes a wavelength red-shift.",
        c: "Peak wavelength shifts at ~0.15 to 0.45 nm/°C.",
        d: "Semiconductor laser diodes are strongly temperature-dependent."
      },
      correctAnswer: "b"
    },
    {
      question: "What physical effect causes the L-I curve of a laser diode to bend downward at very high injection currents?",
      answers: {
        a: "Reverse breakdown of the p-n junction",
        b: "Junction self-heating causing thermal rollover",
        c: "Complete depletion of the optical fiber core",
        d: "Decrease in the ambient room temperature"
      },
      explanations: {
        a: "The laser diode is forward-biased during normal L-I operation.",
        b: "Correct! High drive current causes self-heating inside the active region, reducing efficiency (thermal rollover).",
        c: "Optical fiber attenuation does not cause L-I thermal rollover.",
        d: "Lower ambient temperature improves efficiency."
      },
      correctAnswer: "b"
    },
    {
      question: "Which parameter quantifies the thermal stability of a laser diode's threshold current in Ith(T) = Ith(T_ref) * exp((T - T_ref) / T0)?",
      answers: { a: "Slope efficiency (eta_d)", b: "Characteristic temperature (T0)", c: "Free Spectral Range (FSR)", d: "Side-Mode Suppression Ratio (SMSR)" },
      explanations: {
        a: "Slope efficiency describes optical power per unit current above threshold.",
        b: "Correct! Characteristic temperature T0 (in Kelvin) quantifies thermal stability; higher T0 means better stability.",
        c: "Free Spectral Range is the spacing between adjacent Fabry-Perot modes.",
        d: "SMSR measures spectral purity between main and side modes."
      },
      correctAnswer: "b"
    },
    {
      question: "How is the Side-Mode Suppression Ratio (SMSR) defined on an Optical Spectrum Analyzer (OSA) trace?",
      answers: {
        a: "The wavelength difference between the main peak and 0 nm",
        b: "The ratio (in dB) of the main lasing mode power to the strongest adjacent side mode power",
        c: "The ratio of threshold current to maximum drive current",
        d: "The slope of the L-I curve below threshold"
      },
      explanations: {
        a: "Wavelength separation between adjacent modes is the Free Spectral Range.",
        b: "Correct! SMSR = 10 log10(P_main / P_side) in dB.",
        c: "SMSR is an optical spectral ratio, not an electrical current ratio.",
        d: "The L-I slope below threshold reflects spontaneous emission efficiency."
      },
      correctAnswer: "b"
    },
    {
      question: "For a laser diode emitting at 1550 nm (photon energy ~ 0.80 eV) with a slope efficiency of 0.32 mW/mA, what is its approximate external differential quantum efficiency (eta_ext)?",
      answers: { a: "10%", b: "25%", c: "40%", d: "80%" },
      explanations: {
        a: "Use eta_ext = eta_d / (0.80 eV/photon).",
        b: "0.32 / 0.80 = 0.40, not 0.25.",
        c: "Correct! eta_ext = 0.32 / 0.80 = 0.40, or 40%.",
        d: "80% would require a slope efficiency of 0.64 mW/mA at 1550 nm."
      },
      correctAnswer: "c"
    },
    {
      question: "In a Fabry-Perot laser diode cavity of length L and group refractive index n_g, how does longitudinal mode spacing (Delta lambda = lambda_0^2 / (2 * n_g * L)) change if cavity length L is doubled?",
      answers: { a: "It doubles", b: "It is cut in half", c: "It increases by a factor of four", d: "It remains unchanged" },
      explanations: {
        a: "Mode spacing is inversely proportional to cavity length L.",
        b: "Correct! Doubling cavity length L halves the wavelength spacing between adjacent modes.",
        c: "Delta lambda varies as 1/L, not L^2.",
        d: "Cavity length directly sets the standing-wave resonant condition."
      },
      correctAnswer: "b"
    }
  ];

  const $ = (id) => document.getElementById(id);
  let toastTimer = null;

  function showToast(msg, type = "info") {
    const el = $("vlToast");
    if (!el) return;
    el.textContent = msg;
    el.className = `toast show ${type}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3400);
  }

  function wireKey(a, b) {
    return [a, b].sort().join("--");
  }

  function hasWire(a, b) {
    const k = wireKey(a, b);
    return state.wires.some((w) => wireKey(w.from, w.to) === k);
  }

  // -------------------- Step Completion Logic --------------------
  function isStepComplete(step) {
    if (step === 1) return state.wiringVerified;
    if (step === 2) return state.wiringVerified && state.interlockOn && state.mainPowerOn && state.tecOn;
    if (step === 3) return isStepComplete(2) && state.observations.length >= 5;
    if (step === 4) return isStepComplete(3) && state.spectralSnapshots.length >= 2;
    if (step === 5) return isStepComplete(4) && state.thermalCurves.length >= 2;
    if (step === 6) return isStepComplete(5);
    return false;
  }

  function recomputeMaxUnlocked() {
    let unlocked = 1;
    for (let s = 1; s <= 5; s++) {
      if (isStepComplete(s)) unlocked = s + 1;
      else break;
    }
    state.maxUnlockedStep = Math.max(state.maxUnlockedStep, unlocked);
    if (!state.wiringVerified) {
      state.maxUnlockedStep = 1;
      state.viewStep = 1;
    }
  }

  // -------------------- Guided Hint Engine --------------------
  function getStepHint() {
    const s = state.viewStep;
    const done = isStepComplete(s);

    if (s === 1) {
      if (done) {
        return {
          done: true,
          badge: "STEP 1 COMPLETE",
          main: "All 5 electrical & optical connections are verified with correct polarity!",
          sub: "Click 'Proceed to Step 2: Safety & Power-On →' at the bottom to continue."
        };
      }
      const nextReq = REQUIRED_WIRES.find((r) => !hasWire(r.from, r.to));
      if (!nextReq) {
        return {
          done: false,
          badge: "STEP 1 — VERIFY",
          main: "All 5 cables are placed! Now click '✓ Verify Connections' to check polarity and continuity.",
          sub: "Verification unlocks Step 2 (Safety Interlock & Power-On)."
        };
      }
      if (state.selectedTerminal) {
        return {
          done: false,
          badge: "CONNECTING...",
          main: `Selected ${TERMINALS[state.selectedTerminal].label}. Now click its matching destination terminal!`,
          sub: nextReq.hint
        };
      }
      return {
        done: false,
        badge: `STEP 1 HINT (${state.wires.length}/5)`,
        main: nextReq.hint,
        sub: "Hover over any instrument or terminal to see its name and purpose."
      };
    }

    if (s === 2) {
      if (done) {
        return {
          done: true,
          badge: "STEP 2 COMPLETE",
          main: "Safety Interlock, Main Power, and TEC Stabilization (25°C) are all active!",
          sub: "You may optionally pick a different Laser Diode, then click 'Proceed to Step 3: L-I Sweep →' below."
        };
      }
      if (!state.interlockOn) {
        return { done: false, badge: "STEP 2 HINT (1/3)", main: "Click 'KEY: OFF' to turn ON the Laser Safety Interlock Key.", sub: "Always engage laser safety interlocks before powering the controller." };
      }
      if (!state.mainPowerOn) {
        return { done: false, badge: "STEP 2 HINT (2/3)", main: "Now click 'POWER: OFF' to turn ON the Controller Main Power.", sub: "Watch the green PWR LED illuminate on the benchtop controller." };
      }
      return { done: false, badge: "STEP 2 HINT (3/3)", main: "Now click 'TEC: OFF' to enable Thermoelectric Cooler (TEC) stabilization at 25°C.", sub: "TEC keeps junction temperature steady for accurate L-I measurements." };
    }

    if (s === 3) {
      if (done) {
        return {
          done: true,
          badge: "STEP 3 COMPLETE",
          main: `Great job! ${state.observations.length} L-I readings recorded and threshold tangent plotted.`,
          sub: "Click 'Proceed to Step 4: OSA Spectral Profile →' at the bottom to analyze the optical spectrum."
        };
      }
      if (!state.laserEnabled) {
        return { done: false, badge: "STEP 3 HINT", main: "Click 'LASER: OFF' to enable Laser Output (starts safely at 0 mA).", sub: "Watch the red LASER LED light up on the controller." };
      }
      return {
        done: false,
        badge: `STEP 3 HINT (${state.observations.length}/5 READINGS)`,
        main: "Move the Injection Current slider (0–95 mA) and click '+ Record Reading' at least 5 times (or click '⚡ Auto-Sweep L-I').",
        sub: "Take readings both below and above threshold to see the sharp lasing knee on the L-I plot."
      };
    }

    if (s === 4) {
      if (done) {
        return {
          done: true,
          badge: "STEP 4 COMPLETE",
          main: `Captured ${state.spectralSnapshots.length} spectral snapshots! Notice how FWHM narrows sharply above threshold.`,
          sub: "Click 'Proceed to Step 5: Thermal Shift Study →' at the bottom to test temperature effects."
        };
      }
      if (state.spectralSnapshots.length === 0) {
        return { done: false, badge: "STEP 4 HINT (0/2)", main: "Click '1. Below Ith (LED)' and then click '📷 Capture Spectral Snapshot' to record the broad spontaneous spectrum.", sub: "Watch the wide FWHM and low peak power on the Optical Spectrum Analyzer." };
      }
      return { done: false, badge: "STEP 4 HINT (1/2)", main: "Now click '3. Above Ith (Lasing)' and click '📷 Capture Spectral Snapshot' to overlay the narrow lasing modes!", sub: "Compare the dramatic drop in FWHM and rise in SMSR." };
    }

    if (s === 5) {
      if (done) {
        return {
          done: true,
          badge: "STEP 5 COMPLETE",
          main: `Plotted ${state.thermalCurves.length} thermal L-I curves and estimated Characteristic Temperature T₀!`,
          sub: "Click 'Proceed to Step 6: Final Results & Report →' at the bottom to review your full lab report."
        };
      }
      if (state.thermalCurves.length === 0) {
        return { done: false, badge: "STEP 5 HINT (0/2)", main: "Keep TEC Temperature at 25°C and click '+ Add Thermal L-I Curve' for your baseline curve.", sub: "Next, you will raise the temperature to observe how Ith shifts right." };
      }
      return { done: false, badge: "STEP 5 HINT (1/2)", main: "Slide TEC Temperature to 40°C or 45°C and click '+ Add Thermal L-I Curve' to compare!", sub: "Observe how higher temperature increases threshold current exponentially." };
    }

    return {
      done: true,
      badge: "STEP 6 — EXPERIMENT COMPLETE",
      main: "All 6 physical lab steps completed! Review your extracted parameters, export CSV, or print your lab report.",
      sub: "Click 'Take Posttest Quiz →' to assess your understanding."
    };
  }

  // -------------------- Wizard View Switching --------------------
  function goToStep(step) {
    recomputeMaxUnlocked();
    if (step > state.maxUnlockedStep) {
      showToast(`Complete Step ${state.maxUnlockedStep} first to unlock Step ${step}.`, "error");
      return;
    }
    state.viewStep = Math.max(1, Math.min(6, step));

    // When entering Step 4, ensure laser is enabled at a visible current so OSA isn't blank
    if (state.viewStep === 4 && !state.laserEnabled) {
      state.laserEnabled = true;
      if (state.currentMa < 5) state.currentMa = 10;
    }
    updateAllVisuals();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderWizardStages() {
    recomputeMaxUnlocked();
    const s = state.viewStep;

    // Update top stepper pills
    for (let i = 1; i <= 6; i++) {
      const pill = $(`stepPill${i}`);
      if (!pill) continue;
      pill.classList.remove("current", "done", "locked-step");
      const done = isStepComplete(i);
      if (i > state.maxUnlockedStep) {
        pill.classList.add("locked-step");
        pill.querySelector(".step-num").textContent = String(i);
      } else if (i === s) {
        pill.classList.add("current");
        pill.querySelector(".step-num").textContent = done ? "✓" : String(i);
      } else if (done) {
        pill.classList.add("done");
        pill.querySelector(".step-num").textContent = "✓";
      } else {
        pill.querySelector(".step-num").textContent = String(i);
      }
    }

    // Show/hide stage containers (ONE FOCUSED STEP AT A TIME!)
    const showBench = s === 1 || s === 2 || s === 3;
    $("workbenchGrid").classList.toggle("stage-hidden", !showBench);
    $("panelStep1").classList.toggle("stage-hidden", s !== 1);
    $("panelStep2").classList.toggle("stage-hidden", s !== 2);
    $("panelStep3").classList.toggle("stage-hidden", s !== 3);
    $("stage3Lower").classList.toggle("stage-hidden", s !== 3);
    $("stage4Container").classList.toggle("stage-hidden", s !== 4);
    $("stage5Container").classList.toggle("stage-hidden", s !== 5);
    $("stage6Container").classList.toggle("stage-hidden", s !== 6);

    const titles = { 1: "Step 1 — Wiring Checklist", 2: "Step 2 — Safety & Power Console", 3: "Step 3 — Laser Drive & L-I Sweep" };
    if (titles[s]) $("rightCardTitle").textContent = titles[s];

    // Highlight next switch in Step 2 / Step 3
    $("rowInterlock").classList.toggle("highlight-next", s === 2 && !state.interlockOn);
    $("rowMainPower").classList.toggle("highlight-next", s === 2 && state.interlockOn && !state.mainPowerOn);
    $("rowTec").classList.toggle("highlight-next", s === 2 && state.interlockOn && state.mainPowerOn && !state.tecOn);
    $("rowLaserEnable").classList.toggle("highlight-next", s === 3 && !state.laserEnabled);

    // Update Guided Hint Box
    const hint = getStepHint();
    $("guidedHintBox").classList.toggle("completed", hint.done);
    $("hintBadge").textContent = hint.badge;
    $("hintMainText").textContent = hint.main;
    $("hintSubText").textContent = hint.sub;

    // Update Bottom Wizard Footer ("Proceed to Next Step →")
    const stepDone = isStepComplete(s);
    const footer = $("wizardFooter");
    footer.classList.toggle("ready", stepDone);

    $("btnPrevStep").disabled = s === 1;
    const nextBtn = $("btnNextStep");
    nextBtn.textContent = NEXT_BTN_LABELS[s];
    nextBtn.disabled = !stepDone;
    nextBtn.classList.toggle("pulse-ready", stepDone && s < 6);

    $("wizardStatusMsg").textContent = stepDone
      ? `✓ Step ${s} completed! Click the green button to move to the next step.`
      : `Complete the guided task in Step ${s} above to unlock Step ${s + 1}.`;
  }

  // -------------------- Interactive Wiring & Hover Tooltips --------------------
  function initHoverTooltips() {
    const tooltip = $("wbTooltip");
    const ttTitle = $("wbTooltipTitle");
    const ttDesc = $("wbTooltipDesc");
    if (!tooltip) return;

    const targets = document.querySelectorAll(".wb-device, .wb-terminal");
    targets.forEach((el) => {
      el.addEventListener("mouseenter", (e) => {
        ttTitle.textContent = el.dataset.title || "";
        ttDesc.textContent = el.dataset.desc || "";
        tooltip.classList.add("visible");
        positionTooltip(e);
      });
      el.addEventListener("mousemove", positionTooltip);
      el.addEventListener("mouseleave", () => {
        tooltip.classList.remove("visible");
      });
    });

    function positionTooltip(e) {
      const pad = 14;
      let left = e.clientX + pad;
      let top = e.clientY + pad;
      if (left + 265 > window.innerWidth) left = e.clientX - 270;
      if (top + 95 > window.innerHeight) top = e.clientY - 95;
      tooltip.style.left = `${Math.max(8, left)}px`;
      tooltip.style.top = `${Math.max(8, top)}px`;
    }
  }

  function renderWireChecklist() {
    const ul = $("wireChecklist");
    if (!ul) return;
    const nextReq = REQUIRED_WIRES.find((r) => !hasWire(r.from, r.to));
    ul.innerHTML = REQUIRED_WIRES.map((r, i) => {
      const connected = hasWire(r.from, r.to);
      const isNext = !connected && nextReq && nextReq.id === r.id;
      return `<li class="wire-check-item ${connected ? "done-wire" : isNext ? "active-wire" : ""}">
        <span class="wire-dot" style="background:${r.color};${r.strokeOutline ? "border:1.5px solid #94a3b8;" : ""}"></span>
        <span>${connected ? "✓" : `${i + 1}.`} ${r.label}${isNext ? " <em>(Next)</em>" : ""}</span>
      </li>`;
    }).join("");
  }

  function handleTerminalClick(termId) {
    if (state.viewStep !== 1) return;
    if (state.wiringVerified) {
      showToast("Wiring is already verified! Click 'Reset Wires' if you want to rewire.", "info");
      return;
    }

    if (!state.selectedTerminal) {
      state.selectedTerminal = termId;
      updateAllVisuals();
      showToast(`Selected ${TERMINALS[termId].label}. Now click its destination terminal.`, "info");
      return;
    }

    if (state.selectedTerminal === termId) {
      state.selectedTerminal = null;
      updateAllVisuals();
      return;
    }

    const from = state.selectedTerminal;
    const to = termId;
    state.selectedTerminal = null;

    if (hasWire(from, to)) {
      showToast("These terminals are already connected.", "info");
      updateAllVisuals();
      return;
    }

    const req = REQUIRED_WIRES.find((r) => wireKey(r.from, r.to) === wireKey(from, to));
    state.wires.push({
      from,
      to,
      color: req ? req.color : "#f43f5e",
      strokeOutline: req ? req.strokeOutline : null
    });

    if (req) {
      showToast(`Connected: ${req.label} (${state.wires.length}/5)`, "success");
    } else {
      showToast("Warning: Incorrect connection! Check polarity & optical ports, or click Reset Wires.", "error");
    }
    updateAllVisuals();
  }

  function verifyConnections() {
    if (state.wires.length === 0) {
      showToast("No wires connected yet! Follow the Step 1 hint or click Auto-Connect.", "error");
      return;
    }
    if (hasWire("ctrl_ld_pos", "mnt_cathode") || hasWire("ctrl_ld_neg", "mnt_anode")) {
      showToast("WARNING: Reversed LD Polarity detected! Never reverse-bias a Laser Diode. Click Reset Wires.", "error");
      return;
    }
    const missing = REQUIRED_WIRES.filter((r) => !hasWire(r.from, r.to));
    const extras = state.wires.filter((w) => !REQUIRED_WIRES.some((r) => wireKey(r.from, r.to) === wireKey(w.from, w.to)));

    if (extras.length > 0) {
      showToast(`Found ${extras.length} incorrect wire(s). Click 'Reset Wires' and retry.`, "error");
      return;
    }
    if (missing.length > 0) {
      showToast(`Missing ${missing.length} connection(s): ${missing[0].label}`, "error");
      return;
    }

    state.wiringVerified = true;
    state.selectedTerminal = null;
    showToast("✓ All 5 connections verified! Click 'Proceed to Step 2' below.", "success");
    updateAllVisuals();
  }

  function autoConnectWires() {
    state.wires = REQUIRED_WIRES.map((r) => ({ from: r.from, to: r.to, color: r.color, strokeOutline: r.strokeOutline }));
    state.selectedTerminal = null;
    state.wiringVerified = true;
    showToast("✓ Auto-connected & verified all 5 cables! Click 'Proceed to Step 2' below.", "success");
    updateAllVisuals();
  }

  function resetWires() {
    state.wires = [];
    state.wiringVerified = false;
    state.selectedTerminal = null;
    state.interlockOn = false;
    state.mainPowerOn = false;
    state.tecOn = false;
    state.laserEnabled = false;
    state.currentMa = 0;
    state.maxUnlockedStep = 1;
    state.viewStep = 1;
    showToast("Wiring reset and power safely shut down.", "info");
    updateAllVisuals();
  }

  function renderWorkbench() {
    const wireLayer = $("wbWireLayer");
    if (!wireLayer) return;
    wireLayer.innerHTML = "";

    const diode = LaserPhysics.getDiode(state.diodeId);
    const liveP = state.laserEnabled ? LaserPhysics.opticalPower(state.diodeId, state.currentMa, state.tempC) : 0;
    const isLasing = state.laserEnabled && state.currentMa >= LaserPhysics.thresholdCurrent(state.diodeId, state.tempC);

    state.wires.forEach((w) => {
      const p1 = TERMINALS[w.from];
      const p2 = TERMINALS[w.to];
      if (!p1 || !p2) return;
      const dx = Math.abs(p2.x - p1.x);
      const curve = Math.max(40, dx * 0.48);
      const dPath = `M ${p1.x} ${p1.y} C ${p1.x + curve} ${p1.y}, ${p2.x - curve} ${p2.y}, ${p2.x} ${p2.y}`;

      if (w.strokeOutline) {
        const bg = document.createElementNS("http://www.w3.org/2000/svg", "path");
        bg.setAttribute("d", dPath);
        bg.setAttribute("fill", "none");
        bg.setAttribute("stroke", w.strokeOutline);
        bg.setAttribute("stroke-width", "6");
        bg.setAttribute("stroke-linecap", "round");
        wireLayer.appendChild(bg);
      }

      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", dPath);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", w.color);
      path.setAttribute("stroke-width", "4");
      path.setAttribute("stroke-linecap", "round");

      const isFiber = w.from === "mnt_opt" || w.to === "mnt_opt" || w.from === "opm_tap" || w.to === "opm_tap";
      if (isFiber && state.laserEnabled && state.currentMa > 1) {
        path.setAttribute("stroke", isLasing ? diode.beamColor : "#fde047");
        path.setAttribute("filter", "url(#laserGlow)");
      }
      wireLayer.appendChild(path);
    });

    // Highlight the exact next guided terminal pair in Step 1!
    const nextReq = !state.wiringVerified ? REQUIRED_WIRES.find((r) => !hasWire(r.from, r.to)) : null;
    Object.keys(TERMINALS).forEach((id) => {
      const el = $(`term_${id}`);
      if (!el) return;
      el.classList.toggle("selected", state.selectedTerminal === id);
      const isGuidedTarget =
        state.viewStep === 1 &&
        nextReq &&
        (state.selectedTerminal
          ? (state.selectedTerminal === nextReq.from && id === nextReq.to) || (state.selectedTerminal === nextReq.to && id === nextReq.from)
          : id === nextReq.from || id === nextReq.to);
      el.classList.toggle("guided-target", Boolean(isGuidedTarget));
    });

    // Workbench LEDs & LCDs
    $("wbLedPwr").setAttribute("fill", state.mainPowerOn ? "#22c55e" : "#334155");
    $("wbLedKey").setAttribute("fill", state.interlockOn ? "#f59e0b" : "#334155");
    $("wbLedTec").setAttribute("fill", state.tecOn ? "#38bdf8" : "#334155");
    $("wbLedLaser").setAttribute("fill", state.laserEnabled ? "#ef4444" : "#334155");

    $("wbCtrlCurrText").textContent = state.mainPowerOn ? `${state.currentMa.toFixed(1)} mA` : "--- mA";
    $("wbCtrlTempText").textContent = state.tecOn ? `${state.tempC.toFixed(1)} °C` : "TEC OFF";
    $("wbOpmText").textContent = state.mainPowerOn && state.laserEnabled ? `${liveP.toFixed(2)} mW` : "0.00 mW";
    const wlLive = LaserPhysics.peakWavelength(state.diodeId, state.currentMa, state.tempC);
    $("wbOsaText").textContent = state.mainPowerOn && state.laserEnabled && state.currentMa > 0.1 ? `${wlLive.toFixed(1)} nm` : "STANDBY";

    const beamCore = $("wbCavityGlow");
    if (beamCore) {
      if (state.laserEnabled && state.currentMa > 0.5) {
        beamCore.setAttribute("fill", diode.beamColor);
        beamCore.setAttribute("opacity", Math.min(1, 0.25 + (liveP / 20) * 0.75).toFixed(2));
        beamCore.setAttribute("r", isLasing ? "11" : "6");
      } else {
        beamCore.setAttribute("fill", "#1e293b");
        beamCore.setAttribute("opacity", "0.4");
        beamCore.setAttribute("r", "5");
      }
    }
  }

  // -------------------- Controls, Charts & Results Update --------------------
  function updateControlsAndCharts() {
    const toggleStyle = (id, isOn, labelOn, labelOff, laserClass = false) => {
      const btn = $(id);
      if (!btn) return;
      btn.textContent = isOn ? labelOn : labelOff;
      btn.classList.toggle("on", isOn && !laserClass);
      btn.classList.toggle("laser-on", isOn && laserClass);
    };

    toggleStyle("btnInterlock", state.interlockOn, "KEY: ON", "KEY: OFF");
    toggleStyle("btnMainPower", state.mainPowerOn, "POWER: ON", "POWER: OFF");
    toggleStyle("btnTec", state.tecOn, "TEC: ON", "TEC: OFF");
    toggleStyle("btnLaserEnable", state.laserEnabled, "LASER: ON", "LASER: OFF", true);

    $("wireStatusBadge").textContent = state.wiringVerified ? "VERIFIED (5/5)" : `${state.wires.length}/5 WIRES`;
    $("wireStatusBadge").className = `badge ${state.wiringVerified ? "badge-ok" : "badge-warn"}`;

    $("currentValLabel").textContent = `${state.currentMa.toFixed(1)} mA`;
    $("osaCurrValLabel").textContent = `${state.currentMa.toFixed(1)} mA`;
    $("tempValLabel").textContent = `${state.tempC.toFixed(0)} °C`;
    $("currentSlider").value = state.currentMa;
    $("osaCurrentSlider").value = state.currentMa;
    $("tempSlider").value = state.tempC;

    const liveP = state.laserEnabled ? LaserPhysics.opticalPower(state.diodeId, state.currentMa, state.tempC) : 0;
    const liveV = state.laserEnabled ? LaserPhysics.forwardVoltage(state.diodeId, state.currentMa, state.tempC) : 0;
    const spec = LaserPhysics.generateSpectrum(state.diodeId, state.currentMa, state.tempC, state.laserEnabled);
    const regime = LaserPhysics.getRegime(state.diodeId, state.currentMa, state.tempC, state.laserEnabled);

    $("lcdCurrent").textContent = state.laserEnabled ? `${state.currentMa.toFixed(1)} mA` : "0.0 mA";
    $("lcdVoltage").textContent = state.laserEnabled ? `${liveV.toFixed(2)} V` : "0.00 V";
    $("lcdPower").textContent = state.laserEnabled ? `${liveP.toFixed(2)} mW` : "0.00 mW";
    $("lcdWavelength").textContent = state.laserEnabled && state.currentMa > 0.1 ? `${spec.peakLambda.toFixed(2)} nm` : "--- nm";

    const regBadge = $("regimeBadge");
    regBadge.textContent = regime.label;
    regBadge.className = `badge ${regime.badgeClass}`;

    // Step 4 live spectral KPIs
    $("snapCountBadge").textContent = `${state.spectralSnapshots.length}/2 CAPTURED`;
    $("snapCountBadge").className = `badge ${state.spectralSnapshots.length >= 2 ? "badge-ok" : "badge-warn"}`;
    $("osaLiveLambda").textContent = state.laserEnabled && state.currentMa > 0.1 ? `${spec.peakLambda.toFixed(2)} nm` : "— nm";
    $("osaLiveFwhm").textContent = state.laserEnabled && state.currentMa > 0.1 ? `${spec.fwhmNm.toFixed(2)} nm` : "— nm";
    $("osaLiveSmsr").textContent = state.laserEnabled && state.currentMa > 0.1 ? `${spec.smsrDb.toFixed(1)} dB` : "— dB";

    // Step 5 live thermal KPIs
    const ithNow = LaserPhysics.thresholdCurrent(state.diodeId, state.tempC);
    const t0Est = LaserPhysics.estimateT0(state.thermalCurves);
    $("thermalCountBadge").textContent = `${state.thermalCurves.length}/2 TEMPERATURES`;
    $("thermalCountBadge").className = `badge ${state.thermalCurves.length >= 2 ? "badge-ok" : "badge-warn"}`;
    $("thermalLiveIth").textContent = `${ithNow.toFixed(2)} mA @ ${state.tempC}°C`;
    $("thermalLiveT0").textContent = t0Est ? `${t0Est.toFixed(1)} K` : "Plot ≥2 Temps";

    // Draw visible canvases for the active stage
    if (state.viewStep === 3) LabCharts.drawLIChart($("liCanvas"), state);
    if (state.viewStep === 4) LabCharts.drawOSAChart($("osaCanvas"), state, spec);
    if (state.viewStep === 5) LabCharts.drawLIChart($("liThermalCanvas"), state);
    if (state.viewStep === 6) {
      LabCharts.drawLIChart($("liSummaryCanvas"), state);
      LabCharts.drawOSAChart($("osaSummaryCanvas"), state, spec);
    }

    renderObservationTable();
    renderResultsPanel(spec, t0Est);
  }

  function renderObservationTable() {
    $("obsCountBadge").textContent = String(state.observations.length);
    const tbody = $("obsTableBody");
    if (!tbody) return;
    if (state.observations.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#94a3b8;padding:18px;">No readings recorded yet. Move the slider and click <b>+ Record Reading</b>.</td></tr>`;
      return;
    }
    tbody.innerHTML = state.observations
      .map(
        (r, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><b>${r.current.toFixed(1)}</b></td>
        <td>${r.voltage.toFixed(2)}</td>
        <td><b>${r.power.toFixed(2)}</b></td>
        <td>${r.lambda.toFixed(2)}</td>
        <td>${r.fwhm.toFixed(2)}</td>
        <td><span class="badge ${r.regime.includes("Stimulated") ? "badge-laser" : r.regime.includes("Threshold") ? "badge-warn" : "badge-led"}">${r.regime}</span></td>
      </tr>`
      )
      .join("");
  }

  function renderResultsPanel(liveSpec, t0Est) {
    const analysis = LaserPhysics.analyzeObservations(state.observations, state.diodeId);
    $("resIth").textContent = analysis ? `${analysis.ithEst.toFixed(2)} mA` : "— mA";
    $("resSlope").textContent = analysis ? `${analysis.slope.toFixed(3)} mW/mA` : "— mW/mA";
    $("resEtaExt").textContent = analysis ? `${analysis.etaExt.toFixed(1)} %` : "— %";
    $("resLambda").textContent = state.laserEnabled && state.currentMa > 0.1 ? `${liveSpec.peakLambda.toFixed(2)} nm` : "— nm";
    $("resFwhm").textContent = state.laserEnabled && state.currentMa > 0.1 ? `${liveSpec.fwhmNm.toFixed(2)} nm` : "— nm";
    $("resT0").textContent = t0Est ? `${t0Est.toFixed(1)} K` : "— K";
  }

  // -------------------- Experiment Actions --------------------
  function recordObservation() {
    if (!state.laserEnabled) {
      showToast("Click 'LASER: OFF' to enable Laser Output first.", "error");
      return;
    }
    const I = Number(state.currentMa.toFixed(1));
    const V = LaserPhysics.forwardVoltage(state.diodeId, I, state.tempC);
    const P = LaserPhysics.opticalPower(state.diodeId, I, state.tempC);
    const spec = LaserPhysics.generateSpectrum(state.diodeId, I, state.tempC, true);
    const reg = LaserPhysics.getRegime(state.diodeId, I, state.tempC, true);

    const idx = state.observations.findIndex((r) => Math.abs(r.current - I) < 0.2 && r.tempC === state.tempC);
    const entry = { current: I, voltage: V, power: P, lambda: spec.peakLambda, fwhm: spec.fwhmNm, smsr: spec.smsrDb, tempC: state.tempC, regime: reg.label };
    if (idx >= 0) state.observations[idx] = entry;
    else state.observations.push(entry);
    state.observations.sort((a, b) => a.current - b.current);

    showToast(`Recorded: I = ${I.toFixed(1)} mA, P = ${P.toFixed(2)} mW`, "success");
    updateAllVisuals();
  }

  function autoSweepLI() {
    state.laserEnabled = true;
    const ith = LaserPhysics.thresholdCurrent(state.diodeId, state.tempC);
    const pts = [0, 5, 10, 15, Math.round(ith - 3), Math.round(ith), Math.round(ith + 3), 35, 45, 55, 65, 75, 85, 95]
      .filter((v, i, a) => v >= 0 && v <= 100 && a.indexOf(v) === i)
      .sort((a, b) => a - b);

    state.observations = pts.map((I) => {
      const V = LaserPhysics.forwardVoltage(state.diodeId, I, state.tempC);
      const P = LaserPhysics.opticalPower(state.diodeId, I, state.tempC);
      const spec = LaserPhysics.generateSpectrum(state.diodeId, I, state.tempC, true);
      const reg = LaserPhysics.getRegime(state.diodeId, I, state.tempC, true);
      return { current: I, voltage: V, power: P, lambda: spec.peakLambda, fwhm: spec.fwhmNm, smsr: spec.smsrDb, tempC: state.tempC, regime: reg.label };
    });
    state.currentMa = 60;
    showToast(`✓ Auto-Sweep complete (${state.observations.length} points)! Click 'Proceed to Step 4' below.`, "success");
    updateAllVisuals();
  }

  function captureSpectralSnapshot() {
    if (!state.laserEnabled || state.currentMa <= 0.1) {
      showToast("Set Injection Current > 0 mA to capture spectrum.", "error");
      return;
    }
    const spec = LaserPhysics.generateSpectrum(state.diodeId, state.currentMa, state.tempC, true);
    const reg = LaserPhysics.getRegime(state.diodeId, state.currentMa, state.tempC, true);
    const label = `${state.currentMa.toFixed(0)}mA (${reg.code}, FWHM ${spec.fwhmNm.toFixed(2)}nm)`;
    if (state.spectralSnapshots.length >= 3) state.spectralSnapshots.shift();
    state.spectralSnapshots.push({ label, spec });
    showToast(`Captured OSA Snapshot: ${label}`, "success");
    updateAllVisuals();
  }

  function jumpToRegime(mode) {
    state.laserEnabled = true;
    const ith = LaserPhysics.thresholdCurrent(state.diodeId, state.tempC);
    if (mode === "below") state.currentMa = Math.max(5, Math.round(ith * 0.45));
    else if (mode === "near") state.currentMa = Math.round(ith);
    else state.currentMa = Math.min(85, Math.round(ith * 2.4));
    updateAllVisuals();
  }

  function addThermalCurve() {
    const ith = LaserPhysics.thresholdCurrent(state.diodeId, state.tempC);
    if (state.thermalCurves.some((c) => c.tempC === state.tempC && c.diodeId === state.diodeId)) {
      showToast(`Thermal L-I curve for ${state.tempC}°C is already plotted.`, "info");
      return;
    }
    state.thermalCurves.push({ diodeId: state.diodeId, tempC: state.tempC, ith });
    state.thermalCurves.sort((a, b) => a.tempC - b.tempC);
    showToast(`Plotted Thermal L-I Curve at ${state.tempC}°C (Ith ≈ ${ith.toFixed(1)} mA).`, "success");
    updateAllVisuals();
  }

  function exportCSV() {
    if (state.observations.length === 0) {
      showToast("No observations to export yet.", "error");
      return;
    }
    const diode = LaserPhysics.getDiode(state.diodeId);
    const lines = [
      `# Experiment: Characterization of Laser Diode Light-Current (L-I) and Spectral Profiles`,
      `# Diode: ${diode.name}`,
      `SrNo,Current_mA,ForwardVoltage_V,OpticalPower_mW,PeakWavelength_nm,FWHM_nm,SMSR_dB,Temp_C,Regime`
    ];
    state.observations.forEach((r, i) => {
      lines.push(`${i + 1},${r.current.toFixed(1)},${r.voltage.toFixed(2)},${r.power.toFixed(3)},${r.lambda.toFixed(2)},${r.fwhm.toFixed(2)},${r.smsr.toFixed(1)},${r.tempC},"${r.regime}"`);
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laser_diode_LI_observations_${state.diodeId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Observation table downloaded as CSV!", "success");
  }

  function switchSection(secId) {
    state.activeSection = secId;
    document.querySelectorAll(".vl-section").forEach((s) => s.classList.remove("active"));
    const target = $(`sec-${secId}`);
    if (target) target.classList.add("active");
    document.querySelectorAll(".vl-nav-item button").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.section === secId);
    });
    if (secId === "simulation") requestAnimationFrame(() => updateAllVisuals());
  }

  function updateAllVisuals() {
    renderWizardStages();
    renderWireChecklist();
    renderWorkbench();
    updateControlsAndCharts();
  }

  // -------------------- Interactive Quiz Renderer --------------------
  function renderQuiz(containerId, data, prefix) {
    const container = $(containerId);
    if (!container) return;
    let html = "";
    data.forEach((q, qi) => {
      html += `<div class="quiz-card" id="${prefix}_card_${qi}">
        <div class="quiz-q">Q${qi + 1}. ${q.question}</div>`;
      Object.entries(q.answers).forEach(([key, text]) => {
        html += `<label class="quiz-opt" id="${prefix}_opt_${qi}_${key}">
          <input type="radio" name="${prefix}_q_${qi}" value="${key}" />
          <span><b>(${key})</b> ${text}</span>
        </label>`;
      });
      html += `<div class="quiz-exp" id="${prefix}_exp_${qi}" style="display:none;"></div></div>`;
    });
    html += `<div class="btn-row">
      <button class="btn btn-primary" id="${prefix}_submit">Submit Quiz</button>
      <button class="btn btn-outline" id="${prefix}_reset">Reset Answers</button>
    </div>
    <div id="${prefix}_score" class="quiz-score-banner" style="display:none;"></div>`;
    container.innerHTML = html;

    $(`${prefix}_submit`).addEventListener("click", () => {
      let score = 0;
      data.forEach((q, qi) => {
        const chosen = document.querySelector(`input[name="${prefix}_q_${qi}"]:checked`);
        const expEl = $(`${prefix}_exp_${qi}`);
        Object.keys(q.answers).forEach((k) => $(`${prefix}_opt_${qi}_${k}`).classList.remove("correct", "wrong"));
        const val = chosen ? chosen.value : null;
        if (val === q.correctAnswer) {
          score++;
          $(`${prefix}_opt_${qi}_${val}`).classList.add("correct");
          expEl.innerHTML = `<strong>Correct!</strong> ${q.explanations[val]}`;
        } else {
          if (val) $(`${prefix}_opt_${qi}_${val}`).classList.add("wrong");
          $(`${prefix}_opt_${qi}_${q.correctAnswer}`).classList.add("correct");
          expEl.innerHTML = `<strong>Correct Answer: (${q.correctAnswer}).</strong> ${val ? q.explanations[val] + " " : ""}${q.explanations[q.correctAnswer]}`;
        }
        expEl.style.display = "block";
      });
      const scoreEl = $(`${prefix}_score`);
      scoreEl.textContent = `Your Score: ${score} / ${data.length} (${Math.round((score / data.length) * 100)}%)`;
      scoreEl.style.display = "block";
    });

    $(`${prefix}_reset`).addEventListener("click", () => renderQuiz(containerId, data, prefix));
  }

  // -------------------- Init & Event Listeners --------------------
  function init() {
    initHoverTooltips();

    document.querySelectorAll(".vl-nav-item button").forEach((btn) => {
      btn.addEventListener("click", () => switchSection(btn.dataset.section));
    });

    $("btnToggleSidebar").addEventListener("click", () => {
      $("vlSidebar").classList.toggle("collapsed");
      setTimeout(() => updateAllVisuals(), 220);
    });

    // Clickable stepper pills
    document.querySelectorAll(".step-pill").forEach((pill) => {
      pill.addEventListener("click", () => goToStep(Number(pill.dataset.step)));
    });

    // Bottom Wizard Navigation Buttons
    $("btnPrevStep").addEventListener("click", () => goToStep(state.viewStep - 1));
    $("btnNextStep").addEventListener("click", () => {
      if (state.viewStep < 6) goToStep(state.viewStep + 1);
      else switchSection("posttest");
    });

    // Workbench terminals
    Object.keys(TERMINALS).forEach((id) => {
      const el = $(`term_${id}`);
      if (el) el.addEventListener("click", () => handleTerminalClick(id));
    });

    // Step 1 buttons
    $("btnVerifyWiring").addEventListener("click", verifyConnections);
    $("btnAutoConnect").addEventListener("click", autoConnectWires);
    $("btnResetWiring").addEventListener("click", resetWires);

    // Step 2 buttons
    $("btnInterlock").addEventListener("click", () => {
      state.interlockOn = !state.interlockOn;
      if (!state.interlockOn) state.laserEnabled = false;
      updateAllVisuals();
    });
    $("btnMainPower").addEventListener("click", () => {
      if (!state.interlockOn) {
        showToast("Turn ON the Laser Safety Interlock Key first (Step 2.1).", "error");
        return;
      }
      state.mainPowerOn = !state.mainPowerOn;
      if (!state.mainPowerOn) {
        state.tecOn = false;
        state.laserEnabled = false;
      }
      updateAllVisuals();
    });
    $("btnTec").addEventListener("click", () => {
      if (!state.mainPowerOn) {
        showToast("Turn ON Controller Main Power first (Step 2.2).", "error");
        return;
      }
      state.tecOn = !state.tecOn;
      if (!state.tecOn) state.laserEnabled = false;
      updateAllVisuals();
    });
    $("diodeSelect").addEventListener("change", (e) => {
      state.diodeId = e.target.value;
      state.observations = [];
      state.spectralSnapshots = [];
      state.thermalCurves = [];
      showToast(`Loaded ${LaserPhysics.getDiode(state.diodeId).name}.`, "info");
      updateAllVisuals();
    });

    // Step 3 buttons
    $("btnLaserEnable").addEventListener("click", () => {
      state.laserEnabled = !state.laserEnabled;
      updateAllVisuals();
    });
    $("currentSlider").addEventListener("input", (e) => {
      state.currentMa = parseFloat(e.target.value);
      updateAllVisuals();
    });
    $("btnCurrMinus").addEventListener("click", () => {
      state.currentMa = Math.max(0, Number((state.currentMa - 2).toFixed(1)));
      updateAllVisuals();
    });
    $("btnCurrPlus").addEventListener("click", () => {
      state.currentMa = Math.min(100, Number((state.currentMa + 2).toFixed(1)));
      updateAllVisuals();
    });
    $("btnRecord").addEventListener("click", recordObservation);
    $("btnAutoSweep").addEventListener("click", autoSweepLI);
    $("btnClearObs").addEventListener("click", () => {
      state.observations = [];
      updateAllVisuals();
    });
    $("btnExportCsvStep3").addEventListener("click", exportCSV);

    // Step 4 buttons
    $("osaCurrentSlider").addEventListener("input", (e) => {
      state.laserEnabled = true;
      state.currentMa = parseFloat(e.target.value);
      updateAllVisuals();
    });
    $("btnJumpBelow").addEventListener("click", () => jumpToRegime("below"));
    $("btnJumpNear").addEventListener("click", () => jumpToRegime("near"));
    $("btnJumpAbove").addEventListener("click", () => jumpToRegime("above"));
    $("btnCaptureSpec").addEventListener("click", captureSpectralSnapshot);
    $("btnClearSpec").addEventListener("click", () => {
      state.spectralSnapshots = [];
      updateAllVisuals();
    });
    $("osaScaleSelect").addEventListener("change", (e) => {
      state.osaScale = e.target.value;
      updateAllVisuals();
    });

    // Step 5 buttons
    $("tempSlider").addEventListener("input", (e) => {
      state.tempC = parseFloat(e.target.value);
      updateAllVisuals();
    });
    $("btnAddThermal").addEventListener("click", addThermalCurve);
    $("btnClearThermal").addEventListener("click", () => {
      state.thermalCurves = [];
      updateAllVisuals();
    });

    // Step 6 buttons
    $("btnExportCsv").addEventListener("click", exportCSV);
    $("btnPrintReport").addEventListener("click", () => window.print());
    $("btnGoPosttest").addEventListener("click", () => switchSection("posttest"));

    // Modals & Header stars
    $("btnRateMe").addEventListener("click", () => $("modalRate").classList.add("open"));
    $("btnReportBug").addEventListener("click", () => $("modalBug").classList.add("open"));
    document.querySelectorAll(".modal-close").forEach((b) => {
      b.addEventListener("click", () => {
        $("modalRate").classList.remove("open");
        $("modalBug").classList.remove("open");
      });
    });
    $("btnSubmitRate").addEventListener("click", () => {
      $("modalRate").classList.remove("open");
      showToast("Thank you for rating this Virtual Lab experiment!", "success");
    });
    $("btnSubmitBug").addEventListener("click", () => {
      $("modalBug").classList.remove("open");
      showToast("Bug report recorded. Thank you!", "success");
    });
    $("feedbackForm").addEventListener("submit", (e) => {
      e.preventDefault();
      e.target.reset();
      showToast("Feedback submitted successfully!", "success");
    });

    const stars = document.querySelectorAll(".vl-star");
    stars.forEach((st, idx) => {
      st.addEventListener("click", () => {
        stars.forEach((s, i) => s.classList.toggle("empty", i > idx));
        showToast(`Rated ${idx + 1} / 5 stars!`, "success");
      });
    });

    renderQuiz("pretestContainer", PRETEST_DATA, "pre");
    renderQuiz("posttestContainer", POSTTEST_DATA, "post");

    window.addEventListener("resize", () => {
      if (state.activeSection === "simulation") updateAllVisuals();
    });

    switchSection("simulation");
    updateAllVisuals();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
