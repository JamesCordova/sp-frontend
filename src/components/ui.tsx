"use client";

import { ButtonHTMLAttributes, InputHTMLAttributes, LabelHTMLAttributes, SelectHTMLAttributes } from "react";
import { LoaderCircle, TriangleAlert } from "lucide-react";

export function Button({
  variant = "primary",
  className = "",
  children,
  disabled,
  loading,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  loading?: boolean;
}) {
  const base =
    "inline-flex items-center justify-center gap-2 border px-4 py-2 text-xs font-semibold uppercase tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-50";
  const variants: Record<string, string> = {
    primary: "border-ink bg-ink text-paper hover:bg-ink/85",
    secondary: "border-line-strong bg-paper text-ink hover:bg-surface",
    danger: "border-danger bg-paper text-danger hover:bg-danger hover:text-paper",
    ghost: "border-transparent bg-transparent text-muted hover:text-ink",
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} disabled={disabled || loading} {...props}>
      {loading && <LoaderCircle className="size-3.5 animate-spin" strokeWidth={2} />}
      {children}
    </button>
  );
}

export function Card({
  title,
  action,
  className = "",
  children,
}: {
  title?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`border border-line bg-paper ${className}`}>
      {title && (
        <header className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h2>
          {action}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Field({
  label,
  hint,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</span>
      <input
        className="border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-ink"
        {...props}
      />
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function SelectField({
  label,
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</span>
      <select
        className="border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-ink"
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

export function LabelText(props: LabelHTMLAttributes<HTMLSpanElement>) {
  return <span className="text-xs font-semibold uppercase tracking-wide text-muted" {...props} />;
}

const statusTone: Record<string, string> = {
  ACTIVE: "text-ok border-ok",
  OPEN: "text-ok border-ok",
  VERIFIED: "text-ok border-ok",
  DELIVERED: "text-ok border-ok",
  COMPLETED: "text-ok border-ok",
  CALLED: "text-accent border-accent",
  IN_PROGRESS: "text-accent border-accent",
  PENDING: "text-warn border-warn",
  QUEUED: "text-warn border-warn",
  REJECTED: "text-danger border-danger",
  REVOKED: "text-danger border-danger",
  CANCELLED: "text-danger border-danger",
  EXPIRED: "text-danger border-danger",
  INACTIVE: "text-muted border-line",
  CLOSED: "text-muted border-line",
  SUSPENDED: "text-danger border-danger",
  BLOCKED: "text-danger border-danger",
};

export function Badge({ children }: { children: string }) {
  const tone = statusTone[children] ?? "text-muted border-line";
  return (
    <span className={`border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${tone}`}>
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="border border-dashed border-line px-5 py-8 text-center text-sm text-muted">
      {children}
    </div>
  );
}

export function Alert({ children, tone = "danger" }: { children: React.ReactNode; tone?: "danger" | "warn" }) {
  const toneClass = tone === "danger" ? "border-danger text-danger" : "border-warn text-warn";
  return (
    <div className={`flex items-start gap-2 border px-4 py-3 text-sm ${toneClass}`}>
      <TriangleAlert className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
      <span>{children}</span>
    </div>
  );
}

export function Loading({ label = "Cargando" }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 py-8 text-sm text-muted">
      <LoaderCircle className="size-4 animate-spin" strokeWidth={2} />
      {label}
    </div>
  );
}
