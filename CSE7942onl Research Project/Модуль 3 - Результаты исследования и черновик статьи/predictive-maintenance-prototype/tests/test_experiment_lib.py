import sys
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from experiment_lib import (  # noqa: E402
    LEAKAGE_COLUMNS,
    choose_threshold,
    confusion,
    make_features,
    metric_row,
    stratified_split,
    train_cost_sensitive_stump_boosting,
    boosting_scores,
)


class ExperimentLibTest(unittest.TestCase):
    def test_metric_row_counts_and_scores(self):
        y_true = [1, 1, 0, 0]
        scores = [0.9, 0.2, 0.8, 0.1]
        row = metric_row("toy", y_true, scores, 0.5)
        self.assertEqual(confusion(y_true, scores, 0.5), {"tp": 1, "fp": 1, "tn": 1, "fn": 1})
        self.assertAlmostEqual(row["precision"], 0.5)
        self.assertAlmostEqual(row["recall"], 0.5)
        self.assertAlmostEqual(row["f1"], 0.5)

    def test_stratified_split_is_reproducible(self):
        rows = [{"Machine failure": "1", "id": str(i)} for i in range(10)]
        rows += [{"Machine failure": "0", "id": str(i)} for i in range(90)]
        train_a, test_a = stratified_split(rows, seed=7)
        train_b, test_b = stratified_split(rows, seed=7)
        self.assertEqual([row["id"] for row in train_a], [row["id"] for row in train_b])
        self.assertEqual(sum(int(row["Machine failure"]) for row in test_a), 3)
        self.assertEqual(len(test_a), len(test_b))

    def test_make_features_excludes_failure_mode_leakage(self):
        row = {
            "Type": "L",
            "Air temperature [K]": "300",
            "Process temperature [K]": "310",
            "Rotational speed [rpm]": "1400",
            "Torque [Nm]": "50",
            "Tool wear [min]": "200",
            "Machine failure": "1",
            "TWF": "1",
            "HDF": "0",
            "PWF": "0",
            "OSF": "0",
            "RNF": "0",
        }
        features = make_features(row)
        self.assertEqual(len(features), 8)
        self.assertNotIn(row[LEAKAGE_COLUMNS[0]], [str(value) for value in features])

    def test_stump_boosting_learns_toy_signal(self):
        x_train = [[0.0], [0.1], [0.2], [1.0], [1.1], [1.2]]
        y_train = [0, 0, 0, 1, 1, 1]
        bias, stumps, rates = train_cost_sensitive_stump_boosting(x_train, y_train, estimators=8, learning_rate=0.4)
        scores = boosting_scores(x_train, bias, stumps, rates)
        threshold = choose_threshold(y_train, scores)
        row = metric_row("toy_boost", y_train, scores, threshold)
        self.assertGreaterEqual(row["f1"], 0.8)


if __name__ == "__main__":
    unittest.main()
