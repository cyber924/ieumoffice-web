import { defineConfig } from 'vite'
export default defineConfig({build:{target:'es2022',rollupOptions:{input:{home:new URL('./index.html',import.meta.url).pathname,editor:new URL('./editor.html',import.meta.url).pathname}}},server:{port:5173}})
