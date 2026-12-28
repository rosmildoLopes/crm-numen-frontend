"use client";
import { FormEvent, useEffect, useState } from "react";
import { request, Lead } from "@/lib/api";
import LeadSelect from "@/components/LeadSelect";
import {
  Preference,
  Enrollment,
  enrollmentStates,
  mailStates,
} from "@/lib/sequences";
const consents: Record<string, string> = {
  unknown: "Sin autorización registrada",
  granted: "Autorización registrada",
  withdrawn: "Autorización retirada",
};
export default function Preferences() {
  const [leads, setLeads] = useState<Lead[]>([]),
    [id, setId] = useState(""),
    [preference, setPreference] = useState<Preference | null>(null),
    [enrollments, setEnrollments] = useState<Enrollment[]>([]),
    [catalog, setCatalog] = useState<
      { id: number; name: string; step_count: number }[]
    >([]),
    [sequenceId, setSequenceId] = useState(""),
    [editable, setEditable] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [info, setInfo] = useState(""),
    [form, setForm] = useState({
      consent: "unknown",
      blocked: false,
      source: "",
      evidence: "",
    });
  useEffect(() => {
    Promise.all([
      request<Lead[]>("/api/leads"),
      request<string[]>("/api/auth/permissions"),
      request<typeof catalog>("/api/sequences-catalog"),
    ])
      .then(([l, p, c]) => {
        setLeads(l);
        setEditable(
          p.includes("*") ||
            p.includes("leads.manage") ||
            p.includes("leads.own"),
        );
        setCatalog(c);
      })
      .catch((e) => setError(e.message));
    setId(new URLSearchParams(window.location.search).get("lead") || "");
  }, []);
  useEffect(() => {
    let ignore = false;
    setPreference(null);
    setEnrollments([]);
    setError("");
    setInfo("");
    setSequenceId("");
    if (id)
      Promise.all([
        request<Preference>(`/api/leads/${id}/email-preferences`),
        request<Enrollment[]>(`/api/leads/${id}/sequence-enrollments`),
      ])
        .then(([p, e]) => {
          if (ignore) return;
          setPreference(p);
          setForm({
            consent: p.consent,
            blocked: p.blocked,
            source: "",
            evidence: "",
          });
          setEnrollments(e);
        })
        .catch((e) => {
          if (!ignore) setError(e.message);
        });
    return () => {
      ignore = true;
    };
  }, [id]);
  async function refresh(leadId: string) {
    const [p, e] = await Promise.all([
      request<Preference>(`/api/leads/${leadId}/email-preferences`),
      request<Enrollment[]>(`/api/leads/${leadId}/sequence-enrollments`),
    ]);
    setPreference(p);
    setEnrollments(e);
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await request(`/api/leads/${id}/email-preferences`, {
        method: "PUT",
        body: JSON.stringify(form),
      });
      await refresh(id);
      setInfo("Preferencias guardadas para esta dirección de email.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function enroll() {
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await request(`/api/leads/${id}/sequence-enrollments`, {
        method: "POST",
        body: JSON.stringify({ sequence_id: Number(sequenceId) }),
      });
      await refresh(id);
      setInfo(
        "Interesado incorporado a la secuencia. Los mensajes se procesan cuando corre la automatización.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function stop(enrollmentId: number) {
    setBusy(true);
    try {
      await request(`/api/sequence-enrollments/${enrollmentId}/stop`, {
        method: "POST",
      });
      await refresh(id);
      setInfo("Seguimiento detenido.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <h1 className="text-3xl font-bold mb-2">Preferencias y seguimiento</h1>
      <p className="text-slate-500 mb-6">
        Autorizaciones, bloqueo de emails y secuencias de cada interesado.
      </p>
      {error && (
        <p className="text-red-700 mb-4" role="alert">
          {error}
        </p>
      )}
      {info && (
        <p className="text-indigo-700 mb-4" role="status">
          {info}
        </p>
      )}
      <fieldset disabled={busy} className="card mb-6">
        <LeadSelect leads={leads} value={id} onChange={setId} />
      </fieldset>
      {id && !preference && !error && <p>Cargando preferencias…</p>}
      {preference && (
        <>
          <form onSubmit={save} className="card space-y-4 mb-6">
            <h2 className="font-bold text-xl">{preference.email}</h2>
            <p className="text-sm text-slate-500">
              Estas preferencias se comparten entre todos los leads con el mismo
              email. Registrar una autorización no verifica por sí mismo cómo se
              obtuvo: dejá constancia del origen.
            </p>
            <p className="text-sm">
              Estado guardado: <strong>{consents[preference.consent]}</strong>
              {preference.blocked ? " · Emails bloqueados" : ""}
            </p>
            <fieldset disabled={busy || !editable} className="space-y-4">
              <label className="block">
                Autorización para secuencias
                <select
                  aria-label="Autorización para secuencias"
                  className="input mt-1"
                  value={form.consent}
                  onChange={(e) =>
                    setForm({ ...form, consent: e.target.value })
                  }
                >
                  {Object.entries(consents).map(([k, v]) => (
                    <option value={k} key={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={form.blocked}
                  onChange={(e) =>
                    setForm({ ...form, blocked: e.target.checked })
                  }
                />
                Bloquear todos los emails de esta dirección, incluidos
                bienvenida y seguimiento pendiente.
              </label>
              <label className="block">
                Origen del cambio
                <input
                  className="input mt-1"
                  required
                  maxLength={120}
                  value={form.source}
                  placeholder="Ej.: formulario de consulta, llamada del interesado"
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                />
              </label>
              <label className="block">
                Constancia de autorización o motivo
                <textarea
                  className="input min-h-24 mt-1"
                  maxLength={3000}
                  required={form.consent === "granted"}
                  value={form.evidence}
                  onChange={(e) =>
                    setForm({ ...form, evidence: e.target.value })
                  }
                />
              </label>
              {editable && (
                <button className="btn">Guardar preferencias</button>
              )}
            </fieldset>
            {preference.updated_at && (
              <p className="text-xs text-slate-500">
                Última actualización:{" "}
                {new Date(preference.updated_at).toLocaleString("es-AR")} ·{" "}
                {preference.source}
              </p>
            )}
          </form>
          <div className="card mb-6">
            <h2 className="font-bold text-xl mb-3">
              Incorporar a una secuencia
            </h2>
            <p className="text-sm text-slate-500 mb-4">
              Requiere autorización guardada, sin bloqueo y estado Recibido o
              Pendiente. Solo se admite una secuencia en curso por email. Si el
              interesado responde, compra o pide la baja, se detiene.
            </p>
            {editable && (
              <div className="flex flex-wrap gap-3">
                <select
                  aria-label="Secuencia activa"
                  className="input flex-1"
                  value={sequenceId}
                  disabled={busy}
                  onChange={(e) => setSequenceId(e.target.value)}
                >
                  <option value="">Elegir secuencia activa…</option>
                  {catalog.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.step_count} pasos
                    </option>
                  ))}
                </select>
                <button
                  className="btn"
                  disabled={
                    busy ||
                    !sequenceId ||
                    preference.consent !== "granted" ||
                    preference.blocked
                  }
                  onClick={enroll}
                >
                  Incorporar al seguimiento
                </button>
              </div>
            )}
            {!catalog.length && (
              <p className="text-sm mt-3">Todavía no hay secuencias activas.</p>
            )}
          </div>
          <div className="space-y-3 mb-7">
            {enrollments.map((e) => (
              <article key={e.id} className="card">
                <h3 className="font-bold">
                  {e.sequence_name} · {enrollmentStates[e.state]}
                </h3>
                <p className="text-sm text-slate-500 mt-2">
                  {e.reason ||
                    `Próximo paso ${e.next_position} desde ${new Date(e.next_due_at).toLocaleString("es-AR")}`}
                </p>
                {e.sequence_state === "paused" && e.state === "active" && (
                  <p className="text-amber-700 text-sm">
                    Secuencia pausada: los mensajes quedan retenidos.
                  </p>
                )}
                {e.messages.map((m) => (
                  <p key={m.outbox_id} className="text-sm mt-2">
                    Paso {m.position}: {mailStates[m.status] || m.status}
                  </p>
                ))}
                {e.state === "active" && editable && (
                  <button
                    className="btn-secondary mt-3"
                    disabled={busy}
                    onClick={() => stop(e.id)}
                  >
                    Detener seguimiento
                  </button>
                )}
              </article>
            ))}
          </div>
          <h2 className="font-bold text-xl mb-3">Historial de preferencias</h2>
          <div className="card space-y-3">
            {preference.history.map((h) => (
              <p className="text-sm border-b pb-3" key={h.id}>
                {new Date(h.created_at).toLocaleString("es-AR")} ·{" "}
                {consents[h.consent]}
                {h.blocked ? " · Bloqueado" : ""} · {h.source}
              </p>
            ))}
            {!preference.history.length && <p>No hay cambios registrados.</p>}
          </div>
        </>
      )}
    </section>
  );
}
