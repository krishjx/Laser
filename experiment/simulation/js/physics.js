/**
 * physics.js
 * Semiconductor Fabry-Perot Laser Diode L-I, Thermal, and Spectral Physics Model
 */

const LaserPhysics = (() => {
  const Q_CHARGE = 1.60217663e-19;
  const H_PLANCK = 6.62607015e-34;
  const C_LIGHT = 2.99792458e8;

  const DIODES = {
    ld650: {
      id: "ld650",
      name: "650 nm AlGaInP Visible Red FP Laser",
      shortName: "650 nm Red (AlGaInP)",
      lambdaNom: 650.0,     // nm at 25 C
      ith25: 25.0,          // mA at 25 C
      slope25: 0.45,        // mW/mA at 25 C
      t0: 85.0,             // Characteristic temperature (K)
      fsr: 0.28,            // Fabry-Perot longitudinal mode spacing (nm)
      dLambdaDT: 0.15,      // Thermal wavelength red-shift (nm/C)
      dLambdaDI: 0.006,     // Self-heating shift (nm/mA)
      vfKnee: 1.95,         // Forward voltage turn-on (V)
      rSeries: 4.5,         // Series resistance (ohms)
      spontEff: 0.0028,     // Spontaneous emission efficiency (mW/mA)
      ledFwhm: 18.0,        // Below-threshold broad LED FWHM (nm)
      lasingFwhm: 0.35,     // Above-threshold spectral envelope FWHM (nm)
      spanNm: 24.0,         // Default OSA span around peak (nm)
      beamColor: "#ff2a2a",
      isVisible: true
    },
    ld1310: {
      id: "ld1310",
      name: "1310 nm InGaAsP Telecom FP Laser",
      shortName: "1310 nm Telecom (InGaAsP)",
      lambdaNom: 1310.0,
      ith25: 18.0,
      slope25: 0.34,
      t0: 65.0,
      fsr: 0.72,
      dLambdaDT: 0.35,
      dLambdaDI: 0.009,
      vfKnee: 1.05,
      rSeries: 5.2,
      spontEff: 0.0022,
      ledFwhm: 32.0,
      lasingFwhm: 1.15,
      spanNm: 40.0,
      beamColor: "#a855f7", // False-color IR indicator on workbench
      isVisible: false
    },
    ld1550: {
      id: "ld1550",
      name: "1550 nm InGaAsP Telecom FP Laser",
      shortName: "1550 nm Telecom (InGaAsP)",
      lambdaNom: 1550.0,
      ith25: 22.0,
      slope25: 0.28,
      t0: 55.0,
      fsr: 0.88,
      dLambdaDT: 0.42,
      dLambdaDI: 0.011,
      vfKnee: 0.96,
      rSeries: 5.8,
      spontEff: 0.0020,
      ledFwhm: 36.0,
      lasingFwhm: 1.35,
      spanNm: 46.0,
      beamColor: "#c084fc", // False-color IR indicator on workbench
      isVisible: false
    }
  };

  function getDiode(diodeId) {
    return DIODES[diodeId] || DIODES.ld650;
  }

  /**
   * Temperature-dependent threshold current (Pankove exponential law)
   */
  function thresholdCurrent(diodeId, tempC) {
    const d = getDiode(diodeId);
    return d.ith25 * Math.exp((tempC - 25.0) / d.t0);
  }

  /**
   * Temperature-dependent slope efficiency (mild thermal derating)
   */
  function slopeEfficiency(diodeId, tempC) {
    const d = getDiode(diodeId);
    const derate = Math.max(0.55, 1 - 0.0045 * (tempC - 25.0));
    return d.slope25 * derate;
  }

  /**
   * Optical output power P_opt (mW) vs injection current I (mA) and case temp T (C)
   */
  function opticalPower(diodeId, currentMa, tempC) {
    if (currentMa <= 0.05) return 0.0;
    const d = getDiode(diodeId);
    const ith = thresholdCurrent(diodeId, tempC);
    const eta = slopeEfficiency(diodeId, tempC);

    // Spontaneous emission (LED region)
    const pSpont = d.spontEff * Math.min(currentMa, ith * 1.15);

    // Smooth stimulated emission onset around threshold
    const knee = 1.45;
    const x = (currentMa - ith) / knee;
    // Numerically stable softplus
    const softplus = x > 20 ? x : Math.log(1 + Math.exp(x));
    let pStim = eta * knee * softplus;

    // Gentle thermal rollover above 82 mA
    if (currentMa > 82) {
      const excess = currentMa - 82;
      const rollover = Math.max(0.72, 1 - 0.00055 * excess * excess);
      pStim *= rollover;
    }

    return Math.max(0, pSpont + pStim);
  }

  /**
   * Forward voltage Vf (V) vs injection current I (mA) and temp T (C)
   */
  function forwardVoltage(diodeId, currentMa, tempC) {
    if (currentMa <= 0.05) return 0.0;
    const d = getDiode(diodeId);
    const tempCoeff = -0.0022 * (tempC - 25.0);
    const diodeDrop = d.vfKnee + tempCoeff + 0.052 * Math.log(1 + currentMa / 0.5);
    const irDrop = (currentMa / 1000.0) * d.rSeries;
    return Math.max(0, diodeDrop + irDrop);
  }

  /**
   * Peak emission wavelength (nm) including thermal & current self-heating red-shift
   */
  function peakWavelength(diodeId, currentMa, tempC) {
    const d = getDiode(diodeId);
    return d.lambdaNom + d.dLambdaDT * (tempC - 25.0) + d.dLambdaDI * currentMa;
  }

  /**
   * Operating regime classification
   */
  function getRegime(diodeId, currentMa, tempC, laserEnabled) {
    if (!laserEnabled || currentMa <= 0.1) {
      return { code: "OFF", label: "LASER OFF", badgeClass: "badge-off" };
    }
    const ith = thresholdCurrent(diodeId, tempC);
    if (currentMa < ith - 2.0) {
      return { code: "LED", label: "Spontaneous (LED)", badgeClass: "badge-led" };
    }
    if (currentMa <= ith + 2.5) {
      return { code: "THRESH", label: "Near Threshold", badgeClass: "badge-warn" };
    }
    return { code: "LASING", label: "Stimulated (LASING)", badgeClass: "badge-laser" };
  }

  /**
   * External Differential Quantum Efficiency (eta_ext) in %
   */
  function externalQuantumEfficiency(slopeMwPerMa, lambdaNm) {
    const lambdaM = lambdaNm * 1e-9;
    const photonEnergyEv = (H_PLANCK * C_LIGHT) / (Q_CHARGE * lambdaM); // in eV (== V)
    return (slopeMwPerMa / photonEnergyEv) * 100.0;
  }

  /**
   * Generate Optical Spectrum Analyzer (OSA) trace
   * Returns { wavelengths[], linear[], dbm[], peakLambda, fwhmNm, smsrDb }
   */
  function generateSpectrum(diodeId, currentMa, tempC, laserEnabled) {
    const d = getDiode(diodeId);
    const ith = thresholdCurrent(diodeId, tempC);
    const center = peakWavelength(diodeId, currentMa, tempC);
    const halfSpan = d.spanNm / 2.0;
    const points = 320;
    const wavelengths = [];
    const linear = [];
    const dbm = [];

    if (!laserEnabled || currentMa <= 0.1) {
      for (let i = 0; i < points; i++) {
        const wl = center - halfSpan + (d.spanNm * i) / (points - 1);
        wavelengths.push(wl);
        const noiseDbm = -72 + (Math.sin(i * 1.7) * 0.8);
        dbm.push(noiseDbm);
        linear.push(Math.pow(10, noiseDbm / 10));
      }
      return {
        wavelengths,
        linear,
        dbm,
        peakLambda: center,
        fwhmNm: 0,
        smsrDb: 0,
        regime: "OFF"
      };
    }

    const ratio = currentMa / ith;
    const pTotalMw = opticalPower(diodeId, currentMa, tempC);

    // Smooth lasing transition parameter s in [0, 1]
    const s = 1 / (1 + Math.exp(-(currentMa - ith) / 2.2));

    // Spontaneous ASE Gaussian envelope
    const aseSigma = d.ledFwhm / 2.355;
    const asePeak = Math.max(0.0004, d.spontEff * Math.min(currentMa, ith) * 0.12);

    // Stimulated Fabry-Perot longitudinal modes
    // Mode envelope narrows as current goes above threshold
    const envWidth = d.lasingFwhm * (1.8 - 0.75 * Math.min(1, Math.max(0, (ratio - 1) / 2.0)));
    const envSigma = Math.max(d.fsr * 0.55, envWidth / 2.355);
    const modeLinewidth = Math.max(0.055, d.fsr * (0.28 - 0.16 * s));

    // Stimulated amplitude scaling
    const stimScale = Math.max(0, pTotalMw * s * 0.85);

    let maxLinear = 1e-9;
    let peakIdx = 0;

    for (let i = 0; i < points; i++) {
      const wl = center - halfSpan + (d.spanNm * i) / (points - 1);
      wavelengths.push(wl);

      const dw = wl - center;
      // Broad spontaneous emission
      const ase = asePeak * Math.exp(-0.5 * (dw / aseSigma) * (dw / aseSigma));

      // Fabry-Perot comb around center wavelength
      let fpSum = 0;
      const maxM = 6;
      for (let m = -maxM; m <= maxM; m++) {
        const modeCenter = center + m * d.fsr;
        const dm = wl - modeCenter;
        // Mode gain envelope (central mode gets extra suppression advantage well above Ith)
        let modeWeight = Math.exp(-0.5 * Math.pow((m * d.fsr) / envSigma, 2));
        if (m !== 0 && ratio > 1.1) {
          // Side mode suppression grows with drive current above Ith
          const suppress = 1 / (1 + 2.6 * Math.pow(ratio - 1.0, 1.35) * Math.abs(m));
          modeWeight *= suppress;
        }
        // Lorentzian-like mode peak
        const lorentz = 1 / (1 + Math.pow(dm / modeLinewidth, 2));
        fpSum += modeWeight * lorentz;
      }

      // Tiny Fabry-Perot modulation even near threshold
      const subThresholdRipple = (1 - s) * 0.18 * ase * Math.pow(Math.cos(Math.PI * dw / d.fsr), 2);
      const valMw = Math.max(1e-7, ase + subThresholdRipple + stimScale * fpSum + 1e-7);

      linear.push(valMw);
      if (valMw > maxLinear) {
        maxLinear = valMw;
        peakIdx = i;
      }
    }

    for (let i = 0; i < points; i++) {
      const valDbm = Math.max(-72, 10 * Math.log10(linear[i]));
      dbm.push(valDbm);
    }

    // Compute empirical FWHM (nm)
    const halfMax = maxLinear * 0.5;
    let leftIdx = peakIdx;
    while (leftIdx > 0 && linear[leftIdx] >= halfMax) leftIdx--;
    let rightIdx = peakIdx;
    while (rightIdx < points - 1 && linear[rightIdx] >= halfMax) rightIdx++;
    const fwhmNm = Math.max(0.08, wavelengths[rightIdx] - wavelengths[leftIdx]);

    // Compute SMSR (dB): compare main peak to strongest side mode >= 0.65 * FSR away
    let sidePeak = 1e-7;
    const peakWl = wavelengths[peakIdx];
    for (let i = 0; i < points; i++) {
      if (Math.abs(wavelengths[i] - peakWl) >= d.fsr * 0.65) {
        if (linear[i] > sidePeak) sidePeak = linear[i];
      }
    }
    const smsrDb = ratio < 0.95 ? Math.max(0.2, 10 * Math.log10(maxLinear / sidePeak)) : Math.max(1.5, 10 * Math.log10(maxLinear / sidePeak));

    return {
      wavelengths,
      linear,
      dbm,
      peakLambda: peakWl,
      fwhmNm,
      smsrDb,
      regime: ratio < 0.92 ? "LED" : ratio <= 1.1 ? "THRESH" : "LASING"
    };
  }

  /**
   * Extract Ith and Slope Efficiency from user's recorded (I, P) observations
   * using linear regression on the active lasing points (P > 1.2 mW and I <= 85 mA)
   */
  function analyzeObservations(records, diodeId) {
    const lasingPts = records.filter((r) => r.power >= 1.2 && r.current <= 85);
    if (lasingPts.length < 2) {
      return null;
    }

    const n = lasingPts.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
    for (const pt of lasingPts) {
      sumX += pt.current;
      sumY += pt.power;
      sumXY += pt.current * pt.power;
      sumXX += pt.current * pt.current;
    }

    const denom = n * sumXX - sumX * sumX;
    if (Math.abs(denom) < 1e-9) return null;

    const slope = (n * sumXY - sumX * sumY) / denom;
    const intercept = (sumY - slope * sumX) / n;
    if (slope <= 0.01) return null;

    const ithEst = Math.max(0, -intercept / slope);
    const avgLambda = lasingPts.reduce((acc, r) => acc + r.lambda, 0) / n;
    const etaExt = externalQuantumEfficiency(slope, avgLambda);

    return {
      ithEst,
      slope,
      intercept,
      etaExt,
      avgLambda
    };
  }

  /**
   * Estimate Characteristic Temperature T0 (K) from two or more thermal curves
   */
  function estimateT0(thermalCurves) {
    if (!thermalCurves || thermalCurves.length < 2) return null;
    const sorted = [...thermalCurves].sort((a, b) => a.tempC - b.tempC);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    if (Math.abs(last.tempC - first.tempC) < 2) return null;
    const ratio = last.ith / first.ith;
    if (ratio <= 1.001) return null;
    return (last.tempC - first.tempC) / Math.log(ratio);
  }

  return {
    DIODES,
    getDiode,
    thresholdCurrent,
    slopeEfficiency,
    opticalPower,
    forwardVoltage,
    peakWavelength,
    getRegime,
    externalQuantumEfficiency,
    generateSpectrum,
    analyzeObservations,
    estimateT0
  };
})();
