# Kaggle CSV: Predictive Maintenance Dataset (AI4I 2020)

Файл: `ai4i2020.csv`

Источник: Kaggle dataset `stephanmatzka/predictive-maintenance-dataset-ai4i-2020`  
Страница Kaggle: https://www.kaggle.com/datasets/stephanmatzka/predictive-maintenance-dataset-ai4i-2020

Базовый источник набора данных: UCI Machine Learning Repository, AI4I 2020 Predictive Maintenance Dataset  
Страница UCI: https://archive.ics.uci.edu/dataset/601/ai4i+2020+predictive+maintenance+dataset

Содержание:

- 10000 строк.
- 14 колонок.
- Признаки: тип продукта, температура воздуха и процесса, скорость вращения, крутящий момент, износ инструмента.
- Целевой признак: `Machine failure`.
- Дополнительные метки типов отказа: `TWF`, `HDF`, `PWF`, `OSF`, `RNF`.

Как используется в модуле 1:

- Датасет выбран как исходный CSV для будущего прототипа интеллектуальной системы предиктивного обслуживания оборудования.
- Текущий модуль описывает карту прототипа и схему; обучение модели относится к следующим этапам.
