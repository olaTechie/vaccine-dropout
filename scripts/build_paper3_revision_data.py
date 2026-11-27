#!/usr/bin/env python3
"""Build the dashboard's aggregate data files from the revised Paper 3 outputs.

Usage:
    python3 -I -B scripts/build_paper3_revision_data.py \
        --project <path to the 03_dropout analysis repository> \
        --revision <path to revision_analysis/paper3> \
        --manuscript <path to the clean revised manuscript .docx> \
        [--out public/data]

Reads committed files only (the reanalysis outputs in <project>/reanalysis,
the revision outputs in <revision>/output, the clean manuscript for the
wording of Table 7). Writes ten aggregate JSON files. Nothing record-level
is written: the smallest cell is a state of 27 children.

The analysis repository is read only. Its HEAD and `git status --porcelain`
are recorded before and after, and the script fails if either changed.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import subprocess
import sys
from pathlib import Path

sys.dont_write_bytecode = True

import pandas as pd  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--project", required=True, type=Path)
ap.add_argument("--revision", required=True, type=Path)
ap.add_argument("--manuscript", required=True, type=Path)
ap.add_argument("--out", default=Path(__file__).resolve().parents[1] / "public" / "data", type=Path)
args = ap.parse_args()

P = args.project.resolve()
R = P / "reanalysis"
O = args.revision.resolve() / "output"
OUT = args.out.resolve()
OUT.mkdir(parents=True, exist_ok=True)


def git_state() -> dict:
    head = subprocess.run(["git", "--no-optional-locks", "rev-parse", "HEAD"], cwd=P,
                          capture_output=True, text=True, check=True).stdout.strip()
    status = subprocess.run(["git", "--no-optional-locks", "status", "--porcelain", "--untracked-files=all"],
                            cwd=P, capture_output=True, text=True, check=True).stdout
    return {"head": head, "status_sha1": hashlib.sha1(status.encode()).hexdigest()}


START = git_state()


def r(x, nd=6):
    """Round for storage; None for missing. Six decimals avoids rounding twice on display."""
    if x is None:
        return None
    try:
        if isinstance(x, float) and math.isnan(x):
            return None
    except TypeError:
        pass
    if isinstance(x, (int,)) and not isinstance(x, bool):
        return x
    return round(float(x), nd)


def ci(est, lo, hi, nd=6):
    return {"est": r(est, nd), "lo": r(lo, nd), "hi": r(hi, nd)}


def write(name: str, obj) -> None:
    path = OUT / f"{name}.json"
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=1) + "\n")
    print(f"  {name}.json ({path.stat().st_size / 1024:.1f} KB)")


SCEN = {
    "S0": "S0: Current practice",
    "S1": "S1: SMS for all",
    "S2": "S2: CHW visits for all",
    "S3": "S3: Risk-targeted outreach",
    "S6": "S6: Improved recall (reconstructed)",
    "S7": "S7: Incentives for poorest (reconstructed)",
}
SHOWN = ["S0", "S1", "S2", "S3", "S6", "S7"]

LABELS = {
    "h1a": "Home-based vaccination record",
    "h34": "Vitamin A supplementation",
    "Nightlights_Composite": "Night-time light intensity (community)",
    "ITN_Coverage_2020": "Insecticide-treated net coverage (community)",
    "antenat": "Antenatal care visits",
    "com_uemp": "Unemployment rate (community)",
    "v483a": "Travel time to a health facility",
    "contact_count": "Health-service contact count (antenatal visits plus facility delivery)",
    "mage": "Maternal age",
    "UN_Population_Density_2020": "Population density (community)",
    "fedu": "Partner's education",
    "Travel_Times": "Travel time to the nearest city (community)",
    "medu": "Maternal education",
    "wealth": "Household wealth quintile",
    "bord": "Birth order",
    "parity": "Children ever born",
    "male": "Child is male",
    "v505": "Number of co-wives",
    "v131": "Ethnicity (raw v131 code)",
    "v743a": "Decides on own health care",
    "v467b": "Permission to seek care is a problem",
    "v159": "Television access",
    "v158": "Radio access",
    "v157": "Newspaper access",
    "media2": "Any media access",
    "s1112s": "Willing to receive a COVID-19 vaccine",
    "s1112p": "Received a COVID-19 vaccine",
    "v714": "Mother employed",
    "v481": "Health insurance",
    "v136": "Household size",
    "v151": "Sex of household head",
    "v137": "Children under five in household",
    "rural": "Rural residence",
    "szone": "Geopolitical zone code",
    "com_poverty": "Poverty rate (community)",
    "com_illit": "Illiteracy rate (community)",
    "com_media": "Media access rate (community)",
    "com_diversity": "Ethnic diversity (community)",
    "com_zses": "Socioeconomic status score (community)",
    "Malaria_Prevalence_2020": "Malaria prevalence (community)",
    "facility_del": "Facility delivery",
    "m70": "Postnatal check after discharge",
    "m74": "Postnatal check before discharge",
    "v393": "Mother visited by a family-planning fieldworker in the past 12 months",
    "h69": "Vaccination venue",
    "h11": "Recent diarrhoea",
    "h22": "Recent fever",
}

# ------------------------------------------------------------------ cohort
flow = pd.read_csv(R / "10_flow" / "flow_counts.csv").set_index("step")["n"]
rec11 = json.loads((O / "base_case" / "11_figure_record.json").read_text())
f1 = rec11["figure1_counts"]
zon = pd.read_csv(R / "09_descriptives" / "zonal_dropout.csv")
nat = zon[zon.zone == "National"].iloc[0]
zones = [
    {"zone": z.zone, "n": int(z.n_unweighted), "events": int(z.events),
     "dropout_pct": ci(z.dropout_pct_weighted, z.ci_low, z.ci_high, 4)}
    for z in zon[zon.zone != "National"].itertuples()
]

t1 = pd.read_csv(R / "09_descriptives" / "table1.csv")
T1_LABELS = {
    "male": ("Child sex", {"0": "Female", "1": "Male"}),
    "medu": ("Maternal education", {"0": "None", "1": "Primary", "2": "Secondary", "3": "Higher"}),
    "fedu": ("Paternal education", {"0": "None", "1": "Primary", "2": "Secondary", "3": "Higher",
                                    "8": "Don't know (code 8)", "Missing": "Missing"}),
    "wealth": ("Wealth quintile", {"1": "Q1 poorest", "2": "Q2", "3": "Q3", "4": "Q4", "5": "Q5 richest"}),
    "rural": ("Residence", {"0": "Urban", "1": "Rural"}),
    "zone_label": ("Geopolitical zone", None),
}
table1 = []
for var, (label, lv) in T1_LABELS.items():
    sub = t1[t1.variable == var]
    rows = [{"level": (lv or {}).get(str(x.level), str(x.level)), "n": int(x.n_unweighted),
             "pct": r(x.pct_weighted, 4)} for x in sub.itertuples()]
    table1.append({"characteristic": label, "p": r(sub.p_value.iloc[0], 6), "rows": rows})
card = t1[t1.variable == "h1a"]
other = card[~card.level.astype(str).isin(["0", "1"])]
table1.append({"characteristic": "Vaccination card", "p": r(card.p_value.iloc[0], 6), "rows": [
    {"level": "Not held (0)", "n": int(card[card.level.astype(str) == "0"].n_unweighted.iloc[0]),
     "pct": r(card[card.level.astype(str) == "0"].pct_weighted.iloc[0], 4)},
    {"level": "Held, seen (1)", "n": int(card[card.level.astype(str) == "1"].n_unweighted.iloc[0]),
     "pct": r(card[card.level.astype(str) == "1"].pct_weighted.iloc[0], 4)},
    {"level": "Other codes (2 to 8)", "n": int(other.n_unweighted.sum()), "pct": r(other.pct_weighted.sum(), 4)},
]})
mage = t1[t1.variable == "mage"].iloc[0]
cohort = {
    "flow": [
        {"step": "Child records in the NDHS 2024 child recode", "n": int(flow["children_in_child_recode"])},
        {"step": "Living children", "n": int(flow["living_children"])},
        {"step": "Aged 12 to 23 months", "n": int(flow["aged_12_23_months"])},
        {"step": "Received DTP1 (analytic sample)", "n": int(flow["analytic_sample"])},
    ],
    "split": {"train": f1["train"], "test": f1["test"], "train_events": f1["train_events"],
              "test_events": f1["test_events"], "train_clusters": f1["train_clusters"],
              "test_clusters": f1["test_clusters"], "clusters": f1["clusters"]},
    "n": int(flow["analytic_sample"]),
    "events": int(nat.events),
    "dropout_unweighted_pct": r(nat.events / nat.n_unweighted * 100, 4),
    "dropout_weighted_pct": ci(nat.dropout_pct_weighted, nat.ci_low, nat.ci_high, 4),
    "zones": zones,
    "table1": table1,
    "maternal_age": {"mean": r(mage.mean_weighted, 4), "se": r(mage.se, 4), "p": r(mage.p_value, 6)},
}
assert cohort["n"] == 3194 and cohort["events"] == 472 and sum(z["n"] for z in zones) == 3194

# ------------------------------------------------------------------ models (Table 2, Figure 2)
t2 = pd.read_csv(R / "03_model" / "table2.csv")
dl = pd.read_csv(R / "03_model" / "delong_comparison.csv")
NAME = {"lr": "Logistic regression", "rf": "Random forest", "xgboost": "XGBoost", "lightgbm": "LightGBM"}
SET = {"baseline": "Before DTP1 (38)", "full": "All (47)"}
models = []
for fs in ("baseline", "full"):
    for m in ("lr", "rf", "xgboost", "lightgbm"):
        x = t2[(t2.feature_set == fs) & (t2.model == m)].iloc[0]
        d = dl[(dl.feature_set == fs) & (dl.model == m)]
        models.append({
            "set": SET[fs], "model": NAME[m], "selected": fs == "full" and m == "rf",
            "cv_auc": r(x.cv_auc_mean), "cv_sd": r(x.cv_auc_std),
            "auc": ci(x.holdout_auc, x.holdout_auc_ci_low, x.holdout_auc_ci_high),
            "pr_auc": r(x.holdout_pr_auc), "brier": r(x.holdout_brier),
            "slope": ci(x.holdout_calibration_slope, x.holdout_calibration_slope_ci_low, x.holdout_calibration_slope_ci_high),
            "delong_p": (None if d.empty else (d.delong_p_vs_full_xgboost.iloc[0]
                                               if str(d.delong_p_vs_full_xgboost.iloc[0]) == "reference"
                                               else r(float(d.delong_p_vs_full_xgboost.iloc[0]), 4))),
        })
cand = pd.read_csv(O / "comment1_candidates.csv").set_index("arm")
cc = pd.read_csv(R / "03_model" / "complete_case_sensitivity.csv").set_index("model")
dca = pd.read_csv(R / "03_model" / "dca_result.csv")
dca_w = dca.pivot(index="threshold", columns="strategy", values="net_benefit").reset_index()
dec = rec11["figure2_calibration_deciles"]
m47 = cand.loc["M47"]
rf = t2[(t2.feature_set == "full") & (t2.model == "rf")].iloc[0]
assert abs(rf.holdout_auc - m47.holdout_auc) < 1e-12
models_out = {
    "table2": models,
    "selected": {"auc": ci(m47.holdout_auc, m47.holdout_auc_ci_low, m47.holdout_auc_ci_high),
                 "cv_auc": r(m47.cv_auc_mean), "cv_sd": r(m47.cv_auc_sd),
                 "pr_auc": ci(rf.holdout_pr_auc, rf.holdout_pr_auc_ci_low, rf.holdout_pr_auc_ci_high),
                 "pr_baseline": r(f1["test_events"] / f1["test"]),
                 "brier": ci(rf.holdout_brier, rf.holdout_brier_ci_low, rf.holdout_brier_ci_high),
                 "slope": ci(m47.calibration_slope, m47.calibration_slope_ci_low, m47.calibration_slope_ci_high),
                 "intercept": r(m47.calibration_intercept),
                 "recalibrated_slope": r(m47.recalibrated_slope),
                 "test_n": f1["test"], "test_events": f1["test_events"]},
    "complete_case": {"n": int(cc.loc["rf", "n_complete_case"]), "excluded": int(cc.loc["rf", "n_dropped_for_missingness"]),
                      "auc": r(cc.loc["rf", "holdout_auc"])},
    "calibration_deciles": [{"predicted": dec["pm"][i], "observed": dec["om"][i], "lo": dec["lo"][i],
                             "hi": dec["hi"][i], "n": dec["n"][i]} for i in range(10)],
    "decision_curve": [{"threshold": r(x.threshold, 4), "model": r(x.model), "treat_all": r(x["treat-all"]),
                        "treat_none": r(x["treat-none"])} for _, x in dca_w.iterrows()],
}

# ------------------------------------------------------------------ timing (Table 3)
s3c = pd.read_csv(O / "comment1_s3_by_candidate.csv").set_index("arm")
dic = pd.read_csv(R / "02_leakage" / "feature_dictionary.csv")
preds = dic[dic.andersen_domain != "Dynamic"]
assert len(preds) == 47
REMOVED = {"M47": "none", "M46": "vaccination record", "M45": "record and contact count",
           "M39": "record and seven of uncertain timing",
           "M38": "record, contact count and seven of uncertain timing"}
arms = []
for a in ("M47", "M46", "M45", "M39", "M38"):
    x, s = cand.loc[a], s3c.loc[a]
    arms.append({
        "arm": a, "n_predictors": int(x.n_predictors), "removed": REMOVED[a],
        "role": {"M47": "primary", "M38": "implementation"}.get(a),
        "cv_auc": r(x.cv_auc_mean), "cv_sd": r(x.cv_auc_sd),
        "folds_beating_primary": (None if a == "M47" else int(x.cv_folds_favouring_arm)),
        "auc": ci(x.holdout_auc, x.holdout_auc_ci_low, x.holdout_auc_ci_high),
        "auc_diff": (None if a == "M47" else ci(x.auc_diff_vs_M47, x.auc_diff_ci_low, x.auc_diff_ci_high)),
        "delong_p": (None if a == "M47" else r(x.delong_p_vs_M47)),
        "pr_auc": r(x.pr_auc), "brier": r(x.brier),
        "slope": ci(x.calibration_slope, x.calibration_slope_ci_low, x.calibration_slope_ci_high),
        "intercept": r(x.calibration_intercept), "recalibrated_slope": r(x.recalibrated_slope),
        "top30_capture_oof": ci(x.top30_capture_oof, x.top30_capture_oof_ci_low, x.top30_capture_oof_ci_high),
        "in_common_of_959": (None if a == "M47" else int(x.oof_n_common)),
        "in_common_pct": (None if a == "M47" else r(x.oof_pct_common_of_targeted, 4)),
        "s3_dtp3": r(s.dtp3_mean),
        "s3_diff_pp": (None if a == "M47" else ci(s.dtp3_diff_vs_M47_pp, s.dtp3_diff_vs_M47_pp_ci_low, s.dtp3_diff_vs_M47_pp_ci_high, 4)),
        "s3_cost": r(s.cost_per_child_mean, 4),
    })
timing_counts = preds.timing_relative_to_DTP1.value_counts().to_dict()
timing = {
    "arms": arms,
    "timing_counts": {k: int(v) for k, v in timing_counts.items()},
    "after": [{"variable": v, "label": LABELS[v]} for v in preds[preds.timing_relative_to_DTP1 == "after"].feature],
    "uncertain": [{"variable": v, "label": LABELS[v]} for v in preds[preds.timing_relative_to_DTP1 == "unknown"].feature],
    "targeted_per_model": 959,
}
assert timing["timing_counts"] == {"before": 38, "unknown": 8, "after": 1}

# ------------------------------------------------------------------ contributions
sh = pd.read_csv(O / "comment1_shap_all.csv", index_col=0)
dom = pd.read_csv(R / "03_model" / "shap_domain_sums.csv")
tim = dict(zip(preds.feature, preds.timing_relative_to_DTP1))
domain_of = dict(zip(preds.feature, preds.andersen_domain))


def top(col, k=10):
    s = sh[col].dropna().sort_values(ascending=False).head(k)
    return [{"variable": v, "label": LABELS[v], "mean_abs_shap": r(val), "timing": tim[v],
             "domain": domain_of[v]} for v, val in s.items()]


contributions = {
    "primary": top("M47"),
    "implementation": top("M38"),
    "domains": [{"domain": x.andersen_domain, "sum_mean_abs_shap": r(x.sum_mean_abs_shap),
                 "n_features": int(x.n_features_in_domain)} for x in dom.itertuples()],
}

# ------------------------------------------------------------------ fairness (Table 4)
eo = pd.read_csv(R / "05_fairness" / "equal_opportunity_gaps.csv")
ft = pd.read_csv(R / "05_fairness" / "fairness_table.csv")
ORDER = ["Maternal education", "Wealth quintile", "Zone", "Residence", "Ethnicity"]
fairness = {
    "cutoff": 0.5,
    "gaps": [{"axis": a, "gap": ci(*eo[eo.axis == a][["eo_gap", "gap_ci_low", "gap_ci_high"]].iloc[0].tolist()),
              "highest": eo[eo.axis == a].max_group.iloc[0], "lowest": eo[eo.axis == a].min_group.iloc[0]}
             for a in ORDER],
    "groups": [{"axis": x.axis, "group": x.group, "n": int(x.n), "events": int(x.events),
                "sensitivity": ci(x.tpr, x.tpr_ci_low, x.tpr_ci_high)} for x in ft.itertuples()],
}

# ------------------------------------------------------------------ zones (Table 5)
iv = pd.read_csv(R / "04_iecv" / "iecv_table.csv")
zones_out = {}
for fs in ("full", "no_zone"):
    s = iv[iv.feature_set == fs]
    pa = s[(s.row_type == "pooled") & (s.metric == "auc")].iloc[0]
    ps = s[(s.row_type == "pooled") & (s.metric == "slope")].iloc[0]
    gap = s[s.row_type == "gap"].iloc[0]
    zones_out[fs] = {
        "zones": [{"zone": z.zone, "n": int(z.n), "events": int(z.events), "auc": ci(z.auc, z.auc_ci_low, z.auc_ci_high),
                   "slope": ci(z.calibration_slope, z.slope_ci_low, z.slope_ci_high)} for z in s[s.row_type == "zone"].itertuples()],
        "pooled_auc": {**ci(pa.auc, pa.auc_ci_low, pa.auc_ci_high), "pi_lo": r(pa.pi_low), "pi_hi": r(pa.pi_high),
                       "i2": r(pa.i2), "q_p": r(pa.q_pvalue)},
        "pooled_slope": {**ci(ps.calibration_slope, ps.slope_ci_low, ps.slope_ci_high), "pi_lo": r(ps.pi_low),
                         "pi_hi": r(ps.pi_high), "i2": r(ps.i2), "q_p": r(ps.q_pvalue)},
        "auc_gap_vs_test": ci(gap.gap, gap.gap_ci_low, gap.gap_ci_high),
    }

# ------------------------------------------------------------------ simulation (Tables 6 and 7, Figures 5 and 6)
sr = pd.read_csv(R / "06_microsim" / "scenario_results.csv").set_index("scenario")
cal = pd.read_csv(R / "06_microsim" / "calibration.csv")
ts = pd.read_csv(R / "06_microsim" / "targeting_sensitivity.csv")
st = pd.read_csv(O / "dashboard" / "17_state_label_check.csv")
up = json.loads((P / "outputs" / "twin" / "headline_uplift_per_state.json").read_text())
pt = pd.read_csv(R / "06_microsim" / "parameter_table.csv").set_index("action")

from docx import Document  # noqa: E402

# Table 7 (assumed effects and costs), found by its header rather than its position
t8 = next(t for t in Document(str(args.manuscript)).tables if t.rows[0].cells[0].text == "Action")
assert len(t8.rows) == 6
assumptions = []
PT = {"a1": "SMS reminder", "a2": "CHW home visit", "a3": "Facility recall", "a4": "Conditional incentive"}
for row in t8.rows[2:]:
    c = [x.text for x in row.cells]
    key = c[0].split()[0]
    p = pt.loc[PT[key]]
    assert int(float(c[1].replace(",", ""))) == int(p.unit_cost_naira)
    assert c[4] == f"{p.effect_central:.2f} ({p.effect_low:.2f} to {p.effect_high:.2f})"
    assumptions.append({"action": c[0], "unit_cost": int(p.unit_cost_naira), "cost_source": c[2], "price_year": c[3],
                        "effect": ci(p.effect_central, p.effect_low, p.effect_high, 4), "evidence": c[5]})

targeting = [{"top_pct": int(x.top_pct), "dtp3": ci(x.dtp3_mean, x.dtp3_ci_low, x.dtp3_ci_high),
              "cost": ci(x.cost_per_child_mean, x.cost_per_child_ci_low, x.cost_per_child_ci_high, 4)}
             for x in ts.itertuples()]
s3 = sr.loc["S3"]
targeting.append({"top_pct": 30, "dtp3": ci(s3.dtp3_mean, s3.dtp3_ci_low, s3.dtp3_ci_high),
                  "cost": ci(s3.cost_per_child_mean, s3.cost_per_child_ci_low, s3.cost_per_child_ci_high, 4), "is_s3": True})
targeting.sort(key=lambda x: x["top_pct"])

simulation = {
    "scenarios": [{"id": s, "label": SCEN[s], "reconstructed": bool(sr.loc[s, "reconstructed"]),
                   "dtp3": ci(sr.loc[s, "dtp3_mean"], sr.loc[s, "dtp3_ci_low"], sr.loc[s, "dtp3_ci_high"]),
                   "cost": ci(sr.loc[s, "cost_per_child_mean"], sr.loc[s, "cost_per_child_ci_low"], sr.loc[s, "cost_per_child_ci_high"], 4),
                   "additional_per_10000": r(sr.loc[s, "additional_children_completing"], 4)} for s in SHOWN],
    "calibration": [{"level": x.level, "observed": ci(x.observed, x.observed_ci_low, x.observed_ci_high),
                     "simulated": r(x.simulated), "abs_error": r(x.absolute_error), "within_ci": bool(x.within_ci)}
                    for x in cal.itertuples()],
    "tolerance": 0.01,
    "targeting": targeting,
    "implementation_model_s3": ci(s3c.loc["M38", "dtp3_diff_vs_M47_pp"], s3c.loc["M38", "dtp3_diff_vs_M47_pp_ci_low"],
                                  s3c.loc["M38", "dtp3_diff_vs_M47_pp_ci_high"], 4),
    "assumptions": assumptions,
    "states": {
        "method": "National simulated S3 increase scaled by each state's observed (unweighted) dropout relative to the national rate. Not state-level simulations; no state-specific uncertainty.",
        "national_uplift_pp_used": r(up["national_uplift_pp"], 4),
        "rows": [{"state": x.state_correct, "zone": x.zone, "n": int(x.n), "events": int(x.events),
                  "per_1000": r(x.s3_uplift_per_1000, 4), "name_in_submitted_figure": x.state_in_committed_file}
                 for x in st.itertuples()],
    },
}
assert len(simulation["states"]["rows"]) == 37 and sum(x["n"] for x in simulation["states"]["rows"]) == 3194

# ------------------------------------------------------------------ economics (Table 8, Figures 7 to 9)
D = O / "daly"
det = pd.read_csv(D / "deterministic_by_spec.csv")
d1 = det[det.spec == "D1_fixed_upper_bound"].set_index("scenario")
d2 = det[det.spec == "D2_fixed_lower_bound"].set_index("scenario")
d0 = det[det.spec == "D0_committed_gamma_mean_0.15"].set_index("scenario")
be = pd.read_csv(D / "break_even_daly.csv").set_index("scenario")
ceac_t = pd.read_csv(O / "base_case" / "ceac_at_thresholds_base_case_without_S4.csv")
ceac_g = pd.read_csv(O / "base_case" / "ceac_grid_base_case_without_S4.csv")
evpi = pd.read_csv(D / "evpi_by_spec.csv")
tor = pd.read_csv(D / "tornado_S3_by_spec.csv")
thr = pd.read_csv(R / "07_econ" / "thresholds.csv").set_index("name")
THR = ["ochalek_nigeria", "ochalek_nigeria_cpi_sensitivity", "gdp_per_capita", "gdp_per_capita_x3"]
THR_LABEL = {"ochalek_nigeria": "Primary (Ochalek, GDP share)", "ochalek_nigeria_cpi_sensitivity": "Ochalek, CPI-updated",
             "gdp_per_capita": "1 x GDP per capita", "gdp_per_capita_x3": "3 x GDP per capita"}
T7 = ["S1", "S3", "S2", "S7", "S6"]
FR = {"on_frontier": "on frontier", "strictly_dominated": "strictly dominated", "extendedly_dominated": "extendedly dominated"}
TOR_LABEL = {"cost_chw_home_visit": "CHW visit cost", "effect_sms_reminder": "SMS effect", "effect_chw_home_visit": "CHW effect",
             "cost_sms_reminder": "SMS cost", "effect_facility_recall": "Recall effect", "cost_facility_recall": "Recall cost",
             "effect_conditional_incentive": "Incentive effect", "cost_conditional_incentive": "Incentive cost",
             "daly_per_averted_dropout__disease_specific_bounds": "DALYs per prevented dropout"}
td = tor[tor.spec == "D1_fixed_upper_bound"]
p_primary = ceac_t[ceac_t.threshold_name == "ochalek_nigeria"].iloc[0]
economics = {
    "daly": {"base": 0.029445, "low": 0.004752, "earlier": 0.15},
    "threshold": float(thr.loc["ochalek_nigeria", "value_naira_2024"]),
    "thresholds": [{"name": THR_LABEL[t], "wtp": float(thr.loc[t, "value_naira_2024"]), "primary": t == "ochalek_nigeria"} for t in THR],
    "table7": [{"id": s, "label": SCEN[s], "inc_cost": r(d1.loc[s, "incremental_cost_naira"], 2),
                "inc_dalys": r(d1.loc[s, "incremental_dalys"]), "icer": r(d1.loc[s, "icer_vs_S0"], 2),
                "icer_low": r(d2.loc[s, "icer_vs_S0"], 2), "icer_earlier": r(d0.loc[s, "icer_vs_S0"], 2),
                "cost_effective": bool(d1.loc[s, "cost_effective_at_ochalek_nigeria"]),
                "frontier": FR[d1.loc[s, "frontier_status"]],
                "icer_vs_previous_on_frontier": r(d1.loc[s, "icer_vs_previous_on_frontier"], 2)} for s in T7],
    "break_even": [{"id": s, "label": SCEN[s], "daly_per_prevented_dropout": r(be.loc[s, "break_even_daly_per_averted_dropout_at_primary"]),
                    "times_base": r(be.loc[s, "ratio_to_upper_bound"], 4)} for s in ["S1", "S3", "S2", "S7", "S6"]],
    "p_best_at_thresholds": [{"name": THR_LABEL[t], "wtp": float(ceac_t[ceac_t.threshold_name == t].wtp_naira_per_daly.iloc[0]),
                              **{s: r(ceac_t[ceac_t.threshold_name == t][s].iloc[0], 4) for s in SHOWN}} for t in THR],
    "p_best_primary": {s: r(p_primary[s], 4) for s in SHOWN},
    "ceac": [{"wtp": r(x.wtp_naira_per_daly, 2), **{s: r(getattr(x, s), 4) for s in SHOWN}} for x in ceac_g.itertuples()],
    "evpi": [{"name": THR_LABEL[t], "per_recipient": r(e.evpi_naira_per_dtp1_recipient, 4), "population": r(e.evpi_population_naira, 0)}
             for t in THR for e in evpi[(evpi.spec == "D1_fixed_upper_bound") & (evpi.threshold_name == t)].itertuples()],
    "evpi_earlier_primary": r(evpi[(evpi.spec == "D0_committed_gamma_mean_0.15") & (evpi.threshold_name == "ochalek_nigeria")].evpi_naira_per_dtp1_recipient.iloc[0], 4),
    "tornado_s3": {"base": r(td.base_case_icer.dropna().iloc[0], 2),
                   "rows": [{"parameter": TOR_LABEL[x.parameter], "low": r(x.low_value, 6), "high": r(x.high_value, 6),
                             "icer_low": r(x.icer_at_low, 2), "icer_high": r(x.icer_at_high, 2), "swing": r(x.swing, 2)}
                            for x in td.sort_values("swing", ascending=False).itertuples() if x.swing > 0]},
}

# ------------------------------------------------------------------ equity (Table 9)
cidx = pd.read_csv(R / "08_dcea" / "concentration_indices.csv")
atk = pd.read_csv(R / "08_dcea" / "atkinson_indices.csv")
ee = pd.read_csv(R / "08_dcea" / "equity_efficiency.csv").set_index("scenario")
nh = pd.read_csv(D / "net_health_change_by_spec.csv")
nh1 = nh[nh.spec == "D1_fixed_upper_bound"].set_index("scenario")
eq_rows = []
for s in SHOWN:
    er = cidx[(cidx.scenario == s) & (cidx.index_name == "erreygers")].iloc[0]
    cn = cidx[(cidx.scenario == s) & (cidx.index_name == "concentration_index")].iloc[0]
    a5 = atk[(atk.scenario == s) & (atk.epsilon == 0.5)].iloc[0]
    a15 = atk[(atk.scenario == s) & (atk.epsilon == 1.5)].iloc[0]
    eq_rows.append({
        "id": s, "label": SCEN[s],
        "erreygers": ci(er.value, er.ci_low, er.ci_high), "concentration": r(cn.value),
        "atkinson_05": r(a5.value, 8), "atkinson_15": r(a15.value, 8),
        "reduction": (None if s == "S0" else ci(ee.loc[s, "inequality_change_erreygers"], ee.loc[s, "inequality_change_erreygers_ci_low"],
                                               ee.loc[s, "inequality_change_erreygers_ci_high"])),
        "net_health": (None if s == "S0" else ci(nh1.loc[s, "net_health_change_dalys"], nh1.loc[s, "ci_low"], nh1.loc[s, "ci_high"])),
    })
equity = {"rows": eq_rows}

# ------------------------------------------------------------------ headline (story page)
gaps = {g["axis"]: g for g in fairness["gaps"]}
sim = {s["id"]: s for s in simulation["scenarios"]}
headline = {
    "paper": {
        "title": "Predicting DTP vaccination dropout across Nigeria: a machine-learning study with exploratory simulation of targeted outreach",
        "authors": ["Olalekan A. Uthman", "Muhammed M. B. Uthman", "Abdu A. Adamu", "Constance N. Wiysonge", "Sanni Yaya", "Charles S. Wiysonge"],
        "affiliation": "Warwick Medical School, University of Warwick, United Kingdom (first author)",
        "status": "Manuscript under review",
    },
    "n": cohort["n"], "events": cohort["events"], "clusters": f1["clusters"],
    "dropout_weighted_pct": cohort["dropout_weighted_pct"],
    "zone_low": min(zones, key=lambda z: z["dropout_pct"]["est"]),
    "zone_high": max(zones, key=lambda z: z["dropout_pct"]["est"]),
    "auc_primary": models_out["selected"]["auc"],
    "auc_implementation": arms[-1]["auc"],
    "slope_primary": models_out["selected"]["slope"],
    "capture_primary": arms[0]["top30_capture_oof"],
    "capture_implementation": arms[-1]["top30_capture_oof"],
    "overlap_pct": arms[-1]["in_common_pct"],
    "gap_maternal_education": gaps["Maternal education"],
    "gap_wealth": gaps["Wealth quintile"],
    "pooled_zone_auc": zones_out["full"]["pooled_auc"],
    "zone_slope_range": [min(z["slope"]["est"] for z in zones_out["full"]["zones"]),
                         max(z["slope"]["est"] for z in zones_out["full"]["zones"])],
    "sim_s0": sim["S0"], "sim_s2": sim["S2"], "sim_s3": sim["S3"],
    "observed_national": simulation["calibration"][0]["observed"],
    "threshold": economics["threshold"],
    "icer_s1": economics["table7"][0]["icer"], "icer_s3": economics["table7"][1]["icer"],
    "break_even_s1": economics["break_even"][0]["daly_per_prevented_dropout"],
    "p_best_s0": economics["p_best_primary"]["S0"], "p_best_s1": economics["p_best_primary"]["S1"],
}

for name, obj in [("headline", headline), ("cohort", cohort), ("models", models_out), ("timing", timing),
                  ("contributions", contributions), ("fairness", fairness), ("zones", zones_out),
                  ("simulation", simulation), ("economics", economics), ("equity", equity)]:
    write(name, obj)

END = git_state()
if END != START:
    raise SystemExit(f"the analysis repository changed while this script ran: {START} -> {END}")
print("analysis repository unchanged:", END["head"][:7])
