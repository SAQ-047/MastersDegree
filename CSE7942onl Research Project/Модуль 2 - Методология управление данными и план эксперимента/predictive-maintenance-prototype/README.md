# Interpretable Cost-Sensitive Predictive Maintenance

Research project prototype for CSE7942onl Research Project.

## Topic

Interpretable cost-sensitive ML prototype for predicting industrial equipment failures on tabular sensor data.

## Structure

- `data/raw/ai4i2020.csv` - AI4I 2020 Predictive Maintenance Dataset.
- `data/processed/` - reserved for prepared splits and feature tables.
- `src/pilot_experiment.py` - reproducible pilot experiment using Python standard library.
- `experiments/pilot_config.json` - pilot configuration.
- `results/` - generated metrics, environment description, and figures.

## Reproduce Pilot

```bash
python3 src/pilot_experiment.py
```

The script writes:

- `results/pilot_metrics.csv`
- `results/pilot_summary.json`
- `results/pilot_metrics.svg`
- `results/repository_structure.svg`
- `results/environment.txt`

## Data

The dataset is AI4I 2020 Predictive Maintenance Dataset by Stephan Matzka, DOI `10.24432/C5HS5C`, distributed by UCI Machine Learning Repository under CC BY 4.0. The local CSV copy is used only for reproducible coursework experiments.

## Leakage Control

The failure-mode columns `TWF`, `HDF`, `PWF`, `OSF`, and `RNF` are excluded from model input because they are direct failure labels and would leak target information.

## License

Code and original project documentation: MIT License. Dataset: CC BY 4.0 under the original UCI dataset terms.
