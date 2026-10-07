# Стратегия поиска литературы

Тема: интерпретируемый cost-sensitive ML-прототип для прогнозирования отказов промышленного оборудования на табличных сенсорных данных.

Использованные базы и источники: IEEE Xplore, ACM Digital Library, ScienceDirect, SpringerLink, MDPI, DOAJ, DBLP, UCI Machine Learning Repository, Google Scholar.

Поисковые запросы:

- `("predictive maintenance" OR PdM) AND ("machine learning" OR "supervised learning") AND ("Industry 4.0" OR manufacturing)`
- `("predictive maintenance" AND "class imbalance") AND (SMOTE OR "cost-sensitive" OR "threshold")`
- `("explainable AI" OR XAI OR SHAP) AND ("predictive maintenance" OR "condition-based maintenance")`
- `("AI4I 2020" OR "predictive maintenance dataset") AND ("failure prediction" OR classification)`
- `("failure prediction" AND maintenance) AND ("cost-oriented" OR "maintenance cost")`

Фильтры качества: основной период 2021-2026; приоритет рецензируемым журналам и конференциям с DOI; для обзорных работ учитывались масштаб выборки, прозрачность протокола отбора и наличие ограничений. Более ранние источники оставлены только как методологическая база для XGBoost, SHAP и SMOTE.

Snowballing: применялся backward snowballing от свежих обзоров по PdM и XAI к работам по imbalanced learning, XGBoost и SHAP; forward snowballing применялся через DOI/DBLP/Google Scholar для поиска работ 2023-2025 годов, где обсуждаются cost-sensitive selection, explainability и открытые наборы данных.
