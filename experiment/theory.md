### Introduction

Semiconductor laser diodes are compact, high-efficiency coherent light sources widely used in optical fiber communication, spectroscopy, optical storage, and sensing. Lasing occurs within the active region of a heavily doped direct-bandgap **p-n junction** (typically a double heterostructure or quantum-well structure) placed inside a **Fabry-Pérot optical resonant cavity** formed by cleaved crystal facets.

When forward bias is applied, electrons from the n-region and holes from the p-region are injected into the active layer, where they recombine to emit photons. Depending on the magnitude of the injection current ($I$), the laser diode exhibits two distinct operating regimes:

1. **Below Threshold ($I < I_{th}$) — Spontaneous Emission (LED Regime):**
   Optical gain is lower than internal cavity and mirror losses. Photons are emitted randomly in phase and direction, yielding low optical output power ($P_{opt}$) and a broad optical spectrum (typically $15\text{–}35\text{ nm}$ FWHM).
2. **Above Threshold ($I > I_{th}$) — Stimulated Emission (Lasing Regime):**
   Once carrier injection establishes sufficient **population inversion**, optical round-trip gain equals and overcomes total cavity losses. Coherent stimulated emission dominates, causing optical output power to rise steeply and linearly with current while the emission spectrum collapses into sharp longitudinal cavity modes.

---

### 1. Light-Current (L-I) Characteristic

The L-I curve plots optical output power $P_{opt}$ (mW) against forward injection current $I$ (mA). Above the threshold current $I_{th}$, the output power is given by:

$$P_{opt} = \eta_d \, (I - I_{th}) \quad \text{for } I > I_{th}$$

where $\eta_d$ is the **slope efficiency** (in $\text{mW/mA}$ or $\text{W/A}$):

$$\eta_d = \frac{\Delta P_{opt}}{\Delta I}$$

At very high injection currents, junction self-heating reduces carrier confinement and internal quantum efficiency, causing **thermal rollover** (a downward bend in the L-I curve).

#### External Differential Quantum Efficiency ($\eta_{ext}$)

The external differential quantum efficiency represents the ratio of emitted photons above threshold to injected electron-hole pairs:

$$\eta_{ext} = \frac{q}{h\nu} \cdot \frac{\Delta P_{opt}}{\Delta I} = \frac{q \lambda}{h c} \cdot \eta_d$$

where:
- $q = 1.602 \times 10^{-19}\text{ C}$ is the elementary charge,
- $h = 6.626 \times 10^{-34}\text{ J}\cdot\text{s}$ is Planck's constant,
- $c = 3.0 \times 10^8\text{ m/s}$ is the speed of light,
- $\lambda$ is the emission wavelength (in meters).

---

### 2. Spectral Profile and Fabry-Pérot Longitudinal Modes

In a Fabry-Pérot laser cavity of length $L$ and effective group refractive index $n_g$, constructive interference occurs only at discrete longitudinal mode wavelengths satisfying $m \lambda = 2 n_g L$. The **mode spacing** (Free Spectral Range, $\Delta\lambda$) between adjacent longitudinal modes is:

$$\Delta \lambda = \frac{\lambda_0^2}{2 n_g L}$$

As the injection current increases across $I_{th}$:
- **Spectral Width (FWHM):** Narrows dramatically from tens of nanometers (spontaneous LED emission) to a narrow lasing envelope ($\sim 0.1\text{–}1.5\text{ nm}$).
- **Side-Mode Suppression Ratio (SMSR):** The ratio (in dB) of the main lasing mode power to the strongest adjacent side mode increases significantly above threshold:

$$\text{SMSR (dB)} = 10 \log_{10}\left(\frac{P_{\text{main mode}}}{P_{\text{strongest side mode}}}\right)$$

---

### 3. Temperature Dependence of Laser Diodes

Semiconductor laser diodes are sensitive to junction temperature $T$:

1. **Threshold Current Increase (Pankove Exponential Law):**
   $$I_{th}(T) = I_{th}(T_{\text{ref}}) \exp\left(\frac{T - T_{\text{ref}}}{T_0}\right)$$
   where $T_0$ is the **characteristic temperature** (in Kelvin). A higher $T_0$ indicates better thermal stability.
2. **Peak Wavelength Red-Shift:**
   As temperature increases, the semiconductor bandgap energy narrows and the cavity refractive index increases, shifting the peak wavelength toward longer wavelengths at a rate of $\frac{d\lambda}{dT} \approx 0.15\text{–}0.45\text{ nm/}^\circ\text{C}$.
3. **Thermoelectric Cooler (TEC):**
   A Peltier TEC module with a feedback thermistor stabilizes the diode mount temperature (commonly at $25^\circ\text{C}$) for repeatable L-I and spectral measurements.