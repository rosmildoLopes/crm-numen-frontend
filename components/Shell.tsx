"use client";
import {useEffect,useState} from 'react';
import {usePathname,useRouter} from 'next/navigation';
import Link from 'next/link';
import {request,User,getToken} from '@/lib/api';
const nav=[['/','Resumen'],['/leads','Leads'],['/pipeline','Pipeline'],['/cursos','Cursos'],['/usuarios','Usuarios']];
export default function Shell({children}:{children:React.ReactNode}){
 const path=usePathname(),router=useRouter();const [user,setUser]=useState<User|null>(null);
 useEffect(()=>{if(path==='/login')return;if(!getToken()){router.replace('/login');return;}request<User>('/api/auth/me').then(setUser).catch(()=>router.replace('/login'));},[path,router]);
 if(path==='/login')return <>{children}</>;
 if(!user)return <div className="p-10">Cargando sesión…</div>;
 return <div className="min-h-screen md:flex"><aside className="bg-slate-950 text-white md:w-64 p-6 flex-shrink-0"><div className="text-xl font-bold tracking-wide">NUMEN <span className="text-indigo-300">CRM</span></div><p className="text-xs text-slate-400 mt-1">Gestión comercial</p><nav className="flex md:flex-col flex-wrap gap-1 mt-9">{nav.filter(([url])=>url!=='/usuarios'||['super_admin','admin','direccion_administrativa'].includes(user.role)).map(([url,label])=><Link key={url} href={url} className={`px-4 py-3 rounded-lg text-sm ${path===url?'bg-indigo-700':'hover:bg-slate-800'}`}>{label}</Link>)}</nav><div className="mt-10 pt-5 border-t border-slate-800 text-xs"><p className="font-bold">{user.full_name}</p><p className="text-slate-400 mt-1">{user.role.replaceAll('_',' ')}</p><button className="mt-4 underline" onClick={()=>{sessionStorage.removeItem('numen_token');router.replace('/login')}}>Cerrar sesión</button></div></aside><main className="flex-1 min-w-0 p-5 md:p-9">{children}</main></div>;
}
