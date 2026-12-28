"use client";
import { Lead } from "@/lib/api";
export default function LeadSelect({
  leads,
  value,
  onChange,
}: {
  leads: Lead[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      Lead
      <select
        aria-label="Lead"
        className="input mt-1"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Seleccionar…</option>
        {leads.map((l) => (
          <option key={l.id} value={l.id}>
            #{l.id} · {l.first_name} {l.last_name} · {l.email}
          </option>
        ))}
      </select>
    </label>
  );
}
