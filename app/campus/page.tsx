"use client";
import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import {
  PlugZap,
  GraduationCap,
  RefreshCw,
  Plus,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Link2,
  ShieldCheck,
  AlertTriangle,
  PencilLine,
  Unplug,
  Building2,
} from "lucide-react";
import { request } from "@/lib/api";
import { allowed } from "@/lib/permissions";
import { assertSavedMapping, Mapping } from "@/lib/campus";
import {
  PageHeader,
  Metric,
  SectionHeader,
  Badge,
  Alert,
  Loading,
  EmptyState,
  Dialog,
  SearchField,
  formatDate,
} from "@/components/ui";
type Config = {
  configured: boolean;
  demo_mode: boolean;
  message: string;
  worker_enabled: boolean;
};
type CourseLink = {
  id: number;
  name: string;
  campus_course_id: string | null;
  active: boolean;
};
type GroupLink = {
  id: number;
  course_id: number;
  name: string;
  active: boolean;
  campus_course_id: number | null;
};
type RemoteCourse = {
  id: number;
  titulo: string;
  comision_id: number | null;
  comision: string | null;
  diplomatura: string | null;
  periodo: string | null;
};
type Job = {
  sale_id: number;
  status: string;
  error: string;
  attempts: number;
  next_attempt_at: string;
  campus_course_id: number | null;
  verification: {
    status: string;
    error: string;
    verified_at: string | null;
  } | null;
};
type Operations = {
  worker_enabled: boolean;
  catalog: RemoteCourse[];
  catalog_checked_at: string | null;
  catalog_error: string;
  jobs: Job[];
};
const label = (c: RemoteCourse) =>
  [c.diplomatura, c.comision, c.periodo, c.titulo, `#${c.id}`]
    .filter(Boolean)
    .join(" · ");
