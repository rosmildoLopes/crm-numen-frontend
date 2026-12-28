"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";
import { Lead, Course, request, statuses, sourceLabel } from "@/lib/api";
import {
  PageHeader,
  Avatar,
  Alert,
  Loading,
  SearchField,
  Badge,
  formatDate,
} from "@/components/ui";
const colors: Record<string, string> = {
  recibido: "#b7a8e8",
  pendiente_contacto: "#e4c395",
  contactado: "#9ebccf",
  pensando: "#d6b3be",
  compro: "#9ac5ae",
  no_compro: "#d8dce7",
};
export default function Pipeline() {
  const [leads, setLeads] = useState<Lead[]>([]),
    [courses, setCourses] = useState<Course[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [query, setQuery] = useState("");
  useEffect(() => {
    request<Lead[]>("/api/leads")
      .then(setLeads)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    request<Course[]>("/api/courses")
      .then(setCourses)
      .catch(() => {});
  }, []);
  const filtered = leads.filter((l) =>
    `${l.first_name} ${l.last_name} ${l.email}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <section>
      <PageHeader
        eyebrow="Tu recorrido comercial"
        title="Pipeline"
        description="Una vista de cada oportunidad y el momento en el que se encuentra."
        actions={
          <Link href="/leads" className="btn-secondary">
            <Users size={15} />
            Ver lista de leads
          </Link>
        }
      />
      {error && <Alert>{error}</Alert>}
      <div className="toolbar">
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Encontrar una oportunidad…"
        />
        <p className="panel-note">
          {filtered.length} oportunidades en el recorrido
        </p>
      </div>
      {loading ? (
        <Loading label="Ordenando las oportunidades…" />
      ) : (
        <div className="pipeline-board">
          {Object.entries(statuses).map(([status, label]) => {
            const items = filtered.filter((l) => l.status === status);
            return (
              <div className="pipeline-column" key={status}>
                <h2 className="pipeline-column-head">
                  <span>
                    <span
                      className="legend-dot"
                      style={{ background: colors[status] }}
                    />
                    {label}
                  </span>
                  <Badge>{items.length}</Badge>
                </h2>
                {items.map((x) => (
                  <Link
                    className="pipeline-card"
                    href={`/leads?lead=${x.id}`}
                    key={x.id}
                  >
                    <div className="person-cell">
                      <Avatar
                        name={`${x.first_name} ${x.last_name}`}
                        size="sm"
                      />
                      <div>
                        <strong>
                          {x.first_name} {x.last_name}
                        </strong>
                      </div>
                    </div>
                    <p>
                      {courses.find((c) => c.id === x.course_id)?.name ||
                        "Programa por definir"}
                    </p>
                    <div className="pipeline-card-footer">
                      <span>
                        {sourceLabel(x.source)} · {formatDate(x.created_at)}
                      </span>
                      <ArrowUpRight size={13} />
                    </div>
                  </Link>
                ))}
                {!items.length && (
                  <p className="text-[11px] text-[#646872] text-center py-8">
                    Sin oportunidades en esta etapa.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
