#!/usr/bin/env python3
"""Run the final Module 3 experiment and write tables/figures."""

from __future__ import annotations

import json
import platform
import subprocess
import sys
import time
from pathlib import Path

from experiment_lib import (
    bootstrap_differences,
    boosting_scores,
    choose_threshold,
    feature_names,
    fit_scaler,
    heuristic_scores,
    logistic_scores,
    make_features,
    metric_row,
    numeric_descriptive_stats,
    read_rows,
    stratified_split,
    target_values,
    train_cost_sensitive_stump_boosting,
    train_weighted_logistic,
    transform,
    validate_dataset,
    write_csv,
)


ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "raw" / "ai4i2020.csv"
RESULTS_DIR = ROOT / "results"
SEED = 42


def git_sha() -> str:
    try:
        return subprocess.check_output(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT.parents[2], text=True).strip()
    except Exception:
        return "unknown"


def figure_metrics_svg(metrics: list[dict[str, object]], path: Path) -> None:
    rows = [row for row in metrics if row["model"] != "majority_zero"]
    metric_names = ["precision", "recall", "f1", "pr_auc"]
    colors = ["#4C6A6F", "#B35C37", "#786C9B", "#6E7F43"]
    width, height = 980, 520
    left, top, plot_w, plot_h = 90, 60, 820, 340
    group_w = plot_w / len(rows)
    bar_w = group_w / (len(metric_names) + 1)
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">',
        '<rect width="100%" height="100%" fill="white"/>',
        '<text x="490" y="30" text-anchor="middle" font-family="Times New Roman" font-size="24" font-weight="700">Final test metrics</text>',
        f'<line x1="{left}" y1="{top + plot_h}" x2="{left + plot_w}" y2="{top + plot_h}" stroke="#333"/>',
        f'<line x1="{left}" y1="{top}" x2="{left}" y2="{top + plot_h}" stroke="#333"/>',
    ]
    for tick in range(0, 6):
        value = tick / 5
        y = top + plot_h - value * plot_h
        parts.append(f'<line x1="{left - 5}" y1="{y:.1f}" x2="{left + plot_w}" y2="{y:.1f}" stroke="#dddddd"/>')
        parts.append(f'<text x="{left - 12}" y="{y + 4:.1f}" text-anchor="end" font-family="Times New Roman" font-size="14">{value:.1f}</text>')
    for i, row in enumerate(rows):
        x0 = left + i * group_w + 28
        parts.append(f'<text x="{x0 + group_w / 2 - 20:.1f}" y="{top + plot_h + 35}" text-anchor="middle" font-family="Times New Roman" font-size="14">{row["model"]}</text>')
        for j, metric in enumerate(metric_names):
            value = float(row[metric])
            bar_h = value * plot_h
            x = x0 + j * bar_w
            y = top + plot_h - bar_h
            parts.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{bar_w * 0.76:.1f}" height="{bar_h:.1f}" fill="{colors[j]}"/>')
            parts.append(f'<text x="{x + bar_w * 0.38:.1f}" y="{y - 4:.1f}" text-anchor="middle" font-family="Times New Roman" font-size="11">{value:.2f}</text>')
    for j, metric in enumerate(metric_names):
        x = 170 + j * 175
        parts.append(f'<rect x="{x}" y="470" width="18" height="12" fill="{colors[j]}"/>')
        parts.append(f'<text x="{x + 24}" y="481" font-family="Times New Roman" font-size="14">{metric}</text>')
    parts.append("</svg>")
    path.write_text("\n".join(parts), encoding="utf-8")


def figure_ci_svg(stats: list[dict[str, object]], path: Path) -> None:
    rows = [row for row in stats if row["metric"] in {"f1", "pr_auc", "expected_cost"}]
    width, height = 980, 390
    left, top, plot_w, row_h = 250, 60, 600, 85
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">',
        '<rect width="100%" height="100%" fill="white"/>',
        '<text x="490" y="30" text-anchor="middle" font-family="Times New Roman" font-size="23" font-weight="700">Bootstrap difference: boosting minus logistic</text>',
    ]
    for axis_value in [-0.20, 0.0, 0.20, 0.40]:
        x = left + (axis_value + 0.25) / 0.70 * plot_w
        parts.append(f'<line x1="{x:.1f}" y1="{top - 15}" x2="{x:.1f}" y2="{top + row_h * len(rows)}" stroke="#dddddd"/>')
        parts.append(f'<text x="{x:.1f}" y="{top + row_h * len(rows) + 25}" text-anchor="middle" font-family="Times New Roman" font-size="13">{axis_value:.2f}</text>')
    zero_x = left + (0.25 / 0.70) * plot_w
    parts.append(f'<line x1="{zero_x:.1f}" y1="{top - 20}" x2="{zero_x:.1f}" y2="{top + row_h * len(rows)}" stroke="#333" stroke-width="1.5"/>')
    for idx, row in enumerate(rows):
        y = top + idx * row_h + 25
        low = float(row["ci_low"])
        high = float(row["ci_high"])
        mean = float(row["mean_diff"])
        x_low = left + (low + 0.25) / 0.70 * plot_w
        x_high = left + (high + 0.25) / 0.70 * plot_w
        x_mean = left + (mean + 0.25) / 0.70 * plot_w
        parts.append(f'<text x="35" y="{y + 5}" font-family="Times New Roman" font-size="16">{row["metric"]}</text>')
        parts.append(f'<line x1="{x_low:.1f}" y1="{y}" x2="{x_high:.1f}" y2="{y}" stroke="#4C6A6F" stroke-width="6"/>')
        parts.append(f'<circle cx="{x_mean:.1f}" cy="{y}" r="8" fill="#B35C37"/>')
        parts.append(f'<text x="{x_high + 10:.1f}" y="{y + 5}" font-family="Times New Roman" font-size="13">mean {mean:.3f}, 95% CI [{low:.3f}; {high:.3f}]</text>')
    parts.append('<text x="550" y="365" text-anchor="middle" font-family="Times New Roman" font-size="14">Difference in metric value</text>')
    parts.append("</svg>")
    path.write_text("\n".join(parts), encoding="utf-8")


