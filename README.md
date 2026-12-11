## Introduction

<b>Discipline | <b>Electrical Engineering
:--|:--|
<b> Lab | <b> Optical Communication Virtual Lab
<b> Experiment | <b> Characterization of Laser Diode Light-Current (L-I) and Spectral Profiles

### About the Experiment

This Virtual Lab experiment enables students to characterize a semiconductor Fabry-Pérot Laser Diode by performing step-by-step benchtop wiring, safety interlock and power-on checks, Light-Current (L-I) optical power measurements, Optical Spectrum Analyzer (OSA) spectral profiling, and temperature-dependence analysis. Learners determine key device parameters including threshold current ($I_{th}$), slope efficiency ($\eta_d$), external differential quantum efficiency ($\eta_{ext}$), peak emission wavelength ($\lambda_p$), Full Width at Half Maximum (FWHM), Side-Mode Suppression Ratio (SMSR), and characteristic temperature ($T_0$).

<b>Name of Developer | <b> [Developer Name]
:--|:--|
<b> Institute | <b> [Institute Name]
<b> Email id | <b> [Email ID]
<b> Department | <b> [Department Name]


### Project Folder Structure

```text
├── README.md
└── experiment/
    ├── experiment-name.md
    ├── aim.md
    ├── theory.md
    ├── procedure.md
    ├── pretest.json
    ├── posttest.json
    ├── references.md
    └── simulation/
        ├── index.html          # Main Virtual Labs UI & Interactive Simulation
        ├── css/
        │   └── main.css        # Virtual Labs Theme & Workbench Styling
        ├── js/
        │   ├── physics.js      # Semiconductor Laser Diode L-I & Spectral Physics Model
        │   ├── charts.js       # Real-Time Canvas Plotters (L-I Curve & OSA Spectrum)
        │   └── main.js         # Step-by-Step Wiring, Safety Interlock, Controls & Quizzes
        └── images/
            └── vlabs-logo.svg  # Virtual Labs Vector Emblem
```

### How to Run Locally

1. Extract the project archive.
2. Open `experiment/simulation/index.html` directly in any modern web browser (Chrome, Edge, Firefox, Safari) — no server or internet connection is required.
