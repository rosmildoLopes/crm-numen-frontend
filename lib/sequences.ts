export type Step={position?:number;delay_hours:number;subject:string;body:string};
export type Sequence={id:number;name:string;description:string;state:string;steps:Step[];enrollments:Record<string,number>;editable:boolean};
export type Enrollment={id:number;lead_id:number;lead_name:string;sequence_id:number;sequence_name:string;sequence_state:string;state:string;next_position:number;next_due_at:string;reason:string;messages:{position:number;status:string;outbox_id:number}[]};
export type Preference={email:string;consent:string;blocked:boolean;source:string;evidence:string;updated_at:string|null;history:{id:number;consent:string;blocked:boolean;source:string;created_at:string}[]};
export const sequenceStates:Record<string,string>={draft:'Borrador',active:'Activa',paused:'Pausada'};
export const enrollmentStates:Record<string,string>={active:'En curso',stopped:'Detenida',completed:'Completada'};
export const mailStates:Record<string,string>={completed:'Procesado',queued:'En cola',sending:'Enviando',sent:'Aceptado por SMTP',failed:'Fallido',review:'Revisar entrega',cancelled:'Cancelado'};
