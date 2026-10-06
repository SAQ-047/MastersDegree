# IMRaD Plan

## Introduction

- Контекст: магистерские модульные задания требуют соблюдения множества структурных пунктов.
- Проблема: ручная проверка полноты занимает время и плохо масштабируется.
- Gap: мало работ по evidence-grounded verification of assignment completeness по конкретным рубрикам.
- Цель: оценить RAG-based ассистента для проверки полноты отчетов.
- Contributions: прототип, корпус требований/черновиков, сравнительная оценка, анализ ошибок.

## Methods

- Data: DOCX/PDF requirements, extracted rubric items, synthetic and real anonymized drafts where available.
- Systems: keyword/rule baseline, zero-shot LLM, RAG-based assistant.
- Retrieval: chunking by requirement item, embeddings, top-k retrieval, citation-backed generation.
- Output: JSON checklist with status, evidence, missing explanation and suggested fix.
- Evaluation: human labels, macro-F1, precision, recall, citation faithfulness, latency.
- Statistics: paired bootstrap or McNemar-style tests depending on label format.

## Results

- Table of performance metrics by system.
- Confusion matrices for missing/present/partial categories.
- Ablation: retrieval top-k, rubric chunk size, strict JSON schema, citation verifier.
- Qualitative error analysis.

## Discussion

- Interpretation of performance gains and limitations.
- Risks: prompt injection, over-reliance, false confidence, privacy.
- Practical deployment model: human-in-the-loop, formative feedback only, transparent citations.

## Conclusion

- Summary of findings.
- Implications for graduate-course support.
- Future work: multilingual corpus, richer rubrics, integration with LMS and instructor dashboard.
