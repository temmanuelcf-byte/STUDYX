import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, ArrowRight, BookOpen, CalendarDays, Compass, FlaskConical,
  GraduationCap, LayoutGrid, PenTool, Search, Settings, Sparkles, Star, X,
} from "lucide-react";
import { catalog, sections, headings } from "./sections";
import { nexusPrefs, updateNexus } from "./preferences";
import { fold } from "../search/model.mjs";
import { byRoute } from "./registry";

const folders = [
  { id: "cours", label: "Cours et documents", icon: BookOpen, tone: "violet", description: "Matières, cahiers et bibliothèque", groups: ["Retrouver un cours", "Mes supports"] },
  { id: "ia", label: "IA et révisions", icon: Sparkles, tone: "cyan", description: "AI Suite, quiz et flashcards", groups: ["Commencer une séance", "Préparer un contrôle", "Revoir et progresser", "Autres méthodes", "Relier les notions"], featured: ["/ia-suite"] },
  { id: "planning", label: "Planning et devoirs", icon: CalendarDays, tone: "blue", description: "Emploi du temps, agenda et PRONOTE", groups: ["Ma semaine", "Organisation", "Ma journée"] },
  { id: "maths", label: "Maths et sciences", icon: FlaskConical, tone: "mint", description: "Calculatrice, formules et expériences", groups: ["Laboratoires"] },
  { id: "explorer", label: "Explorer", icon: Compass, tone: "blue", description: "Atlas, espace, univers interactifs et finance", groups: ["Explorer", "Univers interactifs", "Éducation financière"] },
  { id: "creer", label: "Créer", icon: PenTool, tone: "rose", description: "Studio, tableaux et programmation", groups: ["Créer"] },
  { id: "resultats", label: "Mes résultats", icon: GraduationCap, tone: "gold", description: "Notes, moyenne et progression", groups: ["Mes résultats"] },
  { id: "espace", label: "Compte et réglages", icon: Settings, tone: "violet", description: "Préférences, outils et sauvegardes", groups: ["Mon espace", "Autres outils"] },
];

const toolFolders = new Map(catalog.map(item => [
  item.route, folders.find(folder => folder.featured?.includes(item.route))
    ?? folders.find(folder => folder.groups.includes(item.slot.title)),
]));
const featured = ["/ia-suite", "/matieres", "/learn", "/emploi-du-temps", "/devoirs", "/bibliotheque"];
const aliases: Record<string, string> = {
  "/ia-suite": "fusion chat pdf powerpoint pptx docx intelligence artificielle",
  "/scanner": "photo OCR image exercice scanner",
  "/professor": "cours expliquer comprendre tableau professeur",
  "/learn": "mémoriser réviser quiz cartes flashcards",
  "/math": "maths calculatrice graphique équation",
  "/finance": "argent intérêts budget comptabilité",
  "/notes": "bulletin moyenne résultats",
};
const description: Record<string, string> = {
  "/ia-suite": "Interroger et comparer tes documents",
  "/matieres": "Retrouver tes cours par matière",
  "/learn": "Réviser avec des cartes et des quiz",
  "/emploi-du-temps": "Voir tes prochains cours",
  "/devoirs": "Suivre le travail à faire",
  "/bibliotheque": "Retrouver tes manuels et PDF",
};

type Item = typeof catalog[number];

function AppList({items, dock}: {items: Item[]; dock: string[]}) {
  return <ul className="nx-apps">
    {items.map(({route,label,icon:Icon})=>{
      const pinned=dock.includes(route);
      return <li key={route}>
        <Link to={route}>
          <span className="nx-app-icon" data-tone={toolFolders.get(route)?.tone} aria-hidden="true"><Icon size={20}/></span>
          <span className="nx-app-copy">{label}{description[route]&&<small>{description[route]}</small>}</span>
        </Link>
        <button type="button" className="nx-icon" title={pinned?"Retirer des raccourcis":"Ajouter aux raccourcis"}
          aria-label={"Raccourci · "+label} aria-pressed={pinned} disabled={!pinned&&dock.length>=10}
          onClick={()=>updateNexus(p=>({...p,dock:p.dock.includes(route)?p.dock.filter(r=>r!==route):[...p.dock,route]}))}>
          <Star size={16} fill={pinned?"currentColor":"none"} aria-hidden="true"/>
        </button>
      </li>;
    })}
  </ul>;
}

