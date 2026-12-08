"""Utilities for the CSE7942 predictive-maintenance experiment.

The module uses the Python standard library only. This keeps the experiment
reproducible in CI without downloading external packages.
"""

from __future__ import annotations

import csv
import math
import random
import statistics
from dataclasses import dataclass
from pathlib import Path


NUMERIC_FEATURES = [
    "Air temperature [K]",
    "Process temperature [K]",
    "Rotational speed [rpm]",
    "Torque [Nm]",
    "Tool wear [min]",
]
TYPE_VALUES = ["H", "L", "M"]
LEAKAGE_COLUMNS = ["TWF", "HDF", "PWF", "OSF", "RNF"]
TARGET = "Machine failure"


def read_rows(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def validate_dataset(rows: list[dict[str, str]]) -> None:
    if not rows:
        raise ValueError("dataset is empty")
    required = {"UDI", "Product ID", "Type", TARGET, *NUMERIC_FEATURES, *LEAKAGE_COLUMNS}
    missing = required.difference(rows[0].keys())
    if missing:
        raise ValueError(f"missing columns: {sorted(missing)}")
    for index, row in enumerate(rows):
        for col in NUMERIC_FEATURES + [TARGET] + LEAKAGE_COLUMNS:
            if row[col] == "":
                raise ValueError(f"missing value at row {index}, column {col}")


def make_features(row: dict[str, str]) -> list[float]:
    values = [float(row[name]) for name in NUMERIC_FEATURES]
    values.extend(1.0 if row["Type"] == type_value else 0.0 for type_value in TYPE_VALUES)
    return values


def feature_names() -> list[str]:
    return NUMERIC_FEATURES + [f"Type={value}" for value in TYPE_VALUES]


def target_values(rows: list[dict[str, str]]) -> list[int]:
    return [int(row[TARGET]) for row in rows]


def stratified_split(
    rows: list[dict[str, str]],
    train_share: float = 0.70,
    seed: int = 42,
) -> tuple[list[dict[str, str]], list[dict[str, str]]]:
    rng = random.Random(seed)
    positives = [row for row in rows if int(row[TARGET]) == 1]
    negatives = [row for row in rows if int(row[TARGET]) == 0]
    rng.shuffle(positives)
    rng.shuffle(negatives)
    pos_cut = int(len(positives) * train_share)
    neg_cut = int(len(negatives) * train_share)
    train = positives[:pos_cut] + negatives[:neg_cut]
    test = positives[pos_cut:] + negatives[neg_cut:]
    rng.shuffle(train)
    rng.shuffle(test)
    return train, test


def fit_scaler(x_train: list[list[float]]) -> tuple[list[float], list[float]]:
    cols = list(zip(*x_train))
    means = [statistics.fmean(col) for col in cols]
    stds: list[float] = []
    for col in cols:
        std = statistics.pstdev(col)
        stds.append(std if std > 1e-12 else 1.0)
    return means, stds


def transform(x_rows: list[list[float]], means: list[float], stds: list[float]) -> list[list[float]]:
    return [[(value - means[idx]) / stds[idx] for idx, value in enumerate(row)] for row in x_rows]


def sigmoid(value: float) -> float:
    if value > 35:
        return 1.0
    if value < -35:
        return 0.0
    return 1.0 / (1.0 + math.exp(-value))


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
        gradients = [0.0] * n_features
        gradient_bias = 0.0
        for x_row, y_value in zip(x_train, y_train):
            score = sum(w * x for w, x in zip(weights, x_row)) + bias
            prediction = sigmoid(score)
            sample_weight = pos_weight if y_value == 1 else 1.0
            error = (prediction - y_value) * sample_weight
            for feature_idx, x_value in enumerate(x_row):
                gradients[feature_idx] += error * x_value
            gradient_bias += error
        n = float(len(x_train))
        for feature_idx in range(n_features):
            weights[feature_idx] -= lr * ((gradients[feature_idx] / n) + l2 * weights[feature_idx])
        bias -= lr * (gradient_bias / n)
    return weights, bias


def logistic_scores(x_rows: list[list[float]], weights: list[float], bias: float) -> list[float]:
    return [sigmoid(sum(w * x for w, x in zip(weights, row)) + bias) for row in x_rows]


@dataclass
class DecisionStump:
    feature_index: int
    threshold: float
    left_value: float
    right_value: float

    def predict_one(self, row: list[float]) -> float:
        return self.left_value if row[self.feature_index] <= self.threshold else self.right_value


def candidate_thresholds(x_train: list[list[float]], feature_index: int, count: int = 12) -> list[float]:
    values = sorted(row[feature_index] for row in x_train)
    thresholds = []
    for step in range(1, count + 1):
        position = int(len(values) * step / (count + 1))
        position = max(1, min(position, len(values) - 2))
        thresholds.append((values[position - 1] + values[position]) / 2.0)
    return sorted(set(thresholds))


def weighted_mean(values: list[float], weights: list[float]) -> float:
    total_weight = sum(weights)
    if total_weight == 0:
        return 0.0
    return sum(value * weight for value, weight in zip(values, weights)) / total_weight


def fit_best_stump(
    x_train: list[list[float]],
    residuals: list[float],
    sample_weights: list[float],
    threshold_count: int = 12,
) -> DecisionStump:
    best_stump = DecisionStump(0, 0.0, 0.0, 0.0)
    best_loss = float("inf")
    n_features = len(x_train[0])

    for feature_index in range(n_features):
        for threshold in candidate_thresholds(x_train, feature_index, threshold_count):
            left_values: list[float] = []
            left_weights: list[float] = []
            right_values: list[float] = []
            right_weights: list[float] = []
            for row, residual, weight in zip(x_train, residuals, sample_weights):
                if row[feature_index] <= threshold:
                    left_values.append(residual)
                    left_weights.append(weight)
                else:
                    right_values.append(residual)
                    right_weights.append(weight)
            if not left_values or not right_values:
                continue
            left_mean = weighted_mean(left_values, left_weights)
            right_mean = weighted_mean(right_values, right_weights)
            loss = 0.0
            for row, residual, weight in zip(x_train, residuals, sample_weights):
                pred = left_mean if row[feature_index] <= threshold else right_mean
                loss += weight * (residual - pred) ** 2
            if loss < best_loss:
                best_loss = loss
                best_stump = DecisionStump(feature_index, threshold, left_mean, right_mean)
    return best_stump


def train_cost_sensitive_stump_boosting(
    x_train: list[list[float]],
    y_train: list[int],
    estimators: int = 55,
    learning_rate: float = 0.32,
) -> tuple[float, list[DecisionStump], list[float]]:
    positives = sum(y_train)
    negatives = len(y_train) - positives
    pos_weight = negatives / positives
    sample_weights = [pos_weight if y == 1 else 1.0 for y in y_train]
    bias = 0.0
    logits = [bias] * len(y_train)
    stumps: list[DecisionStump] = []

    for _ in range(estimators):
        probabilities = [sigmoid(value) for value in logits]
        residuals = [(y - p) for y, p in zip(y_train, probabilities)]
        stump = fit_best_stump(x_train, residuals, sample_weights)
        stumps.append(stump)
        for idx, row in enumerate(x_train):
            logits[idx] += learning_rate * stump.predict_one(row)
    return bias, stumps, [learning_rate] * len(stumps)


def boosting_scores(
    x_rows: list[list[float]],
    bias: float,
    stumps: list[DecisionStump],
    learning_rates: list[float],
) -> list[float]:
    scores = []
    for row in x_rows:
        value = bias
        for stump, lr in zip(stumps, learning_rates):
            value += lr * stump.predict_one(row)
        scores.append(sigmoid(value))
    return scores


def heuristic_scores(rows: list[dict[str, str]]) -> list[float]:
    scores = []
    for row in rows:
        tool_wear = float(row["Tool wear [min]"])
        torque = float(row["Torque [Nm]"])
        scores.append(1.0 if (tool_wear >= 200.0 or torque >= 55.0) else 0.0)
    return scores


def confusion(y_true: list[int], scores: list[float], threshold: float) -> dict[str, int]:
    tp = fp = tn = fn = 0
    for y_value, score in zip(y_true, scores):
        prediction = 1 if score >= threshold else 0
        if prediction == 1 and y_value == 1:
            tp += 1
        elif prediction == 1 and y_value == 0:
            fp += 1
        elif prediction == 0 and y_value == 0:
            tn += 1
        else:
            fn += 1
    return {"tp": tp, "fp": fp, "tn": tn, "fn": fn}


def pr_points(y_true: list[int], scores: list[float]) -> list[tuple[float, float]]:
    pairs = sorted(zip(scores, y_true), reverse=True)
    total_positive = sum(y_true)
    if total_positive == 0:
        return [(0.0, 0.0)]
    tp = fp = 0
    points = [(0.0, 1.0)]
    index = 0
    while index < len(pairs):
        score = pairs[index][0]
        group_positive = group_negative = 0
        while index < len(pairs) and pairs[index][0] == score:
            if pairs[index][1] == 1:
                group_positive += 1
            else:
                group_negative += 1
            index += 1
        tp += group_positive
        fp += group_negative
        precision = tp / (tp + fp) if (tp + fp) else 1.0
        recall = tp / total_positive
        points.append((recall, precision))
    return points


def pr_auc(y_true: list[int], scores: list[float]) -> float:
    points = pr_points(y_true, scores)
    area = 0.0
    for (recall_0, _precision_0), (recall_1, precision_1) in zip(points, points[1:]):
        area += (recall_1 - recall_0) * precision_1
    return max(0.0, min(1.0, area))


def recall_at_precision(y_true: list[int], scores: list[float], min_precision: float = 0.50) -> float:
    return max((recall for recall, precision in pr_points(y_true, scores) if precision >= min_precision), default=0.0)


def metric_row(
    model: str,
    y_true: list[int],
    scores: list[float],
    threshold: float,
    fn_cost: float = 10.0,
    fp_cost: float = 1.0,
) -> dict[str, float | int | str]:
    counts = confusion(y_true, scores, threshold)
    tp, fp, tn, fn = counts["tp"], counts["fp"], counts["tn"], counts["fn"]
    precision = tp / (tp + fp) if (tp + fp) else 0.0
    recall = tp / (tp + fn) if (tp + fn) else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) else 0.0
    accuracy = (tp + tn) / len(y_true)
    expected_cost = ((fn_cost * fn) + (fp_cost * fp)) / len(y_true)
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
        "recall_at_precision_0_50": recall_at_precision(y_true, scores),
        "expected_cost": expected_cost,
    }


