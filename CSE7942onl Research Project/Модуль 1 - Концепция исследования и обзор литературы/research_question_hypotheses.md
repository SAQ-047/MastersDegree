# Research Question, Hypotheses, Variables

## Research Question

Для черновиков модульных заданий магистрантов повышает ли RAG-based rubric-aware checklist assistant, по сравнению с keyword/rule baseline и zero-shot LLM without retrieval, качество обнаружения отсутствующих обязательных элементов по macro-F1, precision, recall и evidence faithfulness?

Формула:

- Object: черновики модульных заданий магистрантов.
- Method: RAG-based rubric-aware checklist assistant.
- Comparison: keyword/rule baseline и zero-shot LLM without retrieval.
- Metric: macro-F1, precision, recall, evidence faithfulness.

Тип вопроса: сравнительный, прикладной, эмпирический.

## Hypotheses

- H0: RAG-based ассистент не дает статистически значимого улучшения macro-F1 и faithfulness по сравнению с baseline-подходами.
- H1: RAG-based ассистент дает статистически значимое улучшение macro-F1 и/или faithfulness по сравнению с baseline-подходами.

## Variables

- Independent variable: архитектура проверяющего ассистента: keyword/rule baseline, zero-shot LLM, RAG-based rubric-aware assistant.
- Dependent variables: macro-F1, precision, recall, false omission rate, evidence faithfulness, среднее время проверки.
- Controlled variables: одинаковый корпус требований, одинаковый набор студенческих черновиков, одинаковая JSON-схема результата, одинаковая процедура human annotation.

## Objectives

1. Собрать корпус требований из модульных заданий и представить их как атомарные проверяемые пункты.
2. Подготовить размеченный набор черновиков с missing/present/partial labels.
3. Реализовать baseline-подходы и RAG-based ассистента.
4. Сравнить методы по macro-F1, precision, recall и evidence faithfulness.
5. Проанализировать ошибки: пропущенные требования, ложные срабатывания, неверные цитаты и устойчивость к prompt injection.
