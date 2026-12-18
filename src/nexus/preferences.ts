import { store } from '../legacy/core/store.js';
import { readNexus, type NexusPreferences } from './model';
import { registered } from './registry';
export const nexusPrefs = () => readNexus(store.get('prefs.nexus',null),registered);
export function updateNexus(change:(prefs:NexusPreferences)=>NexusPreferences) {
  const current=nexusPrefs();
  const next=change(current);
  if(next===current)return;
  store.set('prefs.nexus',readNexus(next,registered));
  return store.flush();
}
