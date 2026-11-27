# Predicting DTP vaccination dropout across Nigeria: results dashboard

Interactive results for the study "Predicting DTP vaccination dropout across Nigeria: a machine-learning study with exploratory simulation of targeted outreach" (Uthman OA, Uthman MMB, Adamu AA, Wiysonge CN, Yaya S, Wiysonge CS; manuscript under review). Warwick Centre for Global Health Research, Warwick Medical School, University of Warwick.

Live site: https://olatechie.github.io/vaccine-dropout/

Every number is pre-computed from the 2024 Nigeria Demographic and Health Survey analysis and the revised manuscript. Nothing is connected to live data. Simulated and economic results are exploratory and rest on assumed intervention effects and costs.

## Pages

| Route | Content |
|---|---|
| `#/` | Summary of the main findings |
| `#/explorer?tab=...` | Cohort, prediction, two models, contributions, fairness, zones, simulation, economics, equity, methods and data |

Links from the earlier version of the site (`#/story`, `#/policy`, `#/simulation`, `#/explorer/methods`) redirect to the matching page.

## Data

`public/data/*.json` holds ten aggregate files. Nothing record-level is published; the smallest group shown is a state of 27 children. The files are written by:

```bash
python3 -I -B scripts/build_paper3_revision_data.py \
  --project <analysis repository> \
  --revision <revision analysis folder> \
  --manuscript <clean revised manuscript .docx>
```

The script reads committed analysis outputs only and checks that the analysis repository is unchanged before and after.

## Run, test and build

```bash
npm ci --legacy-peer-deps
npm run dev          # http://localhost:5173/vaccine-dropout/
npx vitest run
npm run build        # dist/
```

## Deploy

A push to `main` runs `.github/workflows/deploy-pages.yml`, which tests, builds and publishes `dist/` to GitHub Pages.
