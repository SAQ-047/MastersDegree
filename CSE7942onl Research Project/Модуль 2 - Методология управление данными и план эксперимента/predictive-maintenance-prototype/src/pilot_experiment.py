#!/usr/bin/env python3
"""Pilot experiment for the CSE7942 predictive-maintenance research project.

The script intentionally uses only Python's standard library so the pilot can
run in a clean environment. The final experiment may replace this lightweight
implementation with scikit-learn/XGBoost while keeping the same split and
metrics.
"""

from __future__ import annotations

import csv
import json
import math
import platform
import random
import statistics
import sys
import time
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "raw" / "ai4i2020.csv"
RESULTS_DIR = ROOT / "results"
SEED = 42
TRAIN_SHARE = 0.70
FN_COST = 10.0
FP_COST = 1.0

NUMERIC_FEATURES = [
    "Air temperature [K]",
    "Process temperature [K]",
    "Rotational speed [rpm]",
    "Torque [Nm]",
    "Tool wear [min]",
]
TYPE_VALUES = ["H", "L", "M"]
TARGET = "Machine failure"


def read_rows(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def make_features(row: dict[str, str]) -> list[float]:
    values = [float(row[name]) for name in NUMERIC_FEATURES]
    values.extend(1.0 if row["Type"] == t else 0.0 for t in TYPE_VALUES)
    return values


def stratified_split(rows: list[dict[str, str]], seed: int = SEED) -> tuple[list[dict[str, str]], list[dict[str, str]]]:
    rng = random.Random(seed)
    positives = [r for r in rows if int(r[TARGET]) == 1]
    negatives = [r for r in rows if int(r[TARGET]) == 0]
    rng.shuffle(positives)
    rng.shuffle(negatives)
    pos_cut = int(len(positives) * TRAIN_SHARE)
    neg_cut = int(len(negatives) * TRAIN_SHARE)
    train = positives[:pos_cut] + negatives[:neg_cut]
    test = positives[pos_cut:] + negatives[neg_cut:]
    rng.shuffle(train)
    rng.shuffle(test)
    return train, test


def fit_scaler(x_train: list[list[float]]) -> tuple[list[float], list[float]]:
    cols = list(zip(*x_train))
    means = [statistics.fmean(c) for c in cols]
    stds = []
    for c in cols:
        sd = statistics.pstdev(c)
        stds.append(sd if sd > 1e-12 else 1.0)
    return means, stds


def transform(x_rows: list[list[float]], means: list[float], stds: list[float]) -> list[list[float]]:
    return [[(v - means[i]) / stds[i] for i, v in enumerate(row)] for row in x_rows]


def sigmoid(z: float) -> float:
    if z > 35:
        return 1.0
    if z < -35:
        return 0.0
    return 1.0 / (1.0 + math.exp(-z))


def train_weighted_logistic(
    x_train: list[list[float]],
    y_train: list[int],
    epochs: int = 1400,
    lr: float = 0.08,
    l2: float = 0.001,
) -> tuple[list[float], float]:
    n_features = len(x_train[0])
    weights = [0.0] * n_features
    bias = 0.0
    positives = sum(y_train)
    negatives = len(y_train) - positives
    pos_weight = negatives / positives

    for _ in range(epochs):
        grad = [0.0] * n_features
        grad_b = 0.0
        for x, y in zip(x_train, y_train):
            z = sum(w * v for w, v in zip(weights, x)) + bias
            p = sigmoid(z)
            sample_weight = pos_weight if y == 1 else 1.0
            err = (p - y) * sample_weight
            for j, value in enumerate(x):
                grad[j] += err * value
            grad_b += err

        n = float(len(x_train))
        for j in range(n_features):
            weights[j] -= lr * ((grad[j] / n) + l2 * weights[j])
        bias -= lr * (grad_b / n)

    return weights, bias


def logistic_scores(x_rows: list[list[float]], weights: list[float], bias: float) -> list[float]:
    return [sigmoid(sum(w * v for w, v in zip(weights, row)) + bias) for row in x_rows]


def heuristic_score(row: dict[str, str]) -> float:
    tool_wear = float(row["Tool wear [min]"])
    torque = float(row["Torque [Nm]"])
    return 1.0 if (tool_wear >= 200.0 or torque >= 55.0) else 0.0


def confusion(y_true: list[int], scores: list[float], threshold: float) -> dict[str, int]:
    tp = fp = tn = fn = 0
    for y, s in zip(y_true, scores):
        pred = 1 if s >= threshold else 0
        if pred == 1 and y == 1:
            tp += 1
        elif pred == 1 and y == 0:
            fp += 1
        elif pred == 0 and y == 0:
            tn += 1
        else:
            fn += 1
    return {"tp": tp, "fp": fp, "tn": tn, "fn": fn}


def metric_row(model: str, y_true: list[int], scores: list[float], threshold: float) -> dict[str, float | int | str]:
    c = confusion(y_true, scores, threshold)
    tp, fp, tn, fn = c["tp"], c["fp"], c["tn"], c["fn"]
    precision = tp / (tp + fp) if (tp + fp) else 0.0
    recall = tp / (tp + fn) if (tp + fn) else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) else 0.0
    accuracy = (tp + tn) / len(y_true)
    expected_cost = (FN_COST * fn + FP_COST * fp) / len(y_true)
    return {
        "model": model,
        "threshold": threshold,
        "tp": tp,
        "fp": fp,
        "tn": tn,
        "fn": fn,
        "precision": precision,
        "recall": recall,
        "f1": f1,
        "accuracy": accuracy,
        "pr_auc": pr_auc(y_true, scores),
        "recall_at_precision_0_50": recall_at_precision(y_true, scores, min_precision=0.50),
        "expected_cost": expected_cost,
    }


