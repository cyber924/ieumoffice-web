import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
const source = path => fileURLToPath(new URL('./.ieum-v0144/packages/'+path,import.meta.url))
export default defineConfig({
 resolve:{alias:[
  {find:'@genoffice/agent-core/redact-range',replacement:source('agent-core/src/redact-range.ts')},
  {find:/^@genoffice\/pptx-engine\/(.+)$/,replacement:source('pptx-engine/src')+'/$1.ts'},
  {find:'@genoffice/zip-gate',replacement:source('zip-gate/src/index.ts')},
  {find:'@ieum/pagefit',replacement:fileURLToPath(new URL('./.ieum-v0144/apps/hwp/studio-plugin/pagefit.mjs',import.meta.url))},
  {find:'@genoffice/docx-engine',replacement:source('docx-engine/src/index.ts')}
 ]},
 build:{target:'es2022',rollupOptions:{input:{home:new URL('./index.html',import.meta.url).pathname,editor:new URL('./editor.html',import.meta.url).pathname}}},server:{port:5173}
})
