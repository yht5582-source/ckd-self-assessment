// Run with Node 20+ from the repository root: node tests/recovery.test.cjs
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(path.resolve(__dirname,'../recovery.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).join('\n');
const run=new Function('location','history','window','document','localStorage','fetch','crypto','btoa','TextEncoder','setTimeout','clearTimeout',scripts);
const PAGE='https://yht5582-source.github.io/ckd-self-assessment/recovery.html',STORE='ckd-recovery-pkce-v732',verifier='A'.repeat(43),saved=JSON.stringify({verifier,at:Date.now()});
function make(suffix='',responses=[],initial=null,origin='https://yht5582-source.github.io'){
 const el=new Map(),state=new Map(),calls=[],historyCalls=[],events={};const pathname='/ckd-self-assessment/recovery.html';const loc={origin,pathname,href:origin+pathname+suffix,replace(v){this.href=v}};
 const $=id=>{if(!el.has(id))el.set(id,{hidden:['requestForm','passwordForm'].includes(id),textContent:'',value:'',disabled:false,validity:{valid:true},reset(){if(id==='passwordForm'){$('password').value='';$('confirm').value=''}}});return el.get(id)};
 if(initial)state.set(STORE,initial);
 const win={addEventListener:(name,f)=>events[name]=f};win.self=win;win.top=win;
 const ls={getItem:k=>state.get(k)||null,setItem:(k,v)=>state.set(k,v),removeItem:k=>state.delete(k)};
 const fetcher=async(u,o)=>{calls.push({u,o});let r=responses.shift();if(!r)throw Error('Unexpected fetch');if(r instanceof Error)throw r;return {status:r.status||200,ok:(r.status||200)<400,json:async()=>r.data||{}}};
 const crypt={getRandomValues:b=>require('node:crypto').webcrypto.getRandomValues(b),subtle:{digest:async(...args)=>require('node:crypto').webcrypto.subtle.digest(...args)}};
 run(loc,{replaceState:(a,b,c)=>{historyCalls.push(c);loc.href=origin+c}},win,{getElementById:$},ls,fetcher,crypt,btoa,TextEncoder,()=>1,()=>{});
 return {$,state,calls,historyCalls,events,location:loc};
}
const flush=async()=>{for(let i=0;i<10;i++)await new Promise(r=>setImmediate(r))};
const submit=async(e,id)=>{await e.$(id).onsubmit({preventDefault(){}});await flush()};
let n=0;function check(label,v){assert.ok(v,label);console.log('PASS: '+label);n++}
(async()=>{
 let a=make('',[{status:200}]);await flush();check('request form visible',!a.$('requestForm').hidden);a.$('email').value='test@example.invalid';await submit(a,'requestForm');let b=JSON.parse(a.calls[0].o.body), stored=JSON.parse(a.state.get(STORE));const challenge=require('node:crypto').createHash('sha256').update(stored.verifier).digest('base64url');check('PKCE request fixed redirect, true SHA256 challenge, no password',a.calls[0].u.endsWith('/recover?redirect_to='+encodeURIComponent(PAGE))&&b.code_challenge_method==='s256'&&b.code_challenge===challenge&&b.email==='test@example.invalid'&&!b.password);check('request avoids guaranteeing delivery',a.$('status').textContent.includes('不代表郵件已送達'));
 let u=make('?code=test_code',[{data:{access_token:'test-token',refresh_token:'never persisted'}},{data:{id:'test',email:'test@example.invalid'}},{data:{id:'test'}},{status:204}],saved);await flush();check('callback URL scrubbed and verifier removed',u.historyCalls[0]==='/ckd-self-assessment/recovery.html'&&!u.state.has(STORE));check('code exchange, then user validation',u.calls.length===2&&u.calls[0].u.endsWith('grant_type=pkce')&&u.calls[1].u.endsWith('/user')&&!u.$('passwordForm').hidden);
 u.$('password').value='ExampleNewPassword!';u.$('confirm').value='different';await submit(u,'passwordForm');check('mismatch triggers no write',u.calls.length===2&&u.$('status').textContent.includes('不一致'));u.$('confirm').value=u.$('password').value;await submit(u,'passwordForm');check('password update and local logout, fields cleared',u.calls.length===4&&u.calls[2].o.method==='PUT'&&u.calls[2].o.headers.Authorization==='Bearer test-token'&&u.calls[3].u.endsWith('/logout?scope=local')&&u.$('password').value===''&&u.$('passwordForm').hidden&&u.$('heading').textContent==='新密碼已設定'&&u.state.size===0);
 let m=make('?code=missing',[],null);await flush();check('missing verifier blocks exchange',m.calls.length===0&&m.$('passwordForm').hidden&&m.$('status').textContent.includes('未找到'));
 let exp=make('?code=expired',[],JSON.stringify({verifier,at:Date.now()-7200000}));await flush();check('expired verifier fails closed',exp.calls.length===0&&exp.$('passwordForm').hidden&&!exp.state.has(STORE));
 let inv=make('?code=bad',[{status:400,data:{error_code:'flow_state_not_found'}}],saved);await flush();check('rejected exchange returns to request mode',inv.calls.length===1&&inv.$('passwordForm').hidden&&!inv.$('requestForm').hidden);
 let implicit=make('#access_token=fake&refresh_token=fake&type=recovery',[],saved);await flush();check('unexpected implicit tokens scrubbed and rejected',implicit.historyCalls.length===1&&implicit.calls.length===0&&implicit.$('passwordForm').hidden);
 let off=make('',[],null,'https://example.invalid');await flush();check('preview cannot send email',off.$('requestForm').hidden&&off.calls.length===0);
 let err=make('',[{status:429,data:{error_code:'over_email_send_rate_limit'}}]);await flush();err.$('email').value='test@example.invalid';await submit(err,'requestForm');check('rate limit handled',err.$('status').textContent.includes('頻繁')&&!err.state.has(STORE));
 let expired=make('?code=test2',[{data:{access_token:'test-token'}},{data:{id:'test',email:'test@example.invalid'}},{status:401,data:{error_code:'session_expired'}}],saved);await flush();expired.$('password').value='ExamplePassword!';expired.$('confirm').value='ExamplePassword!';await submit(expired,'passwordForm');check('expired session fails safely',expired.$('passwordForm').hidden&&!expired.$('requestForm').hidden&&expired.$('status').textContent.includes('失效'));
 let weak=make('?code=test3',[{data:{access_token:'test-token'}},{data:{id:'test',email:'test@example.invalid'}},{status:422,data:{error_code:'weak_password'}}],saved);await flush();weak.$('password').value='ExamplePassword!';weak.$('confirm').value='ExamplePassword!';await submit(weak,'passwordForm');check('weak password response clears inputs and allows retry',!weak.$('passwordForm').hidden&&weak.$('password').value===''&&weak.$('status').textContent.includes('強度'));
 console.log(n+' checks passed; no real emails, accounts, passwords or network requests.');
})().catch(e=>{console.error(e);process.exitCode=1});
