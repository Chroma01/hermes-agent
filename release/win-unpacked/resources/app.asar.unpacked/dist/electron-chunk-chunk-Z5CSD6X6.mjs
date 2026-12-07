import { createRequire } from 'module'; const require = createRequire(import.meta.url);
if (!globalThis.__hermesBundleEnvApplied) { globalThis.__hermesBundleEnvApplied = true; 
for (const [key, value] of []) { if (value === null) process.env[key] = ''; else process.env[key] ??= value; }
 }
import{a as o,h as c,j as l}from"./electron-chunk-chunk-TGBY6BHA.mjs";c();l();async function m(e,u){let a,i=!1,g=o(async()=>{e.relaunch&&(a=await e.relaunch.register(),a.automatic||e.relaunch.onManual()),i=!0,await e.teardown()},"stop");try{return await u(g)}catch(n){let t=[n];try{await a?.cancel()}catch(r){t.push(r)}if(i)try{await e.restore()}catch(r){t.push(r)}let s=t.map(r=>r instanceof Error?r.message:String(r)).join("; ");throw e.emitProgress({stage:"error",message:s,percent:null}),t.length>1?new AggregateError(t,s,{cause:n}):n}}o(m,"applyPackagedHandoff");export{m as a};
