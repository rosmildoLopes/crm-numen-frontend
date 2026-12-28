import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const output=ts.transpileModule(fs.readFileSync(new URL('../lib/campus.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
const exports={};new Function('exports',output)(exports);
const {assertSavedMapping}=exports;
test('a generic course link cannot be accepted as a saved cohort link',()=>{
 const expected={course_id:15,cohort_id:1,campus_course_id:42};
 assert.throws(()=>assertSavedMapping(expected,{...expected,cohort_id:null}),/No se pudo comprobar/);
 assert.throws(()=>assertSavedMapping(expected,undefined),/No se pudo comprobar/);
 assert.doesNotThrow(()=>assertSavedMapping(expected,{...expected}));
});
test('missing or different remote targets cannot display a success confirmation',()=>{
 const expected={course_id:15,cohort_id:1,campus_course_id:42};
 assert.throws(()=>assertSavedMapping(expected,{...expected,campus_course_id:null}),/No se pudo comprobar/);
 assert.throws(()=>assertSavedMapping(expected,{...expected,campus_course_id:43}),/No se pudo comprobar/);
 assert.doesNotThrow(()=>assertSavedMapping({...expected,campus_course_id:null},{...expected,campus_course_id:null}));
});
