# Классический ML-пайплайн

Тема прототипа: интеллектуальная система предиктивного обслуживания промышленного оборудования.

Данные: AI4I 2020 Predictive Maintenance Dataset, рабочая копия CSV из Kaggle. Целевая переменная - `Machine failure`.

## Схема пайплайна

1. Загрузка `ai4i2020.csv` и ранее зафиксированного split из `data_split_plan.csv`.
2. Исключение признаков утечки: `Machine failure`, `TWF`, `HDF`, `PWF`, `OSF`, `RNF`.
3. Исключение идентификаторов: `UDI`, `Product ID`.
4. Кодирование категориального признака `Type` через one-hot.
5. Масштабирование числовых признаков по среднему и стандартному отклонению train-части.
6. Обучение class-weighted logistic regression как классического линейного baseline.
7. Подбор threshold по validation F1.
8. Сравнение на test с простой эвристикой.

## Признаки

- `Type=L`
- `Type=M`
- `Type=H`
- `Air temperature [K]`
- `Process temperature [K]`
- `Rotational speed [rpm]`
- `Torque [Nm]`
- `Tool wear [min]`

## Метрики на test

| Model | TP | FP | FN | TN | Precision | Recall | F1 | Accuracy |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Majority class | 0 | 0 | 51 | 1449 | 0.000 | 0.000 | 0.000 | 0.966 |
| Simple heuristic | 39 | 161 | 12 | 1288 | 0.195 | 0.765 | 0.311 | 0.885 |
| Weighted logistic regression | 26 | 37 | 25 | 1412 | 0.413 | 0.510 | 0.456 | 0.959 |

Простая эвристика: `Tool wear [min] >= 200 OR Torque [Nm] >= 55`.

Weighted logistic regression дает меньший recall, чем эвристика, но значительно снижает число ложных тревог: FP уменьшается со 161 до 37. Поэтому F1 на test выше: 0.456 против 0.311.
