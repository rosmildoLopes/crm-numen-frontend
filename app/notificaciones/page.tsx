"use client";
import { useEffect, useState } from "react";
import {
  Bell,
  CheckCheck,
  CalendarCheck2,
  MessageCircle,
  GraduationCap,
  Activity,
  Clock3,
  Inbox,
  Check,
} from "lucide-react";
import { request } from "@/lib/api";
import {
  PageHeader,
  Metric,
  SectionHeader,
  Badge,
  Alert,
  Loading,
  EmptyState,
  SearchField,
  Tone,
  formatDate,
} from "@/components/ui";
type Notice = {
  id: number;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
};
function kind(x: Notice) {
  const s = `${x.title} ${x.message}`.toLowerCase();
  if (/campus|inscripci/.test(s))
    return {
      key: "campus",
      label: "Campus",
      icon: GraduationCap,
      tone: "green" as Tone,
    };
  if (/tarea|vencim|vencid/.test(s))
    return {
      key: "tasks",
      label: "Agenda",
      icon: CalendarCheck2,
      tone: "peach" as Tone,
    };
  if (/consulta|contacto|lead|seguimiento/.test(s))
    return {
      key: "leads",
      label: "Seguimiento",
      icon: MessageCircle,
      tone: "violet" as Tone,
    };
  return {
    key: "activity",
    label: "Actividad",
    icon: Activity,
    tone: "blue" as Tone,
  };
}
const dayKey = (d: Date) => d.toLocaleDateString("es-AR");
export default function Notifications() {
  const [data, setData] = useState<{ unread: number; items: Notice[] } | null>(
      null,
    ),
    [error, setError] = useState(""),
    [filter, setFilter] = useState("all"),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState(""),
    [busy, setBusy] = useState(false);
  async function load() {
    try {
      setData(await request("/api/notifications"));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    void load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);
  async function mark(id: number) {
    setBusy(true);
    setError("");
    try {
      await request(`/api/notifications/${id}/read`, { method: "POST" });
      await load();
      window.dispatchEvent(new Event("numen-notifications-changed"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function markVisible() {
    const ids = filtered.filter((x) => !x.read).map((x) => x.id);
    if (!ids.length) return;
    setBusy(true);
    setError("");
    try {
      for (let i = 0; i < ids.length; i += 5)
        await Promise.all(
          ids
            .slice(i, i + 5)
            .map((id) =>
              request(`/api/notifications/${id}/read`, { method: "POST" }),
            ),
        );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      await load();
      window.dispatchEvent(new Event("numen-notifications-changed"));
      setBusy(false);
    }
  }
  const items = data?.items || [],
    filtered = items.filter(
      (x) =>
        (filter !== "unread" || !x.read) &&
        (!category || kind(x).key === category) &&
        `${x.title} ${x.message}`.toLowerCase().includes(query.toLowerCase()),
    );
  const today = dayKey(new Date()),
    yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const groups = [
    {
      label: "Hoy",
      items: filtered.filter((x) => dayKey(new Date(x.created_at)) === today),
    },
    {
      label: "Ayer",
      items: filtered.filter(
        (x) => dayKey(new Date(x.created_at)) === dayKey(yesterday),
      ),
    },
    {
      label: "Anteriormente",
      items: filtered.filter(
        (x) =>
          ![today, dayKey(yesterday)].includes(dayKey(new Date(x.created_at))),
      ),
    },
  ];
  return (
    <section>
      <PageHeader
        eyebrow="Lo importante, a la vista"
        title="Notificaciones"
        description="Una bandeja para las novedades que necesitan tu atención."
        actions={
          <button
            className="btn-secondary"
            disabled={busy || !filtered.some((x) => !x.read)}
            onClick={() => void markVisible()}
          >
            <CheckCheck size={16} />
            {busy ? "Actualizando…" : "Marcar visibles como leídas"}
          </button>
        }
      />
      {error && <Alert>{error}</Alert>}
      <div className="notice-layout">
        <div className="min-w-0">
          <div className="tabs" aria-label="Filtrar notificaciones">
            <button
              className={filter === "all" ? "active" : ""}
              onClick={() => setFilter("all")}
              aria-pressed={filter === "all"}
            >
              Todas<span className="tab-count">{items.length}</span>
            </button>
            <button
              className={filter === "unread" ? "active" : ""}
              onClick={() => setFilter("unread")}
              aria-pressed={filter === "unread"}
            >
              Sin leer<span className="tab-count">{data?.unread || 0}</span>
            </button>
          </div>
          <div className="toolbar">
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="Encontrar una notificación…"
            />
            <div className="toolbar-filters">
              <select
                className="filter-select"
                aria-label="Tipo de notificación"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">Toda la actividad</option>
                <option value="leads">Seguimiento</option>
                <option value="tasks">Agenda</option>
                <option value="campus">Campus</option>
                <option value="activity">Otras novedades</option>
              </select>
            </div>
          </div>
          <div className="card table-panel">
            {!data ? (
              <Loading label="Abriendo tu bandeja…" />
            ) : !filtered.length ? (
              <EmptyState
                title={
                  filter === "unread"
                    ? "Todo leído, todo claro"
                    : "Sin novedades en esta vista"
                }
                description={
                  filter === "unread"
                    ? "Cuando haya algo nuevo para vos, lo vas a encontrar acá."
                    : "Probá otra búsqueda o volvé más adelante."
                }
                icon={filter === "unread" ? CheckCheck : Bell}
              />
            ) : (
              groups
                .filter((g) => g.items.length)
                .map((g) => (
                  <div key={g.label}>
                    <h2 className="notice-group-title">{g.label}</h2>
                    {g.items.map((x) => {
                      const category = kind(x),
                        Icon = category.icon;
                      return (
                        <article
                          key={x.id}
                          className={`notice-row ${!x.read ? "unread" : ""}`}
                        >
                          <span className={`notice-icon tone-${category.tone}`}>
                            <Icon size={18} strokeWidth={1.6} />
                          </span>
                          <div className="notice-copy">
                            <h3>
                              {x.title}
                              {!x.read && (
                                <span
                                  className="unread-dot"
                                  role="img"
                                  aria-label="Sin leer"
                                />
                              )}
                            </h3>
                            <p>{x.message}</p>
                            <div className="notice-foot">
                              <time dateTime={x.created_at}>
                                {formatDate(x.created_at, true)}
                              </time>
                              {!x.read ? (
                                <button
                                  disabled={busy}
                                  onClick={() => void mark(x.id)}
                                  aria-label={`Marcar leída: ${x.title}`}
                                >
                                  <Check size={13} />
                                  Marcar leída
                                </button>
                              ) : (
                                <span className="text-[10px] text-[#656870] flex items-center gap-1">
                                  <CheckCheck size={12} />
                                  Leída
                                </span>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ))
            )}
          </div>
        </div>
        <aside className="space-y-5">
          <div className="card">
            <div className="flex items-center gap-2 mb-5">
              <span className="metric-icon tone-violet">
                <Bell size={17} />
              </span>
              <h2 className="text-sm text-[#656779]">Tu bandeja</h2>
            </div>
            <p className="text-[34px] tracking-tight font-semibold text-[#716380]">
              {data?.unread ?? "—"}
            </p>
            <p className="text-xs text-[#6f6576] mb-5">
              notificaciones sin leer
            </p>
            <div className="aside-stat">
              <span>Mostradas</span>
              <strong>{items.length}</strong>
            </div>
            <div className="aside-stat">
              <span>Leídas en esta lista</span>
              <strong>{items.filter((x) => x.read).length}</strong>
            </div>
            <div className="aside-stat">
              <span>Actualización</span>
              <strong>30 s</strong>
            </div>
          </div>
          <div className="status-card">
            <span className="metric-icon tone-violet mb-4">
              <Inbox size={18} />
            </span>
            <h3>El contexto hace la diferencia.</h3>
            <p>
              Los avisos reúnen tareas, consultas e inscripciones. Marcarlos
              como leídos no modifica los datos ni resuelve una tarea.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
