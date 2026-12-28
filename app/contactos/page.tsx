"use client";
import { FormEvent, useEffect, useState } from "react";
import { request, Lead, Contact } from "@/lib/api";
import LeadSelect from "@/components/LeadSelect";
const channels: Record<string, string> = {
  phone: "Teléfono",
  email: "Email",
  whatsapp: "WhatsApp",
  meeting: "Reunión",
  other: "Otro",
};
const outcomes: Record<string, string> = {
  no_answer: "Sin respuesta",
  replied: "Respondió",
  interested: "Interesado",
  not_interested: "No interesado",
};
export default function Contacts() {
  const [editable, setEditable] = useState(false);
  useEffect(() => {
    request<string[]>("/api/auth/permissions")
      .then((p) =>
        setEditable(
          p.includes("*") ||
            p.includes("leads.manage") ||
            p.includes("leads.own"),
        ),
      )
      .catch(() => {});
  }, []);
  const [leads, setLeads] = useState<Lead[]>([]),
    [id, setId] = useState(""),
    [items, setItems] = useState<Contact[]>([]),
    [error, setError] = useState(""),
    [info, setInfo] = useState(""),
    [busy, setBusy] = useState(false),
    [form, setForm] = useState({
      channel: "phone",
      outcome: "no_answer",
      detail: "",
    });
  useEffect(() => {
    request<Lead[]>("/api/leads")
      .then(setLeads)
      .catch((e) => setError(e.message));
    setId(new URLSearchParams(window.location.search).get("lead") || "");
  }, []);
  async function load() {
    if (!id) {
      setItems([]);
      return;
    }
    try {
      setItems(await request<Contact[]>(`/api/leads/${id}/contacts`));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    setItems([]);
    setError("");
    load();
  }, [id]);
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request(`/api/leads/${id}/contacts`, {
        method: "POST",
        body: JSON.stringify(form),
      });
      setForm({ ...form, detail: "" });
      setInfo("Contacto registrado.");
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <h1 className="text-3xl font-bold mb-2">Historial de contactos</h1>
      <p className="text-slate-500 mb-6">
        Registrá conversaciones realizadas. Una respuesta detiene el seguimiento
        pendiente y actualiza el estado comercial.
      </p>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      {info && (
        <p role="status" className="text-indigo-700">
          {info}
        </p>
      )}
      <div className="card mb-6">
        <LeadSelect leads={leads} value={id} onChange={setId} />
      </div>
      {id && (
        <>
          {editable && (
            <form
              onSubmit={save}
              className="card grid md:grid-cols-2 gap-4 mb-7"
            >
              <label>
                Canal
                <select
                  aria-label="Canal"
                  className="input"
                  value={form.channel}
                  onChange={(e) =>
                    setForm({ ...form, channel: e.target.value })
                  }
                >
                  {Object.entries(channels).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Resultado
                <select
                  aria-label="Resultado"
                  className="input"
                  value={form.outcome}
                  onChange={(e) =>
                    setForm({ ...form, outcome: e.target.value })
                  }
                >
                  {Object.entries(outcomes).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label className="md:col-span-2">
                Detalle
                <textarea
                  className="input min-h-28"
                  required
                  maxLength={10000}
                  value={form.detail}
                  onChange={(e) => setForm({ ...form, detail: e.target.value })}
                />
              </label>
              <button disabled={busy} className="btn">
                Registrar contacto
              </button>
            </form>
          )}
          <div className="space-y-3">
            {items.map((x) => (
              <article className="card" key={x.id}>
                <h2 className="font-bold">
                  {channels[x.channel]} · {outcomes[x.outcome]}
                </h2>
                <p className="whitespace-pre-wrap my-3">{x.detail}</p>
                <small>{new Date(x.created_at).toLocaleString("es-AR")}</small>
              </article>
            ))}
            {!items.length && (
              <div className="card">
                Este lead todavía no tiene contactos registrados.
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
