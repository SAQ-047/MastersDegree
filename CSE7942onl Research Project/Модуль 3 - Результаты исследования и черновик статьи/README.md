# CSE7942onl Research Project

## Модуль 3 - Результаты исследования и черновик научной статьи

Тема:

> Интерпретируемый cost-sensitive ML-прототип для прогнозирования отказов промышленного оборудования на табличных сенсорных данных.

Основные файлы:

- `CSE7942_M3_Бари_Абылайхан.pdf` - единый PDF для сдачи.
- `paper.html`, `paper.pdf`, `paper.docx` - рабочие версии черновика статьи.
- `references.bib` - библиография BibTeX.
- `predictive-maintenance-prototype/` - код, тесты, конфигурация, результаты и графики.

Проверка:

```bash
cd predictive-maintenance-prototype
python3 -m unittest discover -s tests
python3 src/run_experiment.py
```
