"""
Evaluates the toxicity classifier against a labelled CSV test set and
reports precision, recall, and F1 (proposal 6.3 / objective 7).

Usage:
    python eval/evaluate.py eval/sample_test_set.csv

CSV format: two columns, `text,label` where label is 0 (clean) or 1 (toxic).
Replace eval/sample_test_set.csv with a real held-out labelled dataset
(e.g. a slice of the Jigsaw Toxic Comment Classification dataset) before
reporting numbers in your final report.
"""
import csv
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from moderation.toxicity import get_classifier  # noqa: E402


def evaluate(csv_path: str):
    classifier = get_classifier()

    tp = fp = fn = tn = 0
    rows = []
    with open(csv_path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            text = row["text"]
            true_label = int(row["label"])
            pred = classifier.predict(text)
            pred_label = 1 if pred["label"] == "toxic" else 0

            if pred_label == 1 and true_label == 1:
                tp += 1
            elif pred_label == 1 and true_label == 0:
                fp += 1
            elif pred_label == 0 and true_label == 1:
                fn += 1
            else:
                tn += 1
            rows.append((text, true_label, pred_label, pred["score"]))

    precision = tp / (tp + fp) if (tp + fp) else 0.0
    recall = tp / (tp + fn) if (tp + fn) else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) else 0.0
    accuracy = (tp + tn) / len(rows) if rows else 0.0

    print(f"Backend: {classifier.backend}")
    print(f"N = {len(rows)}")
    print(f"Confusion matrix: TP={tp} FP={fp} FN={fn} TN={tn}")
    print(f"Precision: {precision:.3f}")
    print(f"Recall:    {recall:.3f}")
    print(f"F1:        {f1:.3f}")
    print(f"Accuracy:  {accuracy:.3f}")


if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
        os.path.dirname(__file__), "sample_test_set.csv"
    )
    evaluate(path)
