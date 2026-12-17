import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { importPdf, libraryData } from '../../library/storage';
import { useLiveQuery } from '../../arena/shared/hooks/useLiveQuery';
import { Workspace } from './ui';

type Book = {id:string;title:string;kind:string;pageCount:number;lastPage:number};

export default function Library() {
  const [file,setFile]=useState<File|null>(null);
  const [loading,setLoading]=useState(false);
  const [status,setStatus]=useState('');
  const [failed,setFailed]=useState(false);
  const busy=useRef(false);
  const navigate=useNavigate();
  const {data:books}=useLiveQuery<Book[]>(async()=> (libraryData().books as Book[]).filter(book=>book.kind==='pdf'));
  async function submit(){
    if(!file||busy.current)return;
    busy.current=true;setLoading(true);setFailed(false);
    try{
      const book=await importPdf(file,{},setStatus);
      navigate('/bibliotheque/'+encodeURIComponent(book.id));
    }catch(error){setStatus(error instanceof Error?error.message:'Import indisponible.');setFailed(true);}
    finally{busy.current=false;setLoading(false);}
  }
  return <Workspace scene={<div className="ad-library"><h2>Importer et lire un PDF</h2>
    <form onSubmit={event=>{event.preventDefault();void submit();}}>
      <label>Choisir un fichier PDF<input type="file" accept=".pdf,application/pdf" onChange={event=>setFile(event.target.files?.[0]??null)}/></label>
      <button className="btn btn-primary" type="submit" disabled={!file||loading}>Importer et ouvrir le PDF</button>
    </form>
    {status&&<p role={failed?'alert':'status'}>{status}</p>}
    <h3>PDF sur cet appareil</h3>
    {books.length?<ul>{books.map(book=><li key={book.id}><Link to={'/bibliotheque/'+encodeURIComponent(book.id)}>{book.title}</Link><small>Page {book.lastPage} sur {book.pageCount}</small></li>)}</ul>:<p>Aucun PDF importé dans ce profil.</p>}
  </div>}><h2>Bibliothèque STUDYX</h2>
    <p>Les fichiers restent dans l’espace local. Le lecteur existant reprend la dernière page et conserve les signets et les annotations.</p>
    <Link className="btn btn-soft" to="/bibliotheque">Ouvrir toute la bibliothèque</Link>
    <Link className="btn btn-soft" to="/brain/universe">Retrouver un concept dans Brain</Link>
  </Workspace>;
}
