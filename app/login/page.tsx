"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, ShieldCheck, Layers3 } from "lucide-react";
import { request } from "@/lib/api";
import { Alert } from "@/components/ui";
export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [showPassword, setShowPassword] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await request<{ access_token: string }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      sessionStorage.setItem("numen_token", data.access_token);
      router.replace("/");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="login-layout">
      <aside className="login-brand-panel">
        <div className="flex items-center gap-3">
          <span className="brand-mark" aria-hidden="true">
            N
          </span>
          <div>
            <div className="brand-word">numen.</div>
            <p className="brand-caption">Academia Numen</p>
          </div>
        </div>
        <div className="relative z-10 py-16">
          <p className="!text-[10px] !tracking-[2px] !uppercase !text-[#aaa5c8] !mb-6">
            Personas. Oportunidades. Nuevos comienzos.
          </p>
          <h2>
            Cada conexión
            <br />
            puede cambiar
            <br />
            <span>una historia.</span>
          </h2>
          <p>
            Un espacio para acompañar a quienes eligen aprender y al equipo que
            lo hace posible.
          </p>
        </div>
        <div className="text-[10px] text-[#9aa5c5] flex items-center gap-2 relative z-10">
          <Layers3 size={15} />
          Gestión comercial · Academia Numen
        </div>
        <div className="login-art" aria-hidden="true" />
      </aside>
      <main className="login-panel">
        <form onSubmit={submit} className="login-form">
          <div className="login-mobile-brand">
            <span className="brand-mark" aria-hidden="true">
              N
            </span>
            <span className="brand-word">numen.</span>
          </div>
          <p className="eyebrow">Tu espacio de trabajo</p>
          <h1>Qué bueno verte de nuevo.</h1>
          <p className="login-subtitle">
            Ingresá para continuar donde lo dejaste.
          </p>
          {error && <Alert>{error}</Alert>}
          <label htmlFor="login-email">
            Email
            <input
              id="login-email"
              className="input"
              type="email"
              placeholder="tu@email.com"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label htmlFor="login-password">
            Contraseña
            <div className="relative">
              <input
                id="login-password"
                className="input !pr-12"
                type={showPassword ? "text" : "password"}
                placeholder="Tu contraseña"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="icon-button absolute right-1 top-1"
                aria-label={
                  showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                }
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </label>
          <button className="btn w-full mt-2" disabled={loading}>
            {loading ? "Ingresando…" : "Ingresar al CRM"}
            <ArrowRight size={16} />
          </button>
          <p className="login-help">
            ¿Necesitás recuperar tu acceso?
            <br />
            Pedile a un administrador que restablezca tu contraseña.
          </p>
          <p className="flex items-center gap-2 text-[10px] text-[#656871] mt-6">
            <ShieldCheck size={13} />
            Tu sesión es personal. Cuidá tus credenciales.
          </p>
        </form>
      </main>
    </div>
  );
}
