export const API=process.env.NEXT_PUBLIC_API_URL||'http://localhost:8000';
export type User={id:number;email:string;full_name:string;role:string;active:boolean};
export type Course={id:number;name:string;description:string;price:string|null;currency:string;active:boolean;campus_course_id:string|null;price_on_request?:boolean;school?:string;school_short_name?:string;program_type?:string;duration?:string};
export type Lead={id:number;first_name:string;last_name:string;email:string;phone:string;source:string;status:string;course_id:number|null;assigned_to_id:number|null;created_at:string};
export const statuses:Record<string,string>={recibido:'Recibido',pendiente_contacto:'Pendiente',contactado:'Contactado',pensando:'Lo está pensando',no_compro:'No compró',compro:'Compró'};
export function getToken(){if(typeof window==='undefined')return '';return sessionStorage.getItem('numen_token')||'';}
export async function request<T>(path:string,options:RequestInit={}):Promise<T>{
 const headers:Record<string,string>={'Content-Type':'application/json',...(options.headers as Record<string,string>||{})};
 const token=getToken();if(token)headers.Authorization=`Bearer ${token}`;
 let res:Response;
 try{res=await fetch(`${API}${path}`,{...options,headers,cache:'no-store'});}catch{throw Error('No pudimos conectar con el servidor. Revisá tu conexión y volvé a intentar.');}
 if(res.status===401&&typeof window!=='undefined'&&!path.includes('/auth/login')){sessionStorage.removeItem('numen_token');window.location.href='/login';throw Error('Sesión vencida');}
 if(!res.ok){const error=await res.json().catch(()=>({detail:'Error inesperado'}));const detail=error.detail;throw Error(typeof detail==='string'?detail:Array.isArray(detail)?detail.map((x:{msg?:string})=>String(x.msg||'Revisar los datos del formulario').replace(/^Value error, /,'')).join(' · '):'No se pudo completar la operación.');}
 return res.json() as Promise<T>;
}

export type FollowupLead={id:number;name:string;email:string;course_id:number|null;created_at:string;hours_waiting:number;overdue:boolean};
export type LeadActivity={id:number;action:string;detail:string;created_at:string;actor_id:number|null};

export type Task={id:number;lead_id:number;owner_id:number;title:string;detail:string;due_at:string;status:string;lead_name:string;overdue:boolean};
export type Contact={id:number;actor_id:number;channel:string;outcome:string;detail:string;created_at:string};

export type Cohort={id:number;course_id:number;name:string;schedule:string;starts_on:string|null;active:boolean};
export type SaleDetails={document_number:string|null;enrollment_email:string|null;has_registration_fee:boolean|null;registration_fee:string|null;payment_method:'debit'|'credit'|'transfer'|null;installments:3|6|12|null;cohort_id:number|null;cohort_name:string;enrolled_on:string|null};
export type CampusEnrollment={status:string;email:string;campus_course_id:number|null;attempts:number;error:string;campus_user_id:number|null;campus_enrollment_id:number|null;student_created:boolean;synced_at:string|null;next_attempt_at:string;verification:{status:string;error:string;course_title:string;campus_cohort_name:string;campus_cohort_id:number|null;verified_at:string|null;next_attempt_at:string}|null};
export type Sale={campus_enrollment:CampusEnrollment|null;currency:string;id:number;lead_id:number;course_id:number;amount:string;payment_reference:string;status:string;details:SaleDetails|null};
export type MailFolder={id:number;name:string};
export type LibraryTemplate={id:number;name:string;folder_id:number|null;course_id:number|null;subject:string;body:string;active:boolean};
export const leadSources:Record<string,string>={manual:'Carga manual',web_pre_registration:'Preinscripción web',web:'Sitio web',whatsapp:'WhatsApp',meta:'Meta (Facebook / Instagram)',instagram:'Instagram',facebook:'Facebook',google:'Google',referral:'Referido',event:'Evento',csv:'Importación CSV',other:'Otro'};
export function sourceLabel(value:string){return leadSources[value]||value||'Sin especificar';}
export function schoolLabel(course:Course){return course.school_short_name||course.school?.replace(/^Escuela\s+(de|del|en)\s+/i,'')||'Catálogo general';}
