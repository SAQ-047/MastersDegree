# Research Prototype: Predictive Maintenance

Папка содержит эксперимент Модуля 3 по дисциплине CSE7942onl Research Project.

## Воспроизведение

```bash
python3 -m unittest discover -s tests
python3 src/run_experiment.py
```

Скрипт формирует файлы:

- `results/final_metrics.csv`
- `results/descriptive_stats.csv`
- `results/bootstrap_differences.csv`
- `results/final_summary.json`
- `results/figure_metrics.svg`
- `results/figure_bootstrap_ci.svg`

## CI

CI workflow находится в корне проектного репозитория.

Workflow запускает unit-тесты, а затем выполняет финальный экспериментальный скрипт.

## Данные

Используется AI4I 2020 Predictive Maintenance Dataset by Stephan Matzka, DOI `10.24432/C5HS5C`. Столбцы режимов отказа `TWF`, `HDF`, `PWF`, `OSF` и `RNF` исключены из признаков модели, чтобы избежать утечки целевого признака.
