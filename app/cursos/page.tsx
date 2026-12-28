"use client";
import { FormEvent, useEffect, useState } from "react";
import {
  Plus,
  Users,
  GraduationCap,
  Clock3,
  ArrowUpRight,
  BookOpen,
  Code2,
  Palette,
  BarChart3,
  Brain,
  BriefcaseBusiness,
  LayoutGrid,
  List,
  School,
  Tags,
  Check,
} from "lucide-react";
import CohortManager from "@/components/CohortManager";
import { Course, Cohort, schoolLabel, request } from "@/lib/api";
import {
  PageHeader,
  Metric,
  SectionHeader,
  Dialog,
  Badge,
  Alert,
  EmptyState,
  Loading,
  SearchField,
  FormSection,
  formatDate,
  money,
  Tone,
} from "@/components/ui";
const tones: Tone[] = ["violet", "blue", "peach", "green", "red"];
function discipline(c: Course) {
  const s = (c.school || c.name).toLowerCase();
  if (/program|software|tecnolog/.test(s))
    return { Icon: Code2, tone: "violet" as Tone };
  if (/diseñ|creativ|arte/.test(s))
    return { Icon: Palette, tone: "peach" as Tone };
  if (/marketing|comercio|comunic/.test(s))
    return { Icon: BarChart3, tone: "blue" as Tone };
  if (/salud|psico|bienestar/.test(s))
    return { Icon: Brain, tone: "green" as Tone };
  return { Icon: BriefcaseBusiness, tone: tones[c.id % 5] };
}
export default function Courses() {
  const [courses, setCourses] = useState<Course[]>([]),
    [cohorts, setCohorts] = useState<Cohort[]>([]),
    [error, setError] = useState(""),
    [info, setInfo] = useState(""),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [canManage, setCanManage] = useState(false),
    [q, setQ] = useState(""),
    [school, setSchool] = useState(""),
    [type, setType] = useState(""),
    [sort, setSort] = useState("name"),
    [view, setView] = useState("grid");
  const [showNew, setShowNew] = useState(false),
    [showSchool, setShowSchool] = useState(false),
    [showGroups, setShowGroups] = useState(false),
    [groupCourse, setGroupCourse] = useState<number | undefined>(),
    [selected, setSelected] = useState<Course | null>(null),
    [name, setName] = useState(""),
    [description, setDescription] = useState(""),
    [price, setPrice] = useState(""),
    [onRequest, setOnRequest] = useState(true),
    [labelSchool, setLabelSchool] = useState(""),
    [shortName, setShortName] = useState("");
  async function load() {
    setCourses(await request<Course[]>("/api/courses"));
  }
  async function loadCohorts() {
    setCohorts(await request<Cohort[]>("/api/cohorts"));
  }
  useEffect(() => {
    Promise.all([load(), loadCohorts()])
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    request<string[]>("/api/auth/permissions")
      .then((p) =>
        setCanManage(p.includes("*") || p.includes("courses.manage")),
      )
      .catch(() => {});
  }, []);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request("/api/courses", {
        method: "POST",
        body: JSON.stringify({
          name,
          description,
          price: onRequest ? "0" : price,
          currency: "ARS",
          price_on_request: onRequest,
        }),
      });
      setName("");
      setDescription("");
      setPrice("");
      setOnRequest(true);
      await load();
      setShowNew(false);
      setInfo("Programa creado. Ya podés cargar sus comisiones.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function saveSchool(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request("/api/school-labels", {
        method: "PUT",
        body: JSON.stringify({ school: labelSchool, short_name: shortName }),
      });
      await load();
      setShowSchool(false);
      setInfo("Nombre visible actualizado. El nombre académico se conserva.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function groupsFor(c: Course) {
    setSelected(null);
    setGroupCourse(c.id);
    setShowGroups(true);
    setError("");
  }
  const schools = Array.from(
      new Set(
        courses.map((c) => c.school).filter((s): s is string => Boolean(s)),
      ),
    ).sort(),
    items = courses
      .filter(
        (c) =>
          (!school || c.school === school) &&
          (!type || c.program_type === type) &&
          `${c.name} ${c.description}`.toLowerCase().includes(q.toLowerCase()),
      )
      .sort((a, b) =>
        sort === "recent" ? b.id - a.id : a.name.localeCompare(b.name, "es"),
      );
  const activeGroups = cohorts.filter((g) => g.active);
  return (
    <section>
      <PageHeader
        eyebrow="El conocimiento abre caminos"
        title="Cursos y programas"
        description="Tu propuesta académica, organizada y lista para compartir."
        actions={
          canManage ? (
            <>
              <button
                className="btn-secondary"
                onClick={() => {
                  setGroupCourse(undefined);
                  setShowGroups(true);
                  setError("");
                }}
              >
                <Users size={15} />
                Comisiones
              </button>
              <button
                className="btn"
                onClick={() => {
                  setShowNew(true);
                  setError("");
                }}
              >
                <Plus size={16} />
                Nuevo programa
              </button>
            </>
          ) : undefined
        }
      />
      {error && !showNew && !showGroups && !showSchool && (
        <Alert>{error}</Alert>
      )}
      {info && <Alert kind="success">{info}</Alert>}
      <div className="metrics-grid">
        <Metric
          label="Programas del catálogo"
          value={loading ? "—" : courses.length}
          hint="Tu oferta académica completa"
          icon={GraduationCap}
        />
        <Metric
          label="Escuelas"
          value={loading ? "—" : schools.length}
          hint="Áreas de conocimiento"
          icon={School}
          tone="blue"
        />
        <Metric
          label="Comisiones activas"
          value={loading ? "—" : activeGroups.length}
          hint="Grupos disponibles para inscribir"
          icon={Users}
          tone="green"
        />
        <Metric
          label="Carreras"
          value={
            loading
              ? "—"
              : courses.filter((c) => c.program_type === "Carrera").length
          }
          hint="Recorridos de formación integral"
          icon={BookOpen}
          tone="peach"
        />
      </div>
      <div className="tabs" aria-label="Tipo de programa">
        {[
          ["", "Todos los programas"],
          ["Carrera", "Carreras"],
          ["Curso independiente", "Cursos independientes"],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setType(key)}
            className={type === key ? "active" : ""}
            aria-pressed={type === key}
          >
            {label}
            <span className="tab-count">
              {key
                ? courses.filter((c) => c.program_type === key).length
                : courses.length}
            </span>
          </button>
        ))}
      </div>
      <div className="toolbar">
        <SearchField
          value={q}
          onChange={setQ}
          placeholder="Encontrar un programa…"
        />
        <div className="toolbar-filters">
          <select
            className="filter-select"
            aria-label="Orden de los programas"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="name">Nombre: A a Z</option>
            <option value="recent">Agregados recientemente</option>
          </select>
          {canManage && (
            <button
              className="btn-ghost btn-small"
              onClick={() => {
                setShowSchool(true);
                setError("");
              }}
            >
              <Tags size={14} />
              Editar escuelas
            </button>
          )}
          <div
            className="segmented hide-on-mobile"
            aria-label="Vista del catálogo"
          >
            <button
              title="Vista en cuadrícula"
              aria-label="Vista en cuadrícula"
              aria-pressed={view === "grid"}
              className={view === "grid" ? "active" : ""}
              onClick={() => setView("grid")}
            >
              <LayoutGrid size={15} />
            </button>
            <button
              title="Vista en lista"
              aria-label="Vista en lista"
              aria-pressed={view === "list"}
              className={view === "list" ? "active" : ""}
              onClick={() => setView("list")}
            >
              <List size={15} />
            </button>
          </div>
        </div>
      </div>
      <div className="school-filters" aria-label="Filtrar por escuela">
        <button
          className={`school-filter ${!school ? "active" : ""}`}
          aria-pressed={!school}
          onClick={() => setSchool("")}
        >
          Todas las escuelas<span>{courses.length}</span>
        </button>
        {schools.map((s) => (
          <button
            key={s}
            className={`school-filter ${school === s ? "active" : ""}`}
            aria-pressed={school === s}
            onClick={() => setSchool(s)}
          >
            {schoolLabel(courses.find((c) => c.school === s)!)}
            <span>{courses.filter((c) => c.school === s).length}</span>
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-[11px] text-[#636973]">
          {items.length} programas{school ? " en esta escuela" : ""}
        </p>
        <span className="text-[10px] text-[#646871] hide-on-mobile">
          Temarios 2027 · Sujetos a validación académica
        </span>
      </div>
      {loading ? (
        <Loading label="Preparando el catálogo…" />
      ) : !items.length ? (
        <div className="card">
          <EmptyState
            title="Todavía no hay programas en esta vista"
            description="Probá otra escuela o una búsqueda diferente."
            icon={GraduationCap}
          />
        </div>
      ) : (
        <div
          className={`courses-grid ${view === "list" ? "courses-list" : ""}`}
        >
          {items.map((c) => {
            const { Icon, tone } = discipline(c),
              groups = activeGroups.filter((g) => g.course_id === c.id);
            return (
              <article className="card course-card" key={c.id}>
                <div className="course-top">
                  <span className={`course-icon tone-${tone}`}>
                    <Icon size={22} strokeWidth={1.6} />
                  </span>
                  <Badge tone={c.active ? "green" : "slate"} dot>
                    {c.active ? "Activo" : "Inactivo"}
                  </Badge>
                </div>
                <div className="course-card-copy">
                  <p className="course-school">{schoolLabel(c)}</p>
                  <h2>{c.name}</h2>
                  <div className="course-meta">
                    <BookOpen size={12} />
                    <span>{c.program_type || "Programa"}</span>
                    {c.duration && (
                      <>
                        <span>·</span>
                        <Clock3 size={12} />
                        <span>{c.duration}</span>
                      </>
                    )}
                  </div>
                  <p className="course-description">
                    {c.description
                      ? c.description.replace(/\n+/g, " ")
                      : "Una nueva propuesta de formación. Consultá el detalle para conocer más."}
                  </p>
                  <p className="course-commission">
                    <Users size={12} />
                    {groups.length
                      ? `${groups.length} ${groups.length === 1 ? "comisión disponible" : "comisiones disponibles"}`
                      : "Comisiones por definir"}
                  </p>
                </div>
                <div className="course-footer">
                  <span className="course-price">
                    {c.price_on_request || c.price === null
                      ? "Precio a consultar"
                      : money(c.price, c.currency)}
                  </span>
                  <button
                    className="btn-ghost btn-small !px-0"
                    onClick={() => setSelected(c)}
                    aria-label={`Ver programa ${c.name}`}
                  >
                    Ver programa
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        size="wide"
        title="Detalle del programa"
      >
        {selected && (
          <>
            <div className="course-detail-banner">
              <span className={`course-icon tone-${discipline(selected).tone}`}>
                <BookOpen size={23} />
              </span>
              <div>
                <p className="course-school">{schoolLabel(selected)}</p>
                <h3>{selected.name}</h3>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mb-6">
              <Badge tone="violet">{selected.program_type || "Programa"}</Badge>
              {selected.duration && <Badge>{selected.duration}</Badge>}
              <Badge tone="green">
                {selected.price_on_request || selected.price === null
                  ? "Precio a consultar"
                  : money(selected.price, selected.currency)}
              </Badge>
            </div>
            <div className="detail-section">
              <h3>Descripción y módulos</h3>
              <p className="course-content">
                {selected.description ||
                  "Este programa todavía no tiene una descripción cargada."}
              </p>
            </div>
            <div className="detail-section">
              <SectionHeader
                title="Comisiones de cursada"
                action={
                  canManage ? (
                    <button
                      className="btn-ghost btn-small"
                      onClick={() => groupsFor(selected)}
                    >
                      <Plus size={13} />
                      Gestionar
                    </button>
                  ) : undefined
                }
              />
              {activeGroups
                .filter((g) => g.course_id === selected.id)
                .map((g) => (
                  <div className="list-row" key={g.id}>
                    <div className="person-cell">
                      <span className="metric-icon tone-violet">
                        <Users size={16} />
                      </span>
                      <div>
                        <strong>{g.name}</strong>
                        <small>
                          {g.schedule || "Horario por definir"}
                          {g.starts_on
                            ? ` · ${formatDate(`${g.starts_on}T12:00:00`)}`
                            : ""}
                        </small>
                      </div>
                    </div>
                    <Badge tone="green">Activa</Badge>
                  </div>
                ))}
              {!activeGroups.some((g) => g.course_id === selected.id) && (
                <p className="text-xs text-[#626975]">
                  Todavía no hay comisiones disponibles.
                </p>
              )}
            </div>
            <p className="panel-note mt-6">
              Los temarios del mapa 2027 están sujetos a validación académica.
            </p>
          </>
        )}
      </Dialog>
      <Dialog
        open={showGroups}
        onClose={() => setShowGroups(false)}
        size="wide"
        title="Comisiones de cursada"
        description="Organizá los grupos, sus horarios y fechas de inicio."
      >
        <CohortManager
          courses={courses}
          cohorts={cohorts}
          onSaved={loadCohorts}
          initialCourseId={groupCourse}
          embedded
        />
      </Dialog>
      <Dialog
        open={showNew && canManage}
        onClose={() => {
          if (!busy) setShowNew(false);
        }}
        title="Un nuevo programa"
        description="Sumá una propuesta a tu catálogo académico."
      >
        {error && <Alert>{error}</Alert>}
        <form onSubmit={submit}>
          <div className="space-y-4">
            <label className="block">
              Nombre del programa
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
            <label className="block">
              Descripción
              <textarea
                className="input min-h-28"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <label className="flex items-center gap-3 text-xs">
              <input
                type="checkbox"
                checked={onRequest}
                onChange={(e) => setOnRequest(e.target.checked)}
              />
              Precio a consultar
            </label>
            {!onRequest && (
              <label className="block">
                Precio en ARS
                <input
                  className="input"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </label>
            )}
          </div>
          <div className="form-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setShowNew(false)}
              disabled={busy}
            >
              Cancelar
            </button>
            <button disabled={busy} className="btn">
              <Plus size={15} />
              {busy ? "Creando…" : "Crear programa"}
            </button>
          </div>
        </form>
      </Dialog>
      <Dialog
        open={showSchool && canManage}
        onClose={() => {
          if (!busy) setShowSchool(false);
        }}
        title="Nombres de las escuelas"
        description="Editá solo el nombre visible. La denominación académica se conserva."
      >
        {error && <Alert>{error}</Alert>}
        <form onSubmit={saveSchool} className="space-y-5">
          <label className="block">
            Escuela
            <select
              aria-label="Escuela"
              className="input"
              required
              value={labelSchool}
              onChange={(e) => {
                setLabelSchool(e.target.value);
                const c = courses.find((c) => c.school === e.target.value);
                setShortName(c ? schoolLabel(c) : "");
              }}
            >
              <option value="">Seleccionar…</option>
              {schools.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            Nombre visible
            <input
              className="input"
              maxLength={80}
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
            />
          </label>
          <div className="form-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setShowSchool(false)}
            >
              Cancelar
            </button>
            <button disabled={busy} className="btn">
              <Check size={14} />
              {busy ? "Guardando…" : "Guardar nombre"}
            </button>
          </div>
        </form>
      </Dialog>
    </section>
  );
}
