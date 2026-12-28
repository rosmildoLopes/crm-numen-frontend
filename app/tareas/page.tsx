"use client";
import { FormEvent, useEffect, useState } from "react";
import {
  Plus,
  CalendarDays,
  CalendarCheck2,
  Clock3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Check,
  RotateCcw,
  X,
  ArrowRight,
} from "lucide-react";
import { request, Lead, Task } from "@/lib/api";
import LeadSelect from "@/components/LeadSelect";
import {
  PageHeader,
  Metric,
  SectionHeader,
  Avatar,
  Badge,
  Alert,
  Loading,
  EmptyState,
  Dialog,
  SearchField,
  FormSection,
  formatDate,
} from "@/components/ui";
const states: Record<string, string> = {
  pending: "Pendientes",
  overdue: "Vencidas",
  done: "Completadas",
  cancelled: "Canceladas",
  all: "Todas",
};
const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const blank = () => ({ lead_id: "", title: "", detail: "", due_at: "" });
export default function Tasks() {
  const [items, setItems] = useState<Task[]>([]),
    [leads, setLeads] = useState<Lead[]>([]),
    [state, setState] = useState("pending"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [editable, setEditable] = useState(false),
    [showCreate, setShowCreate] = useState(false),
    [form, setForm] = useState(blank()),
    [query, setQuery] = useState(""),
    [rescheduling, setRescheduling] = useState<Task | null>(null),
    [cancelling, setCancelling] = useState<Task | null>(null),
    [newDate, setNewDate] = useState(""),
    [selectedDay, setSelectedDay] = useState<string | null>(null),
    [weekOffset, setWeekOffset] = useState(0);
  async function load() {
    try {
      setItems(await request<Task[]>("/api/tasks?state=all"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
    const t = setInterval(load, 60000);
    request<Lead[]>("/api/leads")
      .then(setLeads)
      .catch((e) => setError(e.message));
    request<string[]>("/api/auth/permissions")
      .then((p) =>
        setEditable(
          p.includes("*") ||
            p.includes("leads.manage") ||
            p.includes("leads.own"),
        ),
      )
      .catch(() => {});
    if (new URLSearchParams(window.location.search).get("crear"))
      setShowCreate(true);
    return () => clearInterval(t);
  }, []);
  async function create(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request("/api/tasks", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          lead_id: Number(form.lead_id),
          due_at: new Date(form.due_at).toISOString(),
        }),
      });
      setForm(blank());
      setShowCreate(false);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function change(id: number, status: string) {
    setBusy(true);
    setError("");
    try {
      await request(`/api/tasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setCancelling(null);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function reschedule(e: FormEvent) {
    e.preventDefault();
    if (!rescheduling) return;
    setBusy(true);
    setError("");
    try {
      await request(`/api/tasks/${rescheduling.id}/reschedule`, {
        method: "POST",
        body: JSON.stringify({ due_at: new Date(newDate).toISOString() }),
      });
      setRescheduling(null);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function openDate(t: Task) {
    setRescheduling(t);
    setError("");
    const d = new Date(t.due_at);
    setNewDate(
      new Date(d.getTime() - d.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16),
    );
  }
  const today = dateKey(new Date()),
    pending = items.filter((t) => t.status === "pending"),
    late = pending.filter((t) => t.overdue),
    dueToday = pending.filter((t) => dateKey(new Date(t.due_at)) === today),
    done = items.filter((t) => t.status === "done");
  const filtered = items
    .filter(
      (t) =>
        (state === "all" ||
          (state === "overdue"
            ? t.status === "pending" && t.overdue
            : t.status === state)) &&
        (!selectedDay || dateKey(new Date(t.due_at)) === selectedDay) &&
        `${t.title} ${t.lead_name} ${t.detail}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort(
      (a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime(),
    );
  const weekStart = new Date();
  weekStart.setDate(
    weekStart.getDate() - ((weekStart.getDay() + 6) % 7) + weekOffset * 7,
  );
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });
  const groups = [
    {
      label: "Necesitan atención",
      tasks: filtered.filter((t) => t.status === "pending" && t.overdue),
    },
    {
      label: "Para hoy",
      tasks: filtered.filter(
        (t) =>
          t.status === "pending" &&
          !t.overdue &&
          dateKey(new Date(t.due_at)) === today,
      ),
    },
    {
      label: "Próximos pasos",
      tasks: filtered.filter(
        (t) =>
          t.status === "pending" &&
          !t.overdue &&
          dateKey(new Date(t.due_at)) !== today,
      ),
    },
    {
      label: "Completadas",
      tasks: filtered.filter((t) => t.status === "done"),
    },
    {
      label: "Canceladas",
      tasks: filtered.filter((t) => t.status === "cancelled"),
    },
  ];
  return (
    <section>
      <PageHeader
        eyebrow="Un próximo paso para cada oportunidad"
        title="Tareas y agenda"
        description="Poné el foco en lo importante. El resto, bien organizado."
        actions={
          editable ? (
            <button
              className="btn"
              onClick={() => {
                setError("");
                setShowCreate(true);
              }}
            >
              <Plus size={16} />
              Nueva tarea
            </button>
          ) : undefined
        }
      />
      {error && !showCreate && !rescheduling && !cancelling && (
        <Alert>{error}</Alert>
      )}
      <div className="metrics-grid">
        <Metric
          label="Pendientes"
          value={loading ? "—" : pending.length}
          hint="Contactos y acciones por resolver"
          icon={CalendarCheck2}
        />
        <Metric
          label="Para hoy"
          value={loading ? "—" : dueToday.length}
          hint="Tu agenda del día"
          icon={CalendarDays}
          tone="blue"
        />
        <Metric
          label="Vencidas"
          value={loading ? "—" : late.length}
          hint="Un buen lugar para empezar"
          icon={Clock3}
          tone="peach"
        />
        <Metric
          label="Completadas"
          value={loading ? "—" : done.length}
          hint="Pasos que ya diste"
          icon={CheckCircle2}
          tone="green"
        />
      </div>
      <div className="task-layout">
        <div className="min-w-0">
          <div className="tabs" aria-label="Estado de las tareas">
            {Object.entries(states).map(([key, label]) => (
              <button
                key={key}
                className={state === key ? "active" : ""}
                aria-pressed={state === key}
                onClick={() => setState(key)}
              >
                {label}
                {key === "pending" && (
                  <span className="tab-count">{pending.length}</span>
                )}
                {key === "overdue" && (
                  <span className="tab-count">{late.length}</span>
                )}
              </button>
            ))}
          </div>
          <div className="toolbar">
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="Buscar una tarea o persona…"
            />
            {selectedDay && (
              <button
                className="btn-ghost btn-small"
                onClick={() => setSelectedDay(null)}
              >
                {formatDate(`${selectedDay}T12:00:00`)}
                <X size={13} />
              </button>
            )}
          </div>
          <div className="card table-panel">
            {loading ? (
              <Loading label="Ordenando tu agenda…" />
            ) : !filtered.length ? (
              <EmptyState
                title={
                  state === "overdue"
                    ? "No tenés tareas vencidas"
                    : "Todo despejado en esta vista"
                }
                description={
                  selectedDay
                    ? "Elegí otro día o quitá el filtro de fecha."
                    : "Las tareas aparecerán acá cuando haya un próximo paso por dar."
                }
                icon={CalendarCheck2}
                action={
                  selectedDay ? (
                    <button
                      className="btn-secondary btn-small"
                      onClick={() => setSelectedDay(null)}
                    >
                      Ver todas las fechas
                    </button>
                  ) : undefined
                }
              />
            ) : (
              groups
                .filter((g) => g.tasks.length)
                .map((g) => (
                  <div key={g.label}>
                    <h2 className="agenda-group-title">
                      {g.label} · {g.tasks.length}
                    </h2>
                    {g.tasks.map((t) => (
                      <article className="agenda-task" key={t.id}>
                        <div className="agenda-task-main">
                          {editable && t.status === "pending" ? (
                            <button
                              className={`task-check ${t.overdue ? "overdue" : ""}`}
                              disabled={busy}
                              onClick={() => void change(t.id, "done")}
                              aria-label={`Completar tarea ${t.title}`}
                            />
                          ) : (
                            <span
                              className={`task-check ${t.status === "done" ? "done" : ""}`}
                              aria-hidden="true"
                            >
                              {t.status === "done" && <Check size={12} />}
                            </span>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start gap-3">
                              <h3>{t.title}</h3>
                              {t.overdue && t.status === "pending" && (
                                <Badge tone="amber">Vencida</Badge>
                              )}
                              {t.status === "done" && (
                                <Badge tone="green">Completada</Badge>
                              )}
                            </div>
                            <p>
                              {t.lead_name} · {formatDate(t.due_at, true)}
                            </p>
                            {t.detail && (
                              <p className="!mt-2 !text-[#626876]">
                                {t.detail}
                              </p>
                            )}
                          </div>
                        </div>
                        {editable && (
                          <div className="agenda-task-actions">
                            {t.status === "pending" ? (
                              <>
                                <button
                                  className="btn-ghost btn-small"
                                  disabled={busy}
                                  onClick={() => openDate(t)}
                                >
                                  <Clock3 size={12} />
                                  Reprogramar
                                </button>
                                <button
                                  className="btn-ghost btn-small"
                                  disabled={busy}
                                  onClick={() => {
                                    setCancelling(t);
                                    setError("");
                                  }}
                                >
                                  <X size={12} />
                                  Cancelar
                                </button>
                              </>
                            ) : (
                              <button
                                className="btn-ghost btn-small"
                                disabled={busy}
                                onClick={() => void change(t.id, "pending")}
                              >
                                <RotateCcw size={12} />
                                Reabrir tarea
                              </button>
                            )}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                ))
            )}
          </div>
        </div>
        <aside className="card agenda-aside">
          <SectionHeader
            title="Tu semana"
            action={
              <div className="flex">
                <button
                  className="icon-button !h-7 !w-7"
                  aria-label="Semana anterior"
                  onClick={() => setWeekOffset(weekOffset - 1)}
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  className="icon-button !h-7 !w-7"
                  aria-label="Semana siguiente"
                  onClick={() => setWeekOffset(weekOffset + 1)}
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            }
          />
          <p className="task-date-label">
            <CalendarDays size={14} />
            {new Intl.DateTimeFormat("es-AR", {
              month: "long",
              year: "numeric",
            }).format(days[3])}
          </p>
          <div className="week-strip">
            {days.map((d) => {
              const key = dateKey(d),
                count = pending.filter(
                  (t) => dateKey(new Date(t.due_at)) === key,
                ).length;
              return (
                <button
                  key={key}
                  className={`week-day ${selectedDay === key ? "selected" : ""}`}
                  aria-label={`${d.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })}, ${count} tareas pendientes`}
                  aria-pressed={selectedDay === key}
                  onClick={() =>
                    setSelectedDay(selectedDay === key ? null : key)
                  }
                >
                  <span>
                    {new Intl.DateTimeFormat("es-AR", { weekday: "short" })
                      .format(d)
                      .slice(0, 2)}
                  </span>
                  <strong>{d.getDate()}</strong>
                  <span
                    className="calendar-dot"
                    style={{ visibility: count ? "visible" : "hidden" }}
                  />
                </button>
              );
            })}
          </div>
          {weekOffset !== 0 && (
            <button
              className="btn-ghost btn-small mt-2 w-full"
              onClick={() => {
                setWeekOffset(0);
                setSelectedDay(null);
              }}
            >
              Volver a esta semana
            </button>
          )}
          <div className="mt-5">
            <div className="aside-stat">
              <span>Por resolver hoy</span>
              <strong>{dueToday.length}</strong>
            </div>
            <div className="aside-stat">
              <span>Fuera de plazo</span>
              <strong>{late.length}</strong>
            </div>
            <div className="aside-stat">
              <span>Pasos completados</span>
              <strong>{done.length}</strong>
            </div>
          </div>
          <p className="panel-note mt-4 hide-on-mobile">
            Seleccioná un día para enfocar tu agenda.
          </p>
        </aside>
      </div>
      <Dialog
        open={showCreate && editable}
        onClose={() => {
          if (!busy) setShowCreate(false);
        }}
        title="Un próximo paso"
        description="Una tarea concreta para no perder el hilo de la conversación."
      >
        {error && <Alert>{error}</Alert>}
        <form onSubmit={create}>
          <FormSection title="Organizá el contacto">
            <LeadSelect
              leads={leads}
              value={form.lead_id}
              onChange={(lead_id) => setForm({ ...form, lead_id })}
            />
            <label>
              Tarea
              <input
                className="input"
                required
                maxLength={255}
                placeholder="Ej.: Conversar sobre el programa"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>
            <label className="sm:col-span-2">
              Fecha y hora local
              <input
                className="input"
                type="datetime-local"
                required
                value={form.due_at}
                onChange={(e) => setForm({ ...form, due_at: e.target.value })}
              />
            </label>
            <label className="sm:col-span-2">
              Algo para recordar
              <textarea
                className="input min-h-24"
                maxLength={10000}
                placeholder="Contexto para cuando llegue el momento…"
                value={form.detail}
                onChange={(e) => setForm({ ...form, detail: e.target.value })}
              />
            </label>
          </FormSection>
          <p className="panel-note">
            Se asigna al asesor del lead. Si todavía no tiene uno, queda a tu
            cargo.
          </p>
          <div className="form-footer">
            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={() => setShowCreate(false)}
            >
              Cancelar
            </button>
            <button className="btn" disabled={busy}>
              {busy ? "Creando…" : "Crear tarea"}
              <ArrowRight size={14} />
            </button>
          </div>
        </form>
      </Dialog>
      <Dialog
        open={Boolean(rescheduling)}
        onClose={() => {
          if (!busy) setRescheduling(null);
        }}
        title="Un nuevo momento"
        description={rescheduling?.title}
      >
        {error && <Alert>{error}</Alert>}
        <form onSubmit={reschedule}>
          <label>
            Nueva fecha y hora local
            <input
              className="input mt-2"
              type="datetime-local"
              required
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
            />
          </label>
          <div className="form-footer">
            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={() => setRescheduling(null)}
            >
              Volver
            </button>
            <button className="btn" disabled={busy}>
              {busy ? "Guardando…" : "Reprogramar tarea"}
            </button>
          </div>
        </form>
      </Dialog>
      <Dialog
        open={Boolean(cancelling)}
        onClose={() => {
          if (!busy) setCancelling(null);
        }}
        title="¿Cancelar esta tarea?"
        description={cancelling?.title}
      >
        {error && <Alert>{error}</Alert>}
        <p className="text-sm text-[#626975]">
          La tarea dejará de estar pendiente. Podés reabrirla más adelante si
          vuelve a ser necesaria.
        </p>
        <div className="form-footer">
          <button
            className="btn-secondary"
            disabled={busy}
            onClick={() => setCancelling(null)}
          >
            Conservar tarea
          </button>
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              cancelling && void change(cancelling.id, "cancelled")
            }
          >
            Cancelar tarea
          </button>
        </div>
      </Dialog>
    </section>
  );
}
