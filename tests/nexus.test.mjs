import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultNexus, moveItem, readNexus, safeRoute, tabVisit } from '../src/nexus/model.ts';

const registered=new Set(['/','/math','/brain/universe','/nexus/workspaces']);

test('Nexus only restores known routes and supported deep links',()=>{
  for(const path of ['/math','/brain/universe?concept=lesson%3Amath-09','/lecon/math-09','/nexus/workspaces/work-1'])assert.equal(safeRoute(path,registered),true);
  for(const path of ['javascript:alert(0)','//outside.test','/math#outside','/bibliotheque/../compte','/lecon/a b','/lecon/a\\b','/unknown',null])assert.equal(safeRoute(path,registered),false);
});
test('Nexus validates persisted preferences and repairs incomplete layouts',()=>{
  const prefs=readNexus({
    version:1,look:'unknown',dock:['/math','/math','/unknown'],active:'/bad',
    tabs:[{route:'/math',at:10,pinned:true},{route:'/math',at:20},{route:'/bad'}],
    widgetOrder:['brain','other','brain'],hiddenWidgets:['other','quick','quick'],
    workspaces:[{id:'one',name:' Révisions ',panels:['/formules','/formules'],divider:96},{id:'one',name:'Duplicate'}],
  },registered);
  assert.deepEqual(prefs.dock,['/math']);
  assert.deepEqual(prefs.tabs,[{route:'/math',at:10,pinned:true}]);
  assert.equal(prefs.active,'/');
  assert.equal(prefs.look,'immersive');
  assert.equal(prefs.widgetOrder[0],'brain');
  assert.deepEqual(prefs.hiddenWidgets,['quick']);
  assert.deepEqual(prefs.workspaces,[{id:'one',name:'Révisions',panels:['/formules','/simuler-notes'],split:true,divider:70}]);
  assert.deepEqual(readNexus({version:0},registered),defaultNexus);
});
test('Nexus preserves pinned tabs when committing a new route',()=>{
  const full={...defaultNexus,tabs:Array.from({length:16},(_,i)=>({route:'/lecon/course-'+i,at:i,pinned:i===0}))};
  const next=tabVisit(full,'/math',20);
  assert.equal(next.tabs.length,16);
  assert.equal(next.active,'/math');
  assert.ok(next.tabs.some(tab=>tab.pinned&&tab.route==='/lecon/course-0'));
  assert.ok(!next.tabs.some(tab=>tab.route==='/lecon/course-1'));
  assert.strictEqual(tabVisit(next,'/math',21),next);
  assert.equal(tabVisit(next,'/lecon/course-0',30).tabs[0].at,30);
});
test('Nexus reorders without mutating persisted input',()=>{
  const source=['a','b','c'];
  assert.deepEqual(moveItem(source,1,-1),['b','a','c']);
  assert.deepEqual(moveItem(source,0,-1),source);
  assert.deepEqual(source,['a','b','c']);
});
