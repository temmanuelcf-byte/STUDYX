import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import postcss from 'postcss';
import prefix from 'postcss-prefix-selector';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const scratch = await mkdtemp(join(tmpdir(), 'studyx-css-'));
const raw = join(scratch, 'raw.css');
try {
  for (const [name, scope] of [['arena', '.arena-scope'], ['finance', '.finance-scope']]) {
    const input = `src/${name}/${name}.input.css`;
    const output = `src/${name}/${name}.generated.css`;
    execFileSync(process.execPath,['node_modules/@tailwindcss/cli/dist/index.mjs','-i',input,'-o',raw],{stdio:'inherit'});
    let css=await readFile(raw,'utf8');
    const result=await postcss([prefix({prefix:scope,transform:(prefix,selector,prefixed)=>selector.startsWith('.dark')?selector.replace(/^\.dark/,scope+'.dark'):selector.includes(':root')?selector.replaceAll(':root',prefix):/^(html|body|#root)$/.test(selector)?prefix:prefixed})]).process(css,{from:undefined});
    const root=postcss.parse(result.css);
    // The host CSS is unlayered; keep utility specificity and supplied components scoped.
    root.walkAtRules('layer',rule=>{if(rule.nodes)rule.replaceWith(...rule.nodes);else rule.remove();});
    await writeFile(output,root.toString());
  }
} finally {
  await rm(scratch, { recursive: true, force: true });
}