def pr_points(y_true: list[int], scores: list[float]) -> list[tuple[float, float]]:
    pairs = sorted(zip(scores, y_true), reverse=True)
    total_pos = sum(y_true)
    if total_pos == 0:
        return [(0.0, 0.0)]
    tp = fp = 0
    points = [(0.0, 1.0)]
    index = 0
    while index < len(pairs):
        score = pairs[index][0]
        group_pos = group_neg = 0
        while index < len(pairs) and pairs[index][0] == score:
            if pairs[index][1] == 1:
                group_pos += 1
            else:
                group_neg += 1
            index += 1
        tp += group_pos
        fp += group_neg
        precision = tp / (tp + fp) if (tp + fp) else 1.0
        recall = tp / total_pos
        points.append((recall, precision))
    return points


def pr_auc(y_true: list[int], scores: list[float]) -> float:
    points = pr_points(y_true, scores)
    area = 0.0
    for (r0, p0), (r1, p1) in zip(points, points[1:]):
        area += (r1 - r0) * p1
    return max(0.0, min(1.0, area))


def recall_at_precision(y_true: list[int], scores: list[float], min_precision: float) -> float:
    return max((recall for recall, precision in pr_points(y_true, scores) if precision >= min_precision), default=0.0)


def choose_threshold(y_true: list[int], scores: list[float]) -> float:
    best_threshold = 0.5
    best_key = (-1.0, -999.0)
    for i in range(1, 100):
        threshold = i / 100.0
        row = metric_row("candidate", y_true, scores, threshold)
        key = (float(row["f1"]), -float(row["expected_cost"]))
        if key > best_key:
            best_key = key
            best_threshold = threshold
    return best_threshold


def write_csv(path: Path, rows: list[dict[str, float | int | str]]) -> None:
    fieldnames = list(rows[0].keys())
    with path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for row in rows:
            writer.writerow(row)


def make_metrics_svg(rows: list[dict[str, float | int | str]], path: Path) -> None:
    metrics = ["precision", "recall", "f1", "pr_auc"]
    colors = ["#486A6F", "#B45F3A", "#7A6E99", "#6A7F42"]
    width, height = 980, 520
    margin_left, margin_top = 90, 60
    plot_w, plot_h = 820, 340
    group_w = plot_w / len(rows)
    bar_w = group_w / (len(metrics) + 1)

    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">',
        '<rect width="100%" height="100%" fill="#ffffff"/>',
        '<text x="490" y="30" text-anchor="middle" font-family="Times New Roman" font-size="24" font-weight="700">Pilot metrics on AI4I test split</text>',
        f'<line x1="{margin_left}" y1="{margin_top + plot_h}" x2="{margin_left + plot_w}" y2="{margin_top + plot_h}" stroke="#333"/>',
        f'<line x1="{margin_left}" y1="{margin_top}" x2="{margin_left}" y2="{margin_top + plot_h}" stroke="#333"/>',
    ]
    for tick in range(0, 6):
        value = tick / 5
        y = margin_top + plot_h - value * plot_h
        parts.append(f'<line x1="{margin_left - 5}" y1="{y:.1f}" x2="{margin_left + plot_w}" y2="{y:.1f}" stroke="#dddddd"/>')
        parts.append(f'<text x="{margin_left - 12}" y="{y + 4:.1f}" text-anchor="end" font-family="Times New Roman" font-size="14">{value:.1f}</text>')

    for i, row in enumerate(rows):
        x0 = margin_left + i * group_w + 20
        model = str(row["model"])
        parts.append(f'<text x="{x0 + group_w / 2 - 20:.1f}" y="{margin_top + plot_h + 35}" text-anchor="middle" font-family="Times New Roman" font-size="14">{model}</text>')
        for j, metric in enumerate(metrics):
            value = float(row[metric])
            bar_h = value * plot_h
            x = x0 + j * bar_w
            y = margin_top + plot_h - bar_h
            parts.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{bar_w * 0.78:.1f}" height="{bar_h:.1f}" fill="{colors[j]}"/>')
            parts.append(f'<text x="{x + bar_w * 0.39:.1f}" y="{y - 4:.1f}" text-anchor="middle" font-family="Times New Roman" font-size="11">{value:.2f}</text>')

    legend_x = 205
    for j, metric in enumerate(metrics):
        x = legend_x + j * 175
        parts.append(f'<rect x="{x}" y="470" width="18" height="12" fill="{colors[j]}"/>')
        parts.append(f'<text x="{x + 24}" y="481" font-family="Times New Roman" font-size="14">{metric}</text>')
    parts.append("</svg>")
    path.write_text("\n".join(parts), encoding="utf-8")


