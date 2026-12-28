"use client";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  Plus,
  Download,
  Users,
  MessageCircle,
  UserRoundCheck,
  Inbox,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Mail,
  Phone,
  BookOpen,
  ArrowRight,
  NotebookPen,
  Activity,
  SlidersHorizontal,
} from "lucide-react";
import GmailComposer from "@/components/GmailComposer";
import {
  Course,
  Lead,
  User,
  request,
  statuses,
  API,
  getToken,
  LeadActivity,
  leadSources,
  sourceLabel,
} from "@/lib/api";
import {
  PageHeader,
  Metric,
  Avatar,
  Badge,
  Alert,
  Loading,
  EmptyState,
  Dialog,
  SearchField,
  FormSection,
  SectionHeader,
  leadTone,
  formatDate,
} from "@/components/ui";
const empty = () => ({
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  source: "manual",
  course_id: "",
});
const activityLabels: Record<string, string> = {
  demo_lead_created: "Consulta de demostración",
  lead_created: "Consulta registrada",
  lead_updated: "Datos actualizados",
  automatic_task_created: "Tarea automática creada",
  automatic_lead_assigned: "Asesor asignado",
  commercial_plan_applied: "Seguimiento preparado",
  campus_enrollment_synced: "Inscripción en campus",
  campus_enrollment_verified: "Inscripción verificada",
  sale_created: "Venta registrada",
  payment_manually_confirmed: "Pago confirmado",
  sale_details_updated: "Inscripción actualizada",
  contact_created: "Contacto registrado",
};
export default function Leads() {
  const [permissions, setPermissions] = useState<string[]>([]),
    [items, setItems] = useState<Lead[]>([]),
    [courses, setCourses] = useState<Course[]>([]),
    [users, setUsers] = useState<User[]>([]),
    [selected, setSelected] = useState<Lead | null>(null),
    [notes, setNotes] = useState<
      { id: number; text: string; created_at: string }[]
    >([]),
    [history, setHistory] = useState<LeadActivity[]>([]),
    [note, setNote] = useState(""),
    [error, setError] = useState(""),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState("all"),
    [source, setSource] = useState(""),
    [vendor, setVendor] = useState(""),
    [showForm, setShowForm] = useState(false),
    [form, setForm] = useState(empty()),
    [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [page, setPage] = useState(1),
    [detailTab, setDetailTab] = useState("overview");
  const initial = useRef(false);
  const canManage =
      permissions.includes("*") || permissions.includes("leads.manage"),
    canEdit = canManage || permissions.includes("leads.own"),
    canAssign =
      permissions.includes("*") || permissions.includes("leads.assign");
  const load = useCallback(async () => {
    try {
      setItems(await request<Lead[]>("/api/leads"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
    request<string[]>("/api/auth/permissions")
      .then(setPermissions)
      .catch(() => {});
    request<Course[]>("/api/courses")
      .then(setCourses)
      .catch(() => {});
    request<User[]>("/api/vendors")
      .then(setUsers)
      .catch(() => {});
    if (new URLSearchParams(window.location.search).get("crear"))
      setShowForm(true);
  }, [load]);
  useEffect(() => {
    if (loading || initial.current) return;
    initial.current = true;
    const id = Number(new URLSearchParams(window.location.search).get("lead"));
    if (id) {
      const found = items.find((l) => l.id === id);
      if (found) setSelected(found);
    }
  }, [items, loading]);
  useEffect(() => {
    if (!selected) return;
    let active = true;
    setNotes([]);
    setHistory([]);
    request<LeadActivity[]>(`/api/leads/${selected.id}/activities`)
      .then((x) => {
        if (active) setHistory(x);
      })
      .catch(() => {});
    request<typeof notes>(`/api/leads/${selected.id}/notes`)
      .then((x) => {
        if (active) setNotes(x);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selected]);
  useEffect(() => setPage(1), [search, status, source, vendor]);
  async function exportCSV() {
    try {
      const res = await fetch(`${API}/api/leads-export`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw Error("No se pudo exportar");
      const url = URL.createObjectURL(await res.blob()),
        a = document.createElement("a");
      a.href = url;
      a.download = "numen-leads.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function create(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await request("/api/leads", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          course_id: form.course_id ? Number(form.course_id) : null,
        }),
      });
      setShowForm(false);
      setForm(empty());
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  async function change(id: number, field: string, value: string) {
    setSaving(true);
    setError("");
    try {
      const result = await request<Lead>(`/api/leads/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          [field]:
            field === "assigned_to_id" ? (value ? Number(value) : null) : value,
        }),
      });
      setSelected((current) => (current?.id === id ? result : current));
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  async function addNote(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await request(`/api/leads/${selected.id}/notes`, {
        method: "POST",
        body: JSON.stringify({ text: note }),
      });
      setNote("");
      setNotes(await request(`/api/leads/${selected.id}/notes`));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  function open(x: Lead) {
    setSelected(x);
    setNote("");
    setError("");
    setDetailTab("overview");
  }
  const filtered = items.filter(
    (x) =>
      `${x.first_name} ${x.last_name} ${x.email} ${x.phone}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (status === "all" || x.status === status) &&
      (!source || x.source === source) &&
      (!vendor ||
        (vendor === "none"
          ? !x.assigned_to_id
          : String(x.assigned_to_id) === vendor)),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 10)),
    safePage = Math.min(page, pages),
    visible = filtered.slice((safePage - 1) * 10, safePage * 10),
    seller = (x: Lead) =>
      users.find((u) => u.id === x.assigned_to_id)?.full_name ||
      (x.assigned_to_id ? `Asesor #${x.assigned_to_id}` : "Sin asignar");
  return (
    <section>
      <PageHeader
        eyebrow="Relaciones que crecen"
        title="Leads"
        description="Cada consulta tiene una historia. Acompañá su próximo paso."
        actions={
          <>
            {(permissions.includes("*") ||
              permissions.includes("leads.export")) && (
              <button className="btn-secondary" onClick={exportCSV}>
                <Download size={15} />
                Exportar CSV
              </button>
            )}
            {canManage && (
              <button
                className="btn"
                onClick={() => {
                  setError("");
                  setShowForm(true);
                }}
              >
                <Plus size={16} />
                Nuevo lead
              </button>
            )}
          </>
        }
      />
      {error && !selected && !showForm && <Alert>{error}</Alert>}
      <div className="metrics-grid">
        <Metric
          label="Consultas registradas"
          value={loading ? "—" : items.length}
          hint="Tu base de oportunidades"
          icon={Users}
        />
        <Metric
          label="Nuevas consultas"
          value={
            loading ? "—" : items.filter((x) => x.status === "recibido").length
          }
          hint="Listas para el primer contacto"
          icon={Inbox}
          tone="blue"
        />
        <Metric
          label="En conversación"
          value={
            loading
              ? "—"
              : items.filter((x) =>
                  ["contactado", "pensando"].includes(x.status),
                ).length
          }
          hint="Decisiones que estás acompañando"
          icon={MessageCircle}
          tone="peach"
        />
        <Metric
          label="Compraron"
          value={
            loading ? "—" : items.filter((x) => x.status === "compro").length
          }
          hint="Consultas convertidas en alumnos"
          icon={UserRoundCheck}
          tone="green"
        />
      </div>
      <div className="tabs" aria-label="Filtrar leads por estado">
        {[["all", "Todos"], ...Object.entries(statuses)].map(([key, label]) => (
          <button
            key={key}
            className={status === key ? "active" : ""}
            aria-pressed={status === key}
            onClick={() => setStatus(key)}
          >
            {label}
            <span className="tab-count">
              {key === "all"
                ? items.length
                : items.filter((x) => x.status === key).length}
            </span>
          </button>
        ))}
      </div>
      <div className="toolbar">
        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="Buscar nombre, email o teléfono…"
        />
        <div className="toolbar-filters">
          <select
            className="filter-select"
            aria-label="Filtrar por origen"
            value={source}
            onChange={(e) => setSource(e.target.value)}
          >
            <option value="">Todos los orígenes</option>
            {Object.entries(leadSources).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            className="filter-select"
            aria-label="Filtrar por asesor"
            value={vendor}
            onChange={(e) => setVendor(e.target.value)}
          >
            <option value="">Todos los asesores</option>
            <option value="none">Sin asignar</option>
            {users
              .filter((u) => u.role === "vendedor" && u.active)
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name}
                </option>
              ))}
          </select>
          {(search || source || vendor || status !== "all") && (
            <button
              className="btn-ghost btn-small"
              onClick={() => {
                setSearch("");
                setSource("");
                setVendor("");
                setStatus("all");
              }}
            >
              Limpiar
            </button>
          )}
        </div>
      </div>
      <div className="card table-panel">
        {loading ? (
          <Loading label="Buscando tus oportunidades…" />
        ) : !filtered.length ? (
          <EmptyState
            title="No encontramos consultas en esta vista"
            description="Probá con otro nombre o ajustá los filtros."
            icon={Users}
          />
        ) : (
          <>
            <div className="desktop-records table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Persona</th>
                    <th>Programa de interés</th>
                    <th>Estado</th>
                    <th className="hide-below-xl">Origen</th>
                    <th>Asesor</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {visible.map((x) => (
                    <tr key={x.id}>
                      <td>
                        <div className="person-cell">
                          <Avatar name={`${x.first_name} ${x.last_name}`} />
                          <div>
                            <strong>
                              {x.first_name} {x.last_name}
                            </strong>
                            <small>{x.email}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="course-name">
                          {courses.find((c) => c.id === x.course_id)?.name ||
                            "Sin programa definido"}
                        </span>
                      </td>
                      <td>
                        <Badge tone={leadTone(x.status)} dot>
                          {statuses[x.status] || x.status}
                        </Badge>
                      </td>
                      <td className="hide-below-xl text-[11px]">
                        {sourceLabel(x.source)}
                      </td>
                      <td>
                        <div className="flex items-center gap-2 text-[10px]">
                          {x.assigned_to_id && (
                            <Avatar name={seller(x)} size="sm" />
                          )}
                          <span>{seller(x)}</span>
                        </div>
                      </td>
                      <td>
                        <button
                          className="table-button"
                          onClick={() => open(x)}
                          aria-label={`Abrir lead ${x.first_name} ${x.last_name}`}
                        >
                          <ArrowUpRight size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mobile-records">
              {visible.map((x) => (
                <article key={x.id} className="record-card">
                  <div className="record-top">
                    <div className="person-cell">
                      <Avatar name={`${x.first_name} ${x.last_name}`} />
                      <div>
                        <strong>
                          {x.first_name} {x.last_name}
                        </strong>
                        <small>{x.email}</small>
                      </div>
                    </div>
                    <Badge tone={leadTone(x.status)} dot>
                      {statuses[x.status] || x.status}
                    </Badge>
                  </div>
                  <p className="record-course">
                    {courses.find((c) => c.id === x.course_id)?.name ||
                      "Sin programa definido"}
                  </p>
                  <div className="record-bottom">
                    <span className="text-[10px] text-[#626877]">
                      {sourceLabel(x.source)} · {seller(x)}
                    </span>
                    <button className="table-button" onClick={() => open(x)}>
                      Ver detalle
                      <ArrowUpRight size={14} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
        <div className="table-footer">
          <span>
            {filtered.length
              ? `${(safePage - 1) * 10 + 1}–${Math.min(safePage * 10, filtered.length)} de ${filtered.length} consultas`
              : "0 consultas"}
          </span>
          <div className="flex items-center gap-2">
            <button
              className="icon-button !h-7 !w-7"
              aria-label="Página anterior"
              disabled={safePage === 1}
              onClick={() => setPage(safePage - 1)}
            >
              <ChevronLeft size={15} />
            </button>
            <span>
              {safePage} / {pages}
            </span>
            <button
              className="icon-button !h-7 !w-7"
              aria-label="Página siguiente"
              disabled={safePage >= pages}
              onClick={() => setPage(safePage + 1)}
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
      <Dialog
        open={showForm && canManage}
        onClose={() => {
          if (!saving) setShowForm(false);
        }}
        size="wide"
        title="Una nueva oportunidad"
        description="Registrá los datos de la consulta. Después podrás asignar su seguimiento."
      >
        {error && <Alert>{error}</Alert>}
        <form onSubmit={create}>
          <FormSection title="La persona">
            {(["first_name", "last_name", "email", "phone"] as const).map(
              (k) => (
                <label key={k}>
                  {
                    {
                      first_name: "Nombre",
                      last_name: "Apellido",
                      email: "Email",
                      phone: "Teléfono",
                    }[k]
                  }
                  {k === "first_name" || k === "email" ? " *" : ""}
                  <input
                    className="input"
                    required={k === "first_name" || k === "email"}
                    autoComplete={
                      k === "first_name"
                        ? "given-name"
                        : k === "last_name"
                          ? "family-name"
                          : k === "email"
                            ? "email"
                            : "tel"
                    }
                    type={
                      k === "email" ? "email" : k === "phone" ? "tel" : "text"
                    }
                    value={form[k]}
                    onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  />
                </label>
              ),
            )}
          </FormSection>
          <FormSection title="Su interés">
            <label>
              Programa
              <select
                aria-label="Programa"
                className="input"
                value={form.course_id}
                onChange={(e) =>
                  setForm({ ...form, course_id: e.target.value })
                }
              >
                <option value="">Por definir</option>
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
              Origen de la consulta
              <select
                aria-label="Origen de la consulta"
                className="input"
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
              >
                {Object.entries(leadSources).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </FormSection>
          <div className="form-footer">
            <button
              type="button"
              className="btn-secondary"
              disabled={saving}
              onClick={() => setShowForm(false)}
            >
              Cancelar
            </button>
            <button className="btn" disabled={saving}>
              {saving ? "Guardando…" : "Crear lead"}
              <ArrowRight size={15} />
            </button>
          </div>
        </form>
      </Dialog>
      <Dialog
        open={Boolean(selected)}
        onClose={() => {
          setSelected(null);
          setError("");
        }}
        size="drawer"
        title="Detalle de la consulta"
        description={
          selected
            ? `Lead #${selected.id} · Ingresó el ${formatDate(selected.created_at)}`
            : undefined
        }
      >
        {selected && (
          <>
            {error && <Alert>{error}</Alert>}
            <div className="detail-hero">
              <Avatar
                name={`${selected.first_name} ${selected.last_name}`}
                size="lg"
              />
              <div>
                <h3>
                  {selected.first_name} {selected.last_name}
                </h3>
                <div className="mt-2">
                  <Badge tone={leadTone(selected.status)} dot>
                    {statuses[selected.status] || selected.status}
                  </Badge>
                  {saving && (
                    <span className="text-xs text-slate-400 ml-3">
                      Guardando…
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="tabs" aria-label="Secciones del lead">
              {[
                ["overview", "Información"],
                ["notes", `Notas (${notes.length})`],
                ["activity", "Actividad"],
              ].map(([k, l]) => (
                <button
                  key={k}
                  className={detailTab === k ? "active" : ""}
                  aria-pressed={detailTab === k}
                  onClick={() => setDetailTab(k)}
                >
                  {l}
                </button>
              ))}
            </div>
            {detailTab === "overview" && (
              <>
                <dl className="detail-grid">
                  <div>
                    <dt>Email</dt>
                    <dd>{selected.email}</dd>
                  </div>
                  <div>
                    <dt>Teléfono</dt>
                    <dd>{selected.phone || "Sin registrar"}</dd>
                  </div>
                  <div>
                    <dt>Programa</dt>
                    <dd>
                      {courses.find((c) => c.id === selected.course_id)?.name ||
                        "Por definir"}
                    </dd>
                  </div>
                  <div>
                    <dt>Origen</dt>
                    <dd>{sourceLabel(selected.source)}</dd>
                  </div>
                </dl>
                <div className="form-grid">
                  <label>
                    Estado
                    <select
                      aria-label="Estado"
                      className="input"
                      disabled={
                        saving || selected.status === "compro" || !canEdit
                      }
                      value={selected.status}
                      onChange={(e) =>
                        void change(selected.id, "status", e.target.value)
                      }
                    >
                      {Object.entries(statuses)
                        .filter(
                          ([k]) =>
                            k !== "compro" || selected.status === "compro",
                        )
                        .map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    Asesor asignado
                    <select
                      aria-label="Asesor asignado"
                      className="input"
                      disabled={!canAssign || saving}
                      value={selected.assigned_to_id || ""}
                      onChange={(e) =>
                        void change(
                          selected.id,
                          "assigned_to_id",
                          e.target.value,
                        )
                      }
                    >
                      <option value="">Sin asignar</option>
                      {users
                        .filter((u) => u.role === "vendedor" && u.active)
                        .map((u) => (
                          <option value={u.id} key={u.id}>
                            {u.full_name}
                          </option>
                        ))}
                    </select>
                  </label>
                  {canManage && (
                    <label className="sm:col-span-2">
                      Actualizar origen
                      <select
                        aria-label="Actualizar origen"
                        className="input"
                        disabled={saving}
                        value={selected.source}
                        onChange={(e) =>
                          void change(selected.id, "source", e.target.value)
                        }
                      >
                        {!leadSources[selected.source] && (
                          <option value={selected.source}>
                            {selected.source}
                          </option>
                        )}
                        {Object.entries(leadSources).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 mt-6">
                  <Link
                    className="btn-secondary btn-small"
                    href={`/contactos?lead=${selected.id}`}
                  >
                    <MessageCircle size={14} />
                    Registrar contacto
                  </Link>
                  <Link
                    className="btn-ghost btn-small"
                    href={`/preferencias?lead=${selected.id}`}
                  >
                    Preferencias y secuencias
                    <ArrowUpRight size={13} />
                  </Link>
                </div>
                {canEdit && <GmailComposer lead={selected} />}
              </>
            )}
            {detailTab === "notes" && (
              <>
                {canEdit && (
                  <form onSubmit={addNote} className="mb-6">
                    <label className="label" htmlFor="lead-note">
                      Una nota para el próximo contacto
                    </label>
                    <textarea
                      id="lead-note"
                      className="input min-h-28"
                      placeholder="Lo que necesita, lo que conversaron, el próximo paso…"
                      required
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                    <button disabled={saving} className="btn mt-3">
                      <NotebookPen size={14} />
                      Guardar nota
                    </button>
                  </form>
                )}
                {notes.length ? (
                  notes.map((n) => (
                    <article className="note-card" key={n.id}>
                      {n.text}
                      <time>{formatDate(n.created_at, true)}</time>
                    </article>
                  ))
                ) : (
                  <EmptyState
                    title="Una historia por escribir"
                    description="Agregá contexto para que el próximo contacto sea más personal."
                    icon={NotebookPen}
                  />
                )}
              </>
            )}
            {detailTab === "activity" && (
              <div className="pt-2">
                {history.length ? (
                  history.map((h) => (
                    <article className="timeline-item" key={h.id}>
                      <strong>
                        {activityLabels[h.action] ||
                          h.action.replaceAll("_", " ")}
                      </strong>
                      <p className="mt-1">{h.detail}</p>
                      <time>{formatDate(h.created_at, true)}</time>
                    </article>
                  ))
                ) : (
                  <EmptyState
                    title="El recorrido empieza acá"
                    description="La actividad de esta consulta aparecerá en este espacio."
                    icon={Activity}
                  />
                )}
              </div>
            )}
          </>
        )}
      </Dialog>
    </section>
  );
}
