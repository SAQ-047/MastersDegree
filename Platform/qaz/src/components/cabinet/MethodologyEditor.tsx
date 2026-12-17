"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n";

interface MethodologyFields {
  operationalizationKk: string;
  operationalizationRu: string;
  hypothesesKk: string;
  hypothesesRu: string;
  interpretationLimitsKk: string;
  interpretationLimitsRu: string;
}

export function MethodologyEditor({
  locale,
  canEdit,
  initial,
}: {
  locale: Locale;
  canEdit: boolean;
  initial: MethodologyFields;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<MethodologyFields>(initial);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    const res = await fetch("/api/methodology", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) {
      setEditing(false);
      setStatusMsg(locale === "kk" ? "Әдістеме сақталды." : "Методика сохранена.");
      router.refresh();
    } else {
      setStatusMsg(locale === "kk" ? "Сақтау кезінде қате шықты." : "Ошибка при сохранении.");
    }
  }

  return (
    <section className="editorial-sheet stack-md" style={{ padding: "24px 28px" }}>
      <div className="row-wrap" style={{ justifyContent: "space-between" }}>
        <span className="eyebrow">
          {locale === "kk" ? "Жобалық операционализация" : "Проектная операционализация"}
        </span>
        {canEdit && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setEditing((v) => !v)}
          >
            {editing
              ? locale === "kk"
                ? "Болдырмау"
                : "Отмена"
              : locale === "kk"
              ? "Әдістемені өңдеу"
              : "Редактировать методику"}
          </button>
        )}
      </div>

      {statusMsg && <div className="alert alert-success">{statusMsg}</div>}

      {!editing ? (
        <div className="stack-md">
          <div className="stack-xs">
            <h2 style={{ fontSize: "1.25rem" }}>
              {locale === "kk" ? "1. Тақырыпты операционализациялау" : "1. Операционализация темы"}
            </h2>
            <p>{locale === "kk" ? initial.operationalizationKk : initial.operationalizationRu}</p>
          </div>
          <div className="stack-xs">
            <h2 style={{ fontSize: "1.25rem" }}>
              {locale === "kk" ? "2. Жұмыс гипотезалары" : "2. Рабочие гипотезы"}
            </h2>
            <p>{locale === "kk" ? initial.hypothesesKk : initial.hypothesesRu}</p>
          </div>
          <div className="stack-xs">
            <h2 style={{ fontSize: "1.25rem" }}>
              {locale === "kk" ? "3. Түсіндіру шегі және ғылыми верификация" : "3. Границы интерпретации"}
            </h2>
            <p>{locale === "kk" ? initial.interpretationLimitsKk : initial.interpretationLimitsRu}</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="stack-md">
          <div className="field-pair">
            <div className="field-group">
              <label className="field-label" htmlFor="op-kk">{locale === "kk" ? "Операционализация (қазақша)" : "Операционализация темы (на казахском)"}</label>
              <textarea id="op-kk" className="textarea" lang="kk" value={form.operationalizationKk} onChange={(e) => setForm({ ...form, operationalizationKk: e.target.value })} required />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="op-ru">{locale === "kk" ? "Операционализация (орысша)" : "Операционализация темы (на русском)"}</label>
              <textarea id="op-ru" className="textarea" value={form.operationalizationRu} onChange={(e) => setForm({ ...form, operationalizationRu: e.target.value })} required />
            </div>
          </div>
          <div className="field-pair">
            <div className="field-group">
              <label className="field-label" htmlFor="hyp-kk">{locale === "kk" ? "Гипотезалар (қазақша)" : "Рабочие гипотезы (на казахском)"}</label>
              <textarea id="hyp-kk" className="textarea" lang="kk" value={form.hypothesesKk} onChange={(e) => setForm({ ...form, hypothesesKk: e.target.value })} required />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="hyp-ru">{locale === "kk" ? "Гипотезалар (орысша)" : "Рабочие гипотезы (на русском)"}</label>
              <textarea id="hyp-ru" className="textarea" value={form.hypothesesRu} onChange={(e) => setForm({ ...form, hypothesesRu: e.target.value })} required />
            </div>
          </div>
          <div className="field-pair">
            <div className="field-group">
              <label className="field-label" htmlFor="lim-kk">{locale === "kk" ? "Түсіндіру шегі (қазақша)" : "Границы интерпретации (на казахском)"}</label>
              <textarea id="lim-kk" className="textarea" lang="kk" value={form.interpretationLimitsKk} onChange={(e) => setForm({ ...form, interpretationLimitsKk: e.target.value })} required />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="lim-ru">{locale === "kk" ? "Түсіндіру шегі (орысша)" : "Границы интерпретации (на русском)"}</label>
              <textarea id="lim-ru" className="textarea" value={form.interpretationLimitsRu} onChange={(e) => setForm({ ...form, interpretationLimitsRu: e.target.value })} required />
            </div>
          </div>
          <div className="row-wrap">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? (locale === "kk" ? "Сақталуда..." : "Сохранение...") : locale === "kk" ? "Сақтау" : "Сохранить"}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>
              {locale === "kk" ? "Болдырмау" : "Отмена"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
