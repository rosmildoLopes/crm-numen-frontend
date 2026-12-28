"use client";
import { FormEvent, useEffect, useState } from "react";
import { User, request } from "@/lib/api";
const roles = [
  "super_admin",
  "admin",
  "direccion_administrativa",
  "finanzas",
  "marketing",
  "supervisor_ventas",
  "vendedor",
  "direccion_academica",
  "director_carrera",
  "docente",
  "tutor",
  "contenidista",
];
export default function Usuarios() {
  const [users, setUsers] = useState<User[]>([]),
    [me, setMe] = useState<User | null>(null),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [role, setRole] = useState("vendedor"),
    [selected, setSelected] = useState<User | null>(null),
    [editRole, setEditRole] = useState(""),
    [editName, setEditName] = useState(""),
    [editActive, setEditActive] = useState(true),
    [newPassword, setNewPassword] = useState("");
  async function load() {
    const [items, user] = await Promise.all([
      request<User[]>("/api/users"),
      request<User>("/api/auth/me"),
    ]);
    setUsers(items);
    setMe(user);
  }
  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await request("/api/users", {
        method: "POST",
        body: JSON.stringify({ full_name: name, email, password, role }),
      });
      setName("");
      setEmail("");
      setPassword("");
      await load();
      setMessage("Usuario creado.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function open(user: User) {
    setSelected(user);
    setEditRole(user.role);
    setEditName(user.full_name);
    setEditActive(user.active);
    setNewPassword("");
    setError("");
    setMessage("");
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await request(`/api/users/${selected.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          full_name: editName,
          role: editRole,
          active: editActive,
        }),
      });
      setSelected(null);
      await load();
      setMessage(
        "Usuario actualizado. Los cambios de acceso cierran sus sesiones anteriores.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function reset(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await request(`/api/users/${selected.id}/reset-password`, {
        method: "POST",
        body: JSON.stringify({ new_password: newPassword }),
      });
      setNewPassword("");
      setMessage(
        "Contraseña restablecida y sesiones anteriores cerradas. Entregá la nueva contraseña por un canal privado.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const availableRoles = roles.filter(
    (r) => r !== "super_admin" || me?.role === "super_admin",
  );
  return (
    <section>
      <h1 className="text-3xl font-bold mb-7">Usuarios y roles</h1>
      {error && (
        <p role="alert" className="text-red-700 mb-4">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-green-800 mb-4">
          {message}
        </p>
      )}
      <form
        onSubmit={submit}
        className="card grid md:grid-cols-2 xl:grid-cols-5 gap-3 mb-7"
      >
        <label>
          Nombre
          <input
            className="input"
            required
            maxLength={255}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Email
          <input
            className="input"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Contraseña
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={1024}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <label>
          Rol
          <select
            aria-label="Rol"
            className="input"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            {availableRoles.map((r) => (
              <option key={r} value={r}>
                {r.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <button disabled={busy} className="btn self-end">
          Crear usuario
        </button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              {["Nombre", "Email", "Rol", "Activo", "Acción"].map((x) => (
                <th className="p-3" key={x}>
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t">
                <td className="p-3">{u.full_name}</td>
                <td className="p-3">{u.email}</td>
                <td className="p-3">{u.role.replaceAll("_", " ")}</td>
                <td className="p-3">{u.active ? "Sí" : "No"}</td>
                <td className="p-3">
                  {(me?.role === "super_admin" || u.role !== "super_admin") && (
                    <button
                      disabled={busy}
                      className="btn-secondary"
                      onClick={() => open(u)}
                    >
                      Administrar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected && (
        <div className="card mt-6">
          <h2 className="text-xl font-bold mb-2">
            Administrar: {selected.full_name}
          </h2>
          <p className="text-slate-500 mb-4">{selected.email}</p>
          <form onSubmit={save} className="space-y-3">
            <label className="block">
              Nombre
              <input
                className="input"
                required
                maxLength={255}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </label>
            <label className="block">
              Rol
              <select
                aria-label="Rol"
                className="input"
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
              >
                {availableRoles.map((r) => (
                  <option key={r} value={r}>
                    {r.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex gap-2">
              <input
                type="checkbox"
                disabled={selected.id === me?.id}
                checked={editActive}
                onChange={(e) => setEditActive(e.target.checked)}
              />
              Usuario activo
            </label>
            <p className="text-sm text-slate-500">
              Cambiar el rol o el estado cierra las sesiones del usuario. Antes
              de desactivar un vendedor, reasigná sus leads y tareas.
            </p>
            <button disabled={busy} className="btn">
              Guardar cambios
            </button>
          </form>
          {selected.id !== me?.id && (
            <form onSubmit={reset} className="border-t mt-6 pt-5 space-y-3">
              <h3 className="font-bold">Restablecer contraseña</h3>
              <label className="block">
                Nueva contraseña
                <input
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={1024}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </label>
              <p className="text-sm text-slate-500">
                No se envía por correo. Confirmá la identidad del usuario y
                entregala por un canal privado.
              </p>
              <button disabled={busy} className="btn-secondary">
                Confirmar restablecimiento
              </button>
            </form>
          )}
          <button
            disabled={busy}
            className="btn-secondary mt-5"
            onClick={() => {
              setSelected(null);
              setNewPassword("");
            }}
          >
            Cerrar
          </button>
        </div>
      )}
    </section>
  );
}
