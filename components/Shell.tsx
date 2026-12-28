"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Bell,
  Users,
  Waypoints,
  KanbanSquare,
  CalendarCheck2,
  Contact,
  SlidersHorizontal,
  BarChart3,
  Upload,
  Workflow,
  Sparkles,
  Receipt,
  GraduationCap,
  PlugZap,
  UserCog,
  Activity,
  UserRound,
  Mail,
  ScrollText,
  Search,
  ChevronRight,
  ChevronDown,
  LogOut,
  Menu,
  X,
  Command,
  Building2,
  CalendarDays,
  LucideIcon,
} from "lucide-react";
import { request, User, getToken } from "@/lib/api";
import { allowed } from "@/lib/permissions";
import { Avatar, Dialog, SearchField, Loading } from "@/components/ui";
type NavItem = { url: string; label: string; rule: string; icon: LucideIcon };
export const navigation: { label: string; items: NavItem[] }[] = [
  {
    label: "Tu día a día",
    items: [
      { url: "/", label: "Resumen", rule: "leads.read", icon: LayoutDashboard },
      { url: "/notificaciones", label: "Notificaciones", rule: "", icon: Bell },
      { url: "/leads", label: "Leads", rule: "leads.read", icon: Users },
      {
        url: "/seguimiento",
        label: "Seguimiento",
        rule: "leads.assign",
        icon: Waypoints,
      },
      {
        url: "/pipeline",
        label: "Pipeline",
        rule: "leads.read",
        icon: KanbanSquare,
      },
      {
        url: "/tareas",
        label: "Tareas y agenda",
        rule: "leads.read",
        icon: CalendarCheck2,
      },
      {
        url: "/ventas",
        label: "Ventas",
        rule: "sales.own|sales.manage|sales.read",
        icon: Receipt,
      },
    ],
  },
  {
    label: "Academia",
    items: [
      {
        url: "/cursos",
        label: "Cursos y programas",
        rule: "",
        icon: GraduationCap,
      },
      {
        url: "/campus",
        label: "Conexión Campus",
        rule: "courses.manage",
        icon: PlugZap,
      },
    ],
  },
  {
    label: "Herramientas",
    items: [
      {
        url: "/contactos",
        label: "Contactos",
        rule: "leads.read",
        icon: Contact,
      },
      {
        url: "/comunicaciones",
        label: "Comunicaciones",
        rule: "communications.manage",
        icon: Mail,
      },
      {
        url: "/automatismos",
        label: "Automatismos",
        rule: "ai.use",
        icon: Workflow,
      },
      {
        url: "/metricas",
        label: "Métricas",
        rule: "leads.read",
        icon: BarChart3,
      },
      {
        url: "/preferencias",
        label: "Preferencias",
        rule: "leads.read",
        icon: SlidersHorizontal,
      },
      {
        url: "/reglas",
        label: "Reglas comerciales",
        rule: "leads.assign",
        icon: SlidersHorizontal,
      },
      {
        url: "/herramientas",
        label: "Importar y duplicados",
        rule: "leads.manage",
        icon: Upload,
      },
      {
        url: "/asistente",
        label: "Asistente IA",
        rule: "ai.use",
        icon: Sparkles,
      },
    ],
  },
  {
    label: "Administración",
    items: [
      {
        url: "/usuarios",
        label: "Usuarios",
        rule: "users.manage",
        icon: UserCog,
      },
      {
        url: "/estado",
        label: "Estado del sistema",
        rule: "users.manage",
        icon: Activity,
      },
      {
        url: "/eventos",
        label: "Eventos",
        rule: "dashboard.all",
        icon: ScrollText,
      },
    ],
  },
];
const roleLabels: Record<string, string> = {
  super_admin: "Administración",
  admin: "Administrador/a",
  vendedor: "Asesor comercial",
  supervisor_ventas: "Supervisión comercial",
  direccion_administrativa: "Dirección administrativa",
  finanzas: "Finanzas",
  marketing: "Marketing",
  direccion_academica: "Dirección académica",
  director_carrera: "Dirección de carrera",
  docente: "Docente",
  tutor: "Tutor/a",
  contenidista: "Contenidos",
};
export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    router = useRouter();
  const [user, setUser] = useState<User | null>(null),
    [permissions, setPermissions] = useState<string[]>([]),
    [unread, setUnread] = useState(0),
    [error, setError] = useState(""),
    [demoMode, setDemoMode] = useState(false),
    [connected, setConnected] = useState<boolean | null>(null),
    [mobileOpen, setMobileOpen] = useState(false),
    [commandOpen, setCommandOpen] = useState(false),
    [query, setQuery] = useState(""),
    [profileOpen, setProfileOpen] = useState(false);
  const sidebar = useRef<HTMLElement>(null),
    profile = useRef<HTMLDivElement>(null);
  const visible = (rule: string) =>
    !rule || rule.split("|").some((p) => allowed(permissions, p));
  const flat = navigation.flatMap((g) => g.items),
    current = flat.find((n) => n.url === path),
    access = path === "/secuencias" ? "communications.manage" : current?.rule;
  useEffect(() => {
    request<{ demo_mode?: boolean }>("/health")
      .then((s) => {
        setDemoMode(Boolean(s.demo_mode));
        setConnected(true);
      })
      .catch(() => setConnected(false));
    if (path === "/login" || path === "/baja") return;
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    Promise.all([
      request<User>("/api/auth/me"),
      request<string[]>("/api/auth/permissions"),
    ])
      .then(([u, p]) => {
        setUser(u);
        setPermissions(p);
        setError("");
      })
      .catch((e) => setError(e.message));
    const refresh = () =>
      request<{ unread: number }>("/api/notifications")
        .then((x) => setUnread(x.unread))
        .catch(() => {});
    refresh();
    window.addEventListener("numen-notifications-changed", refresh);
    const timer = setInterval(refresh, 30000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("numen-notifications-changed", refresh);
    };
  }, [path, router]);
  useEffect(() => {
    setMobileOpen(false);
    setCommandOpen(false);
    setProfileOpen(false);
  }, [path]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMobileOpen(false);
        setQuery("");
        setCommandOpen((v) => !v);
      }
      if (e.key === "Escape") setProfileOpen(false);
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (!mobileOpen) return;
    const background = Array.from(
      document.querySelectorAll<HTMLElement>(".app-main,.mobile-nav"),
    ).map((node) => ({ node, inert: node.inert }));
    background.forEach((x) => (x.node.inert = true));
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const prior = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() =>
      sidebar.current
        ?.querySelector<HTMLButtonElement>(".sidebar-close")
        ?.focus(),
    );
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileOpen(false);
        return;
      }
      if (e.key === "Tab") {
        const nodes = Array.from(
          sidebar.current?.querySelectorAll<HTMLElement>(
            "a[href],button:not([disabled])",
          ) || [],
        ).filter((n) => n.offsetParent !== null);
        if (e.shiftKey && document.activeElement === nodes[0]) {
          e.preventDefault();
          nodes[nodes.length - 1]?.focus();
        } else if (
          !e.shiftKey &&
          document.activeElement === nodes[nodes.length - 1]
        ) {
          e.preventDefault();
          nodes[0]?.focus();
        }
      }
    }
    document.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = old;
      background.forEach((x) => (x.node.inert = x.inert));
      document.removeEventListener("keydown", key);
      prior?.isConnected && prior.focus();
    };
  }, [mobileOpen]);
  useEffect(() => {
    if (!profileOpen) return;
    function click(e: MouseEvent) {
      if (!profile.current?.contains(e.target as Node)) setProfileOpen(false);
    }
    document.addEventListener("mousedown", click);
    return () => document.removeEventListener("mousedown", click);
  }, [profileOpen]);
  function logout() {
    sessionStorage.removeItem("numen_token");
    setUser(null);
    router.replace("/login");
  }
  function openSearch() {
    setMobileOpen(false);
    setQuery("");
    setCommandOpen(true);
  }
  if (path === "/login" || path === "/baja") return <>{children}</>;
  if (!user)
    return (
      <div className="min-h-screen grid place-items-center">
        <div className="text-center">
          {error ? (
            <>
              <p role="alert" className="text-red-700 mb-5">
                {error}
              </p>
              <Link className="btn" href="/login">
                Volver a ingresar
              </Link>
            </>
          ) : (
            <Loading label="Preparando tu espacio de trabajo…" />
          )}
        </div>
      </div>
    );
  const results = flat.filter(
    (n) =>
      visible(n.rule) && n.label.toLowerCase().includes(query.toLowerCase()),
  );
  const bottom = flat.filter(
    (n) =>
      ["/", "/leads", "/tareas", "/ventas"].includes(n.url) && visible(n.rule),
  );
  const date = new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "short",
  }).format(new Date());
  return (
    <div className="app-shell">
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[150] focus:bg-white focus:p-3"
      >
        Ir al contenido
      </a>
      {mobileOpen && (
        <div
          className="mobile-sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        ref={sidebar}
        className={`sidebar ${mobileOpen ? "open" : ""}`}
        aria-label="Menú principal"
        role={mobileOpen ? "dialog" : undefined}
        aria-modal={mobileOpen ? true : undefined}
      >
        <div className="sidebar-brand">
          <span className="brand-mark" aria-hidden="true">
            N
          </span>
          <div>
            <div className="brand-word">
              numen<span className="text-[#a99bdc]">.</span>
            </div>
            <p className="brand-caption">Espacio comercial</p>
          </div>
          <button
            className="icon-button sidebar-close"
            aria-label="Cerrar menú"
            onClick={() => setMobileOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <div className="sidebar-workspace">
          <span className="workspace-logo">
            <Building2 size={16} />
          </span>
          <div className="workspace-copy">
            <strong>Academia Numen</strong>
            <span>Gestión comercial</span>
          </div>
        </div>
        <nav className="sidebar-scroll" aria-label="Principal">
          {navigation.map((g) => {
            const items = g.items.filter((n) => visible(n.rule));
            return items.length ? (
              <div className="nav-group" key={g.label}>
                <p className="nav-label">{g.label}</p>
                {items.map(({ url, label, icon: Icon }) => (
                  <Link
                    key={url}
                    href={url}
                    aria-current={path === url ? "page" : undefined}
                    className={`nav-link ${path === url ? "active" : ""}`}
                    onClick={() => setMobileOpen(false)}
                  >
                    <Icon size={17} strokeWidth={1.65} />
                    <span>{label}</span>
                    {url === "/notificaciones" && unread > 0 && (
                      <span
                        className="notification-count"
                        aria-label={`${unread} sin leer`}
                      >
                        {unread > 99 ? "99+" : unread}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            ) : null;
          })}
        </nav>
        <div className="sidebar-bottom" ref={profile}>
          <p className="system-status">
            <span
              className={`status-dot ${connected === false ? "offline" : ""}`}
            />
            {connected === null
              ? "Comprobando conexión"
              : connected
                ? "Sistema conectado"
                : "Revisar conexión"}
          </p>
          {profileOpen && (
            <div className="profile-menu">
              <Link href="/cuenta">
                <UserRound size={15} />
                Mi cuenta
              </Link>
              <button onClick={logout}>
                <LogOut size={15} />
                Cerrar sesión
              </button>
            </div>
          )}
          <button
            className="profile-button"
            aria-expanded={profileOpen}
            aria-label="Opciones de mi cuenta"
            onClick={() => setProfileOpen(!profileOpen)}
          >
            <Avatar name={user.full_name} />
            <span className="min-w-0 flex-1">
              <strong className="truncate-text">{user.full_name}</strong>
              <small>
                {roleLabels[user.role] || user.role.replaceAll("_", " ")}
              </small>
            </span>
            <ChevronDown size={15} />
          </button>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <button
            className="icon-button mobile-menu-button"
            aria-label="Abrir menú"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={22} />
          </button>
          <div className="breadcrumb">
            <span className="breadcrumb-home">Espacio de trabajo</span>
            <ChevronRight size={13} className="breadcrumb-separator" />
            <span>
              {current?.label ||
                (path === "/cuenta" ? "Mi cuenta" : "Comunicaciones")}
            </span>
          </div>
          <div className="topbar-actions">
            <button
              className="command-trigger"
              onClick={openSearch}
              aria-label="Buscar sección"
            >
              <Search size={15} />
              <span>Buscar sección…</span>
              <kbd>⌘ K</kbd>
            </button>
            <span className="topbar-date">
              <CalendarDays size={14} />
              {date}
            </span>
            <span className="topbar-divider" />
            <Link
              href="/notificaciones"
              className="icon-button topbar-bell"
              aria-label={`Notificaciones${unread ? `, ${unread} sin leer` : ""}`}
            >
              <Bell size={19} />
              {unread > 0 && <span className="bell-dot" />}
            </Link>
            <Link href="/cuenta" aria-label="Mi cuenta">
              <Avatar name={user.full_name} size="sm" />
            </Link>
          </div>
        </header>
        <main
          id="contenido-principal"
          tabIndex={-1}
          className="page-content animate-in"
        >
          {demoMode && (
            <div role="status" className="demo-banner">
              <Activity size={17} />
              <span>
                <strong>Demostración.</strong> Datos ficticios; sin correos,
                consumo de IA ni inscripciones externas.
              </span>
            </div>
          )}
          {access && !visible(access) ? (
            <div className="card">
              <p role="alert">Tu rol no tiene acceso a esta sección.</p>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
      <nav className="mobile-nav" aria-label="Accesos rápidos">
        {bottom.map(({ url, label, icon: Icon }) => (
          <Link
            className={path === url ? "active" : ""}
            key={url}
            href={url}
            aria-current={path === url ? "page" : undefined}
          >
            <Icon size={20} />
            <span>{url === "/tareas" ? "Tareas" : label}</span>
          </Link>
        ))}
        <button
          onClick={() => setMobileOpen(true)}
          aria-label="Ver todas las secciones"
        >
          <Menu size={20} />
          <span>Más</span>
        </button>
      </nav>
      <Dialog
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        title="¿A dónde querés ir?"
        description="Encontrá una sección de tu espacio de trabajo."
      >
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Leads, cursos, tareas…"
          label="Buscar sección"
        />
        <div className="command-results">
          {results.map(({ url, label, icon: Icon }) => (
            <Link href={url} key={url} onClick={() => setCommandOpen(false)}>
              <Icon size={17} />
              <span className="flex-1">{label}</span>
              <ChevronRight size={14} />
            </Link>
          ))}
          {!results.length && (
            <p className="py-6 text-center text-slate-400 text-sm">
              No encontramos una sección con ese nombre.
            </p>
          )}
        </div>
        <p className="command-hint">
          Tab para navegar · Enter para abrir · Esc para cerrar
        </p>
      </Dialog>
    </div>
  );
}
