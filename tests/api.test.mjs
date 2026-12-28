import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const code=ts.transpile(fs.readFileSync(new URL('../lib/api.ts',import.meta.url),'utf8'),{module:ts.ModuleKind.CommonJS});
function api(fetch,extra={}){
 const exports={};
 vm.runInNewContext(code,{exports,process:{env:{NEXT_PUBLIC_API_URL:'https://backend.example.com'}},fetch,...extra});
 return exports;
}
test('connection errors provide a readable message',async()=>{
 const client=api(async()=>{throw new TypeError('Load failed');});
 await assert.rejects(()=>client.request('/api/auth/login'),/No pudimos conectar con el servidor/);
});
test('expired sessions remove the token and return to login',async()=>{
 const removed=[];const window={location:{href:''}};
 const sessionStorage={getItem:()=> 'old-token',removeItem:key=>removed.push(key)};
 const client=api(async(url,options)=>{
  assert.equal(url,'https://backend.example.com/api/auth/me');
  assert.equal(options.headers.Authorization,'Bearer old-token');
  return {status:401};
 },{window,sessionStorage});
 await assert.rejects(()=>client.request('/api/auth/me'),/Sesión vencida/);
 assert.deepEqual(removed,['numen_token']);assert.equal(window.location.href,'/login');
});
test('wrong credentials do not redirect or clear an unrelated token',async()=>{
 const window={location:{href:''}};
 const client=api(async()=>({status:401,ok:false,json:async()=>({detail:'Credenciales inválidas'})}),{window,sessionStorage:{getItem:()=>'',removeItem:()=>assert.fail('Should not clear token on login failure')}});
 await assert.rejects(()=>client.request('/api/auth/login'),/Credenciales inválidas/);
 assert.equal(window.location.href,'');
});

test('form validation shows a human message without the submitted personal data',async()=>{
 const client=api(async()=>({status:422,ok:false,json:async()=>({detail:[{msg:'Value error, La matrícula no puede superar el importe total registrado',input:{email:'private@example.com',document:'11111111'}}]})}));
 await assert.rejects(()=>client.request('/api/sales'),error=>error.message==='La matrícula no puede superar el importe total registrado');
});
