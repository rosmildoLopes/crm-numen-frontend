"use client";
import { useEffect, useState } from "react";
import {
  ShieldCheck,
  Clock3,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  GraduationCap,
} from "lucide-react";
import { CampusEnrollment, request } from "@/lib/api";
import { Badge, Alert, formatDate } from "@/components/ui";
export function CampusVerification({
  enrollment,
  onVerify,
  busy,
}: {
  enrollment: CampusEnrollment;
  onVerify: () => void;
  busy: boolean;
}) {
  const v = enrollment.verification;
  return (
    <div className="verification-note">
      <div className="flex items-center gap-2">
        {v?.status === "verified" ? (
          <ShieldCheck size={16} />
        ) : v?.status === "blocked" ? (
          <AlertTriangle size={16} />
        ) : (
          <Clock3 size={16} />
        )}
        <strong>
          {v?.status === "verified"
            ? "Alumno y destino comprobados"
            : v?.status === "blocked"
              ? "La verificación necesita revisión"
              : "Verificación automática pendiente"}
        </strong>
      </div>
      {v?.status === "verified" && (
        <>
          <p>
            {v.course_title} · {v.campus_cohort_name || "Sin comisión"}
          </p>
          <small>
            Comprobado el{" "}
            {v.verified_at ? formatDate(v.verified_at, true) : "—"}
          </small>
        </>
      )}
      {v?.error && <p className="!text-[#9a6c43]">{v.error}</p>}
      {v?.status === "retry" && (
        <p>Próxima comprobación: {formatDate(v.next_attempt_at, true)}</p>
      )}
      <button
        type="button"
        disabled={busy}
        className="btn-secondary btn-small mt-3"
        onClick={onVerify}
      >
        <RefreshCw size={12} className={busy ? "spin" : ""} />
        {v?.status === "verified" ? "Volver a comprobar" : "Comprobar ahora"}
      </button>
    </div>
  );
}
type Check = {
  ready: boolean;
  issues: string[];
  warnings: string[];
  course_title: string;
  campus_cohort: string | null;
  crm_cohort: string | null;
  worker_enabled: boolean;
};
export function CampusPreflight({ saleId }: { saleId: number }) {
  const [check, setCheck] = useState<Check | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    request<Check>(`/api/campus/sales/${saleId}/preflight`)
      .then((x) => {
        if (active) setCheck(x);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [saleId]);
  return (
    <div className="preflight-panel" aria-live="polite">
      <div className="flex items-center gap-2">
        <GraduationCap size={17} />
        <h3>Antes de ir al campus</h3>
      </div>
      {!check && !error && <p>Comprobando los datos y el vínculo…</p>}
      {error && (
        <p className="!text-[#9a6c43]">No se pudo comprobar: {error}</p>
      )}
      {check && (
        <>
          <div className="flex items-center gap-2 mt-3 mb-2">
            {check.ready ? (
              <CheckCircle2 size={14} />
            ) : (
              <AlertTriangle size={14} />
            )}
            <span className="text-xs">
              {check.ready
                ? "Datos y vínculo preparados"
                : "Hay datos para revisar"}
            </span>
          </div>
          {check.course_title && (
            <p>
              <strong>{check.course_title}</strong>
              <br />
              {check.campus_cohort || "Sin comisión"}
            </p>
          )}
          {check.issues.map((x) => (
            <p className="!text-[#92662d]" key={x}>
              {x}
            </p>
          ))}
          {check.warnings.map((x) => (
            <p key={x}>{x}</p>
          ))}
          {!check.worker_enabled && (
            <p className="!text-[#92662d]">
              Los reintentos automáticos están desactivados.
            </p>
          )}
        </>
      )}
      <small>
        La confirmación registra el pago que verificaste. Si el campus no
        responde, el pago se conserva y la inscripción queda pendiente.
      </small>
    </div>
  );
}
