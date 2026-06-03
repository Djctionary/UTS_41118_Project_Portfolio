# Velocity-Constrained Expressive Motion Retargeting

This document summarizes a code-verified engineering experiment for NAO upper-body motion retargeting. It removes thesis-specific metric definitions and focuses on the reusable project narrative: a tunable Stage3 velocity constraint, physical motion-quality metrics, and Laban-style expressive motion descriptors.

## Scope

The experiment evaluates SMPL-X to NAO retargeting on 1,464 BEAT2 clips. The retargeted motion is evaluated with:

- MPJPE: mean per-joint position error after morphology scaling.
- JJR: joint jump rate over NAO upper-body joints.
- max jump: maximum single-frame upper-body joint displacement.
- SCR: self-collision frame rate.
- Laban W/Ti/S/F: motion descriptors for Weight, Time, Space, and Flow.

This portfolio version does not use EFPR or ANOVA as project claims. Laban descriptors are reported as interpretable expressive-motion features, not as proof of emotion recognition.

## Implementation

### Retargeting Backends

| backend | implementation | purpose |
| --- | --- | --- |
| `gmr_baseline` | standard two-stage IK | reference retargeting result |
| `gmr_velocity_stage3_wrist` | baseline IK plus Stage3 wrist velocity refinement | tune smoothness, collision behavior, and expressive dynamics |

The backend is selected in `retarget_smplx_data_to_motion()` and passed into `GeneralMotionRetargeting`. For Stage3, `use_velocity_stage3=True` and `velocity_stage3_cost` is forwarded into the IK task setup.

Code references:

- `general_motion_retargeting/retarget_pipeline.py`
- `general_motion_retargeting/motion_retarget.py`

### Stage3 Velocity Constraint

Stage3 is not a post-processing filter. It is an additional IK solve after the baseline two-stage solve.

For each frame:

1. Stage1 solves the coarse IK task set.
2. Stage2 solves the main body-frame IK task set.
3. Stage3 adds wrist-only velocity-derived position targets for `left_wrist` and `right_wrist`.
4. Stage3 locks the floating root velocity in the QP tangent space.
5. After Stage3 integration, `qpos[:7]` is restored and `mj_forward()` is called as a numerical safeguard.

The Stage3 target for each wrist is:

```text
target_position_t = previous_robot_wrist_position + human_wrist_position_t - human_wrist_position_(t-1)
```

This makes the robot wrist follow the source wrist displacement between frames, while the root pose remains fixed during Stage3.

### Root Locking

`RootVelocityLimit` constructs a QP inequality over the first six velocity coordinates:

```text
[ I_root ] dq <= 0
[-I_root ] dq <= 0
```

This forces the floating-base root velocity to zero during Stage3. The implementation uses `mink.limits.limit.Constraint` with `G = [I; -I]` and `h = 0`.

### Stage3 Parameters

| parameter | value |
| --- | --- |
| constrained bodies | `left_wrist`, `right_wrist` |
| tested Stage3 costs | `1`, `5`, `10`, `30` |
| default Stage3 max iteration | `1` |
| IK solver | `daqp` |
| damping | `5e-1` |
| baseline max iteration per stage | `10` |
| convergence threshold | error decrease `> 0.001` |

## Metric Definitions

### Physical Metrics

| metric | code-level definition |
| --- | --- |
| MPJPE | mean Euclidean error between robot upper-body keypoints and scaled source upper-body keypoints |
| JJR | fraction of frames where max absolute upper-body joint delta exceeds `0.5 rad` |
| max jump | maximum upper-body joint delta over all adjacent frames |
| SCR | fraction of frames with valid self-collision contacts |

The MPJPE scale is estimated from mean human and robot arm-chain lengths. The final metric scale used in the recorded results is `0.318681`.

JJR uses these NAO upper-body joints:

```text
LShoulderPitch, LShoulderRoll, LElbowYaw, LElbowRoll, LWristYaw,
RShoulderPitch, RShoulderRoll, RElbowYaw, RElbowRoll, RWristYaw
```

SCR is computed over NAO upper-body collision bodies and excludes adjacent mechanical pairs such as shoulder-bicep and forearm-wrist contacts.

### Laban W/Ti/S/F Descriptors

Before feature extraction, source and robot trajectories are low-pass filtered with a 6 Hz, 4th-order Butterworth filter. Features are computed from six upper-body keypoints.

| descriptor | implementation definition | interpretation in this project |
| --- | --- | --- |
| W, Weight | max frame-level kinetic energy, `0.5 * sum(||v||^2)` | movement intensity |
| Ti, Time | max frame-level suddenness, `sum(||a||)` | acceleration/suddenness |
| S, Space | windowed directness, endpoint distance divided by path length | spatial directness |
| F, Flow | root mean square jerk energy, `sqrt(mean(||j||^2))` | motion continuity / dynamic flow |

