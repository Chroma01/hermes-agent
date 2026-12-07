import { createRequire } from 'module'; const require = createRequire(import.meta.url);
if (!globalThis.__hermesBundleEnvApplied) { globalThis.__hermesBundleEnvApplied = true; 
for (const [key, value] of []) { if (value === null) process.env[key] = ''; else process.env[key] ??= value; }
 }
import{a as o,h as c,j as d}from"./electron-chunk-chunk-TGBY6BHA.mjs";c();d();import f from"node:fs";var s="HERMES_DESKTOP_READY_FD";function y(r=process.env,n=f){let t=r[s];if(t===void 0)return!1;delete r[s];let e=Number(t);if(!Number.isInteger(e)||e<0)return!1;try{return n.writeSync(e,"r"),n.closeSync(e),!0}catch{return!1}}o(y,"notifyLauncherWindowRevealed");export{s as a,y as b};
