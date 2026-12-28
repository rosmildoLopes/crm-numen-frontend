"use client";
import { useEffect, useState } from "react";
import {
  Users,
  Clock3,
  UserRoundCheck,
  ArrowUpRight,
  RefreshCw,
  Waypoints,
  CheckCircle2,
} from "lucide-react";
import { request, FollowupLead, User, Course } from "@/lib/api";
import {
  PageHeader,
  Metric,
  Avatar,
  Badge,
  Alert,
  Loading,
  EmptyState,
  SearchField,
} from "@/components/ui";
export default function Followup() {
  const [items, setItems] = useState<FollowupLead[]>([]),
    [vendors, setVendors] = useState<User[]>([]),
    [courses, setCourses] = useState<Course[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState<number | null>(null),
    [loading, setLoading] = useState(true),
    [refreshing, setRefreshing] = useState(false),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all");
  async function load() {
    try {
      const [a, b] = await Promise.all([
        request<FollowupLead[]>("/api/leads-followup"),
        request<User[]>("/api/vendors"),
      ]);
      setItems(a);
      setVendors(b);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }
  useEffect(() => {
    void load();
    request<Course[]>("/api/courses")
      .then(setCourses)
      .catch(() => {});
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, []);
  async function assign(id: number, value: string) {
    if (!value) return;
    setBusy(id);
    setError("");
    try {
      await request(`/api/leads/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ assigned_to_id: Number(value) }),
      });
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }
  const late = items.filter((x) => x.overdue),
    available = vendors.filter((v) => v.role === "vendedor" && v.active),
    filtered = items
      .filter(
        (x) =>
          (filter === "all" || (filter === "late" ? x.overdue : !x.overdue)) &&
          `${x.name} ${x.email}`.toLowerCase().includes(query.toLowerCase()),
      )
      .sort((a, b) => b.hours_waiting - a.hours_waiting);
  return (
    <section>
      <PageHeader
        eyebrow="Que ninguna oportunidad se quede atrás"
        title="Seguimiento"
        description="Conectá cada consulta con la persona que va a acompañarla."
        actions={
          <button
            className="btn-secondary"
            disabled={refreshing}
            onClick={() => {
              setRefreshing(true);
              void load();
            }}
          >
            <RefreshCw size={14} className={refreshing ? "spin" : ""} />
            Actualizar cola
          </button>
        }
      />
      {error && <Alert>{error}</Alert>}
      <div className="metrics-grid">
        <Metric
          label="Consultas sin asesor"
          value={loading ? "—" : items.length}
          hint="Esperando su primer acompañamiento"
          icon={Users}
        />
        <Metric
          label="Prioritarias"
          value={loading ? "—" : late.length}
          hint="Superaron el plazo de asignación"
          icon={Clock3}
          tone="peach"
        />
        <Metric
          label="Dentro del plazo"
          value={loading ? "—" : items.length - late.length}
          hint="A tiempo para conectar"
          icon={CheckCircle2}
          tone="green"
        />
        <Metric
          label="Asesores activos"
          value={loading ? "—" : available.length}
          hint="Disponibles para recibir consultas"
          icon={UserRoundCheck}
          tone="blue"
        />
      </div>
      <div className="tabs" aria-label="Prioridad del seguimiento">
        {[
          ["all", "Todas las consultas", items.length],
          ["late", "Prioritarias", late.length],
          ["ontime", "Dentro del plazo", items.length - late.length],
        ].map(([key, label, n]) => (
          <button
            key={key}
            aria-pressed={filter === key}
            className={filter === key ? "active" : ""}
            onClick={() => setFilter(String(key))}
          >
            {label}
            <span className="tab-count">{n}</span>
          </button>
        ))}
      </div>
      <div className="toolbar">
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Buscar una persona…"
        />
        <p className="panel-note hide-on-mobile">
          Primero, las consultas que más tiempo esperaron
        </p>
      </div>
      {loading ? (
        <Loading label="Revisando la cola de seguimiento…" />
      ) : !filtered.length ? (
        <div className="card">
          <EmptyState
            title={
              !items.length
                ? "Todas las consultas tienen compañía"
                : "No hay consultas en esta vista"
            }
            description={
              !items.length
                ? "Cada lead tiene un asesor asignado. Las nuevas consultas sin responsable aparecerán acá."
                : "Probá otro filtro o una búsqueda diferente."
            }
            icon={!items.length ? CheckCircle2 : Waypoints}
          />
        </div>
      ) : (
        <div className="followup-grid">
          {filtered.map((x) => (
            <article className="card followup-card" key={x.id}>
              <div className="followup-top">
                <div className="person-cell">
                  <Avatar name={x.name} />
                  <div>
                    <strong>{x.name}</strong>
                    <small>{x.email}</small>
                  </div>
                </div>
                <Badge tone={x.overdue ? "amber" : "green"} dot>
                  {x.overdue ? "Prioritaria" : "En plazo"}
                </Badge>
              </div>
              <p className="followup-course">
                {courses.find((c) => c.id === x.course_id)?.name ||
                  "Programa por definir"}
              </p>
              <div className="followup-foot">
                <span className="followup-time">
                  <Clock3 size={13} />
                  {Math.round(x.hours_waiting)} h esperando
                </span>
                <select
                  aria-label={`Asignar asesor a ${x.name}`}
                  className="input"
                  value=""
                  disabled={busy === x.id}
                  onChange={(e) => void assign(x.id, e.target.value)}
                >
                  <option value="">
                    {busy === x.id ? "Asignando…" : "Asignar asesor…"}
                  </option>
                  {available.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.full_name}
                    </option>
                  ))}
                </select>
              </div>
            </article>
          ))}
        </div>
      )}
      <p className="panel-note mt-5">
        El plazo de prioridad se administra desde Reglas comerciales. La cola se
        actualiza cada minuto.
      </p>
    </section>
  );
}
