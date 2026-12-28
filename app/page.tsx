"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Users,
  UserRoundCheck,
  Clock3,
  CalendarCheck2,
  Plus,
  GraduationCap,
  Sparkles,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";
import { request, statuses, Task, Lead, sourceLabel } from "@/lib/api";
import {
  PageHeader,
  Metric,
  SectionHeader,
  Avatar,
  Badge,
  Alert,
  Loading,
  EmptyState,
  TextAction,
  leadTone,
  formatDate,
} from "@/components/ui";
type Dashboard = {
  followup_hours: number;
  total_leads: number;
  unassigned: number;
  overdue_unassigned: number;
  by_status: Record<string, number>;
};
const colors: Record<string, string> = {
  recibido: "#b7a8e8",
  pendiente_contacto: "#e4c395",
  contactado: "#9ebccf",
  pensando: "#d6b3be",
  compro: "#9ac5ae",
  no_compro: "#d8dce7",
};
export default function Home() {
  const [data, setData] = useState<Dashboard | null>(null),
    [tasks, setTasks] = useState<Task[]>([]),
    [leads, setLeads] = useState<Lead[]>([]),
    [error, setError] = useState(""),
    [taskError, setTaskError] = useState(""),
    [loaded, setLoaded] = useState(false),
    [canCreate, setCanCreate] = useState(false);
  useEffect(() => {
    let active = true;
    async function load() {
      const [summary, agenda, people, p] = await Promise.allSettled([
        request<Dashboard>("/api/dashboard"),
        request<Task[]>("/api/tasks?state=pending"),
        request<Lead[]>("/api/leads"),
        request<string[]>("/api/auth/permissions"),
      ]);
      if (!active) return;
      if (summary.status === "fulfilled") {
        setData(summary.value);
        setError("");
      } else setError(summary.reason.message);
      if (agenda.status === "fulfilled") {
        setTasks(agenda.value);
        setTaskError("");
      } else setTaskError(agenda.reason.message);
      if (people.status === "fulfilled") setLeads(people.value);
      if (p.status === "fulfilled")
        setCanCreate(p.value.includes("*") || p.value.includes("leads.manage"));
      setLoaded(true);
    }
    void load();
    const timer = setInterval(load, 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  const won = data?.by_status.compro || 0,
    overdue = tasks.filter((t) => t.overdue).length;
  const date = new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  const recent = [...leads]
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )
    .slice(0, 5);
  const sortedTasks = [...tasks]
    .sort((a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime())
    .slice(0, 4);
  return (
    <section>
      <PageHeader
        eyebrow="Tu espacio comercial"
        title="Resumen"
        description="Tu actividad comercial, prioridades y próximos pasos."
        actions={
          <>
            <span className="hide-on-mobile text-xs text-[#626975] flex items-center gap-2 mr-2">
              <CalendarCheck2 size={15} />
              {date}
            </span>
            {canCreate && (
              <Link className="btn" href="/leads?crear=1">
                <Plus size={16} />
                Nuevo lead
              </Link>
            )}
          </>
        }
      />
      {error && <Alert>{error}</Alert>}
      {!loaded ? (
        <Loading label="Reuniendo la actividad de tu equipo…" />
      ) : (
        <>
          <div className="metrics-grid">
            <Metric
              label="Leads en tu espacio"
              value={data?.total_leads ?? "—"}
              hint="Todas las consultas registradas"
              icon={Users}
            />
            <Metric
              label="Alumnos convertidos"
              value={won}
              hint={
                data?.total_leads
                  ? `${Math.round((won / data.total_leads) * 100)}% de tus leads compraron`
                  : "Sin conversiones registradas"
              }
              icon={UserRoundCheck}
              tone="green"
            />
            <Metric
              label="Pendientes de asignar"
              value={data?.unassigned ?? "—"}
              hint={
                data?.overdue_unassigned
                  ? `${data.overdue_unassigned} superaron el plazo de atención`
                  : "Las oportunidades esperan a su asesor"
              }
              icon={Clock3}
              tone="peach"
            />
            <Metric
              label="Tareas por resolver"
              value={tasks.length}
              hint={
                overdue
                  ? `${overdue} necesitan tu atención`
                  : "Tu próximo contacto, organizado"
              }
              icon={CalendarCheck2}
              tone="blue"
            />
          </div>
          <div className="greeting-card">
            <div>
              <h2>
                {data?.overdue_unassigned
                  ? "Cada consulta merece una respuesta."
                  : overdue
                    ? "Hagamos lugar para el próximo paso."
                    : "Tu próxima oportunidad está acá."}
              </h2>
              <p>
                {data?.overdue_unassigned
                  ? `${data.overdue_unassigned} consultas siguen sin asesor fuera del plazo. Revisá la cola de seguimiento.`
                  : overdue
                    ? `Tenés ${overdue} tareas vencidas. Un contacto a tiempo puede hacer la diferencia.`
                    : "Conectá con tus interesados, acompañá sus decisiones y convertí las consultas en nuevos comienzos."}
              </p>
              <Link
                href={
                  data?.overdue_unassigned
                    ? "/seguimiento"
                    : overdue
                      ? "/tareas"
                      : "/leads"
                }
                className="text-action mt-3"
              >
                {data?.overdue_unassigned
                  ? "Revisar seguimiento"
                  : overdue
                    ? "Organizar mis tareas"
                    : "Explorar oportunidades"}
                <ArrowRight size={13} />
              </Link>
            </div>
            <div className="greeting-art" aria-hidden="true">
              <Sparkles size={28} strokeWidth={1.3} />
            </div>
          </div>
          <div className="overview-grid">
            <div className="card">
              <SectionHeader
                title="El recorrido de tus leads"
                description="De la primera consulta a la inscripción"
                action={
                  <Link href="/pipeline">
                    <TextAction>Ver pipeline</TextAction>
                  </Link>
                }
              />
              <div className="flex items-end gap-2 mb-4">
                <span className="text-[30px] tracking-tight font-semibold text-[#606881]">
                  {data?.total_leads ?? 0}
                </span>
                <span className="text-[11px] text-[#646874] mb-2">
                  consultas en total
                </span>
              </div>
              <div
                className="pipeline-bar"
                role="img"
                aria-label="Distribución de leads por estado"
              >
                {Object.entries(statuses).map(([key]) => {
                  const n = data?.by_status[key] || 0;
                  return n > 0 ? (
                    <span
                      title={`${statuses[key]}: ${n}`}
                      key={key}
                      style={{
                        width: `${data?.total_leads ? (n / data.total_leads) * 100 : 0}%`,
                        background: colors[key],
                      }}
                    />
                  ) : null;
                })}
              </div>
              <div className="pipeline-legend">
                {Object.entries(statuses).map(([key, label]) => (
                  <div className="legend-item" key={key}>
                    <span
                      className="legend-dot"
                      style={{ background: colors[key] }}
                    />
                    <span>{label}</span>
                    <strong>{data?.by_status[key] || 0}</strong>
                  </div>
                ))}
              </div>
              <div className="conversion-summary">
                <span className="metric-icon tone-green">
                  <UserRoundCheck size={17} />
                </span>
                <div>
                  <strong>{won} personas eligieron aprender</strong>
                  <p>
                    {data?.total_leads
                      ? `${Math.round((won / data.total_leads) * 100)}% de las consultas tienen una compra registrada.`
                      : "Cada consulta puede ser un nuevo comienzo."}
                  </p>
                </div>
              </div>
            </div>
            <div className="card">
              <SectionHeader
                title="Tu próxima agenda"
                description="Los contactos que no querés dejar pasar"
                action={
                  <Link href="/tareas">
                    <TextAction>Ver tareas</TextAction>
                  </Link>
                }
              />
              {taskError ? (
                <Alert>{taskError}</Alert>
              ) : !sortedTasks.length ? (
                <EmptyState
                  title="Todo al día por acá"
                  description="Las próximas tareas aparecerán en este espacio."
                  icon={CheckCircle2}
                />
              ) : (
                sortedTasks.map((t) => (
                  <Link href="/tareas" key={t.id} className="list-row">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`task-check ${t.overdue ? "overdue" : ""}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <h3>{t.title}</h3>
                        <p>{t.lead_name}</p>
                      </div>
                    </div>
                    <span className={`due-tag ${t.overdue ? "late" : ""}`}>
                      {t.overdue ? "Vencida" : formatDate(t.due_at)}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>
          <div className="card table-panel">
            <div className="px-6 pt-6">
              <SectionHeader
                title="Últimas consultas"
                description="Personas que dieron el primer paso"
                action={
                  <Link href="/leads">
                    <TextAction>Ver todos los leads</TextAction>
                  </Link>
                }
              />
            </div>
            {!recent.length ? (
              <EmptyState
                title="Tu primera oportunidad está por llegar"
                description="Registrá una consulta para empezar a acompañar su recorrido."
              />
            ) : (
              <>
                <div className="desktop-records">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Persona</th>
                        <th>Origen</th>
                        <th>Estado</th>
                        <th>Ingreso</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {recent.map((l) => (
                        <tr key={l.id}>
                          <td>
                            <div className="person-cell">
                              <Avatar name={`${l.first_name} ${l.last_name}`} />
                              <div>
                                <strong>
                                  {l.first_name} {l.last_name}
                                </strong>
                                <small>{l.email}</small>
                              </div>
                            </div>
                          </td>
                          <td>{sourceLabel(l.source)}</td>
                          <td>
                            <Badge tone={leadTone(l.status)} dot>
                              {statuses[l.status] || l.status}
                            </Badge>
                          </td>
                          <td className="text-[11px]">
                            {formatDate(l.created_at)}
                          </td>
                          <td>
                            <Link
                              href={`/leads?lead=${l.id}`}
                              className="table-button"
                              aria-label={`Abrir ${l.first_name}`}
                            >
                              <ArrowUpRight size={15} />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mobile-records">
                  {recent.map((l) => (
                    <Link
                      href={`/leads?lead=${l.id}`}
                      className="record-card block"
                      key={l.id}
                    >
                      <div className="record-top">
                        <div className="person-cell">
                          <Avatar name={`${l.first_name} ${l.last_name}`} />
                          <div>
                            <strong>
                              {l.first_name} {l.last_name}
                            </strong>
                            <small>
                              {sourceLabel(l.source)} ·{" "}
                              {formatDate(l.created_at)}
                            </small>
                          </div>
                        </div>
                        <Badge tone={leadTone(l.status)} dot>
                          {statuses[l.status] || l.status}
                        </Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
          <div className="quick-actions">
            <Link href="/leads" className="quick-action">
              <Users size={19} />
              <span>Gestionar mis leads</span>
              <ArrowUpRight size={15} />
            </Link>
            <Link href="/cursos" className="quick-action">
              <GraduationCap size={19} />
              <span>Explorar programas</span>
              <ArrowUpRight size={15} />
            </Link>
            <Link href="/tareas" className="quick-action">
              <CalendarCheck2 size={19} />
              <span>Organizar la agenda</span>
              <ArrowUpRight size={15} />
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
