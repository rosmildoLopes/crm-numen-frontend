import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
function load(file,jsx=false){const output=ts.transpileModule(fs.readFileSync(new URL(file,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;const exports={};new Function('exports','require',output)(exports,require);return exports;}
const {emptyEnrollment,enrollmentForm,enrollmentPayload}=load('../components/EnrollmentFields.tsx',true);
const {schoolLabel,sourceLabel}=load('../lib/api.ts');
test('legacy enrollments do not invent dates, documents or tuition',()=>{
 const blank=enrollmentForm(null);assert.equal(blank.enrolled_on,'');assert.equal(blank.document_number,'');assert.equal(blank.has_registration_fee,'');
 const payload=enrollmentPayload(blank);assert.equal(payload.enrolled_on,null);assert.equal(payload.has_registration_fee,null);
});
test('switching away from credit or tuition omits stale dependent fields',()=>{
 const form={...emptyEnrollment(),payment_method:'transfer',installments:'12',has_registration_fee:'false',registration_fee:'100',enrollment_email:' user@example.com '};
 const payload=enrollmentPayload(form);assert.equal(payload.installments,null);assert.equal(payload.registration_fee,null);assert.equal(payload.enrollment_email,'user@example.com');
});
test('credit and course cohort keep typed values in request payloads',()=>{
 const payload=enrollmentPayload({...emptyEnrollment(),payment_method:'credit',installments:'6',cohort_id:'12',has_registration_fee:'true',registration_fee:'50.00',enrolled_on:'2026-12-11'});
 assert.equal(payload.installments,6);assert.equal(payload.cohort_id,12);assert.equal(payload.registration_fee,'50.00');assert.equal(payload.enrolled_on,'2026-12-11');
});
test('school aliases preserve academic names and unknown lead origins stay visible',()=>{
 const course={name:'Carrera con nombre académico completo',school:'Escuela de Tecnología',school_short_name:'Tech'};
 assert.equal(schoolLabel(course),'Tech');assert.equal(course.name,'Carrera con nombre académico completo');
 assert.equal(schoolLabel({...course,school_short_name:''}),'Tecnología');assert.equal(sourceLabel('campaña-anterior'),'campaña-anterior');assert.equal(sourceLabel('web_pre_registration'),'Preinscripción web');
});