Velocity uses a centered difference, acceleration uses a second difference, and jerk uses a five-point finite-difference stencil. Space is computed in 90-frame windows with 45-frame stride. Nearly static keypoint paths below `0.01 m` are excluded from Space windows.

## Dataset

| item | value |
| --- | ---: |
| clips | 1,464 |
| speakers | 25 |
| source representation | SMPL-X |
| target robot | NAO |
| target FPS | 30 |

Sample distribution:

| category | clips |
| --- | ---: |
| neutral | 756 |
| happiness | 104 |
| anger | 102 |
| sadness | 86 |
| contempt | 104 |
| surprise | 104 |
| fear | 104 |
| disgust | 104 |

## Overall Physical Results

| backend | Stage3 cost | MPJPE mm | JJR | max jump rad | SCR |
| --- | ---: | ---: | ---: | ---: | ---: |
| baseline | 0 | 66.968 | 4.56485e-5 | 0.286056 | 0.230247 |
| Stage3 | 1 | 66.978 | 4.13761e-5 | 0.275773 | 0.229884 |
| Stage3 | 5 | 67.179 | 3.00992e-5 | 0.231692 | 0.224898 |
| Stage3 | 10 | 67.610 | 4.83473e-5 | 0.236825 | 0.219085 |
| Stage3 | 30 | 68.464 | 8.25426e-5 | 0.281543 | 0.214267 |

Relative to baseline:

| Stage3 cost | MPJPE change | JJR change | max jump change | SCR change |
| ---: | ---: | ---: | ---: | ---: |
| 1 | +0.01% | -9.36% | -3.59% | -0.16% |
| 5 | +0.32% | -34.06% | -19.00% | -2.32% |
| 10 | +0.96% | +5.91% | -17.21% | -4.85% |
| 30 | +2.23% | +80.82% | -1.58% | -6.94% |

## Overall Laban Results

The all-sample Laban means below are reconstructed from the recorded per-category means and category sample counts. The original per-clip feature CSV files are not present in this repository snapshot.

| backend | W | Ti | S | F |
| --- | ---: | ---: | ---: | ---: |
| source human motion | 3.2704 | 45.2490 | 0.2333 | 30.0388 |
| baseline | 0.9209 | 26.8778 | 0.2624 | 16.6942 |
| Stage3 cost=1 | 0.8559 | 25.6364 | 0.2633 | 16.3855 |
| Stage3 cost=5 | 0.6148 | 22.6434 | 0.2642 | 17.1576 |
| Stage3 cost=10 | 0.6301 | 24.2190 | 0.2569 | 19.1810 |
| Stage3 cost=30 | 0.6936 | 26.4250 | 0.2471 | 21.5872 |

Relative to baseline:

| Stage3 cost | W | Ti | S | F |
| ---: | ---: | ---: | ---: | ---: |
| 1 | -7.06% | -4.62% | +0.34% | -1.85% |
| 5 | -33.24% | -15.75% | +0.69% | +2.78% |
| 10 | -31.58% | -9.89% | -2.10% | +14.90% |
| 30 | -24.68% | -1.68% | -5.83% | +29.31% |

Relative error to source motion:

| backend | W error | Ti error | S error | F error |
| --- | ---: | ---: | ---: | ---: |
| baseline | 71.84% | 40.60% | 12.47% | 44.42% |
| Stage3 cost=1 | 73.83% | 43.34% | 12.86% | 45.45% |
| Stage3 cost=5 | 81.20% | 49.96% | 13.24% | 42.88% |
| Stage3 cost=10 | 80.73% | 46.48% | 10.12% | 36.15% |
| Stage3 cost=30 | 78.79% | 41.60% | 5.92% | 28.14% |

## Physical Metrics By Category

### Baseline

| category | MPJPE mm | JJR | max jump rad | SCR |
| --- | ---: | ---: | ---: | ---: |
| anger | 66.108 | 0.000159083 | 0.311003 | 0.173948 |
| contempt | 67.355 | 4.10123e-5 | 0.285716 | 0.176586 |
| disgust | 68.585 | 1.6959e-5 | 0.280437 | 0.215564 |
| fear | 67.356 | 4.72762e-5 | 0.279790 | 0.242767 |
| happiness | 68.146 | 0.000107845 | 0.335456 | 0.201567 |
| neutral | 66.890 | 3.24581e-5 | 0.280659 | 0.243519 |
| sadness | 64.539 | 0 | 0.246061 | 0.318847 |
| surprise | 66.816 | 3.7529e-5 | 0.296716 | 0.200234 |

### Stage3 Cost 5

