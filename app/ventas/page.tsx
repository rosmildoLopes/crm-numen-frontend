"use client";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
  Plus,
  Receipt,
  Clock3,
  CheckCircle2,
  GraduationCap,
  ArrowUpRight,
  ArrowRight,
  PlugZap,
  ShieldCheck,
  AlertTriangle,
  PencilLine,
  CreditCard,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  CampusVerification,
  CampusPreflight,
} from "@/components/CampusSaleStatus";
import { request, Lead, Course, Cohort, Sale } from "@/lib/api";
import { allowed } from "@/lib/permissions";
import EnrollmentFields, {
  emptyEnrollment,
  enrollmentForm,
  enrollmentPayload,
  EnrollmentForm,
} from "@/components/EnrollmentFields";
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
  money,
} from "@/components/ui";
type Summary = {
  total: number;
  confirmed: number;
  pending: number;
  totals_by_currency: Record<string, { confirmed: number; pending: number }>;
};
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const initial = () => ({
  lead_id: "",
  course_id: "",
  amount: "",
  payment_reference: "",
});
const campusStates: Record<string, string> = {
  pending: "Pendiente",
  processing: "En proceso",
  retry: "Reintentando",
  blocked: "Revisar inscripción",
  synced: "Inscripto",
};
const methods: Record<string, string> = {
  debit: "Débito",
  credit: "Crédito",
  transfer: "Transferencia",
};
function CampusBadge({ sale: s }: { sale: Sale }) {
  return s.status !== "confirmed" ? (
    <span className="text-[10px] text-[#646871]">Aún sin confirmar</span>
  ) : s.campus_enrollment?.verification?.status === "verified" ? (
    <Badge tone="green" dot>
      Verificada
    </Badge>
  ) : (
    <Badge
      tone={
        s.campus_enrollment?.status === "synced"
          ? "green"
          : s.campus_enrollment?.status === "blocked"
            ? "red"
            : "amber"
      }
      dot
    >
      {s.campus_enrollment
        ? campusStates[s.campus_enrollment.status] || s.campus_enrollment.status
        : "Sin solicitar"}
    </Badge>
  );
}
export default function Sales() {
  const [sales, setSales] = useState<Sale[]>([]),
    [leads, setLeads] = useState<Lead[]>([]),
    [courses, setCourses] = useState<Course[]>([]),
    [cohorts, setCohorts] = useState<Cohort[]>([]),
    [permissions, setPermissions] = useState<string[]>([]),
    [summary, setSummary] = useState<Summary | null>(null),
    [error, setError] = useState(""),
    [info, setInfo] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false),
    [selectedId, setSelectedId] = useState<number | null>(null),
    [confirming, setConfirming] = useState(false),
    [reference, setReference] = useState(""),
    [form, setForm] = useState(initial()),
    [enrollment, setEnrollment] = useState<EnrollmentForm>({
      ...emptyEnrollment(),
      enrolled_on: today(),
    }),
    [editing, setEditing] = useState(false),
    [edit, setEdit] = useState<EnrollmentForm>(emptyEnrollment()),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all"),
    [page, setPage] = useState(1);
  const initialSale = useRef(false);
  const canManage = allowed(permissions, "sales.manage"),
    canCreate = canManage || allowed(permissions, "sales.own");
  async function load() {
    const [s, c, p, t, g] = await Promise.all([
      request<Sale[]>("/api/sales"),
      request<Course[]>("/api/courses"),
      request<string[]>("/api/auth/permissions"),
      request<Summary>("/api/sales-summary"),
      request<Cohort[]>("/api/cohorts"),
    ]);
    setSales(s);
    setCourses(c);
    setPermissions(p);
    setSummary(t);
    setCohorts(g);
    if (allowed(p, "leads.read")) setLeads(await request<Lead[]>("/api/leads"));
  }
  useEffect(() => {
    load()
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible" && !busy)
        void request<Sale[]>("/api/sales")
          .then(setSales)
          .catch(() => {});
    }, 15000);
    return () => clearInterval(timer);
  }, [busy]);
  useEffect(() => setPage(1), [query, filter]);
  useEffect(() => {
    if (loading || initialSale.current) return;
    initialSale.current = true;
    const id = Number(new URLSearchParams(window.location.search).get("venta"));
    if (id && sales.some((s) => s.id === id)) setSelectedId(id);
  }, [loading, sales]);
  function open(s: Sale) {
    setSelectedId(s.id);
    setConfirming(false);
    setEditing(false);
    setReference("");
    setError("");
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await request("/api/sales", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          lead_id: Number(form.lead_id),
          course_id: Number(form.course_id),
          details: enrollmentPayload(enrollment),
        }),
      });
      setForm(initial());
      setEnrollment({ ...emptyEnrollment(), enrolled_on: today() });
      await load();
      setShowCreate(false);
      setInfo(
        "Venta pendiente registrada. Abrila para revisar y confirmar el pago.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function confirm(e: FormEvent, id: number) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await request<Sale>(`/api/sales/${id}/confirm`, {
        method: "POST",
        body: JSON.stringify({ reference }),
      });
      setConfirming(false);
      setReference("");
      await load();
      setInfo(
        result.campus_enrollment?.status === "synced"
          ? "Pago confirmado e inscripción creada en el campus."
          : "Pago confirmado. La inscripción quedó pendiente; revisá su estado.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function saveDetails(e: FormEvent, id: number) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request(`/api/sales/${id}/details`, {
        method: "PUT",
        body: JSON.stringify(enrollmentPayload(edit)),
      });
      await load();
      setEditing(false);
      setInfo("Datos de inscripción actualizados.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function retryCampus(id: number) {
    setBusy(true);
    setError("");
    try {
      const result = await request<Sale>(`/api/campus/sales/${id}/retry`, {
        method: "POST",
      });
      await load();
      setInfo(
        result.campus_enrollment?.status === "synced"
          ? "Inscripción confirmada por el campus."
          : "La inscripción sigue pendiente. Revisá el mensaje de la venta.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function verifyCampus(id: number) {
    setBusy(true);
    setError("");
    try {
      const result = await request<Sale>(`/api/campus/sales/${id}/verify`, {
        method: "POST",
      });
      await load();
      setInfo(
        result.campus_enrollment?.verification?.status === "verified"
          ? "Alumno, curso y comisión comprobados en el campus."
          : "La inscripción se conserva. Revisá su verificación.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const selectedCourse = courses.find((c) => c.id === Number(form.course_id)),
    selected = sales.find((s) => s.id === selectedId),
    selectedLead = leads.find((l) => l.id === selected?.lead_id),
    selectedProgram = courses.find((c) => c.id === selected?.course_id);
  const fullName = (s: Sale) => {
    const l = leads.find((l) => l.id === s.lead_id);
    return l ? `${l.first_name} ${l.last_name}` : `Lead #${s.lead_id}`;
  };
  const needsReview = (s: Sale) =>
    s.campus_enrollment?.status === "blocked" ||
    s.campus_enrollment?.verification?.status === "blocked";
  const filtered = sales.filter((s) => {
    const l = leads.find((l) => l.id === s.lead_id),
      c = courses.find((c) => c.id === s.course_id);
    return (
      `${s.id} ${s.payment_reference} ${l?.first_name || ""} ${l?.last_name || ""} ${l?.email || ""} ${s.details?.document_number || ""} ${s.details?.enrollment_email || ""} ${s.details?.cohort_name || ""} ${c?.name || ""}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (filter === "all" ||
        (filter === "review" ? needsReview(s) : s.status === filter))
    );
  });
  const pages = Math.max(1, Math.ceil(filtered.length / 10)),
    safePage = Math.min(page, pages),
    visible = filtered.slice((safePage - 1) * 10, safePage * 10);
  return (
    <section>
      <PageHeader
        eyebrow="Decisiones que se convierten en comienzos"
        title="Ventas e inscripciones"
        description="Del pago al campus. Todo el recorrido del nuevo alumno, en un lugar."
        actions={
          <>
            {allowed(permissions, "courses.manage") && (
              <Link className="btn-secondary" href="/campus">
                <PlugZap size={15} />
                Conexión Campus
              </Link>
            )}
            {canCreate && (
              <button
                className="btn"
                onClick={() => {
                  setError("");
                  setInfo("");
                  setShowCreate(true);
                }}
              >
                <Plus size={16} />
                Registrar venta
              </button>
            )}
          </>
        }
      />
      {error && !selected && !showCreate && <Alert>{error}</Alert>}
      {info && !selected && <Alert kind="success">{info}</Alert>}
      <div className="metrics-grid">
        <Metric
          label="Ventas confirmadas"
          value={loading ? "—" : (summary?.confirmed ?? 0)}
          hint="Pagos confirmados manualmente"
          icon={Receipt}
          tone="green"
        />
        <Metric
          label="Pendientes de pago"
          value={loading ? "—" : (summary?.pending ?? 0)}
          hint="Por revisar y confirmar"
          icon={Clock3}
          tone="peach"
        />
        <Metric
          label="Inscripciones en campus"
          value={
            loading
              ? "—"
              : sales.filter((s) => s.campus_enrollment?.status === "synced")
                  .length
          }
          hint="Alumno inscripto correctamente"
          icon={GraduationCap}
        />
        <Metric
          label="Necesitan revisión"
          value={loading ? "—" : sales.filter(needsReview).length}
          hint="Casos que requieren una decisión"
          icon={AlertTriangle}
          tone="amber"
        />
      </div>
      {summary && Object.keys(summary.totals_by_currency).length > 0 && (
        <div className="sales-totals-bar">
          <span>
            <CreditCard size={15} />
            Importes registrados
          </span>
          <div>
            {Object.entries(summary.totals_by_currency).map(([currency, x]) => (
              <p key={currency}>
                <strong>{money(x.confirmed, currency)}</strong>
                <span>confirmado</span>
                <span className="sales-pending-amount">
                  {money(x.pending, currency)} pendiente
                </span>
              </p>
            ))}
          </div>
        </div>
      )}
      <div className="tabs" aria-label="Filtrar ventas">
        {[
          ["all", "Todas", sales.length],
          ["pending", "Pendientes", summary?.pending || 0],
          ["confirmed", "Confirmadas", summary?.confirmed || 0],
          ["review", "Revisar campus", sales.filter(needsReview).length],
        ].map(([k, label, n]) => (
          <button
            key={k}
            className={filter === k ? "active" : ""}
            onClick={() => setFilter(String(k))}
            aria-pressed={filter === k}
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
          placeholder="Persona, curso, DNI o referencia…"
        />
        <p className="panel-note hide-on-mobile">
          Los estados del campus se actualizan automáticamente
        </p>
      </div>
      <div className="card table-panel">
        {loading ? (
          <Loading label="Reuniendo tus ventas…" />
        ) : !filtered.length ? (
          <EmptyState
            title="No hay ventas en esta vista"
            description="Registrá una nueva venta o ajustá los filtros para encontrarla."
            icon={Receipt}
          />
        ) : (
          <>
            <div className="desktop-records table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Persona / Venta</th>
                    <th>Programa</th>
                    <th>Importe</th>
                    <th>Pago</th>
                    <th>Campus</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {visible.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <div className="person-cell">
                          <Avatar name={fullName(s)} />
                          <div>
                            <strong>{fullName(s)}</strong>
                            <small>Venta #{s.id}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="course-name">
                          {courses.find((c) => c.id === s.course_id)?.name ||
                            `Curso #${s.course_id}`}
                        </span>
                        {s.details?.cohort_name && (
                          <span className="block text-[10px] text-[#646872] mt-1">
                            {s.details.cohort_name}
                          </span>
                        )}
                      </td>
                      <td>
                        <span className="sale-amount">
                          {money(s.amount, s.currency)}
                        </span>
                      </td>
                      <td>
                        <Badge
                          tone={s.status === "confirmed" ? "green" : "amber"}
                          dot
                        >
                          {s.status === "confirmed"
                            ? "Confirmado"
                            : "Pendiente"}
                        </Badge>
                      </td>
                      <td>
                        <CampusBadge sale={s} />
                      </td>
                      <td>
                        <button
                          className="table-button"
                          onClick={() => open(s)}
                          aria-label={`Abrir venta ${s.id}`}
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
              {visible.map((s) => (
                <article className="record-card" key={s.id}>
                  <div className="record-top">
                    <div className="person-cell">
                      <Avatar name={fullName(s)} />
                      <div>
                        <strong>{fullName(s)}</strong>
                        <small>
                          Venta #{s.id} ·{" "}
                          {s.status === "confirmed"
                            ? "Pago confirmado"
                            : "Pago pendiente"}
                        </small>
                      </div>
                    </div>
                    <span className="sale-amount">
                      {money(s.amount, s.currency)}
                    </span>
                  </div>
                  <p className="record-course">
                    {courses.find((c) => c.id === s.course_id)?.name ||
                      `Curso #${s.course_id}`}
                  </p>
                  <div className="record-bottom">
                    <CampusBadge sale={s} />
                    <button className="table-button" onClick={() => open(s)}>
                      Ver venta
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
              ? `${(safePage - 1) * 10 + 1}–${Math.min(safePage * 10, filtered.length)} de ${filtered.length} ventas`
              : "0 ventas"}
          </span>
          <div className="flex items-center gap-2">
            <button
              className="icon-button !h-7 !w-7"
              disabled={safePage === 1}
              onClick={() => setPage(safePage - 1)}
              aria-label="Página anterior"
            >
              <ChevronLeft size={15} />
            </button>
            <span>
              {safePage} / {pages}
            </span>
            <button
              className="icon-button !h-7 !w-7"
              disabled={safePage >= pages}
              onClick={() => setPage(safePage + 1)}
              aria-label="Página siguiente"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
      <Dialog
        open={showCreate && canCreate}
        onClose={() => {
          if (!busy) setShowCreate(false);
        }}
        size="wide"
        title="Registrar una venta"
        description="Primero registramos la operación. El pago se confirma después de revisarlo."
      >
        {error && <Alert>{error}</Alert>}
        <form onSubmit={submit}>
          <FormSection title="01 · Persona y programa">
            <label>
              Lead
              <select
                aria-label="Lead"
                className="input"
                required
                value={form.lead_id}
                onChange={(e) => {
                  const l = leads.find((l) => l.id === Number(e.target.value));
                  setForm({
                    ...form,
                    lead_id: e.target.value,
                    course_id: l?.course_id ? String(l.course_id) : "",
                  });
                  setEnrollment({
                    ...emptyEnrollment(),
                    enrollment_email: l?.email || "",
                    enrolled_on: today(),
                  });
                }}
              >
                <option value="">Seleccionar persona…</option>
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.first_name} {l.last_name} · {l.email}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Programa
              <select
                aria-label="Programa"
                className="input"
                required
                value={form.course_id}
                onChange={(e) => {
                  setForm({ ...form, course_id: e.target.value });
                  setEnrollment({ ...enrollment, cohort_id: "" });
                }}
              >
                <option value="">Seleccionar programa…</option>
                {courses
                  .filter((c) => c.active)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.currency})
                    </option>
                  ))}
              </select>
            </label>
          </FormSection>
          <FormSection title="02 · Datos de inscripción">
            <EnrollmentFields
              form={enrollment}
              onChange={setEnrollment}
              cohorts={cohorts}
              courseId={Number(form.course_id)}
              currency={selectedCourse?.currency || ""}
            />
          </FormSection>
          <FormSection title="03 · Registro del pago">
            <label>
              Importe total ({selectedCourse?.currency || "moneda del curso"})
              <input
                className="input"
                type="number"
                min="0.01"
                max="9999999999.99"
                step="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
              <span className="field-help">
                Incluí la matrícula, si corresponde. No se suma dos veces.
              </span>
            </label>
            <label>
              Referencia única
              <input
                className="input"
                maxLength={255}
                required
                placeholder="Comprobante o referencia"
                value={form.payment_reference}
                onChange={(e) =>
                  setForm({ ...form, payment_reference: e.target.value })
                }
              />
            </label>
          </FormSection>
          <div className="form-footer">
            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={() => setShowCreate(false)}
            >
              Cancelar
            </button>
            <button disabled={busy} className="btn">
              {busy ? "Registrando…" : "Registrar pendiente"}
              <ArrowRight size={15} />
            </button>
          </div>
        </form>
      </Dialog>
      <Dialog
        open={Boolean(selected)}
        onClose={() => {
          if (!busy) {
            setSelectedId(null);
            setError("");
            setInfo("");
          }
        }}
        size="drawer"
        title={selected ? `Venta #${selected.id}` : "Detalle de venta"}
        description="El recorrido de la inscripción"
      >
        {selected && (
          <>
            {error && <Alert>{error}</Alert>}
            {info && <Alert kind="success">{info}</Alert>}
            <div className="detail-hero">
              <Avatar name={fullName(selected)} size="lg" />
              <div>
                <h3>{fullName(selected)}</h3>
                <p>{selectedProgram?.name || `Curso #${selected.course_id}`}</p>
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <Badge
                    tone={selected.status === "confirmed" ? "green" : "amber"}
                    dot
                  >
                    {selected.status === "confirmed"
                      ? "Pago confirmado"
                      : "Pago pendiente"}
                  </Badge>
                  <span className="text-sm font-semibold text-[#626878]">
                    {money(selected.amount, selected.currency)}
                  </span>
                </div>
              </div>
            </div>
            {selected.status === "confirmed" && (
              <div
                className={`sale-detail-status ${selected.campus_enrollment?.status !== "synced" ? "needs-review" : ""}`}
              >
                <h3>
                  {selected.campus_enrollment?.status === "synced" ? (
                    <CheckCircle2 size={18} />
                  ) : (
                    <Clock3 size={18} />
                  )}{" "}
                  {selected.campus_enrollment
                    ? campusStates[selected.campus_enrollment.status] ||
                      selected.campus_enrollment.status
                    : "Inscripción sin solicitar"}
                </h3>
                {selected.campus_enrollment && (
                  <>
                    <p>
                      {selected.campus_enrollment.email} ·{" "}
                      {selected.campus_enrollment.attempts} intentos
                      {selected.campus_enrollment.campus_course_id
                        ? ` · Curso campus #${selected.campus_enrollment.campus_course_id}`
                        : ""}
                    </p>
                    {selected.campus_enrollment.error && (
                      <p>{selected.campus_enrollment.error}</p>
                    )}
                    {selected.campus_enrollment.status === "synced" && (
                      <p>
                        Alumno #{selected.campus_enrollment.campus_user_id} ·
                        Inscripción #
                        {selected.campus_enrollment.campus_enrollment_id}.{" "}
                        {selected.campus_enrollment.student_created
                          ? "Se creó una cuenta nueva."
                          : "Se reutilizó la cuenta del alumno."}
                      </p>
                    )}
                    {selected.campus_enrollment.status === "retry" && (
                      <p>
                        Próximo intento:{" "}
                        {new Date(
                          selected.campus_enrollment.next_attempt_at,
                        ).toLocaleString("es-AR")}
                      </p>
                    )}
                    {selected.campus_enrollment.status === "synced" &&
                      canManage && (
                        <CampusVerification
                          enrollment={selected.campus_enrollment}
                          busy={busy}
                          onVerify={() => void verifyCampus(selected.id)}
                        />
                      )}
                  </>
                )}
                {canManage &&
                  selected.campus_enrollment?.status !== "synced" && (
                    <button
                      disabled={busy}
                      type="button"
                      className="btn-secondary btn-small mt-3"
                      onClick={() => void retryCampus(selected.id)}
                    >
                      {selected.campus_enrollment
                        ? "Reintentar inscripción"
                        : "Solicitar inscripción"}
                    </button>
                  )}
              </div>
            )}
            {editing ? (
              <form onSubmit={(e) => void saveDetails(e, selected.id)}>
                <FormSection title="Editar datos de inscripción">
                  <EnrollmentFields
                    lockCampusIdentity={Boolean(
                      selected.campus_enrollment &&
                      (selected.campus_enrollment.attempts > 0 ||
                        selected.campus_enrollment.status === "processing"),
                    )}
                    form={edit}
                    onChange={setEdit}
                    cohorts={cohorts}
                    courseId={selected.course_id}
                    currency={selected.currency}
                  />
                </FormSection>
                <div className="form-footer">
                  <button
                    className="btn-secondary"
                    type="button"
                    disabled={busy}
                    onClick={() => setEditing(false)}
                  >
                    Cancelar
                  </button>
                  <button className="btn" disabled={busy}>
                    {busy ? "Guardando…" : "Guardar inscripción"}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-[#61687a]">
                    Datos de la inscripción
                  </h3>
                  {(canManage ||
                    (allowed(permissions, "sales.own") &&
                      selected.status === "pending")) && (
                    <button
                      className="btn-ghost btn-small"
                      onClick={() => {
                        setEditing(true);
                        setConfirming(false);
                        setEdit({
                          ...enrollmentForm(selected.details),
                          ...(selected.campus_enrollment &&
                          selected.campus_enrollment.attempts > 0
                            ? {
                                enrollment_email:
                                  selected.campus_enrollment.email,
                              }
                            : {}),
                        });
                        setError("");
                      }}
                    >
                      <PencilLine size={13} />
                      Editar
                    </button>
                  )}
                </div>
                <dl className="detail-grid">
                  {[
                    [
                      "Documento",
                      selected.details?.document_number || "Sin completar",
                    ],
                    [
                      "Email",
                      selected.details?.enrollment_email ||
                        selectedLead?.email ||
                        "Sin completar",
                    ],
                    [
                      "Matrícula",
                      selected.details?.has_registration_fee == null
                        ? "Sin completar"
                        : selected.details.has_registration_fee
                          ? "Sí"
                          : "No",
                    ],
                    [
                      "Importe de matrícula",
                      selected.details?.has_registration_fee
                        ? money(
                            selected.details.registration_fee || 0,
                            selected.currency,
                          )
                        : "No corresponde",
                    ],
                    [
                      "Medio de pago",
                      selected.details?.payment_method
                        ? methods[selected.details.payment_method]
                        : "Sin completar",
                    ],
                    [
                      "Cuotas",
                      selected.details?.installments
                        ? String(selected.details.installments)
                        : "No corresponde",
                    ],
                    [
                      "Comisión de cursada",
                      selected.details?.cohort_name || "Sin completar",
                    ],
                    [
                      "Fecha de inscripción",
                      selected.details?.enrolled_on
                        ? selected.details.enrolled_on
                            .split("-")
                            .reverse()
                            .join("/")
                        : "Sin completar",
                    ],
                    ["Referencia de pago", selected.payment_reference],
                  ].map(([key, value]) => (
                    <div key={key}>
                      <dt>{key}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
            {selected.status === "pending" &&
              canManage &&
              !editing &&
              (confirming ? (
                <form onSubmit={(e) => void confirm(e, selected.id)}>
                  <FormSection title="Confirmar el pago">
                    <label className="sm:col-span-2">
                      Referencia del comprobante
                      <input
                        className="input"
                        value={reference}
                        required
                        onChange={(e) => setReference(e.target.value)}
                        placeholder="Ingresá la referencia para confirmar"
                      />
                    </label>
                  </FormSection>
                  <CampusPreflight saleId={selected.id} />
                  <div className="form-footer">
                    <button
                      type="button"
                      disabled={busy}
                      className="btn-secondary"
                      onClick={() => setConfirming(false)}
                    >
                      Volver
                    </button>
                    <button disabled={busy} className="btn">
                      <ShieldCheck size={15} />
                      {busy ? "Confirmando…" : "Confirmar pago"}
                    </button>
                  </div>
                </form>
              ) : (
                <div>
                  <Alert kind="info">
                    Confirmá únicamente después de comprobar el pago. La
                    inscripción al campus se solicita al confirmar.
                  </Alert>
                  <button
                    className="btn w-full"
                    onClick={() => {
                      setConfirming(true);
                      setReference("");
                    }}
                  >
                    <ShieldCheck size={16} />
                    Revisar y confirmar pago
                  </button>
                </div>
              ))}
            {selected.campus_enrollment?.status === "synced" && (
              <p className="panel-note mt-5">
                La contraseña se define desde la administración del campus. No
                se envían correos de acceso automáticamente.
              </p>
            )}
          </>
        )}
      </Dialog>
    </section>
  );
}
