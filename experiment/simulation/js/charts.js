/**
 * charts.js
 * Zero-dependency High-DPI HTML5 Canvas Plotters for:
 *  1. Light-Current (L-I) Characteristic Curve (with Ith tangent & thermal overlays)
 *  2. Optical Spectrum Analyzer (OSA) Spectral Profile (dBm or Normalized Linear)
 */

const LabCharts = (() => {
  function prepCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }

  /**
   * Draw Light-Current (L-I) Characteristic Plot
   */
  function drawLIChart(canvas, state) {
    if (!canvas) return;
    const { ctx, w, h } = prepCanvas(canvas);
    const pad = { top: 26, right: 20, bottom: 44, left: 54 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;

    const maxI = 100;
    // Dynamic Y max based on diode & data
    let maxP = 30;
    const diode = LaserPhysics.getDiode(state.diodeId);
    const estMax = LaserPhysics.opticalPower(state.diodeId, 100, 15);
    maxP = Math.max(20, Math.ceil(estMax / 5) * 5 + 5);
    for (const r of state.observations) {
      if (r.power + 3 > maxP) maxP = Math.ceil((r.power + 3) / 5) * 5;
    }

    const xOf = (I) => pad.left + (I / maxI) * pw;
    const yOf = (P) => pad.top + ph - (Math.min(P, maxP) / maxP) * ph;

    // Background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);

    // Grid
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const x = xOf(i * 10);
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, pad.top + ph);
      ctx.stroke();
    }
    const ySteps = 5;
    for (let j = 0; j <= ySteps; j++) {
      const val = (maxP * j) / ySteps;
      const y = yOf(val);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + pw, y);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + ph);
    ctx.lineTo(pad.left + pw, pad.top + ph);
    ctx.stroke();

    // Tick labels
    ctx.fillStyle = "#475569";
    ctx.font = "11px Segoe UI, Arial, sans-serif";
    ctx.textAlign = "center";
    for (let i = 0; i <= 10; i += 2) {
      ctx.fillText(String(i * 10), xOf(i * 10), pad.top + ph + 16);
    }
    ctx.textAlign = "right";
    for (let j = 0; j <= ySteps; j++) {
      const val = (maxP * j) / ySteps;
      ctx.fillText(val.toFixed(0), pad.left - 8, yOf(val) + 4);
    }

    // Axis titles
    ctx.fillStyle = "#1e293b";
    ctx.font = "600 12px Segoe UI, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Injection Current, I (mA)", pad.left + pw / 2, h - 8);

    ctx.save();
    ctx.translate(15, pad.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Optical Power, P (mW)", 0, 0);
    ctx.restore();

    // Thermal overlay curves (Step 5)
    const thermalColors = ["#0284c7", "#16a34a", "#ea580c", "#9333ea", "#dc2626"];
    state.thermalCurves.forEach((curve, idx) => {
      const color = thermalColors[idx % thermalColors.length];
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash(idx === 0 ? [] : [5, 3]);
      ctx.beginPath();
      for (let I = 0; I <= 100; I += 2) {
        const P = LaserPhysics.opticalPower(curve.diodeId, I, curve.tempC);
        const x = xOf(I);
        const y = yOf(P);
        if (I === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Legend badge at top-left
      const lx = pad.left + 10;
      const ly = pad.top + 14 + idx * 15;
      ctx.fillStyle = color;
      ctx.fillRect(lx, ly - 5, 14, 3);
      ctx.fillStyle = "#334155";
      ctx.font = "11px Segoe UI, Arial, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`T = ${curve.tempC}°C (Ith ≈ ${curve.ith.toFixed(1)} mA)`, lx + 19, ly);
    });

    // If user has recorded points, draw fitted smooth line & Ith tangent extrapolation
    if (state.observations.length > 0) {
      const sorted = [...state.observations].sort((a, b) => a.current - b.current);

      // Connect recorded points
      ctx.strokeStyle = "#1b75bc";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      sorted.forEach((pt, idx) => {
        const x = xOf(pt.current);
        const y = yOf(pt.power);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Tangent extrapolation to X-axis for Ith
      const analysis = LaserPhysics.analyzeObservations(state.observations, state.diodeId);
      if (analysis) {
        ctx.strokeStyle = "#ff6600";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        const x0 = xOf(analysis.ithEst);
        const y0 = yOf(0);
        const iEnd = Math.min(95, analysis.ithEst + 55);
        const pEnd = analysis.slope * (iEnd - analysis.ithEst);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(xOf(iEnd), yOf(pEnd));
        ctx.stroke();
        ctx.setLineDash([]);

        // Ith marker on X-axis
        ctx.fillStyle = "#ff6600";
        ctx.beginPath();
        ctx.arc(x0, y0, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "700 11px Segoe UI, Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`Ith ≈ ${analysis.ithEst.toFixed(1)} mA`, x0, y0 - 9);
      }

      // Recorded scatter points
      sorted.forEach((pt) => {
        const x = xOf(pt.current);
        const y = yOf(pt.power);
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#1b75bc";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(x, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else if (state.thermalCurves.length === 0) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "13px Segoe UI, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Record readings in Step 3 to plot the L-I Curve", pad.left + pw / 2, pad.top + ph / 2);
    }

    // Live operating point crosshair when laser is enabled
    if (state.laserEnabled) {
      const liveP = LaserPhysics.opticalPower(state.diodeId, state.currentMa, state.tempC);
      const lx = xOf(state.currentMa);
      const ly = yOf(liveP);

      ctx.strokeStyle = "rgba(220, 38, 38, 0.35)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(lx, pad.top);
      ctx.lineTo(lx, pad.top + ph);
      ctx.moveTo(pad.left, ly);
      ctx.lineTo(pad.left + pw, ly);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = diode.beamColor;
      ctx.beginPath();
      ctx.arc(lx, ly, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // Top title
    ctx.fillStyle = "#0f172a";
    ctx.font = "700 12.5px Segoe UI, Arial, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`${diode.shortName} @ ${state.tempC}°C`, pad.left + pw, 16);
  }

  /**
   * Draw Optical Spectrum Analyzer (OSA) Plot
   */
  function drawOSAChart(canvas, state, liveSpectrum) {
    if (!canvas) return;
    const { ctx, w, h } = prepCanvas(canvas);
    const pad = { top: 26, right: 18, bottom: 44, left: 56 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;

    // Dark instrument-grade OSA screen
    ctx.fillStyle = "#09111e";
    ctx.fillRect(0, 0, w, h);

    const wls = liveSpectrum.wavelengths;
    const minWl = wls[0];
    const maxWl = wls[wls.length - 1];
    const isDbm = state.osaScale === "dbm";
    const minY = isDbm ? -75 : 0;
    const maxY = isDbm ? 15 : 1.08;

    const xOf = (wl) => pad.left + ((wl - minWl) / (maxWl - minWl)) * pw;
    const yOf = (val) => pad.top + ph - ((Math.max(minY, Math.min(maxY, val)) - minY) / (maxY - minY)) * ph;

    // OSA graticule grid
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i++) {
      const x = pad.left + (pw * i) / 8;
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, pad.top + ph);
      ctx.stroke();
    }
    const yDivs = isDbm ? 6 : 5;
    for (let j = 0; j <= yDivs; j++) {
      const y = pad.top + (ph * j) / yDivs;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + pw, y);
      ctx.stroke();
    }

    // Border frame
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad.left, pad.top, pw, ph);

    // Captured reference snapshots (Step 4)
    const snapColors = ["#38bdf8", "#facc15", "#f472b6"];
    state.spectralSnapshots.forEach((snap, idx) => {
      const color = snapColors[idx % snapColors.length];
      const sMax = Math.max(...snap.spec.linear, 1e-6);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      snap.spec.wavelengths.forEach((wl, i) => {
        if (wl < minWl || wl > maxWl) return;
        const val = isDbm ? snap.spec.dbm[i] : snap.spec.linear[i] / sMax;
        const x = xOf(wl);
        const y = yOf(val);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      // Legend
      const lx = pad.left + 10;
      const ly = pad.top + 15 + idx * 15;
      ctx.fillStyle = color;
      ctx.fillRect(lx, ly - 5, 12, 3);
      ctx.font = "11px Consolas, monospace";
      ctx.textAlign = "left";
      ctx.fillText(snap.label, lx + 17, ly);
    });

    // Live OSA Trace
    const liveMax = Math.max(...liveSpectrum.linear, 1e-6);
    ctx.strokeStyle = state.laserEnabled ? "#4ade80" : "#64748b";
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    wls.forEach((wl, i) => {
      const val = isDbm ? liveSpectrum.dbm[i] : liveSpectrum.linear[i] / liveMax;
      const x = xOf(wl);
      const y = yOf(val);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Peak marker triangle when laser is ON
    if (state.laserEnabled && state.currentMa > 0.1) {
      const px = xOf(liveSpectrum.peakLambda);
      const peakVal = isDbm ? Math.max(...liveSpectrum.dbm) : 1.0;
      const py = yOf(peakVal);
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(px, py - 2);
      ctx.lineTo(px - 5, py - 10);
      ctx.lineTo(px + 5, py - 10);
      ctx.closePath();
      ctx.fill();
    }

    // Tick labels
    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px Consolas, monospace";
    ctx.textAlign = "center";
    for (let i = 0; i <= 4; i++) {
      const wl = minWl + ((maxWl - minWl) * i) / 4;
      ctx.fillText(wl.toFixed(1), xOf(wl), pad.top + ph + 16);
    }
    ctx.textAlign = "right";
    for (let j = 0; j <= yDivs; j++) {
      const val = maxY - ((maxY - minY) * j) / yDivs;
      const label = isDbm ? val.toFixed(0) : val.toFixed(1);
      ctx.fillText(label, pad.left - 8, pad.top + (ph * j) / yDivs + 4);
    }

    // Axis titles
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 11.5px Segoe UI, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Wavelength, λ (nm)", pad.left + pw / 2, h - 8);

    ctx.save();
    ctx.translate(15, pad.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(isDbm ? "Optical Power (dBm)" : "Normalized Intensity", 0, 0);
    ctx.restore();

    // Header telemetry bar inside OSA
    ctx.fillStyle = "#38bdf8";
    ctx.font = "600 11.5px Consolas, monospace";
    ctx.textAlign = "right";
    const infoText = state.laserEnabled && state.currentMa > 0.1
      ? `λp=${liveSpectrum.peakLambda.toFixed(2)}nm | FWHM=${liveSpectrum.fwhmNm.toFixed(2)}nm | SMSR=${liveSpectrum.smsrDb.toFixed(1)}dB`
      : "OSA STANDBY — ENABLE LASER OUTPUT";
    ctx.fillText(infoText, pad.left + pw, 16);
  }

  return {
    drawLIChart,
    drawOSAChart
  };
})();
