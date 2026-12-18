"use client";
import {useState} from 'react';
import TemplateLibrary from './TemplateLibrary';
import SequencesPanel from './SequencesPanel';
import DeliveryPanel from './DeliveryPanel';
type Section='templates'|'sequences'|'deliveries';
export default function CommunicationsHub({initial='templates'}:{initial?:Section}){
 const [tab,setTab]=useState<Section>(initial);
 return <section><h1 className="text-3xl font-bold mb-2">Comunicaciones y emails</h1><p className="text-slate-500 mb-5">Plantillas por carpetas, secuencias y entregas en un solo lugar.</p><nav aria-label="Secciones de comunicaciones" className="flex flex-wrap gap-2 mb-7">{([['templates','Plantillas y carpetas'],['sequences','Secuencias'],['deliveries','Entregas y automatización']] as const).map(([key,label])=><button key={key} className={tab===key?'btn':'btn-secondary'} aria-pressed={tab===key} onClick={()=>setTab(key)}>{label}</button>)}</nav>{tab==='templates'?<TemplateLibrary/>:tab==='sequences'?<SequencesPanel/>:<DeliveryPanel/>}</section>;
}
