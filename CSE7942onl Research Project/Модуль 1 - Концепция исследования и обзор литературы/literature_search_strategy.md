# Стратегия поиска литературы

## Базы и источники

- ACL Anthology: статьи по LLM-as-judge, RAG и NLP-оцениванию.
- ICLR / OpenReview: Self-RAG и современные подходы к retrieval-augmented generation.
- NeurIPS Proceedings: фундаментальная работа по RAG.
- ScienceDirect / Elsevier: Computers and Education: Artificial Intelligence, Learning and Individual Differences.
- Springer Nature / npj Science of Learning: criterion-based grading.
- Oxford Academic: практические исследования LLM-оценивания учебных заданий.
- Google Scholar: forward/backward snowballing, проверка цитирований и смежных работ.

## Поисковые запросы

- `("large language model" OR LLM) AND ("automated grading" OR "assignment evaluator" OR "automatic scoring")`
- `("rubric" OR "criterion-based") AND ("LLM" OR ChatGPT) AND ("feedback" OR grading)`
- `("retrieval augmented generation" OR RAG) AND ("evaluation" OR faithfulness OR citation)`
- `("automated feedback" AND "higher education" AND LLM)`
- `("student responses" AND "chain-of-thought" AND "automatic scoring")`
- `("LLM as judge" AND rubric AND "human alignment")`

## Фильтры качества

- Основной период: 2021-2026; фундаментальные работы раньше 2021 года включались только как теоретическая база.
- Приоритет: peer-reviewed journal/conference papers with DOI, ACL Anthology, ICLR, NeurIPS, Elsevier, Nature/Springer, Oxford Academic.
- Исключались нерецензируемые блоги, рекламные white papers и источники без проверяемых библиографических данных.
- Для каждой выбранной работы проверялись: задача, метод, данные, метрики, ограничения и связь с предлагаемым исследованием.

## Snowballing

Обратный snowballing применялся от свежих работ по LLM-оцениванию к базовым работам по автоматическому оцениванию и RAG. Прямой snowballing применялся через Google Scholar и страницы издателей, чтобы найти свежие статьи 2024-2025 годов по образовательному применению LLM, RAG evaluation и rubric-based grading.
