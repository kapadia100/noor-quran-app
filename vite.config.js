import {defineConfig} from 'vite'
import {readFileSync} from 'fs'
import {writePack} from './tools/pack-offline.mjs'
const pkg=JSON.parse(readFileSync(new URL('./package.json',import.meta.url)))
const packOffline=()=>({name:'pack-offline',closeBundle(){writePack('dist')},configureServer(){writePack('public')}})
export default defineConfig({plugins:[packOffline()],base: process.env.BASE || './',define:{__APP_VERSION__:JSON.stringify(pkg.version)}})
