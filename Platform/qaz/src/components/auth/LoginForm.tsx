"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n";

export function LoginForm({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        setError(
          locale === "kk"
            ? "Электрондық пошта немесе құпиясөз қате."
            : "Неверный email или пароль."
        );
        setSubmitting(false);
        return;
      }
      router.push("/cabinet");
      router.refresh();
    } catch {
      setError(locale === "kk" ? "Сервермен байланыс үзілді." : "Ошибка соединения с сервером.");
      setSubmitting(false);
    }
  }

  return (
    <section className="editorial-sheet stack-md" style={{ padding: "32px" }} aria-labelledby="login-title">
      <div className="stack-xs">
        <span className="eyebrow">
          {locale === "kk" ? "Оқытушы және зерттеуші кабинеті" : "Кабинет преподавателя и исследователя"}
        </span>
        <h1 id="login-title" style={{ fontSize: "1.875rem" }}>
          {locale === "kk" ? "Жүйеге кіру" : "Вход в кабинет"}
        </h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--ink-muted)" }}>
          {locale === "kk"
            ? "Мәтіндерді өңдеу, белгілеу және зерттеу раундтарын басқару үшін кіріңіз. Оқу материалдарын оқу үшін тіркелу қажет емес."
            : "Войдите для редактирования текстов, разметки и управления исследованиями. Для чтения текстов и упражнений вход не требуется."}
        </p>
      </div>

      {error && (
        <div role="alert" className="alert alert-error">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="stack-sm">
        <div className="field-group">
          <label htmlFor="login-email" className="field-label">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            className="input"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="field-group">
          <label htmlFor="login-password" className="field-label">
            {locale === "kk" ? "Құпиясөз" : "Пароль"}
          </label>
          <div className="password-field">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              className="input"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="password-toggle"
              aria-pressed={showPassword}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? (locale === "kk" ? "Жасыру" : "Скрыть") : locale === "kk" ? "Көрсету" : "Показать"}
            </button>
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting
            ? locale === "kk"
              ? "Кіруде..."
              : "Вход..."
            : locale === "kk"
            ? "Кіру"
            : "Войти"}
        </button>
      </form>

      <p className="field-hint">
        {locale === "kk"
          ? "Тіркелгіні сайт әкімшісі береді. Өзі тіркелу мүмкіндігі жоқ."
          : "Учётную запись выдаёт администратор сайта. Самостоятельной регистрации нет."}
      </p>
    </section>
  );
}