export default function Campus() {
  const [config, setConfig] = useState<Config | null>(null),
    [courses, setCourses] = useState<CourseLink[]>([]),
    [groups, setGroups] = useState<GroupLink[]>([]),
    [remote, setRemote] = useState<RemoteCourse[]>([]),
    [operations, setOperations] = useState<Operations | null>(null),
    [permissions, setPermissions] = useState<string[]>([]);
  const [course, setCourse] = useState(""),
    [group, setGroup] = useState(""),
    [target, setTarget] = useState(""),
    [error, setError] = useState(""),
    [info, setInfo] = useState(""),
    [busy, setBusy] = useState(false),
    [checked, setChecked] = useState(false),
    [loading, setLoading] = useState(true),
    [showMapping, setShowMapping] = useState(false),
    [confirmRemove, setConfirmRemove] = useState(false),
    [tab, setTab] = useState("overview"),
    [query, setQuery] = useState(""),
    [jobFilter, setJobFilter] = useState("all");
  async function load() {
    const [c, m, o] = await Promise.all([
      request<Config>("/api/campus/status"),
      request<{ courses: CourseLink[]; cohorts: GroupLink[] }>(
        "/api/campus/mappings",
      ),
      request<Operations>("/api/campus/operations"),
    ]);
    setConfig(c);
    setCourses(m.courses);
    setGroups(m.cohorts);
    setOperations(o);
    setRemote(o.catalog);
    return c;
  }
  async function check(announce = true) {
    setBusy(true);
    setError("");
    if (announce) setInfo("");
    try {
      const c = await load();
      if (!c.configured) return;
      const r = await request<{ courses: RemoteCourse[] }>(
        "/api/campus/catalog",
      );
      setRemote(r.courses);
      setChecked(true);
      await load();
      if (announce)
        setInfo(
          `Conexión comprobada. ${r.courses.length} cursos publicados disponibles; los vínculos se conservaron.`,
        );
    } catch (e) {
      setError((e as Error).message);
      setChecked(false);
    } finally {
      setBusy(false);
      setLoading(false);
    }
  }
  useEffect(() => {
    void check(false);
    request<string[]>("/api/auth/permissions")
      .then(setPermissions)
      .catch(() => {});
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void load().catch(() => {});
    }, 30000);
    return () => clearInterval(t);
  }, []);
  function chooseCourse(value: string) {
    const candidates = groups.filter(
        (g) => String(g.course_id) === value && g.active,
      ),
      only = candidates.length === 1 ? candidates[0] : null;
    setCourse(value);
    setGroup(only ? String(only.id) : "");
    setTarget(
      only
        ? only.campus_course_id
          ? String(only.campus_course_id)
          : ""
        : courses.find((c) => String(c.id) === value)?.campus_course_id || "",
    );
    setInfo("");
    setError("");
    setConfirmRemove(false);
  }
  function chooseGroup(value: string) {
    setGroup(value);
    setTarget(
      value
        ? String(
            groups.find((g) => String(g.id) === value)?.campus_course_id || "",
          )
        : courses.find((c) => String(c.id) === course)?.campus_course_id || "",
    );
    setInfo("");
    setError("");
    setConfirmRemove(false);
  }
  function openMapping(c?: CourseLink, g?: GroupLink) {
    setCourse(c ? String(c.id) : "");
    setGroup(g ? String(g.id) : "");
    setTarget(g ? String(g.campus_course_id || "") : c?.campus_course_id || "");
    setInfo("");
    setError("");
    setConfirmRemove(false);
    setShowMapping(true);
  }
  async function save(remove = false) {
    if (!course || (!target && !remove)) return;
    setBusy(true);
    setError("");
    setInfo("");
    const expected: Mapping = {
      course_id: Number(course),
      cohort_id: group ? Number(group) : null,
      campus_course_id: remove ? null : Number(target),
    };
    try {
      const saved = await request<{ mapping: Mapping; recovered: number }>(
        "/api/campus/mappings",
        { method: "PUT", body: JSON.stringify({ ...expected, remove }) },
      );
      assertSavedMapping(expected, saved.mapping);
      const read = await request<{
        courses: CourseLink[];
        cohorts: GroupLink[];
      }>("/api/campus/mappings");
      const actual = expected.cohort_id
        ? read.cohorts.find((g) => g.id === expected.cohort_id)
            ?.campus_course_id
        : read.courses.find((c) => c.id === expected.course_id)
            ?.campus_course_id;
      assertSavedMapping(expected, {
        ...expected,
        campus_course_id: actual ? Number(actual) : null,
      });
      await load();
      setShowMapping(false);
      setConfirmRemove(false);
      if (remove) setTarget("");
      setInfo(
        remove
          ? "Vínculo quitado y comprobado."
          : `Vínculo guardado y comprobado: ${selectedCourse?.name} · ${selectedGroup?.name || "Sin comisión"} → ${selectedRemote?.titulo || target}.${saved.recovered ? ` ${saved.recovered} solicitudes recuperadas para el próximo ciclo.` : ""}`,
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const selectedCourse = courses.find((c) => String(c.id) === course),
    selectedGroup = groups.find((g) => String(g.id) === group),
    selectedRemote = remote.find((c) => String(c.id) === target),
    current = group
      ? selectedGroup?.campus_course_id
      : selectedCourse?.campus_course_id;
  const jobs = operations?.jobs || [],
    attention = jobs.filter(
      (j) => j.status === "blocked" || j.verification?.status === "blocked",
    ),
    pending = jobs.filter((j) =>
      ["pending", "retry", "processing"].includes(j.status),
    ),
    verified = jobs.filter((j) => j.verification?.status === "verified");
  const mappings = courses.flatMap((c) => [
    ...(c.campus_course_id
      ? [
          {
            course: c,
            group: null as GroupLink | null,
            target: Number(c.campus_course_id),
          },
        ]
      : []),
    ...groups
      .filter((g) => g.course_id === c.id && g.campus_course_id)
      .map((g) => ({
        course: c,
        group: g as GroupLink | null,
        target: g.campus_course_id!,
      })),
  ]);
  const filteredMappings = mappings.filter((m) =>
      `${m.course.name} ${m.group?.name || ""} ${remote.find((r) => r.id === m.target)?.titulo || ""}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    ),
    filteredJobs = jobs.filter(
      (j) =>
        jobFilter === "all" ||
        (jobFilter === "pending"
          ? ["pending", "retry", "processing"].includes(j.status)
          : jobFilter === "verified"
            ? j.verification?.status === "verified"
            : j.status === "blocked" || j.verification?.status === "blocked"),
    );
  const connected = checked && !operations?.catalog_error,
    canSales =
      allowed(permissions, "sales.manage") ||
      allowed(permissions, "sales.read") ||
      allowed(permissions, "sales.own");
  return (
    <section>
      <PageHeader
        eyebrow="Una academia, un recorrido conectado"
        title="Conexión Campus"
        description="Del CRM al aula. Inscripciones que avanzan sin pasos de más."
        actions={
          <>
            <button
              className="btn-secondary"
              disabled={busy || !config?.configured}
              onClick={() => void check()}
            >
              <RefreshCw size={14} className={busy ? "spin" : ""} />
              {busy ? "Comprobando…" : "Actualizar catálogo"}
            </button>
            <button
              className="btn"
              disabled={loading || busy}
              onClick={() => openMapping()}
            >
              <Plus size={15} />
              Vincular programa
            </button>
          </>
        }
      />
      {error && !showMapping && <Alert>{error}</Alert>}
      {info && <Alert kind="success">{info}</Alert>}
      <div className="metrics-grid">
        <Metric
          label="Cursos en el campus"
          value={loading ? "—" : remote.length}
          hint="Publicados y disponibles"
          icon={GraduationCap}
        />
        <Metric
          label="Vínculos guardados"
          value={loading ? "—" : mappings.length}
          hint="Programas y grupos conectados"
          icon={Link2}
          tone="blue"
        />
        <Metric
          label="Inscripciones verificadas"
          value={loading ? "—" : verified.length}
          hint="En las últimas 100 solicitudes"
          icon={ShieldCheck}
          tone="green"
        />
        <Metric
          label="Para revisar"
          value={loading ? "—" : attention.length}
          hint={
            pending.length
              ? `${pending.length} envíos en proceso automático`
              : "Casos que requieren tu atención"
          }
          icon={AlertTriangle}
          tone="peach"
        />
      </div>
      <div className="tabs" aria-label="Secciones de la conexión">
        <button
          className={tab === "overview" ? "active" : ""}
          aria-pressed={tab === "overview"}
          onClick={() => setTab("overview")}
        >
          Vista general
        </button>
        <button
          className={tab === "mappings" ? "active" : ""}
          aria-pressed={tab === "mappings"}
          onClick={() => setTab("mappings")}
        >
          Vínculos<span className="tab-count">{mappings.length}</span>
        </button>
        <button
          className={tab === "jobs" ? "active" : ""}
          aria-pressed={tab === "jobs"}
          onClick={() => setTab("jobs")}
        >
          Inscripciones<span className="tab-count">{jobs.length}</span>
        </button>
      </div>
      {loading ? (
        <Loading label="Comprobando la conexión entre tus sistemas…" />
      ) : (
        <>
          {tab === "overview" && (
            <>
              <div className="campus-overview">
                <div className="card">
                  <SectionHeader
                    title="Un puente hacia el aprendizaje"
                    description="El CRM y el campus trabajan juntos"
                    action={
                      <Badge tone={connected ? "green" : "amber"} dot>
                        {connected ? "Conectado" : "Por comprobar"}
                      </Badge>
                    }
                  />
                  <div className="connection-route">
                    <div className="connection-node">
                      <span>
                        <Building2 size={25} strokeWidth={1.4} />
                      </span>
                      <strong>Numen CRM</strong>
                      <small>Gestión comercial</small>
                    </div>
                    <div className="connection-line" />
                    <div className="connection-node">
                      <span>
                        <GraduationCap size={26} strokeWidth={1.4} />
                      </span>
                      <strong>Numen Campus</strong>
                      <small>Experiencia académica</small>
                    </div>
                  </div>
                  <div className="connection-status">
                    <span
                      className={`status-dot ${!connected ? "offline" : ""}`}
                    />
                    {config?.demo_mode
                      ? "Demostración: sin inscripciones externas."
                      : connected
                        ? `Catálogo comprobado${operations?.catalog_checked_at ? ` · ${formatDate(operations.catalog_checked_at, true)}` : ""}.`
                        : config?.message || "Esperando configuración."}
                  </div>
                  {operations?.catalog_error && (
                    <p className="text-xs text-amber-700 mt-3">
                      {operations.catalog_error}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 mt-4">
                    <Badge
                      tone={
                        config?.worker_enabled && config.configured
                          ? "green"
                          : "slate"
                      }
                    >
                      Procesamiento{" "}
                      {config?.worker_enabled && config.configured
                        ? "activo"
                        : "desactivado"}
                    </Badge>
                    <Badge>Sin envío de correos</Badge>
                  </div>
                </div>
                <div className="card connection-settings">
                  <h3 className="text-sm font-semibold text-[#656877]">
                    Vos confirmás. El sistema continúa.
                  </h3>
                  {[
                    [
                      "1",
                      "Confirmás el pago",
                      "Una sola revisión, desde la venta.",
                    ],
                    [
                      "2",
                      "Se crea la inscripción",
                      "El alumno se encuentra por email, sin duplicarlo.",
                    ],
                    [
                      "3",
                      "Se comprueba el destino",
                      "Curso y comisión verificados, con reintentos.",
                    ],
                  ].map(([n, title, desc]) => (
                    <div className="campus-flow-step" key={n}>
                      <span className="campus-step-number">{n}</span>
                      <div>
                        <strong>{title}</strong>
                        <p>{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card">
                <SectionHeader
                  title="Disponibles en el campus"
                  description="El catálogo conserva los identificadores de cada curso y comisión"
                  action={
                    <button
                      className="btn-ghost btn-small"
                      onClick={() => openMapping()}
                    >
                      Crear vínculo
                      <ArrowUpRight size={13} />
                    </button>
                  }
                />
                {remote.length ? (
                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {remote.map((c) => (
                      <div className="remote-course-card" key={c.id}>
                        <span className="metric-icon tone-violet mb-4">
                          <GraduationCap size={19} />
                        </span>
                        <p>{c.diplomatura || "Programa del campus"}</p>
                        <h3>{c.titulo}</h3>
                        <div className="flex flex-wrap gap-2 mt-4">
                          <Badge tone="violet">
                            {c.comision || "Sin comisión"}
                          </Badge>
                          {c.periodo && <Badge>{c.periodo}</Badge>}
                        </div>
                        <small>
                          Curso #{c.id}
                          {c.comision_id ? ` · Comisión #${c.comision_id}` : ""}
                        </small>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title="El catálogo está esperando sus cursos"
                    description="Los programas publicados en el campus aparecerán acá al actualizar."
                    icon={GraduationCap}
                  />
                )}
              </div>
            </>
          )}
          {tab === "mappings" && (
            <>
              <div className="toolbar">
                <SearchField
                  value={query}
                  onChange={setQuery}
                  placeholder="Buscar un programa o comisión…"
                />
                <p className="panel-note hide-on-mobile">
                  Las solicitudes enviadas conservan su destino original
                </p>
              </div>
              <div className="card mapping-list">
                {!filteredMappings.length ? (
                  <EmptyState
                    title="Conectá el primer programa"
                    description="Elegí una sola vez qué curso y comisión del campus corresponden a cada grupo del CRM."
                    icon={Link2}
                    action={
                      <button
                        className="btn btn-small"
                        onClick={() => openMapping()}
                      >
                        <Plus size={14} />
                        Crear vínculo
                      </button>
                    }
                  />
                ) : (
                  filteredMappings.map((m) => {
                    const destination = remote.find((r) => r.id === m.target);
                    return (
                      <article
                        className="mapping-row"
                        key={`${m.course.id}-${m.group?.id || "general"}`}
                      >
                        <div>
                          <h3>{m.course.name}</h3>
                          <p>{m.group?.name || "Solo ventas sin comisión"}</p>
                        </div>
                        <ArrowRight size={17} />
                        <div>
                          <h3>
                            {destination?.titulo || `Curso campus #${m.target}`}
                          </h3>
                          <p>
                            {destination?.comision || "Sin comisión"}
                            {destination?.periodo
                              ? ` · ${destination.periodo}`
                              : ""}
                          </p>
                        </div>
                        <button
                          className="icon-button"
                          aria-label={`Editar vínculo ${m.course.name} ${m.group?.name || "general"}`}
                          onClick={() =>
                            openMapping(m.course, m.group || undefined)
                          }
                        >
                          <PencilLine size={16} />
                        </button>
                        {checked && !destination && (
                          <p className="text-xs text-amber-700 col-span-full">
                            Este destino ya no está disponible en el catálogo.
                            Revisá el vínculo.
                          </p>
                        )}
                      </article>
                    );
                  })
                )}
              </div>
            </>
          )}
          {tab === "jobs" && (
            <>
              <div className="toolbar">
                <div className="toolbar-filters">
                  <select
                    className="filter-select"
                    aria-label="Estado de las inscripciones"
                    value={jobFilter}
                    onChange={(e) => setJobFilter(e.target.value)}
                  >
                    <option value="all">Todas las solicitudes</option>
                    <option value="pending">En proceso</option>
                    <option value="verified">Verificadas</option>
                    <option value="review">Para revisar</option>
                  </select>
                </div>
                <p className="panel-note">
                  Últimas 100 solicitudes · Actualización automática
                </p>
              </div>
              <div className="card table-panel">
                {!filteredJobs.length ? (
                  <EmptyState
                    title="Todo despejado en esta vista"
                    description="Las solicitudes de las ventas confirmadas aparecerán acá. Las ventas históricas sin solicitud no se envían solas."
                    icon={ShieldCheck}
                  />
                ) : (
                  filteredJobs.map((j) => (
                    <article className="campus-job-row" key={j.sale_id}>
                      <div className="flex items-start gap-3">
                        <span
                          className={`metric-icon ${j.verification?.status === "verified" ? "tone-green" : j.status === "blocked" ? "tone-peach" : "tone-violet"}`}
                        >
                          {j.verification?.status === "verified" ? (
                            <ShieldCheck size={18} />
                          ) : j.status === "synced" ? (
                            <CheckCircle2 size={18} />
                          ) : (
                            <Clock3 size={18} />
                          )}
                        </span>
                        <div className="min-w-0">
                          <h3>Venta #{j.sale_id}</h3>
                          <p>
                            {remote.find((c) => c.id === j.campus_course_id)
                              ?.titulo || "Destino por comprobar"}{" "}
                            · {j.attempts} intentos
                          </p>
                          {(j.error || j.verification?.error) && (
                            <p className="!text-[#79654f]">
                              {j.error || j.verification?.error}
                            </p>
                          )}
                          {j.status === "retry" && (
                            <p>
                              Próximo intento:{" "}
                              {formatDate(j.next_attempt_at, true)}
                            </p>
                          )}
                          {j.verification?.verified_at && (
                            <p>
                              Comprobada el{" "}
                              {formatDate(j.verification.verified_at, true)}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge
                          tone={
                            j.verification?.status === "verified"
                              ? "green"
                              : j.status === "blocked" ||
                                  j.verification?.status === "blocked"
                                ? "red"
                                : "violet"
                          }
                          dot
                        >
                          {j.verification?.status === "verified"
                            ? "Verificada"
                            : j.status === "blocked" ||
                                j.verification?.status === "blocked"
                              ? "Revisar"
                              : j.status === "synced"
                                ? "Verificación pendiente"
                                : "En proceso"}
                        </Badge>
                        {canSales && (
                          <Link
                            className="icon-button"
                            href={`/ventas?venta=${j.sale_id}`}
                            aria-label={`Abrir venta ${j.sale_id}`}
                          >
                            <ArrowUpRight size={16} />
                          </Link>
                        )}
                      </div>
                    </article>
                  ))
                )}
              </div>
            </>
          )}
        </>
      )}
      <Dialog
        open={showMapping}
        onClose={() => {
          if (!busy) setShowMapping(false);
        }}
        size="wide"
        title={current ? "Editar vínculo" : "Conectar un programa"}
        description="Elegí el programa y grupo exactos. Comprobaremos el vínculo después de guardarlo."
      >
        {error && <Alert>{error}</Alert>}
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void save();
          }}
        >
          <div className="form-grid">
            <label>
              Programa del CRM
              <select
                aria-label="Programa del CRM"
                className="input"
                disabled={busy}
                required
                value={course}
                onChange={(e) => chooseCourse(e.target.value)}
              >
                <option value="">Seleccionar programa…</option>
                {courses
                  .filter((c) => c.active)
                  .map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Comisión del CRM
              <select
                aria-label="Comisión del CRM"
                className="input"
                disabled={busy || !course}
                value={group}
                onChange={(e) => chooseGroup(e.target.value)}
              >
                <option value="">Solo ventas SIN comisión</option>
                {groups
                  .filter((g) => String(g.course_id) === course && g.active)
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="sm:col-span-2">
              Curso y comisión del campus
              <select
                aria-label="Curso y comisión del campus"
                className="input"
                disabled={busy || !course || !checked}
                required={!confirmRemove}
                value={target}
                onChange={(e) => {
                  setTarget(e.target.value);
                  setConfirmRemove(false);
                }}
              >
                <option value="">Seleccionar destino…</option>
                {target && !remote.some((c) => String(c.id) === target) && (
                  <option value={target}>
                    Destino anterior #{target} · no disponible
                  </option>
                )}
                {remote.map((c) => (
                  <option value={c.id} key={c.id}>
                    {label(c)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {course &&
            !group &&
            groups.some((g) => String(g.course_id) === course) && (
              <div className="mt-4">
                <Alert kind="info">
                  Este vínculo es solo para ventas sin comisión. Si tu venta
                  tiene un grupo, seleccioná ese grupo arriba.
                </Alert>
              </div>
            )}
          {selectedRemote && (
            <div className="mapping-preview">
              <div>
                <small>En tu CRM</small>
                <strong>{selectedCourse?.name}</strong>
                <p className="text-[10px] mt-1">
                  {selectedGroup?.name || "Sin comisión"}
                </p>
              </div>
              <ArrowRight size={20} />
              <div>
                <small>En el campus</small>
                <strong>{selectedRemote.titulo}</strong>
                <p className="text-[10px] mt-1">
                  {selectedRemote.comision || "Sin comisión"}
                </p>
              </div>
            </div>
          )}
          {!checked && (
            <p className="text-xs text-amber-700 mt-4">
              Actualizá el catálogo antes de guardar un destino nuevo.
            </p>
          )}
          {confirmRemove && (
            <div className="mt-5">
              <Alert>
                Vas a quitar este vínculo. Las ventas nuevas de este grupo
                quedarán sin destino hasta que lo vuelvas a conectar.
              </Alert>
            </div>
          )}
          <div className="form-footer flex-wrap">
            {current && !confirmRemove && (
              <button
                type="button"
                className="btn-ghost mr-auto"
                disabled={busy}
                onClick={() => setConfirmRemove(true)}
              >
                <Unplug size={14} />
                Quitar vínculo
              </button>
            )}
            {confirmRemove ? (
              <>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={busy}
                  onClick={() => setConfirmRemove(false)}
                >
                  Conservar vínculo
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() => void save(true)}
                >
                  Confirmar quitar
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={busy}
                  onClick={() => setShowMapping(false)}
                >
                  Cancelar
                </button>
                <button
                  className="btn"
                  disabled={busy || !course || !selectedRemote || !checked}
                >
                  <Link2 size={14} />
                  {busy ? "Comprobando…" : "Guardar y comprobar"}
                </button>
              </>
            )}
          </div>
        </form>
      </Dialog>
    </section>
  );
}
