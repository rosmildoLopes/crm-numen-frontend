"use client";
import { Cohort, SaleDetails } from "@/lib/api";
export type EnrollmentForm = {
  document_number: string;
  enrollment_email: string;
  has_registration_fee: string;
  registration_fee: string;
  payment_method: string;
  installments: string;
  cohort_id: string;
  enrolled_on: string;
};
export function emptyEnrollment(): EnrollmentForm {
  return {
    document_number: "",
    enrollment_email: "",
    has_registration_fee: "",
    registration_fee: "",
    payment_method: "",
    installments: "",
    cohort_id: "",
    enrolled_on: "",
  };
}
export function enrollmentForm(details: SaleDetails | null): EnrollmentForm {
  return details
    ? {
        document_number: details.document_number || "",
        enrollment_email: details.enrollment_email || "",
        has_registration_fee:
          details.has_registration_fee === null
            ? ""
            : String(details.has_registration_fee),
        registration_fee: details.registration_fee || "",
        payment_method: details.payment_method || "",
        installments: details.installments ? String(details.installments) : "",
        cohort_id: details.cohort_id ? String(details.cohort_id) : "",
        enrolled_on: details.enrolled_on || "",
      }
    : emptyEnrollment();
}
export function enrollmentPayload(form: EnrollmentForm) {
  return {
    document_number: form.document_number.trim() || null,
    enrollment_email: form.enrollment_email.trim() || null,
    has_registration_fee:
      form.has_registration_fee === ""
        ? null
        : form.has_registration_fee === "true",
    registration_fee:
      form.has_registration_fee === "true"
        ? form.registration_fee || null
        : null,
    payment_method: form.payment_method || null,
    installments:
      form.payment_method === "credit" && form.installments
        ? Number(form.installments)
        : null,
    cohort_id: form.cohort_id ? Number(form.cohort_id) : null,
    enrolled_on: form.enrolled_on || null,
  };
}
export default function EnrollmentFields({
  form,
  onChange,
  cohorts,
  courseId,
  currency,
  lockCampusIdentity = false,
}: {
  form: EnrollmentForm;
  onChange: (v: EnrollmentForm) => void;
  cohorts: Cohort[];
  courseId: number;
  currency: string;
  lockCampusIdentity?: boolean;
}) {
  const groups = cohorts.filter(
    (c) =>
      c.course_id === courseId && (c.active || String(c.id) === form.cohort_id),
  );
  return (
    <>
      <label>
        DNI / documento
        <input
          className="input"
          required
          maxLength={30}
          value={form.document_number}
          onChange={(e) =>
            onChange({ ...form, document_number: e.target.value })
          }
        />
      </label>
      <label>
        Email de inscripción
        <input
          className="input"
          type="email"
          disabled={lockCampusIdentity}
          required
          value={form.enrollment_email}
          onChange={(e) =>
            onChange({ ...form, enrollment_email: e.target.value })
          }
        />
      </label>
      <label>
        ¿Incluye matrícula?
        <select
          aria-label="¿Incluye matrícula?"
          className="input"
          required
          value={form.has_registration_fee}
          onChange={(e) =>
            onChange({
              ...form,
              has_registration_fee: e.target.value,
              registration_fee:
                e.target.value === "true" ? form.registration_fee : "",
            })
          }
        >
          <option value="">Seleccionar…</option>
          <option value="true">Sí</option>
          <option value="false">No</option>
        </select>
      </label>
      {form.has_registration_fee === "true" && (
        <label>
          Importe de matrícula ({currency})
          <input
            className="input"
            required
            type="number"
            min="0"
            step="0.01"
            value={form.registration_fee}
            onChange={(e) =>
              onChange({ ...form, registration_fee: e.target.value })
            }
          />
        </label>
      )}
      <label>
        Medio de pago
        <select
          aria-label="Medio de pago"
          className="input"
          required
          value={form.payment_method}
          onChange={(e) =>
            onChange({
              ...form,
              payment_method: e.target.value,
              installments: "",
            })
          }
        >
          <option value="">Seleccionar…</option>
          <option value="debit">Débito</option>
          <option value="credit">Crédito</option>
          <option value="transfer">Transferencia</option>
        </select>
      </label>
      {form.payment_method === "credit" && (
        <label>
          Cuotas
          <select
            aria-label="Cuotas"
            className="input"
            required
            value={form.installments}
            onChange={(e) =>
              onChange({ ...form, installments: e.target.value })
            }
          >
            <option value="">Seleccionar…</option>
            {[3, 6, 12].map((n) => (
              <option key={n} value={n}>
                {n} cuotas
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Comisión de cursada
        <select
          aria-label="Comisión de cursada"
          className="input"
          disabled={lockCampusIdentity}
          required={groups.some((g) => g.active)}
          value={form.cohort_id}
          onChange={(e) => onChange({ ...form, cohort_id: e.target.value })}
        >
          <option value="">
            {groups.length ? "Seleccionar…" : "Sin comisión definida"}
          </option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
              {!g.active ? " (inactiva)" : ""}
              {g.schedule ? ` · ${g.schedule}` : ""}
            </option>
          ))}
        </select>
      </label>
      <label>
        Fecha de inscripción
        <input
          className="input"
          type="date"
          required
          value={form.enrolled_on}
          onChange={(e) => onChange({ ...form, enrolled_on: e.target.value })}
        />
      </label>
    </>
  );
}
