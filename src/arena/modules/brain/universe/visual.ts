import type { Node } from './engine';

const palette: Record<string, string> = {
  math: '#b59aff', pc: '#63c9f5', svt: '#94dfb5', fr: '#f4a8c9', hg: '#f8cc94',
  en: '#8eb8fc', zh: '#ed9f8c', snt: '#82dcda', ses: '#dbc38e', emc: '#bdd2ff',
};
export const nodeColor = (node: Node) => palette[node.subjectId] ?? '#bbb4d9';
export const nodeSize = (node: Node) => node.kind === 'subject' ? 1.5 : node.kind === 'chapter' ? .85 : .49;
