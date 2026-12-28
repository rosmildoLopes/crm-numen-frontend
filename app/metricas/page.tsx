"use client";
import { useEffect, useState } from "react";
import { request } from "@/lib/api";
type Metrics = {
  money_visible: boolean;
  items: {
    key: string;
    label: string;
    leads: number;
    purchased: number;
    conversion: number;
    confirmed_sales: number;
    revenue: Record<string, string>;
  }[];
};
export default function Metrics() {
  const [dimension, setDimension] = useState("vendor"),
    [data, setData] = useState<Metrics | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    setData(null);
    request<Metrics>(`/api/commercial-metrics?dimension=${dimension}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [dimension]);
  return (
    <section>
      <h1 className="text-3xl font-bold mb-2">Métricas comerciales</h1>
      <p className="text-slate-500 mb-6">
        Conversión de leads y ventas confirmadas. Los vendedores ven únicamente
        su cartera actual.
      </p>
      <label className="block max-w-sm mb-5">
        Agrupar por
        <select
          aria-label="Agrupar por"
          className="input mt-1"
          value={dimension}
          onChange={(e) => setDimension(e.target.value)}
        >
          <option value="vendor">Vendedor actual</option>
          <option value="course">Curso de interés</option>
          <option value="source">Origen</option>
        </select>
      </label>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      {!data ? (
        <p>Cargando métricas…</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                {[
                  "Grupo",
                  "Leads",
                  "Compraron",
                  "Conversión",
                  ...(data.money_visible
                    ? ["Ventas confirmadas", "Importes por moneda"]
                    : []),
                ].map((x) => (
                  <th className="p-3" key={x}>
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.items.map((g) => (
                <tr className="border-t" key={g.key}>
                  <td className="p-3 font-bold">{g.label}</td>
                  <td className="p-3">{g.leads}</td>
                  <td className="p-3">{g.purchased}</td>
                  <td className="p-3">{g.conversion}%</td>
                  {data.money_visible && (
                    <>
                      <td className="p-3">{g.confirmed_sales}</td>
                      <td className="p-3">
                        {Object.entries(g.revenue).map(([currency, amount]) => (
                          <div key={currency}>
                            {currency}{" "}
                            {Number(amount).toLocaleString("es-AR", {
                              minimumFractionDigits: 2,
                            })}
                          </div>
                        ))}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {!data.items.length && (
            <p className="p-4">Todavía no hay datos comerciales.</p>
          )}
        </div>
      )}
      <p className="text-sm text-slate-500 mt-4">
        Conversión = leads con estado Compró / leads del grupo. Los importes se
        atribuyen al vendedor, curso de interés y origen actuales del lead; no
        representan una liquidación de comisiones.
      </p>
    </section>
  );
}
