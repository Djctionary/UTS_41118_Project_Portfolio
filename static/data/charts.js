/* ============================================================================
 * charts.js — evaluation data transcribed verbatim from docs/reports/*.md
 * Stage 2 source: docs/reports/stage2_retargeting.md (BEAT2, 1,464 clips)
 * Stage 3 source: docs/reports/stage3_rl_training.md (3 NAO RL runs)
 * ==========================================================================*/

const DATA = {
  // ---- Stage 2: Stage3 wrist-velocity cost sweep (absolute values) ----------
  costSweep: {
    labels: ["baseline", "cost 1", "cost 5", "cost 10", "cost 30"],
    mpjpe:   [66.968, 66.978, 67.179, 67.610, 68.464],   // mm  (lower better)
    jjr:     [4.56485e-5, 4.13761e-5, 3.00992e-5, 4.83473e-5, 8.25426e-5], // lower better
    maxJump: [0.286056, 0.275773, 0.231692, 0.236825, 0.281543], // rad lower better
    scr:     [0.230247, 0.229884, 0.224898, 0.219085, 0.214267], // lower better
  },
  // Percent change vs baseline (from the report's relative table)
  costSweepRel: {
    labels: ["cost 1", "cost 5", "cost 10", "cost 30"],
    mpjpe:   [0.01, 0.32, 0.96, 2.23],
    jjr:     [-9.36, -34.06, 5.91, 80.82],
    maxJump: [-3.59, -19.00, -17.21, -1.58],
    scr:     [-0.16, -2.32, -4.85, -6.94],
  },

  // ---- Stage 2: Laban expressive descriptors (raw values) -------------------
  // Axes have very different scales -> normalized to source (=100%) in main.js
  laban: {
    axes: ["Weight", "Time", "Space", "Flow"],
    series: {
      "Human source": [3.2704, 45.2490, 0.2333, 30.0388],
      "Baseline":     [0.9209, 26.8778, 0.2624, 16.6942],
      "WV cost 5":    [0.6148, 22.6434, 0.2642, 17.1576],
      "WV cost 30":   [0.6936, 26.4250, 0.2471, 21.5872],
    },
  },

  // ---- Stage 2: per-emotion MPJPE (mm) --------------------------------------
  emotionMpjpe: {
    labels: ["anger","contempt","disgust","fear","happiness","neutral","sadness","surprise"],
    baseline: [66.108,67.355,68.585,67.356,68.146,66.890,64.539,66.816],
    cost5:    [66.333,67.511,68.719,67.538,68.342,67.135,64.691,66.993],
    cost30:   [67.453,68.567,69.761,68.561,69.975,68.531,65.613,68.312],
  },

  // ---- Stage 2: BEAT2 emotion sample distribution (1,464 clips) -------------
  distribution: {
    labels: ["neutral","happiness","anger","sadness","contempt","surprise","fear","disgust"],
    counts: [756,104,102,86,104,104,104,104],
  },

  // ---- Stage 2: collision-pair counts, baseline vs Stage3 cost 30 -----------
  collision: {
    labels: ["r_wrist–torso","LForeArm–torso","RForeArm–torso","l_wrist–torso",
             "l_wrist–r_wrist","LForeArm–r_wrist","RForeArm–l_wrist","RBicep–l_wrist"],
    baseline: [471115,331424,298328,292012,171455,37217,10289,164],
    cost30:   [461162,270405,277969,232984,163787,32805,9057,41],
    change:   [-2.11,-18.41,-6.82,-20.21,-4.47,-11.85,-11.97,-75.00],
  },

  // ---- Stage 3: per-subject RL final metrics --------------------------------
  rl: {
    subjects: ["Jensen","Zhihui","Musk"],
    finalReward: [15.27,16.10,16.85],
    peakReward:  [19.60,23.33,23.62],
    anchorPosErr:[0.145,0.231,0.271],   // m, lower better
    bodyPosErr:  [0.080,0.120,0.126],   // m, lower better
    bodyLinVelErr:[0.490,0.757,0.958],
    bodyAngVelErr:[2.163,2.976,3.576],
    termAnchorPos:[0.000,0.042,0.875],  // termination rate
    termEeBodyPos:[1.000,1.000,1.417],
  },
};
