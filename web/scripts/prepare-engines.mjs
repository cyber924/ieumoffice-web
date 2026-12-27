import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, copyFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'

// A pinned, unmodified upstream engine snapshot; the desktop application is not installed.
const root = dirname(dirname(fileURLToPath(import.meta.url)))
const pin = 'cebd02dbd6537411fad659183639d327653acb0d'
const vendor = join(root, '.ieum-v0144')
const core = join(vendor, 'vendor/rhwp-core')
const hashes = {'rhwp.js':'d5ea28435393c42a65a92647aa8fd1c84129dd4772893b4748de9a7a54ed2bbf','rhwp_bg.wasm':'f4c3d84066da1536e45a8ee9659bc7ce58c9dece86d2412521b87917df648c4c'}
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex')
const ready = () => Object.entries(hashes).every(([file, expected]) => existsSync(join(core,file)) && hash(join(core,file)) === expected) && existsSync(join(vendor,'packages/docx-engine/src/parse.ts')) && existsSync(join(vendor,'apps/hwp/studio-plugin/pagefit.mjs'))
if (!ready()) {
  const temp = mkdtempSync(join(tmpdir(),'milosoft-engines-'))
  try {
    const git = (...args) => execFileSync('git', args, {cwd:temp,stdio:'pipe',encoding:'utf8'}).trim()
    git('init','--quiet')
    git('fetch','--depth=1','--no-tags','https://github.com/pblsketch/ieumoffice.git','refs/tags/v0.14.4')
    if (git('rev-parse','FETCH_HEAD') !== pin) throw Error('Upstream tag no longer matches the reviewed commit')
    const archive = join(temp,'engines.tar')
    git('archive','--format=tar','--output='+archive,'FETCH_HEAD','packages/docx-engine/src','packages/pptx-engine/src','packages/agent-core/src','packages/zip-gate/src','apps/hwp/studio-plugin/pagefit.mjs','vendor/rhwp-core','LICENSE','NOTICE')
    rmSync(vendor,{recursive:true,force:true}); mkdirSync(vendor,{recursive:true})
    execFileSync('tar',['-xf',archive,'-C',vendor])
  } finally { rmSync(temp,{recursive:true,force:true}) }
}
if (!ready()) throw Error('Pinned engine SHA-256 verification failed')
const output = join(root,'public','hwpx-engine-v0144')
mkdirSync(output,{recursive:true})
for (const file of [...Object.keys(hashes),'LICENSE','THIRD_PARTY_LICENSES.md']) copyFileSync(join(core,file),join(output,file))
copyFileSync(join(vendor,'LICENSE'),join(output,'IEUM-LICENSE.txt'))
copyFileSync(join(vendor,'NOTICE'),join(output,'IEUM-NOTICE.txt'))
writeFileSync(join(output,'version.json'),JSON.stringify({upstream:'v0.14.4',commit:pin,rhwp:'0.9.1-ieum.59',hashes},null,2))
console.log('IeumOffice v0.14.4 engines verified and prepared')
