import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import postcss from 'postcss';
import prefix from 'postcss-prefix-selector';
execFileSync(process.execPath,['node_modules/@tailwindcss/cli/dist/index.mjs','-i','src/arena/arena.input.css','-o','/tmp/studyx-arena-raw.css'],{stdio:'inherit'});
let css=await readFile('/tmp/studyx-arena-raw.css','utf8');
const result=await postcss([prefix({prefix:'.arena-scope',transform:(prefix,selector,prefixed)=>selector.startsWith('.dark')?selector.replace(/^\.dark/,'.arena-scope.dark'):selector.includes(':root')?selector.replaceAll(':root',prefix):/^(html|body|#root)$/.test(selector)?prefix:prefixed})]).process(css,{from:undefined});
const root=postcss.parse(result.css);
// The host CSS is unlayered; keep utility specificity and supplied components scoped.
root.walkAtRules('layer',rule=>{if(rule.nodes)rule.replaceWith(...rule.nodes);else rule.remove();});
await writeFile('src/arena/arena.generated.css',root.toString());
