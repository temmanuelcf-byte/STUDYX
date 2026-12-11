import React from 'react';
import {Sigma,Feather,Atom,Dna,Globe2,ChartNoAxesCombined,Cpu,Languages,MessageCircle,Activity,Scale,Compass,GraduationCap,BookOpen} from 'lucide-react';

// Original STUDYX subject emblems, built with the application's vector icon set.
const symbols={math:Sigma,fr:Feather,pc:Atom,svt:Dna,hg:Globe2,ses:ChartNoAxesCombined,snt:Cpu,en:Languages,es:MessageCircle,zh:Languages,eps:Activity,emc:Scale,dnl:Compass,ap:GraduationCap};
export default function SubjectEmblem({subject}:{subject:string}){
 const Symbol=symbols[subject]||BookOpen;
 return <div className="lib-cover-emblem" data-emblem={subject} aria-hidden="true"><svg viewBox="0 0 100 100" fill="none"><circle cx="50" cy="50" r="45" stroke="currentColor" strokeWidth=".6" opacity=".5"/><circle cx="50" cy="50" r="37" fill="currentColor" opacity=".06"/><path d="M50 1v7m0 84v7M1 50h7m84 0h7" stroke="currentColor" strokeWidth="1.2"/><circle cx="50" cy="5" r="1.5" fill="currentColor"/><circle cx="50" cy="95" r="1.5" fill="currentColor"/><Symbol x="28" y="28" width="44" height="44" strokeWidth="1.35"/></svg></div>
}