def choose_threshold(y_true: list[int], scores: list[float]) -> float:
    best_threshold = 0.5
    best_key = (-1.0, -999.0)
    for index in range(1, 100):
        threshold = index / 100.0
        row = metric_row("candidate", y_true, scores, threshold)
        key = (float(row["f1"]), -float(row["expected_cost"]))
        if key > best_key:
            best_key = key
            best_threshold = threshold
    return best_threshold


def bootstrap_differences(
    y_true: list[int],
    baseline_scores: list[float],
    baseline_threshold: float,
    candidate_scores: list[float],
    candidate_threshold: float,
    metric_name: str,
    repeats: int = 400,
    seed: int = 2026,
) -> dict[str, float]:
    rng = random.Random(seed)
    diffs = []
    indices = list(range(len(y_true)))
    for _ in range(repeats):
        sample_indices = [rng.choice(indices) for _ in indices]
        sample_y = [y_true[i] for i in sample_indices]
        base_scores = [baseline_scores[i] for i in sample_indices]
        cand_scores = [candidate_scores[i] for i in sample_indices]
        base_metric = metric_row("base", sample_y, base_scores, baseline_threshold)[metric_name]
        cand_metric = metric_row("candidate", sample_y, cand_scores, candidate_threshold)[metric_name]
        diffs.append(float(cand_metric) - float(base_metric))
    diffs.sort()
    lower = diffs[int(0.025 * repeats)]
    upper = diffs[int(0.975 * repeats) - 1]
    mean = statistics.fmean(diffs)
    stdev = statistics.pstdev(diffs) if len(diffs) > 1 else 0.0
    effect = mean / stdev if stdev > 1e-12 else 0.0
    return {"mean_diff": mean, "ci_low": lower, "ci_high": upper, "standardized_effect": effect}


def numeric_descriptive_stats(rows: list[dict[str, str]]) -> list[dict[str, float | str]]:
    result = []
    for feature in NUMERIC_FEATURES:
        values = [float(row[feature]) for row in rows]
        positives = [float(row[feature]) for row in rows if int(row[TARGET]) == 1]
        negatives = [float(row[feature]) for row in rows if int(row[TARGET]) == 0]
        result.append(
            {
                "feature": feature,
                "mean_all": statistics.fmean(values),
                "std_all": statistics.pstdev(values),
                "mean_failure": statistics.fmean(positives),
                "mean_normal": statistics.fmean(negatives),
            }
        )
    return result


def write_csv(path: Path, rows: list[dict[str, object]]) -> None:
    if not rows:
        return
    with path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        for row in rows:
            writer.writerow(row)
