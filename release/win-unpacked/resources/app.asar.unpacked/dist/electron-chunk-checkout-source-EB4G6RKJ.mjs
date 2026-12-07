import { createRequire } from 'module'; const require = createRequire(import.meta.url);
if (!globalThis.__hermesBundleEnvApplied) { globalThis.__hermesBundleEnvApplied = true; 
for (const [key, value] of []) { if (value === null) process.env[key] = ''; else process.env[key] ??= value; }
 }
import{a,b,c}from"./electron-chunk-chunk-KYP5RT6A.mjs";import"./electron-chunk-chunk-4XXO2IKQ.mjs";import"./electron-chunk-chunk-4DATYZAR.mjs";import"./electron-chunk-chunk-UKY2PVY2.mjs";import"./electron-chunk-chunk-IGID52RC.mjs";import"./electron-chunk-chunk-TGBY6BHA.mjs";export{c as readSourceUpdate,a as sourceChannelName,b as sourceUpdateEnvironment};
