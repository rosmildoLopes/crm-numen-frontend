"use client";
import { useEffect, useLayoutEffect, useId, useRef, ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  CheckCircle2,
  Inbox,
  Search,
  X,
  Loader2,
  ArrowUpRight,
  LucideIcon,
} from "lucide-react";
export type Tone =
  "violet" | "green" | "amber" | "red" | "blue" | "slate" | "peach";
export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
}: {
  title: string;
  description?: ReactNode;
  eyebrow?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="page-header-copy">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}
export function Badge({
  children,
  tone = "slate",
  dot = false,
}: {
  children: ReactNode;
  tone?: Tone;
  dot?: boolean;
}) {
  return (
    <span className={`badge badge-${tone}`}>
      {dot && <span className="badge-dot" />}
      {children}
    </span>
  );
}
export function Avatar({
  name,
  size = "md",
}: {
  name: string;
  size?: "sm" | "md" | "lg";
}) {
  const parts = name.trim().split(/\s+/);
  const initials =
    (parts[0]?.[0] || "?") +
    (parts.length > 1 ? parts[parts.length - 1][0] : "");
  let hash = 0;
  for (const c of name) hash += c.charCodeAt(0);
  return (
    <span
      aria-hidden="true"
      className={`avatar avatar-${size} avatar-tone-${hash % 5}`}
    >
      {initials.toUpperCase()}
    </span>
  );
}
export function Metric({
  label,
  value,
  hint,
  icon: Icon,
  tone = "violet",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: Tone;
}) {
  return (
    <div className="metric">
      <div className="metric-top">
        <span>{label}</span>
        <span className={`metric-icon tone-${tone}`}>
          <Icon size={18} strokeWidth={1.8} />
        </span>
      </div>
      <p className="metric-value">{value}</p>
      {hint && <div className="metric-hint">{hint}</div>}
    </div>
  );
}
export function Alert({
  children,
  kind = "error",
}: {
  children: ReactNode;
  kind?: "error" | "success" | "info";
}) {
  return (
    <div
      className={`alert alert-${kind}`}
      role={kind === "error" ? "alert" : "status"}
    >
      {kind === "success" ? (
        <CheckCircle2 size={18} />
      ) : (
        <AlertCircle size={18} />
      )}
      <div>{children}</div>
    </div>
  );
}
export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon size={25} strokeWidth={1.5} />
      </span>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
export function SearchField({
  value,
  onChange,
  placeholder = "Buscar…",
  label = "Buscar",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  label?: string;
}) {
  return (
    <label className="search-field">
      <span className="sr-only">{label}</span>
      <Search size={18} aria-hidden="true" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type="search"
      />
    </label>
  );
}
export function Loading({
  label = "Cargando información…",
}: {
  label?: string;
}) {
  return (
    <div className="loading-state" role="status">
      <Loader2 size={22} className="spin" />
      <span>{label}</span>
    </div>
  );
}
export function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-header">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  size = "default",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  size?: "default" | "wide" | "drawer";
}) {
  const ref = useRef<HTMLDivElement>(null),
    closeRef = useRef(onClose),
    returnFocus = useRef<HTMLElement | null>(null),
    id = useId();
  closeRef.current = onClose;
  useLayoutEffect(() => {
    if (
      open &&
      returnFocus.current &&
      ref.current &&
      !ref.current.contains(document.activeElement)
    )
      ref.current.focus();
  });
  useEffect(() => {
    if (!open) return;
    const active = document.activeElement as HTMLElement | null;
    returnFocus.current = active;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const shell = document.querySelector<HTMLElement>(".app-shell");
    const inert = shell?.inert;
    if (shell) shell.inert = true;
    const focus = () => {
      const node =
        ref.current?.querySelector<HTMLElement>(
          "[autofocus],input:not([disabled]),select:not([disabled]),textarea:not([disabled])",
        ) ||
        ref.current?.querySelector<HTMLElement>(
          "button:not([disabled]),a[href]",
        );
      (node || ref.current)?.focus();
    };
    const frame = requestAnimationFrame(focus);
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current();
      }
      if (e.key === "Tab") {
        const nodes = Array.from(
          ref.current?.querySelectorAll<HTMLElement>(
            'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]',
          ) || [],
        ).filter((n) => n.offsetParent !== null);
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (!first) {
          e.preventDefault();
          ref.current?.focus();
        } else if (!ref.current?.contains(document.activeElement)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = old;
      if (shell) shell.inert = Boolean(inert);
      document.removeEventListener("keydown", key);
      returnFocus.current = null;
      if (active?.isConnected) active.focus();
    };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <div
      className={`dialog-overlay dialog-${size}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        className="dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        aria-describedby={description ? `${id}-description` : undefined}
      >
        <header className="dialog-header">
          <div>
            <h2 id={id}>{title}</h2>
            {description && <p id={`${id}-description`}>{description}</p>}
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Cerrar ventana"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>
        <div className="dialog-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
export function TextAction({ children }: { children: ReactNode }) {
  return (
    <span className="text-action">
      {children}
      <ArrowUpRight size={15} />
    </span>
  );
}
export function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="form-section">
      <legend>{title}</legend>
      {description && <p className="form-description">{description}</p>}
      <div className="form-grid">{children}</div>
    </fieldset>
  );
}
export const leadTone = (status: string): Tone =>
  (({
    recibido: "blue",
    pendiente_contacto: "amber",
    contactado: "violet",
    pensando: "peach",
    compro: "green",
    no_compro: "slate",
  })[status] as Tone) || "slate";
export function formatDate(value: string, withTime = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Sin fecha";
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}
export function money(value: number | string, currency = "ARS") {
  const n = Number(value);
  return `${currency} ${Number.isFinite(n) ? n.toLocaleString("es-AR", { maximumFractionDigits: 2 }) : "—"}`;
}
