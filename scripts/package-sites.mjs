import {readdir,rename,mkdir,copyFile} from 'node:fs/promises'
const entries=await readdir('dist')
if(!entries.includes('index.html')||entries.includes('client'))throw Error('Run the Vite build first')
await mkdir('dist/client')
for(const name of entries)await rename('dist/'+name,'dist/client/'+name)
await mkdir('dist/server')
await mkdir('dist/.openai')
await copyFile('worker/index.js','dist/server/index.js')
await copyFile('.openai/hosting.json','dist/.openai/hosting.json')