def main() -> None:
    start = time.time()
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    rows = read_rows(DATA_PATH)
    validate_dataset(rows)
    train_rows, test_rows = stratified_split(rows, seed=SEED)
    x_train_raw = [make_features(row) for row in train_rows]
    x_test_raw = [make_features(row) for row in test_rows]
    y_train = target_values(train_rows)
    y_test = target_values(test_rows)
    means, stds = fit_scaler(x_train_raw)
    x_train = transform(x_train_raw, means, stds)
    x_test = transform(x_test_raw, means, stds)

    logistic_weights, logistic_bias = train_weighted_logistic(x_train, y_train)
    train_logistic_scores = logistic_scores(x_train, logistic_weights, logistic_bias)
    test_logistic_scores = logistic_scores(x_test, logistic_weights, logistic_bias)
    logistic_threshold = choose_threshold(y_train, train_logistic_scores)

    boosting_bias, stumps, learning_rates = train_cost_sensitive_stump_boosting(x_train, y_train)
    train_boost_scores = boosting_scores(x_train, boosting_bias, stumps, learning_rates)
    test_boost_scores = boosting_scores(x_test, boosting_bias, stumps, learning_rates)
    boost_threshold = choose_threshold(y_train, train_boost_scores)

    test_rule_scores = heuristic_scores(test_rows)
    test_majority_scores = [0.0 for _ in y_test]
    metrics = [
        metric_row("majority_zero", y_test, test_majority_scores, 0.5),
        metric_row("wear_or_torque_rule", y_test, test_rule_scores, 0.5),
        metric_row("weighted_logistic", y_test, test_logistic_scores, logistic_threshold),
        metric_row("cost_sensitive_stump_boosting", y_test, test_boost_scores, boost_threshold),
    ]
    write_csv(RESULTS_DIR / "final_metrics.csv", metrics)
    write_csv(RESULTS_DIR / "descriptive_stats.csv", numeric_descriptive_stats(rows))

    bootstrap_rows = []
    for metric in ["f1", "pr_auc", "recall_at_precision_0_50", "expected_cost"]:
        row = bootstrap_differences(
            y_test,
            test_logistic_scores,
            logistic_threshold,
            test_boost_scores,
            boost_threshold,
            metric,
        )
        row["metric"] = metric
        bootstrap_rows.append(row)
    write_csv(RESULTS_DIR / "bootstrap_differences.csv", bootstrap_rows)
    figure_metrics_svg(metrics, RESULTS_DIR / "figure_metrics.svg")
    figure_ci_svg(bootstrap_rows, RESULTS_DIR / "figure_bootstrap_ci.svg")

    summary = {
        "git_sha": git_sha(),
        "python": sys.version.split()[0],
        "platform": platform.platform(),
        "dataset": {
            "rows": len(rows),
            "positive_total": sum(target_values(rows)),
            "positive_rate": sum(target_values(rows)) / len(rows),
            "features": feature_names(),
            "excluded_as_leakage": ["TWF", "HDF", "PWF", "OSF", "RNF"],
        },
        "split": {
            "seed": SEED,
            "train_rows": len(train_rows),
            "test_rows": len(test_rows),
            "train_positive": sum(y_train),
            "test_positive": sum(y_test),
        },
        "model_parameters": {
            "weighted_logistic_threshold": logistic_threshold,
            "boosting_estimators": len(stumps),
            "boosting_learning_rate": learning_rates[0],
            "boosting_threshold": boost_threshold,
        },
        "runtime_seconds": round(time.time() - start, 3),
    }
    (RESULTS_DIR / "final_summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
