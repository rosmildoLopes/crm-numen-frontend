"use client";
import {useEffect,useState} from 'react';
import {usePathname,useRouter} from 'next/navigation';
import Link from 'next/link';
import {request,User,getToken} from '@/lib/api';
import {allowed} from '@/lib/permissions';
const nav=[['/','Resumen','leads.read'],['/leads','Leads','leads.read'],['/seguimiento','Seguimiento','leads.assign'],['/pipeline','Pipeline','leads.read'],['/tareas','Tareas y agenda','leads.read'],['/contactos','Contactos','leads.read'],['/preferencias','Preferencias y seguimiento','leads.read'],['/secuencias','Secuencias de email','communications.manage'],['/metricas','Métricas','leads.read'],['/herramientas','Importar y duplicados','leads.manage'],['/reglas','Reglas comerciales','leads.assign'],['/asistente','Asistente IA','ai.use'],['/ventas','Ventas','sales.own|sales.manage|sales.read'],['/cursos','Cursos',''],['/usuarios','Usuarios','users.manage'],['/notificaciones','Notificaciones',''],['/comunicaciones','Comunicaciones','communications.manage'],['/eventos','Eventos','dashboard.all']];
export default function Shell({children}:{children:React.ReactNode}){
 const path=usePathname(),router=useRouter();const [user,setUser]=useState<User|null>(null),[permissions,setPermissions]=useState<string[]>([]),[unread,setUnread]=useState(0),[error,setError]=useState(''),[demoMode,setDemoMode]=useState(false);
 useEffect(()=>{request<{demo_mode?:boolean}>('/health').then(s=>setDemoMode(Boolean(s.demo_mode))).catch(()=>{});if((path==='/login'||path==='/baja'))return;if(!getToken()){router.replace('/login');return;}
 Promise.all([request<User>('/api/auth/me'),request<string[]>('/api/auth/permissions')]).then(([u,p])=>{setUser(u);setPermissions(p)}).catch(e=>setError(e.message));
 const refresh=()=>request<{unread:number}>('/api/notifications').then(x=>setUnread(x.unread)).catch(()=>{});refresh();const timer=setInterval(refresh,30000);return ()=>clearInterval(timer);
 },[path,router]);
 if((path==='/login'||path==='/baja'))return <>{children}</>;
 if(!user)return <p className="p-10" role="status">{error||'Cargando sesión…'}</p>;
 const access=nav.find(([url])=>url===path)?.[2];
 const visible=(rule:string)=>!rule||rule.split('|').some(p=>allowed(permissions,p));
 return <div className="min-h-screen md:flex"><aside className="bg-slate-950 text-white md:w-64 p-6 flex-shrink-0"><div className="text-xl font-bold tracking-wide">NUMEN <span className="text-indigo-300">CRM</span></div><p className="text-xs text-slate-400 mt-1">Academia Numen · V6</p><nav aria-label="Principal" className="flex md:flex-col flex-wrap gap-1 mt-9">{nav.filter(([, ,rule])=>visible(rule)).map(([url,label])=><Link key={url} href={url} aria-current={path===url?'page':undefined} className={`px-4 py-3 rounded-lg text-sm ${path===url?'bg-indigo-700':'hover:bg-slate-800'}`}>{label}{url==='/notificaciones'&&unread>0?` (${unread})`:''}</Link>)}</nav><div className="mt-10 pt-5 border-t border-slate-800 text-xs"><p className="font-bold">{user.full_name}</p><p className="text-slate-400 mt-1">{user.role.replaceAll('_',' ')}</p><button className="mt-4 underline" onClick={()=>{sessionStorage.removeItem('numen_token');setUser(null);router.replace('/login')}}>Cerrar sesión</button></div></aside><main className="flex-1 min-w-0 p-5 md:p-9">{demoMode&&<div role="status" className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950"><p className="font-bold">Demostración · Datos ficticios</p><p className="text-sm mt-1">Las ventas, pagos, contactos y estados de entrega de los ejemplos son simulados. No se envían emails ni se consume IA externa. Los cursos tienen precio a consultar.</p></div>}{access&&!visible(access)?<p role="alert">Tu rol no tiene acceso a esta sección.</p>:children}</main></div>;
}
