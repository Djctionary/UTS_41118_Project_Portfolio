# Co-speech Gestures from Humans to Humanoid Robots

**An End-to-End Retargeting & Reinforcement-Learning Mimic Pipeline for NAO**

UTS 41118 — Artificial Intelligence in Robotics · **Group 22**

| Member | Discipline | Contribution | GitHub |
|---|---|---|---|
| Jiacheng Dong | Software Engineering · Robotics | GVHMR motion recovery & retargeting; cross-embodiment IK design and tuning for NAO | [@Djctionary](https://github.com/Djctionary) |
| Shanjin Li | Software Engineering · Biomedical | RL tracking-policy training in Isaac Sim / Isaac Lab | [@CurveLane](https://github.com/CurveLane) |

---

## What this project does

We transfer expressive human **co-speech gestures** onto the **NAO** humanoid robot. Human and NAO bodies differ in degrees of freedom, limb proportions and joint limits, so human motion is not directly transferable. Our pipeline solves this in three stages:

1. **Motion recovery (GVHMR).** Recover world-grounded 3D human motion (`SMPL-X`) from a single monocular TED-talk video.
2. **IK retargeting (GMR + Stage 3).** Map the human motion onto NAO with a two-stage IK baseline plus a tunable wrist-velocity refinement that locks the floating-base root. Evaluated on **1,464 BEAT2 clips**.
3. **RL tracking (BeyondMimic / PPO).** Train a physics-based PPO policy in Isaac Lab to track the retargeted reference for stable, embodied gestures.

## Portfolio website

This repository **is** the project portfolio, served via GitHub Pages. It is a self-contained static site (HTML / CSS / Chart.js) describing the project, the team, the evaluation results, and the demo / failure videos.

- **Live site:** `https://Djctionary.github.io/<this-repo>/` *(GitHub Pages → Settings → Pages → deploy from `main`, root)*
- **Local preview:** no build step required — open `index.html`, or:

```bash
# from the repository root
python -m http.server 8000
# then open http://localhost:8000
```

## Repository layout

```
index.html              Portfolio page
static/                 Site assets (css, js, chart data, web video clips, images)
docs/
├── presentation/       A3 presentation slides (PDF)
├── reports/            Code-verified evaluation reports (Stage 2 & Stage 3)
├── media/              Source videos & images (input, GVHMR, GMR, RL success/failure, training, team)
└── raw/                Heavy research artifacts (GVHMR .pt outputs)
```

## Code repositories (per pipeline stage)

The simulation/training code lives in the stage repositories below. Each README contains full dependency and run instructions.

### Stage 1 — GVHMR (upstream)
World-grounded human motion recovery. → https://github.com/zju3dv/GVHMR

### Stage 2 — GMR (our NAO fork)
General Motion Retargeting with BEAT2→NAO support and the wrist-velocity Stage 3. → https://github.com/Djctionary/GMR

```bash
conda create -n gmr python=3.10 -y && conda activate gmr
pip install -e .
conda install -c conda-forge libstdcxx-ng -y
# place SMPL-X models in assets/body_models/smplx/
python scripts/beat2_to_robot.py --src /path/to/clip.npz --robot nao --headless
```

### Stage 3 — whole_body_tracking (our BeyondMimic fork)
PPO tracking for NAO in Isaac Lab. → https://github.com/Djctionary/whole_body_tracking

Requires **Isaac Sim 4.5.0** and **Isaac Lab 2.1.0** (Python 3.10, Linux).

```bash
python -m pip install -e source/whole_body_tracking

# train
python scripts/rsl_rl/train.py --task Tracking-Flat-Nao-v0 \
  --motion_file "motions/trainable/nao/Musk_nao_gmr_velocity_stage3_wrist.npz" \
  --max_iterations 10000 --num_envs 128 --headless

# play / evaluate
python scripts/rsl_rl/play.py --task Tracking-Flat-Nao-v0 \
  --motion_file "motions/trainable/nao/Musk_nao_gmr_velocity_stage3_wrist.npz" \
  --num_envs 1 --load_run <run-dir> --checkpoint model_9999.pt --camera_view front
```

## Key results

- Stage 3 wrist refinement at **cost 5** reduces joint-jump rate by **−34%** and max joint jump by **−19%** for only **+0.3%** MPJPE.
- Higher cost (30) minimises self-collision (**−6.9%**) but re-introduces joint jitter.
- RL tracking: Jensen is most stable (body-pos error 0.080 m, ~0 anchor-reset rate); Musk reaches the highest reward but with higher torso/foot deviation.

Full numbers: [`docs/reports/stage2_retargeting.md`](docs/reports/stage2_retargeting.md) and [`docs/reports/stage3_rl_training.md`](docs/reports/stage3_rl_training.md).

## Known limitation

RL tracking is not yet stable for all gestures. The primary cause is a **sim-to-real dynamics gap**: NAO's URDF physical/kinematic parameters (mass, inertia, joint limits, PD gains) are not yet faithfully matched to the real robot, so the policy can optimise reward without producing physically stable motion. See the *Limitations* section of the site for failure demonstrations and analysis.

## License

[MIT](LICENSE).