def make_structure_svg(path: Path) -> None:
    lines = [
        "predictive-maintenance-prototype/",
        "  data/",
        "    raw/ai4i2020.csv",
        "    processed/",
        "  src/pilot_experiment.py",
        "  experiments/pilot_config.json",
        "  results/pilot_metrics.csv",
        "  results/pilot_metrics.svg",
        "  results/pilot_metrics.png",
        "  results/environment.txt",
        "  README.md",
        "  requirements.txt",
        "  LICENSE",
    ]
    width, height = 900, 430
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">',
        '<rect width="100%" height="100%" fill="#ffffff"/>',
        '<rect x="25" y="25" width="850" height="380" rx="6" fill="#f7f7f7" stroke="#555"/>',
        '<text x="45" y="55" font-family="DejaVu Sans Mono, monospace" font-size="18" font-weight="700">Repository structure</text>',
    ]
    y = 88
    for line in lines:
        indent = len(line) - len(line.lstrip(" "))
        safe = line.strip().replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        x = 55 + (indent // 2) * 28
        parts.append(f'<text x="{x}" y="{y}" font-family="DejaVu Sans Mono, monospace" font-size="17">{safe}</text>')
        y += 23
    parts.append("</svg>")
    path.write_text("\n".join(parts), encoding="utf-8")


def write_environment(path: Path) -> None:
    text = [
        f"python={sys.version.split()[0]}",
        f"platform={platform.platform()}",
        f"processor={platform.processor() or 'unknown'}",
        f"seed={SEED}",
        f"train_share={TRAIN_SHARE}",
        f"fn_cost={FN_COST}",
        f"fp_cost={FP_COST}",
        "dependencies=Python standard library only for pilot run",
    ]
    path.write_text("\n".join(text) + "\n", encoding="utf-8")


def main() -> None:
    start = time.time()
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    rows = read_rows(DATA_PATH)
    train_rows, test_rows = stratified_split(rows)

    x_train_raw = [make_features(row) for row in train_rows]
    y_train = [int(row[TARGET]) for row in train_rows]
    x_test_raw = [make_features(row) for row in test_rows]
    y_test = [int(row[TARGET]) for row in test_rows]

    means, stds = fit_scaler(x_train_raw)
    x_train = transform(x_train_raw, means, stds)
    x_test = transform(x_test_raw, means, stds)

    weights, bias = train_weighted_logistic(x_train, y_train)
    train_scores = logistic_scores(x_train, weights, bias)
    test_scores = logistic_scores(x_test, weights, bias)
    logistic_threshold = choose_threshold(y_train, train_scores)

    heuristic_scores = [heuristic_score(row) for row in test_rows]
    majority_scores = [0.0 for _ in test_rows]

    metric_rows = [
        metric_row("majority_zero", y_test, majority_scores, threshold=0.5),
        metric_row("wear_or_torque_rule", y_test, heuristic_scores, threshold=0.5),
        metric_row("weighted_logistic", y_test, test_scores, threshold=logistic_threshold),
    ]
    write_csv(RESULTS_DIR / "pilot_metrics.csv", metric_rows)
    make_metrics_svg(metric_rows, RESULTS_DIR / "pilot_metrics.svg")
    make_structure_svg(RESULTS_DIR / "repository_structure.svg")
    write_environment(RESULTS_DIR / "environment.txt")

    summary = {
        "dataset": {
            "path": str(DATA_PATH.relative_to(ROOT)),
            "rows": len(rows),
            "features": NUMERIC_FEATURES + [f"Type={t}" for t in TYPE_VALUES],
            "excluded_as_leakage": ["TWF", "HDF", "PWF", "OSF", "RNF"],
            "target": TARGET,
            "positive_total": sum(int(row[TARGET]) for row in rows),
        },
        "split": {
            "seed": SEED,
            "train_rows": len(train_rows),
            "test_rows": len(test_rows),
            "train_positive": sum(y_train),
            "test_positive": sum(y_test),
        },
        "logistic": {
            "threshold_selected_on_train": logistic_threshold,
            "epochs": 1400,
            "learning_rate": 0.08,
            "l2": 0.001,
        },
        "cost_assumption": {
            "false_negative": FN_COST,
            "false_positive": FP_COST,
        },
        "runtime_seconds": round(time.time() - start, 3),
    }
    (RESULTS_DIR / "pilot_summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
