import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const source=fs.readFileSync(new URL('../lib/permissions.ts',import.meta.url),'utf8');
const js=ts.transpile(source,{module:ts.ModuleKind.CommonJS});
const exports={};new Function('exports',js)(exports);
const {allowed}=exports;
test('seller can read leads but cannot confirm sales or export',()=>{
 const seller=['leads.own','sales.own'];assert.equal(allowed(seller,'leads.read'),true);
 assert.equal(allowed(seller,'sales.manage'),false);assert.equal(allowed(seller,'leads.export'),false);
});
test('supervisor sales are read-only and super admin has all permissions',()=>{
 assert.equal(allowed(['sales.read'],'sales.manage'),false);
 assert.equal(allowed(['*'],'communications.manage'),true);
});
