"use client";
import { FormEvent, useEffect, useState } from "react";
import { request, Lead, LibraryTemplate } from "@/lib/api";
import LeadSelect from "@/components/LeadSelect";
import {
  Sequence,
  Step,
  Enrollment,
  sequenceStates,
  enrollmentStates,
  mailStates,
} from "@/lib/sequences";
type Listing = {
  public_url_configured: boolean;
  public_url: string;
  items: Sequence[];
};
const blank = () => ({
  name: "",
  description: "",
  steps: [
    {
      delay_hours: 0,
      subject: "Hola {first_name}",
      body: "Hola {first_name}, queremos acompañarte con tu consulta sobre {course_name}.",
    },
  ] as Step[],
});
export default function Sequences() {
  const [library, setLibrary] = useState<LibraryTemplate[]>([]);
  const [data, setData] = useState<Listing | null>(null),
    [selected, setSelected] = useState<Sequence | null>(null),
    [form, setForm] = useState(blank()),
    [enrollments, setEnrollments] = useState<Enrollment[]>([]),
    [leads, setLeads] = useState<Lead[]>([]),
    [previewLead, setPreviewLead] = useState(""),
    [preview, setPreview] = useState<Step[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [info, setInfo] = useState("");
  async function load() {
    try {
      const [d, e] = await Promise.all([
        request<Listing>("/api/sequences"),
        request<Enrollment[]>("/api/sequence-enrollments"),
      ]);
      setData(d);
      setEnrollments(e);
      return d;
    } catch (e) {
      setError((e as Error).message);
      return null;
    }
  }
  useEffect(() => {
    request<LibraryTemplate[]>("/api/mail-library")
      .then((x) => setLibrary(x.filter((t) => t.active)))
      .catch(() => {});
    load();
    request<Lead[]>("/api/leads")
      .then(setLeads)
      .catch((e) => setError(e.message));
  }, []);
  function select(s: Sequence | null) {
    setSelected(s);
    setForm(
      s
        ? {
            name: s.name,
            description: s.description,
            steps: s.steps.map((x) => ({ ...x })),
          }
        : blank(),
    );
    setPreview([]);
    setError("");
    setInfo("");
  }
  function step(index: number, key: keyof Step, value: string | number) {
    setForm({
      ...form,
      steps: form.steps.map((s, i) =>
        i === index ? { ...s, [key]: value } : s,
      ),
    });
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const s = await request<Sequence>(
        selected ? `/api/sequences/${selected.id}` : "/api/sequences",
        { method: selected ? "PUT" : "POST", body: JSON.stringify(form) },
      );
      await load();
      select(s);
      setInfo("Secuencia guardada. Revisá la vista previa antes de activarla.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function state(s: Sequence, value: string) {
    setBusy(true);
    setError("");
    try {
      const updated = await request<Sequence>(`/api/sequences/${s.id}/state`, {
        method: "PATCH",
        body: JSON.stringify({ state: value }),
      });
      await load();
      if (selected?.id === s.id) setSelected(updated);
      setInfo(
        value === "paused"
          ? "Secuencia pausada. Los mensajes pendientes quedan retenidos."
          : "Estado actualizado.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function showPreview() {
    if (!selected) return;
    setBusy(true);
    try {
      setPreview(
        await request<Step[]>(
          `/api/sequences/${selected.id}/preview?lead_id=${previewLead}`,
        ),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <div className="flex flex-wrap justify-between gap-4 mb-6">
        <div>
          <h2 className="text-3xl font-bold">Secuencias de seguimiento</h2>
          <p className="text-slate-500 mt-2">
            Emails por etapas, con autorización y baja individual.
          </p>
        </div>
        <button onClick={() => select(null)} className="btn-secondary">
          Nueva secuencia
        </button>
      </div>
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
      {data && !data.public_url_configured && (
        <div className="card mb-6 !border-amber-300">
          <p className="font-bold">Falta configurar el enlace de baja</p>
          <p className="text-sm mt-2">
            Podés crear borradores y previsualizarlos. Para activarlos,
            configurá PUBLIC_CRM_URL en el backend y reinicialo. En pruebas
            locales puede ser http://localhost:3000. Para envíos reales debe ser
            accesible a los destinatarios.
          </p>
        </div>
      )}
      <div className="grid xl:grid-cols-[minmax(220px,1fr)_minmax(0,2fr)] gap-5">
        <div className="space-y-3">
          {data?.items.map((s) => (
            <article
              className={`card ${selected?.id === s.id ? "!border-indigo-400" : ""}`}
              key={s.id}
            >
              <button onClick={() => select(s)} className="text-left w-full">
                <h2 className="font-bold">{s.name}</h2>
                <p className="text-sm text-slate-500 mt-1">
                  {sequenceStates[s.state]} · {s.steps.length} pasos
                </p>
                <p className="text-sm mt-2">
                  {s.enrollments.active || 0} en curso ·{" "}
                  {s.enrollments.completed || 0} completas ·{" "}
                  {s.enrollments.stopped || 0} detenidas
                </p>
              </button>
              <div className="flex gap-2 mt-4">
                {s.state === "active" ? (
                  <button
                    disabled={busy}
                    className="btn-secondary"
                    onClick={() => state(s, "paused")}
                  >
                    Pausar
                  </button>
                ) : (
                  <button
                    disabled={busy || !data.public_url_configured}
                    className="btn"
                    onClick={() => state(s, "active")}
                  >
                    {s.state === "paused" ? "Reanudar" : "Activar"}
                  </button>
                )}
              </div>
            </article>
          ))}
          {data && !data.items.length && (
            <p className="text-slate-500">Creá la primera secuencia.</p>
          )}
        </div>
        <div>
          <form onSubmit={save} className="card">
            <h2 className="text-xl font-bold mb-4">
              {selected ? selected.name : "Nueva secuencia"}
            </h2>
            {selected && !selected.editable && (
              <p className="text-amber-700 text-sm mb-4">
                Ya tiene participantes. Los pasos quedan protegidos para
                conservar el historial; podés crear una nueva secuencia con otra
                versión.
              </p>
            )}
            <fieldset
              disabled={busy || Boolean(selected && !selected.editable)}
              className="space-y-4"
            >
              <label className="block">
                Nombre
                <input
                  className="input mt-1"
                  value={form.name}
                  maxLength={160}
                  required
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
              <label className="block">
                Descripción
                <textarea
                  className="input mt-1"
                  value={form.description}
                  maxLength={3000}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </label>
              <p className="text-sm text-slate-500">
                Variables: {"{first_name}"}, {"{last_name}"}, {"{course_name}"}.
                El enlace de baja se agrega automáticamente. El primer plazo
                cuenta desde la inscripción; los siguientes desde la aceptación
                del email anterior por SMTP.
              </p>
              {form.steps.map((s, i) => (
                <div className="border rounded-xl p-4 space-y-3" key={i}>
                  <h3 className="font-bold">Paso {i + 1}</h3>
                  <label className="block">
                    Usar una plantilla guardada
                    <select
                      aria-label="Usar una plantilla guardada"
                      className="input mt-1"
                      value=""
                      onChange={(e) => {
                        const t = library.find(
                          (t) => t.id === Number(e.target.value),
                        );
                        if (t)
                          setForm({
                            ...form,
                            steps: form.steps.map((step, j) =>
                              j === i
                                ? { ...step, subject: t.subject, body: t.body }
                                : step,
                            ),
                          });
                      }}
                    >
                      <option value="">Seleccionar para copiar texto…</option>
                      {library.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    {i === 0
                      ? "Horas desde la inscripción"
                      : "Horas desde el paso anterior"}
                    <input
                      className="input mt-1"
                      type="number"
                      min={i === 0 ? 0 : 1}
                      max={720}
                      required
                      value={s.delay_hours}
                      onChange={(e) =>
                        step(i, "delay_hours", Number(e.target.value))
                      }
                    />
                  </label>
                  <label className="block">
                    Asunto
                    <input
                      className="input mt-1"
                      value={s.subject}
                      maxLength={255}
                      required
                      onChange={(e) => step(i, "subject", e.target.value)}
                    />
                  </label>
                  <label className="block">
                    Mensaje
                    <textarea
                      className="input min-h-32 mt-1"
                      value={s.body}
                      maxLength={20000}
                      required
                      onChange={(e) => step(i, "body", e.target.value)}
                    />
                  </label>
                  {form.steps.length > 1 && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() =>
                        setForm({
                          ...form,
                          steps: form.steps.filter((_, j) => j !== i),
                        })
                      }
                    >
                      Quitar paso
                    </button>
                  )}
                </div>
              ))}
              <div className="flex gap-3 flex-wrap">
                {form.steps.length < 8 && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() =>
                      setForm({
                        ...form,
                        steps: [
                          ...form.steps,
                          {
                            delay_hours: 24,
                            subject: "Tu consulta sobre {course_name}",
                            body: "Hola {first_name}, ¿querés que te ayudemos con alguna duda?",
                          },
                        ],
                      })
                    }
                  >
                    Agregar paso
                  </button>
                )}
                <button className="btn">Guardar secuencia</button>
              </div>
            </fieldset>
          </form>
          {selected && (
            <div className="card mt-5">
              <h2 className="font-bold mb-3">
                Vista previa de los pasos guardados
              </h2>
              <LeadSelect
                leads={leads}
                value={previewLead}
                onChange={setPreviewLead}
              />
              <button
                disabled={busy || !previewLead}
                className="btn-secondary mt-3"
                onClick={showPreview}
              >
                Ver mensajes sin enviar
              </button>
              {preview.map((s, i) => (
                <article className="border-t mt-4 pt-4" key={i}>
                  <h3 className="font-bold">
                    Paso {i + 1}: {s.subject}
                  </h3>
                  <p className="whitespace-pre-wrap text-sm mt-2">{s.body}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
      <h2 className="text-xl font-bold mt-9 mb-4">Participaciones recientes</h2>
      <p className="text-sm text-slate-500 mb-4">
        Inscribí a los interesados desde Preferencias y seguimiento. Se muestra
        hasta 500 participaciones. Una pausa conserva la cola; una baja o
        respuesta detiene la participación.
      </p>
      <div className="space-y-3">
        {enrollments.map((e) => (
          <article key={e.id} className="card">
            <h3 className="font-bold">
              {e.lead_name} · {e.sequence_name}
            </h3>
            <p className="text-sm mt-2">
              {enrollmentStates[e.state]} · Secuencia{" "}
              {sequenceStates[e.sequence_state]?.toLowerCase()}{" "}
              {e.state === "active"
                ? `· Próximo paso ${e.next_position} desde ${new Date(e.next_due_at).toLocaleString("es-AR")}`
                : ""}
            </p>
            {e.reason && (
              <p className="text-slate-500 text-sm mt-2">{e.reason}</p>
            )}
            <div className="flex gap-2 flex-wrap mt-2">
              {e.messages.map((m) => (
                <span
                  className="text-xs rounded-full bg-slate-100 px-3 py-1"
                  key={m.outbox_id}
                >
                  Paso {m.position}: {mailStates[m.status] || m.status}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
