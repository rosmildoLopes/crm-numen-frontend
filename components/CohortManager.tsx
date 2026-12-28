"use client";
import { FormEvent, useEffect, useState } from "react";
import { Plus, Users, CalendarDays, Clock3, Check } from "lucide-react";
import { Cohort, Course, request } from "@/lib/api";
import { Alert, Badge, EmptyState } from "@/components/ui";
const empty = () => ({ name: "", schedule: "", starts_on: "", active: true });
export default function CohortManager({
  courses,
  cohorts,
  onSaved,
  initialCourseId,
  embedded = false,
}: {
  courses: Course[];
  cohorts: Cohort[];
  onSaved: () => Promise<void>;
  initialCourseId?: number;
  embedded?: boolean;
}) {
  const [course, setCourse] = useState(
      initialCourseId ? String(initialCourseId) : "",
    ),
    [selected, setSelected] = useState<number | null>(null),
    [form, setForm] = useState(empty()),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    setCourse(initialCourseId ? String(initialCourseId) : "");
    setSelected(null);
    setForm(empty());
  }, [initialCourseId]);
  function edit(group: Cohort | null) {
    setSelected(group?.id || null);
    setForm(
      group
        ? {
            name: group.name,
            schedule: group.schedule,
            starts_on: group.starts_on || "",
            active: group.active,
          }
        : empty(),
    );
    setMessage("");
    setError("");
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request(
        selected
          ? `/api/cohorts/${selected}`
          : `/api/courses/${course}/cohorts`,
        {
          method: selected ? "PUT" : "POST",
          body: JSON.stringify({ ...form, starts_on: form.starts_on || null }),
        },
      );
      await onSaved();
      edit(null);
      setMessage(
        "Comisión guardada. Ya está disponible para las ventas de este programa.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const content = (
    <>
      {error && <Alert>{error}</Alert>}
      {message && <Alert kind="success">{message}</Alert>}
      <label className="label">
        Programa
        <select
          aria-label="Programa"
          className="input mt-2"
          value={course}
          onChange={(e) => {
            setCourse(e.target.value);
            edit(null);
          }}
        >
          <option value="">Seleccionar programa…</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {!c.active ? " (inactivo)" : ""}
            </option>
          ))}
        </select>
      </label>
      {course ? (
        <div className="grid md:grid-cols-2 gap-6 mt-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-[#606979]">
                Grupos de cursada
              </h3>
              <button
                type="button"
                className="btn-ghost btn-small"
                onClick={() => edit(null)}
              >
                <Plus size={13} />
                Nuevo
              </button>
            </div>
            <div className="space-y-2">
              {cohorts
                .filter((c) => String(c.course_id) === course)
                .map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    className={`w-full text-left border rounded-xl p-4 transition ${selected === c.id ? "border-[#c8b9e8] bg-[#faf7ff]" : "border-[#e9ebf2] hover:bg-[#fafbfe]"}`}
                    onClick={() => edit(c)}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <strong className="text-xs text-[#60687b]">
                        {c.name}
                      </strong>
                      <Badge tone={c.active ? "green" : "slate"}>
                        {c.active ? "Activa" : "Inactiva"}
                      </Badge>
                    </div>
                    <p className="text-[10px] text-[#646873] mt-2">
                      {c.starts_on
                        ? c.starts_on.split("-").reverse().join("/")
                        : "Inicio a definir"}{" "}
                      · {c.schedule || "Horario a definir"}
                    </p>
                  </button>
                ))}
            </div>
            {!cohorts.some((c) => String(c.course_id) === course) && (
              <EmptyState
                title="Creá el primer grupo"
                description="Definí el turno y la fecha de inicio para organizar las inscripciones."
                icon={Users}
              />
            )}
          </div>
          <form onSubmit={save} className="space-y-4">
            <h3 className="text-sm font-semibold text-[#606979]">
              {selected ? "Editar comisión" : "Nueva comisión"}
            </h3>
            <label className="block">
              Nombre
              <input
                className="input"
                required
                maxLength={120}
                placeholder="Ej.: Marzo · Noche"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label className="block">
              Horario
              <input
                className="input"
                maxLength={255}
                placeholder="Martes y jueves, 19 a 21 h"
                value={form.schedule}
                onChange={(e) => setForm({ ...form, schedule: e.target.value })}
              />
            </label>
            <label className="block">
              Fecha de inicio
              <input
                className="input"
                type="date"
                value={form.starts_on}
                onChange={(e) =>
                  setForm({ ...form, starts_on: e.target.value })
                }
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-[#626876]">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
              Disponible para nuevas inscripciones
            </label>
            <button disabled={busy} className="btn w-full">
              <Check size={14} />
              {busy ? "Guardando…" : "Guardar comisión"}
            </button>
          </form>
        </div>
      ) : (
        <EmptyState
          title="Primero, elegí un programa"
          description="Sus comisiones aparecerán acá para que puedas crearlas o editarlas."
          icon={Users}
        />
      )}
    </>
  );
  return embedded ? (
    <div>{content}</div>
  ) : (
    <details className="card mb-6">
      <summary className="font-semibold">
        Administrar comisiones de cursada
      </summary>
      <div className="mt-5">{content}</div>
    </details>
  );
}
