"use client";
import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { request, Lead } from "@/lib/api";
import LeadSelect from "@/components/LeadSelect";
import FreeAutomationPanel from "@/components/FreeAutomationPanel";
type Status = {
  rules_available: boolean;
  ai_available: boolean;
  daily_call_limit: number;
};
type Result = {
  summary: string;
  suggested_reply: string;
  next_action: string;
  needs_human: boolean;
};
type Plan = {
  id: number;
  lead_id: number;
  mode: string;
  status: string;
  result: Partial<Result>;
  error: string;
  task_id: number | null;
};
const states: Record<string, string> = {
  preparing: "Preparando",
  prepared: "Para revisar",
  applied: "Aplicado",
  dismissed: "Descartado",
  failed: "Falló la preparación",
  applying: "Aplicando",
};
export default function Workflows() {
  const [leads, setLeads] = useState<Lead[]>([]),
    [plans, setPlans] = useState<Plan[]>([]),
    [status, setStatus] = useState<Status | null>(null);
  const [id, setId] = useState(""),
    [text, setText] = useState(""),
    [mode, setMode] = useState("rules"),
    [consent, setConsent] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [info, setInfo] = useState("");
  const last = useRef<{ body: string; key: string } | null>(null);
  async function refresh() {
    const [l, p, s] = await Promise.all([
      request<Lead[]>("/api/leads"),
      request<Plan[]>("/api/workflows/plans"),
      request<Status>("/api/workflows/status"),
    ]);
    setLeads(l);
    setPlans(p);
    setStatus(s);
  }
  useEffect(() => {
    refresh().catch((e) => setError(e.message));
  }, []);
  async function action(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await work();
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function prepare(e: FormEvent) {
    e.preventDefault();
    void action(async () => {
      const body = {
        lead_id: Number(id),
        text,
        mode,
        share_data: mode === "ai" && consent,
      };
      const serialized = JSON.stringify(body);
      if (!last.current || last.current.body !== serialized)
        last.current = { body: serialized, key: crypto.randomUUID() };
      const p = await request<Plan>("/api/workflows/plans", {
        method: "POST",
        body: JSON.stringify({ ...body, request_key: last.current.key }),
      });
      setInfo(
        p.status === "prepared"
          ? "Plan preparado. Revisalo antes de aplicarlo."
          : "La solicitud ya está registrada. Consultá el historial.",
      );
    });
  }
  return (
    <section>
      <h1 className="text-3xl font-bold mb-2">Automatismos comerciales</h1>
      <p className="text-slate-500 mb-6">
        Prepará el seguimiento de una consulta y aplicá sus acciones internas en
        un solo paso.
      </p>
      {error && (
        <p role="alert" className="text-red-700 mb-4">
          {error}
        </p>
      )}
      {info && (
        <p role="status" className="text-indigo-700 mb-4">
          {info}
        </p>
      )}
      <FreeAutomationPanel />
      <div className="card mb-6 space-y-3">
        <p>
          <strong>Primer flujo: consulta → plan → tarea y aviso.</strong> Al
          aprobar un plan, se guarda una nota con el resumen y el borrador, se
          crea o reutiliza una tarea pendiente y se notifica al responsable.
        </p>
        <p>
          {status?.ai_available
            ? "IA disponible. Cada análisis utiliza la cuota diaria existente."
            : status
              ? "IA pendiente de configuración. La preparación por reglas ya está disponible y no utiliza un modelo de IA."
              : "Comprobando disponibilidad…"}
        </p>
        <p className="text-sm text-slate-500">
          Los borradores quedan sin enviar. Los pagos y las inscripciones se
          gestionan desde Ventas. Si no hay asesor asignado, la tarea queda a tu
          cargo.
        </p>
        <button
          className="btn-secondary"
          disabled={busy}
          onClick={() =>
            void action(async () => {
              const r = await request<{ items: Plan[] }>(
                "/api/workflows/intake-batch",
                { method: "POST" },
              );
              setInfo(
                `Se prepararon ${r.items.length} planes nuevos por reglas, pendientes de revisión. El lote procesa hasta 25 consultas por vez y requiere permiso de gestión de leads.`,
              );
            })
          }
        >
          Preparar consultas nuevas por lote
        </button>
      </div>
      <form onSubmit={prepare} className="card mb-6">
        <fieldset disabled={busy} className="space-y-4">
          <h2 className="text-xl font-bold">Preparar un seguimiento</h2>
          <LeadSelect
            leads={leads.filter(
              (l) => !["compro", "no_compro"].includes(l.status),
            )}
            value={id}
            onChange={setId}
          />
          <label className="block">
            Preparación
            <select
              aria-label="Preparación"
              className="input mt-1"
              value={mode}
              onChange={(e) => {
                setMode(e.target.value);
                setConsent(false);
              }}
            >
              <option value="rules">Por reglas · sin IA</option>
              <option value="ai" disabled={!status?.ai_available}>
                Análisis con IA
              </option>
            </select>
          </label>
          <label className="block">
            Consulta del interesado
            <textarea
              className="input mt-1 min-h-32"
              maxLength={12000}
              required={mode === "ai"}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ingresá la consulta que querés preparar."
            />
          </label>
          {mode === "rules" && (
            <p className="text-sm text-slate-500">
              Las reglas usan el curso registrado para armar un borrador básico.
              El texto de la consulta no se interpreta automáticamente.
            </p>
          )}
          {mode === "ai" && (
            <label className="flex gap-3">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              Autorizo enviar a OpenAI el texto ingresado, el estado del lead y
              los datos de su curso. Revisé la información antes de compartirla.
              Máximo {status?.daily_call_limit} solicitudes por usuario por día
              UTC.
            </label>
          )}
          <button
            className="btn"
            disabled={
              busy ||
              !id ||
              (mode === "ai" && (!consent || !status?.ai_available))
            }
          >
            {busy ? "Procesando…" : "Preparar plan"}
          </button>
        </fieldset>
      </form>
      <h2 className="text-2xl font-bold mb-4">Historial y revisión</h2>
      {plans.length === 0 && (
        <p className="card">
          Todavía no preparaste planes. Elegí un lead o prepará las consultas
          nuevas por lote.
        </p>
      )}
      <div className="space-y-4">
        {plans.map((p) => (
          <article key={p.id} className="card space-y-3">
            <h3 className="font-bold">
              Plan #{p.id} ·{" "}
              {leads.find((l) => l.id === p.lead_id)?.first_name ||
                `Lead ${p.lead_id}`}{" "}
              · {states[p.status] || p.status}
            </h3>
            <p className="text-sm text-slate-500">
              {p.mode === "ai"
                ? "Generado con IA"
                : "Preparado por reglas, sin IA"}
              {p.task_id ? ` · Tarea #${p.task_id}` : ""}
            </p>
            {p.error && <p className="text-red-700">{p.error}</p>}
            {p.result.summary && (
              <>
                <p className="whitespace-pre-wrap">
                  <strong>Resumen: </strong>
                  {p.result.summary}
                </p>
                <p className="whitespace-pre-wrap">
                  <strong>Borrador sin enviar: </strong>
                  {p.result.suggested_reply}
                </p>
                <p className="whitespace-pre-wrap">
                  <strong>Próximo paso: </strong>
                  {p.result.next_action}
                </p>
              </>
            )}
            {p.status === "prepared" && (
              <div className="flex flex-wrap gap-3">
                <button
                  disabled={busy}
                  className="btn"
                  onClick={() =>
                    void action(async () => {
                      await request(`/api/workflows/plans/${p.id}/apply`, {
                        method: "POST",
                      });
                      setInfo(
                        "Plan aplicado: nota guardada, tarea preparada y aviso al responsable.",
                      );
                      window.dispatchEvent(
                        new Event("numen-notifications-changed"),
                      );
                    })
                  }
                >
                  Revisado · aplicar acciones
                </button>
                <button
                  disabled={busy}
                  className="btn-secondary"
                  onClick={() =>
                    void action(async () => {
                      await request(`/api/workflows/plans/${p.id}/dismiss`, {
                        method: "POST",
                      });
                      setInfo("Plan descartado sin crear tareas ni notas.");
                    })
                  }
                >
                  Descartar
                </button>
              </div>
            )}
            {p.status === "applied" && (
              <div className="flex gap-4">
                <Link className="underline" href="/tareas">
                  Ver tareas
                </Link>
                <Link className="underline" href="/leads">
                  Ver leads
                </Link>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
