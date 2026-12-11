### Procedure

Follow these six sequential steps in the **Simulation** tab to perform the complete physical benchtop characterization of the Laser Diode:

---

#### Step 1: Circuit & Optical Bench Wiring
1. Inspect the four benchtop instruments on the virtual optical table:
   - **Laser Diode Current & TEC Controller**
   - **Laser Diode Mount (with Thermistor/TEC & Optical Output)**
   - **Optical Power Meter**
   - **Optical Spectrum Analyzer (OSA)**
2. Make the required electrical and optical fiber connections by clicking a source terminal and then clicking its matching destination terminal:
   - Connect **LD (+)** (Red) on the Controller to **Anode (+)** (Red) on the Laser Mount.
   - Connect **LD (−)** (Black) on the Controller to **Cathode (−)** (Black) on the Laser Mount.
   - Connect **TEC Control** (Blue/Orange) on the Controller to **TEC In** on the Laser Mount.
   - Connect **Optical Fiber Output** on the Laser Mount to the **Optical Power Meter Input** (via the 50:50 optical coupler).
   - Connect **Coupler Tap Output** to the **OSA Optical Input**.
3. Click **Verify Connections**. Ensure all 5 connections are valid with correct polarity before proceeding. *(If needed, click **Auto-Connect** for guided assistance or **Reset Wires** to rewire.)*

---

#### Step 2: Safety Interlock, Power-On & TEC Stabilization
1. Turn the **Laser Safety Interlock Key** to **ON** (confirming laser eye-safety protocol).
2. Switch **MAIN POWER** to **ON** and verify that the Controller `PWR OK` indicator illuminates green.
3. Enable **TEC Control** (`TEC: ON`) and verify the default case temperature is stabilized at **$25^\circ\text{C}$** (`TEC LOCKED`).
4. Select the desired **Laser Diode under test** (e.g., *650 nm AlGaInP Red FP Laser*, *1310 nm InGaAsP Telecom Laser*, or *1550 nm InGaAsP Telecom Laser*).

---

#### Step 3: Laser Enable & Light-Current (L-I) Measurement
1. Click **LASER OUTPUT: ENABLE** to activate the bias current source (starting safely at $0\text{ mA}$).
2. Gradually increase the **Injection Current ($I$)** from $0\text{ mA}$ to $90\text{ mA}$ in steps of $5\text{–}10\text{ mA}$ (take finer $2\text{–}5\text{ mA}$ steps near the threshold knee).
3. At each current setting, observe the digital displays for **Drive Current ($I$)**, **Forward Voltage ($V_f$)**, **Optical Power ($P_{opt}$)**, and the operating regime indicator (**Spontaneous LED** vs. **Stimulated Lasing**).
4. Click **Record Reading** at each point (record at least 6 points spanning below and above threshold, or use **Auto-Sweep L-I** to populate a complete sweep) and observe the real-time **L-I Characteristic Plot**.

---

#### Step 4: Spectral Profile Characterization (OSA Analysis)
1. Switch attention to the **Optical Spectrum Analyzer (OSA)** display panel.
2. Set the injection current to three representative regimes and click **Capture Spectrum** at each:
   - **Below Threshold ($I < I_{th}$, e.g., $10\text{ mA}$):** Observe the broad, low-amplitude spontaneous emission spectrum (large FWHM).
   - **Near Threshold ($I \approx I_{th}$):** Observe spectral narrowing and emerging Fabry-Pérot longitudinal modes.
   - **Above Threshold ($I > I_{th}$, e.g., $60\text{ mA}$):** Observe the sharp dominant lasing mode, narrow FWHM, and high Side-Mode Suppression Ratio (SMSR).
3. Compare the overlaid spectral snapshots on the OSA graph and note $\lambda_p$, FWHM, and SMSR.

---

#### Step 5: Temperature Dependence Study
1. Adjust the **TEC Case Temperature ($T$)** to at least two different values (e.g., $15^\circ\text{C}$, $25^\circ\text{C}$, $35^\circ\text{C}$, and $45^\circ\text{C}$).
2. Click **Add Thermal L-I Curve** at each temperature to overlay multiple L-I curves on the plot.
3. Observe how raising the temperature shifts the threshold current $I_{th}$ to the right (higher current) and shifts the peak wavelength $\lambda_p$ toward longer wavelengths (red-shift).

---

#### Step 6: Parameter Extraction, Results & Export
1. Review the automatically computed **Experimental Results Panel**:
   - Threshold Current $I_{th}$ (mA)
   - Slope Efficiency $\eta_d$ (mW/mA)
   - External Differential Quantum Efficiency $\eta_{ext}$ (%)
   - Peak Wavelength $\lambda_p$ (nm), FWHM (nm), and SMSR (dB)
   - Characteristic Temperature $T_0$ (K)
2. Click **Export Observation CSV** or **Print Lab Report** to save your experimental data for submission.