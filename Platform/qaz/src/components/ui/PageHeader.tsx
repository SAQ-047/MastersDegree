import type { ReactNode } from "react";
import Link from "next/link";

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items, label }: { items: Crumb[]; label: string }) {
  return (
    <nav aria-label={label} className="breadcrumbs">
      <ol>
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`}>
            {item.href && i < items.length - 1 ? (
              <Link href={item.href}>{item.label}</Link>
            ) : (
              <span aria-current={i === items.length - 1 ? "page" : undefined}>{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({
  crumbs,
  crumbsLabel,
  title,
  description,
  badges,
  actions,
  sticky = false,
}: {
  crumbs?: Crumb[];
  crumbsLabel?: string;
  title: string;
  description?: ReactNode;
  badges?: ReactNode;
  actions?: ReactNode;
  sticky?: boolean;
}) {
  return (
    <header className={`page-header${sticky ? " page-header-sticky" : ""}`}>
      {crumbs && crumbs.length > 0 && <Breadcrumbs items={crumbs} label={crumbsLabel ?? "Breadcrumbs"} />}
      <div className="page-header-row">
        <div className="stack-xs" style={{ minWidth: 0 }}>
          <h1 className="page-title">{title}</h1>
          {badges && <div className="row-wrap">{badges}</div>}
          {description && <p className="page-desc">{description}</p>}
        </div>
        {actions && <div className="row-wrap page-actions">{actions}</div>}
      </div>
    </header>
  );
}