| category | MPJPE mm | JJR | max jump rad | SCR |
| --- | ---: | ---: | ---: | ---: |
| anger | 66.333 | 7.7602e-5 | 0.260231 | 0.168703 |
| contempt | 67.511 | 3.43652e-6 | 0.224698 | 0.173162 |
| disgust | 68.719 | 2.22013e-5 | 0.225568 | 0.210852 |
| fear | 67.538 | 1.18449e-5 | 0.225151 | 0.237748 |
| happiness | 68.342 | 6.19091e-5 | 0.280778 | 0.196363 |
| neutral | 67.135 | 2.95015e-5 | 0.228554 | 0.237767 |
| sadness | 64.691 | 1.51274e-5 | 0.193885 | 0.311029 |
| surprise | 66.993 | 2.12393e-5 | 0.228344 | 0.196706 |

### Stage3 Cost 30

| category | MPJPE mm | JJR | max jump rad | SCR |
| --- | ---: | ---: | ---: | ---: |
| anger | 67.453 | 0.000198103 | 0.302595 | 0.166258 |
| contempt | 68.567 | 3.51525e-5 | 0.268086 | 0.159093 |
| disgust | 69.761 | 6.61009e-5 | 0.272869 | 0.196652 |
| fear | 68.561 | 2.73011e-5 | 0.268730 | 0.236075 |
| happiness | 69.975 | 0.000205277 | 0.335097 | 0.186903 |
| neutral | 68.531 | 6.91827e-5 | 0.280509 | 0.225714 |
| sadness | 65.613 | 2.68142e-5 | 0.242525 | 0.298784 |
| surprise | 68.312 | 0.000108744 | 0.282065 | 0.186601 |

## Collision Pair Counts

The table compares the most frequent collision pairs in baseline and Stage3 cost 30.

| pair | baseline count | Stage3 cost 30 count | change |
| --- | ---: | ---: | ---: |
| r_wrist--torso | 471,115 | 461,162 | -2.11% |
| LForeArm--torso | 331,424 | 270,405 | -18.41% |
| RForeArm--torso | 298,328 | 277,969 | -6.82% |
| l_wrist--torso | 292,012 | 232,984 | -20.21% |
| l_wrist--r_wrist | 171,455 | 163,787 | -4.47% |
| LForeArm--r_wrist | 37,217 | 32,805 | -11.85% |
| RForeArm--l_wrist | 10,289 | 9,057 | -11.97% |
| RBicep--l_wrist | 164 | 41 | -75.00% |

## Engineering Interpretation

Stage3 creates a tunable trade-off instead of a uniformly better retargeting result.

Cost 5 is the best smoothness setting in the sweep. It reduces JJR by 34.06% and max jump by 19.00%, while increasing MPJPE by only 0.32%. This is the best setting when the goal is stable upper-body playback.

Cost 30 produces the lowest SCR, reducing self-collision rate by 6.94%. However, it increases JJR by 80.82% and MPJPE by 2.23%. This indicates that overly strong wrist displacement tracking can reduce collisions while introducing new joint discontinuities.

The Laban descriptors show a separate expressive-motion effect. Stronger Stage3 settings increase Flow and improve Space alignment against the source motion, but Weight and Time remain compressed by the NAO morphology and by the safety-oriented constraints. Therefore, the accurate claim is not that Stage3 universally improves expression, but that it reshapes expressive motion cues while exposing a measurable trade-off between tracking, smoothness, collision reduction, and motion expressiveness.

## Portfolio Claim

A concise and defensible project description:

> I implemented a Stage3 velocity-constrained IK refinement for humanoid motion retargeting. The method locks floating-base root motion inside the QP solve and applies wrist displacement tracking as a tunable post-IK refinement. On 1,464 BEAT2-to-NAO clips, a moderate Stage3 weight reduced joint jump rate by 34.06% and maximum joint jump by 19.00% with a 0.32% MPJPE increase, while stronger weights reduced self-collision at the cost of tracking accuracy and joint smoothness. Laban-style motion descriptors show that the constraint also changes expressive motion characteristics, especially Flow and Space.

## Data Provenance

Code paths checked:

- `general_motion_retargeting/motion_retarget.py`
- `general_motion_retargeting/retarget_pipeline.py`
- `scripts/beat2_processing/common.py`
- `scripts/beat2_processing/extract_source_laban_features.py`
- `scripts/beat2_processing/extract_robot_laban_features.py`
- `scripts/beat2_processing/evaluate_nao_retargeting_metrics.py`
- `scripts/beat2_processing/run_stage3_cost_search.sh`

Recorded result files used:

- `BEAT2_Final_Stage3_Cost_Search_Results.md`
- `BEAT2_Baseline_Stage3_Result_Collection.md`
- `outputs/chapter5_tables/table_5_2_emotion_sample_distribution.md`
- `outputs/chapter5_tables/table_5_7_retarget_quality_scan.md`

The original `motion_data/` cache and per-clip CSV files were not present in this repository snapshot during this documentation pass. Physical metrics are taken from recorded final summaries. Overall Laban means are reconstructed from recorded per-category means weighted by category sample counts.
