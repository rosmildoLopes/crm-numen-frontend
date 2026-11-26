"use client";
import {useEffect,useState} from 'react';
import {request,FollowupLead,User} from '@/lib/api';
export default function Followup(){
 const [items,setItems]=useState<FollowupLead[]>([]),[vendors,setVendors]=useState<User[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState<number|null>(null),[loading,setLoading]=useState(true);
 async function load(){try{const [a,b]=await Promise.all([request<FollowupLead[]>('/api/leads-followup'),request<User[]>('/api/vendors')]);setItems(a);setVendors(b)}catch(e){setError((e as Error).message)}finally{setLoading(false)}}
 useEffect(()=>{load();const timer=setInterval(load,60000);return()=>clearInterval(timer)},[]);
 async function assign(id:number,value:string){if(!value)return;setBusy(id);setError('');try{await request(`/api/leads/${id}`,{method:'PATCH',body:JSON.stringify({assigned_to_id:Number(value)})});await load()}catch(e){setError((e as Error).message)}finally{setBusy(null)}}
 return <section><h1 className="text-3xl font-bold">Seguimiento</h1><p className="text-slate-500 mt-2 mb-6">Consultas sin asignar. El umbral de alerta se configura en Reglas comerciales.</p>{error&&<p role="alert" className="text-red-700 mb-4">{error}</p>}{loading?<p>Cargando cola…</p>:!items.length?<div className="card">No hay consultas sin asignar.</div>:<div className="space-y-3">{items.map(x=><article className="card flex flex-wrap justify-between gap-4" key={x.id}><div><h2 className="font-bold">{x.name}</h2><p>{x.email}</p><p className={x.overdue?'text-amber-700 font-bold':'text-slate-500'}>{x.hours_waiting} horas · {x.overdue?'Atención prioritaria':'Dentro del plazo'}</p></div><label>Asignar vendedor<select aria-label={`Vendedor para ${x.name}`} className="input mt-2" value="" disabled={busy===x.id} onChange={e=>assign(x.id,e.target.value)}><option value="">Seleccionar…</option>{vendors.map(v=><option key={v.id} value={v.id}>{v.full_name}</option>)}</select></label></article>)}</div>}</section>
}
