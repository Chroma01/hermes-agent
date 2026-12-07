import { createRequire } from 'module'; const require = createRequire(import.meta.url);
if (!globalThis.__hermesBundleEnvApplied) { globalThis.__hermesBundleEnvApplied = true; 
for (const [key, value] of []) { if (value === null) process.env[key] = ''; else process.env[key] ??= value; }
 }
import{a,b,c,d,e,f}from"./electron-chunk-chunk-77OOUQ3R.mjs";import"./electron-chunk-chunk-TGBY6BHA.mjs";export{d as READ_SAFE_XML_PS,e as canonicalChannelPath,f as inspectRunningChannelApp,b as runChannelCommand,c as runChannelPowerShell,a as verifyChannelDownload};
