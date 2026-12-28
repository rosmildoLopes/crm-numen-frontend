export type Mapping={course_id:number;cohort_id:number|null;campus_course_id:number|null};
export function assertSavedMapping(expected:Mapping,actual:Mapping|undefined){
 if(!actual||actual.course_id!==expected.course_id||actual.cohort_id!==expected.cohort_id||actual.campus_course_id!==expected.campus_course_id){
  throw Error('No se pudo comprobar el vínculo guardado. Recargá la pantalla antes de continuar.');
 }
}
