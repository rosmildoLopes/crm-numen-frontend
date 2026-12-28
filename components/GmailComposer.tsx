"use client";
import { useEffect, useState } from "react";
import { Lead, LibraryTemplate, MailFolder, request } from "@/lib/api";
type Draft = {
  recipient: string;
  subject: string;
  body: string;
  gmail_url: string;
  copy_body_required: boolean;
  sent: false;
};
export default function GmailComposer({ lead }: { lead: Lead }) {
  const [templates, setTemplates] = useState<LibraryTemplate[]>([]),
    [folders, setFolders] = useState<MailFolder[]>([]),
    [folder, setFolder] = useState(""),
    [template, setTemplate] = useState(""),
    [subject, setSubject] = useState(""),
    [body, setBody] = useState(""),
    [draft, setDraft] = useState<Draft | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [copied, setCopied] = useState(false);
  useEffect(() => {
    setTemplate("");
    setDraft(null);
    setSubject("");
    setBody("");
    request<{ templates: LibraryTemplate[]; folders: MailFolder[] }>(
      "/api/mail-library/catalog",
    )
      .then((x) => {
        setTemplates(x.templates);
        setFolders(x.folders);
      })
      .catch((e) => setError(e.message));
  }, [lead.id]);
  function invalidate() {
    setDraft(null);
    setError("");
    setCopied(false);
  }
  async function copyBody() {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft.body);
      setCopied(true);
    } catch {
      setError(
        "No se pudo copiar. Seleccioná el texto de la vista previa y copialo manualmente.",
      );
    }
  }
  async function prepare() {
    setBusy(true);
    setError("");
    try {
      setDraft(
        await request<Draft>(`/api/leads/${lead.id}/email-draft`, {
          method: "POST",
          body: JSON.stringify(
            template ? { template_id: Number(template) } : { subject, body },
          ),
        }),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const options = templates.filter(
    (t) =>
      (!t.course_id || t.course_id === lead.course_id) &&
      (!folder || String(t.folder_id || "") === folder),
  );
  return (
    <details className="border rounded-xl p-4 mt-6">
      <summary className="font-bold cursor-pointer">
        Preparar información en Gmail
      </summary>
      <p className="text-sm text-slate-500 my-3">
        Se abre la redacción en tu Gmail. Revisá destinatario y contenido antes
        de enviar. El CRM no registra el correo como enviado.
      </p>
      {error && (
        <p role="alert" className="text-red-700 mb-3">
          {error}
        </p>
      )}
      <label className="block mb-3">
        Carpeta
        <select
          aria-label="Carpeta"
          className="input"
          value={folder}
          onChange={(e) => {
            setFolder(e.target.value);
            setTemplate("");
            invalidate();
          }}
        >
          <option value="">Todas</option>
          {folders.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block mb-3">
        Plantilla
        <select
          aria-label="Plantilla"
          className="input"
          value={template}
          onChange={(e) => {
            setTemplate(e.target.value);
            invalidate();
          }}
        >
          <option value="">Redactar mensaje libre</option>
          {options.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      {!template && (
        <>
          <label className="block mb-3">
            Asunto
            <input
              className="input"
              maxLength={255}
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                invalidate();
              }}
            />
          </label>
          <label className="block mb-3">
            Mensaje
            <textarea
              className="input min-h-32"
              maxLength={20000}
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                invalidate();
              }}
            />
          </label>
        </>
      )}
      <button
        className="btn-secondary"
        type="button"
        disabled={busy}
        onClick={prepare}
      >
        {busy ? "Preparando…" : "Revisar borrador"}
      </button>
      {draft && (
        <div className="mt-4 border-t pt-4">
          <p className="text-sm">Para: {draft.recipient}</p>
          <h3 className="font-bold mt-2">{draft.subject || "Sin asunto"}</h3>
          <p className="whitespace-pre-wrap text-sm my-3">
            {draft.body || "Sin mensaje"}
          </p>
          {draft.copy_body_required && (
            <p className="text-sm text-amber-800 mb-3">
              Este mensaje es largo. Copiá el texto y pegalo en Gmail después de
              abrir la redacción.
            </p>
          )}
          <button
            className="btn-secondary mr-2 mb-2"
            type="button"
            onClick={copyBody}
          >
            {copied ? "Texto copiado" : "Copiar mensaje"}
          </button>
          <a
            className="btn inline-block"
            target="_blank"
            rel="noopener noreferrer"
            href={draft.gmail_url}
          >
            Abrir redacción en Gmail
          </a>
          <p className="text-xs text-slate-500 mt-2">
            Necesitás tener una sesión de Gmail iniciada. Si querés registrar el
            contacto después de enviar, hacelo desde Contactos.
          </p>
        </div>
      )}
    </details>
  );
}