export function Directory({ index }: { index: number }) {
  const heading=useRef<HTMLHeadingElement>(null);
  const [query,filter]=useState("");
  const [params,setParams]=useSearchParams();
  const dock=nexusPrefs().dock;
  const apps=index===4;
  const requested=apps?params.get("folder"):null;
  const folder=folders.find(item=>item.id===requested);
  const selected=folder?.id??(requested==="all"?"all":"");
  const words=fold(query).trim().split(/\s+/).filter(Boolean);
  const searching=words.length>0;
  const overview=apps&&!selected&&!searching;
  const pinned=dock.flatMap(route=>catalog.filter(item=>item.route===route));
  const starting=featured.flatMap(route=>catalog.filter(item=>item.route===route));
  const visible=catalog.filter(item=>{
    if(!apps&&item.slot.n!==index)return false;
    if(!searching&&folder&&toolFolders.get(item.route)!==folder)return false;
    const searchText=fold([item.label,byRoute.get(item.route)?.label,item.route,item.slot.title,
      sections[item.slot.n].label,toolFolders.get(item.route)?.label,description[item.route],aliases[item.route]].join(" "));
    return words.every(word=>searchText.includes(word));
  });

  function select(id:string) {
    filter("");
    const next=new URLSearchParams(params);
    if(id)next.set("folder",id);else next.delete("folder");
    setParams(next);
    document.querySelector(".nx-main")?.scrollTo({top:0});
    requestAnimationFrame(()=>heading.current?.focus({preventScroll:true}));
  }

  return <div className="nx-page nx-directory">
    {apps&&selected&&<button type="button" className="nx-button nx-directory-back" onClick={()=>select("")}>
      <ArrowLeft size={17} aria-hidden="true"/>Toutes les catégories
    </button>}
    <h1 ref={heading} tabIndex={-1}>{searching&&apps?"Applications":folder?.label??sections[index].label}</h1>
    <div className="nx-find">
      <Search size={18} aria-hidden="true"/>
      <input aria-label="Filtrer les outils" type="search" value={query} onChange={event=>filter(event.target.value)}
        placeholder={apps?"Chercher une app ou une action…":"Chercher dans cette rubrique…"} />
      {query&&<button type="button" className="nx-icon" aria-label="Effacer le filtre" onClick={()=>filter("")}><X size={16} aria-hidden="true"/></button>}
    </div>

    {overview&&<>
      <section aria-labelledby="nx-app-folders">
        <h2 id="nx-app-folders"><LayoutGrid size={18} aria-hidden="true"/>Catégories</h2>
        <div className="nx-folders">
          {folders.map(({id,label,description,tone,icon:Icon})=><button type="button" key={id}
            className="nx-folder" onClick={()=>select(id)}>
            <span className="nx-app-icon" data-tone={tone} aria-hidden="true"><Icon size={22}/></span>
            <span className="nx-app-copy"><strong>{label}</strong><small>{description}</small></span>
            <ArrowRight size={16} className="nx-folder-arrow" aria-hidden="true"/>
          </button>)}
        </div>
        <button type="button" className="nx-button nx-show-all" onClick={()=>select("all")}>
          <LayoutGrid size={17} aria-hidden="true"/>Afficher toutes les apps
        </button>
      </section>
      <section aria-labelledby="nx-app-start">
        <h2 id="nx-app-start"><Star size={18} aria-hidden="true"/>{pinned.length?"Mes raccourcis":"Pour commencer"}</h2>
        <AppList items={pinned.length?pinned:starting} dock={dock}/>
      </section>
    </>}

    {!overview&&visible.length>0&&(searching
      ? <section aria-labelledby="nx-search-results"><h2 id="nx-search-results">Résultats de recherche</h2>
          <AppList items={visible} dock={dock}/></section>
      : headings.map(title=>{
          const items=visible.filter(item=>item.slot.title===title).sort((a,b)=>a.slot.i-b.slot.i);
          return items.length>0&&<section key={title}><h2>{title}</h2><AppList items={items} dock={dock}/></section>;
        }))}
    {!overview&&!visible.length&&<p role="status">Aucune app trouvée. <button type="button" className="nx-button" onClick={()=>filter("")}>Effacer la recherche</button></p>}
    {dock.length>=10&&<p>Tu as 10 raccourcis. <Link to="/nexus/settings">Gérer mes raccourcis</Link></p>}
  </div>;
}
