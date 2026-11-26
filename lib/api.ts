export const API=process.env.NEXT_PUBLIC_API_URL||'http://localhost:8000';
export type User={id:number;email:string;full_name:string;role:string;active:boolean};
export type Course={id:number;name:string;description:string;price:string|null;currency:string;active:boolean;campus_course_id:string|null;price_on_request?:boolean;school?:string;program_type?:string;duration?:string};
export type Lead={id:number;first_name:string;last_name:string;email:string;phone:string;source:string;status:string;course_id:number|null;assigned_to_id:number|null;created_at:string};
export const statuses:Record<string,string>={recibido:'Recibido',pendiente_contacto:'Pendiente',contactado:'Contactado',pensando:'Lo está pensando',no_compro:'No compró',compro:'Compró'};
export function getToken(){if(typeof window==='undefined')return '';return sessionStorage.getItem('numen_token')||'';}
export async function request<T>(path:string,options:RequestInit={}):Promise<T>{
 const headers:Record<string,string>={'Content-Type':'application/json',...(options.headers as Record<string,string>||{})};
 const token=getToken();if(token)headers.Authorization=`Bearer ${token}`;
 const res=await fetch(`${API}${path}`,{...options,headers,cache:'no-store'});
 if(res.status===401&&typeof window!=='undefined'&&!path.includes('/auth/login')){sessionStorage.removeItem('numen_token');window.location.href='/login';throw Error('Sesión vencida');}
 if(!res.ok){const error=await res.json().catch(()=>({detail:'Error inesperado'}));throw Error(typeof error.detail==='string'?error.detail:JSON.stringify(error.detail));}
 return res.json() as Promise<T>;
}

export type FollowupLead={id:number;name:string;email:string;course_id:number|null;created_at:string;hours_waiting:number;overdue:boolean};
export type LeadActivity={id:number;action:string;detail:string;created_at:string;actor_id:number|null};

export type Task={id:number;lead_id:number;owner_id:number;title:string;detail:string;due_at:string;status:string;lead_name:string;overdue:boolean};
export type Contact={id:number;actor_id:number;channel:string;outcome:string;detail:string;created_at:string};
