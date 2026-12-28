"use client";
import { FormEvent, useEffect, useState } from "react";
import { Course, LibraryTemplate, MailFolder, request } from "@/lib/api";
const blank = () => ({
  name: "",
  folder_id: "",
  course_id: "",
  subject: "",
  body: "",
  active: true,
});
export default function TemplateLibrary() {
  const [templates, setTemplates] = useState<LibraryTemplate[]>([]),
    [folders, setFolders] = useState<MailFolder[]>([]),
    [courses, setCourses] = useState<Course[]>([]),
    [folderName, setFolderName] = useState(""),
    [rename, setRename] = useState(""),
    [folder, setFolder] = useState(""),
    [selected, setSelected] = useState<number | null>(null),
    [form, setForm] = useState(blank()),
    [error, setError] = useState(""),
    [info, setInfo] = useState(""),
    [busy, setBusy] = useState(false),
    [archived, setArchived] = useState(false);
  async function load() {
    const [t, f, c] = await Promise.all([
      request<LibraryTemplate[]>("/api/mail-library"),
      request<MailFolder[]>("/api/mail-folders"),
      request<Course[]>("/api/courses"),
    ]);
    setTemplates(t);
    setFolders(f);
    setCourses(c);
  }
  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);
  function select(t: LibraryTemplate | null) {
    setSelected(t?.id || null);
    setForm(
      t
        ? {
            ...t,
            folder_id: t.folder_id ? String(t.folder_id) : "",
            course_id: t.course_id ? String(t.course_id) : "",
          }
        : blank(),
    );
    setError("");
    setInfo("");
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await request<LibraryTemplate>(
        selected ? `/api/mail-library/${selected}` : "/api/mail-library",
        {
          method: selected ? "PUT" : "POST",
          body: JSON.stringify({
            ...form,
            folder_id: form.folder_id ? Number(form.folder_id) : null,
            course_id: form.course_id ? Number(form.course_id) : null,
          }),
        },
      );
      await load();
      select(result);
      setInfo("Plantilla guardada. No se enviaron correos.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function createFolder(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request("/api/mail-folders", {
        method: "POST",
        body: JSON.stringify({ name: folderName }),
      });
      setFolderName("");
      await load();
      setInfo("Carpeta creada.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function renameFolder(e: FormEvent) {
    e.preventDefault();
    if (!folder || folder === "none") return;
    setBusy(true);
    setError("");
    try {
      await request(`/api/mail-folders/${folder}`, {
        method: "PUT",
        body: JSON.stringify({ name: rename }),
      });
      await load();
      setInfo("Carpeta renombrada.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const filtered = templates.filter(
    (t) =>
      (archived || t.active) &&
      (!folder ||
        (folder === "none"
          ? t.folder_id === null
          : String(t.folder_id) === folder)),
  );
  return (
    <div>
      {error && (
        <p role="alert" className="text-red-700 mb-4">
          {error}
        </p>
      )}
      {info && (
        <p role="status" className="text-green-800 mb-4">
          {info}
        </p>
      )}
      <p className="text-slate-500 mb-5">
        Guardá textos reutilizables para Gmail y secuencias. Por ejemplo,
        carpetas de confirmación de pago o información por curso.
      </p>
      <div className="grid xl:grid-cols-[minmax(240px,1fr)_minmax(0,2fr)] gap-5">
        <aside className="space-y-4">
          <form onSubmit={createFolder} className="card space-y-3">
            <label>
              Crear carpeta
              <input
                className="input"
                required
                maxLength={120}
                value={folderName}
                placeholder="Ej.: Confirmación de pago"
                onChange={(e) => setFolderName(e.target.value)}
              />
            </label>
            <button className="btn-secondary" disabled={busy}>
              Agregar carpeta
            </button>
          </form>
          <div className="card space-y-3">
            <label>
              Ver carpeta
              <select
                aria-label="Ver carpeta"
                className="input"
                value={folder}
                onChange={(e) => {
                  setFolder(e.target.value);
                  setRename(
                    folders.find((f) => String(f.id) === e.target.value)
                      ?.name || "",
                  );
                }}
              >
                <option value="">Todas</option>
                <option value="none">Sin carpeta</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex gap-2">
              <input
                type="checkbox"
                checked={archived}
                onChange={(e) => setArchived(e.target.checked)}
              />
              Incluir archivadas
            </label>
            {folder && folder !== "none" && (
              <form onSubmit={renameFolder} className="space-y-2">
                <label>
                  Nombre de la carpeta
                  <input
                    className="input"
                    required
                    maxLength={120}
                    value={rename}
                    onChange={(e) => setRename(e.target.value)}
                  />
                </label>
                <button className="btn-secondary" disabled={busy}>
                  Renombrar carpeta
                </button>
              </form>
            )}
          </div>
          <button className="btn" onClick={() => select(null)}>
            Nueva plantilla
          </button>
          {filtered.map((t) => (
            <button
              key={t.id}
              className={`card block w-full text-left ${selected === t.id ? "!border-indigo-500" : ""}`}
              onClick={() => select(t)}
            >
              <b>{t.name}</b>
              <p className="text-sm text-slate-500 mt-1">
                {folders.find((f) => f.id === t.folder_id)?.name ||
                  "Sin carpeta"}
                {!t.active ? " · Archivada" : ""}
              </p>
              <p className="text-sm mt-2">{t.subject}</p>
            </button>
          ))}
          {!filtered.length && (
            <p className="text-slate-500">No hay plantillas para esta vista.</p>
          )}
        </aside>
        <form onSubmit={save} className="card space-y-4 self-start">
          <h2 className="text-xl font-bold">
            {selected ? "Editar plantilla" : "Nueva plantilla"}
          </h2>
          <label className="block">
            Nombre de la plantilla
            <input
              className="input"
              required
              maxLength={160}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <div className="grid md:grid-cols-2 gap-3">
            <label>
              Carpeta
              <select
                aria-label="Carpeta"
                className="input"
                value={form.folder_id}
                onChange={(e) =>
                  setForm({ ...form, folder_id: e.target.value })
                }
              >
                <option value="">Sin carpeta</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Curso asociado
              <select
                aria-label="Curso asociado"
                className="input"
                value={form.course_id}
                onChange={(e) =>
                  setForm({ ...form, course_id: e.target.value })
                }
              >
                <option value="">Plantilla general</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            Asunto
            <input
              className="input"
              required
              maxLength={255}
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
            />
          </label>
          <label className="block">
            Mensaje
            <textarea
              className="input min-h-64"
              required
              maxLength={20000}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
            />
          </label>
          <p className="text-sm text-slate-500">
            Variables: {"{first_name}"}, {"{last_name}"}, {"{course_name}"}.
            Texto plano. Guardar una plantilla no envía mensajes ni cambia pasos
            ya guardados en una secuencia.
          </p>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Disponible para usar
          </label>
          <button className="btn" disabled={busy}>
            {busy ? "Guardando…" : "Guardar plantilla"}
          </button>
          <div className="border-t pt-4">
            <h3 className="font-bold">Vista previa del texto</h3>
            <p className="font-semibold mt-2">{form.subject || "Sin asunto"}</p>
            <p className="whitespace-pre-wrap text-sm mt-2">
              {form.body || "Sin mensaje"}
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
