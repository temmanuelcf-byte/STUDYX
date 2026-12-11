// PostgreSQL local via PGlite. Aucun service distant ni donnée réelle.
import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const modulePath=process.env.PGLITE_MODULE;
const {PGlite}=await import(modulePath?pathToFileURL(modulePath).href:'@electric-sql/pglite');const db=new PGlite();const results=[];
async function test(name,fn){try{await fn();results.push({name,ok:true});console.log('PASS',name)}catch(e){results.push({name,ok:false,error:e.message});console.log('FAIL',name,e.message)}}
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth, public to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;insert into auth.users values ('${A}'),('${B}');`);
await db.exec(fs.readFileSync('supabase/schema.sql','utf8'));
async function identity(role,id=''){await db.exec(`reset role;set role ${role};select set_config('request.jwt.claim.sub','${id}',false);`)}
const payload=JSON.stringify({app:'STUDYX',schema:4,state:{events:[],notes:[]},attachments:[]});
async function save(rev,doc=payload){return (await db.query('select public.save_studyx_backup($1::jsonb,$2) as revision',[doc,rev])).rows[0].revision}
async function denied(fn){let failed=false;try{await fn()}catch{failed=true}if(!failed)throw Error('Accès autorisé à tort')}
await test('SQL : création et incrément de sa sauvegarde',async()=>{await identity('authenticated',A);if(Number(await save(0))!==1||Number(await save(1))!==2)throw Error('Révision incohérente')});
await test('SQL : une révision périmée ne remplace pas la sauvegarde',async()=>{await denied(()=>save(1))});
await test('SQL : un autre compte ne lit pas la sauvegarde',async()=>{await identity('authenticated',B);if((await db.query('select * from public.studyx_backups')).rows.length)throw Error('Donnée privée exposée')});
await test('SQL : chaque compte a sa propre ligne',async()=>{if(Number(await save(0))!==1)throw Error('Pas de sauvegarde B');const rows=(await db.query('select * from public.studyx_backups')).rows;if(rows.length!==1||rows[0].user_id!==B)throw Error('Mauvaise identité')});
await test('SQL : les écritures directes sont interdites',async()=>{await denied(()=>db.exec(`update public.studyx_backups set payload='{}';`))});
await test('SQL : une sauvegarde incomplète est refusée',async()=>{await denied(()=>save(1,'{}'))});
await test('SQL : les visiteurs anonymes ne lisent ni n’écrivent',async()=>{await identity('anon');await denied(()=>db.query('select * from public.studyx_backups'));await denied(()=>save(0))});
await test('SQL : supprimer son compte conserve l’autre compte',async()=>{await identity('authenticated',B);await db.exec('select public.delete_studyx_account()');await identity('authenticated',A);const rows=(await db.query('select * from public.studyx_backups')).rows;if(rows.length!==1||rows[0].user_id!==A)throw Error('Suppression trop large')});
await test('SQL : la sauvegarde du compte supprimé est effacée',async()=>{await identity('postgres');if((await db.query('select * from public.studyx_backups where user_id=$1',[B])).rows.length)throw Error('Sauvegarde orpheline')});
await db.close();fs.writeFileSync('docs/database-tests.json',JSON.stringify({engine:'PGlite local, rôles PostgreSQL et auth.uid de test',results},null,2));if(results.some(r=>!r.ok))process.exitCode=1;
