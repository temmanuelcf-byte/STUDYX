import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { BrandWordmark } from '../branding/BrandMark';
import { Badge, Button, Dialog, Feedback, FormField, IconButton, Input, ProgressBar, Select, Skeleton, Surface, Textarea } from './ui';

export default function Gallery() {
  const [dialog, setDialog] = useState(false);
  const [title, setTitle] = useState('');
  const [count, setCount] = useState(0);
  return (
    <div className="sxui-page sxui-stack">
      <header className="sxui-stack"><h1>Design system</h1><p>Composants et états de l’interface STUDYX 01B.</p></header>
      <Surface className="sxui-row" aria-label="Identité visuelle">
        <BrandWordmark />
        <img src="/icons/01b/logo-mono.svg" alt="Logo STUDYX monochrome" width="128" height="25" className="sxui-monochrome" />
        <Badge>Learn without limits.</Badge>
      </Surface>
      <div className="sxui-grid">
        <Surface className="sxui-stack">
          <h2>Actions</h2>
          <div className="sxui-row">
            <Button variant="primary" onClick={() => setDialog(true)}>Ouvrir le dialogue</Button>
            <IconButton label="Ajouter un point" onClick={() => setCount(value => Math.min(5, value + 1))}><Plus aria-hidden="true" size={18} /></IconButton>
            <Button variant="quiet" onClick={() => setCount(0)}>Réinitialiser</Button>
          </div>
          <div className="sxui-row"><Button disabled>Indisponible</Button><Button loading>Enregistrement…</Button></div>
          <ProgressBar label="Progression" value={count} max={5} />
        </Surface>
        <Surface className="sxui-stack">
          <h2>Champs</h2>
          <FormField label="Titre du chapitre" description="Le titre est visible dans la recherche." error={title.length === 1 ? 'Saisis au moins deux caractères.' : undefined}>
            {props => <Input {...props} value={title} onChange={event => setTitle(event.target.value)} />}
          </FormField>
          <FormField label="Format">{props => <Select {...props}><option>Cours</option><option>Exercice</option></Select>}</FormField>
          <FormField label="Notes">{props => <Textarea {...props} rows={2} />}</FormField>
          <label><input type="checkbox" /> Garder hors ligne</label>
        </Surface>
      </div>
      <div className="sxui-grid">
        <Feedback kind="empty" title="Aucune séance enregistrée" detail="Les séances apparaitront après le premier exercice." />
        <Feedback kind="offline" title="Hors connexion" detail="Tes données locales restent accessibles." />
        <Feedback kind="error" title="Enregistrement interrompu" detail="Exemple de message d’erreur." />
        <Skeleton label="Exemple de chargement" />
      </div>
      <Dialog open={dialog} onClose={() => setDialog(false)} title="Boîte de dialogue">
        <p>Ferme avec le bouton ou la touche Échap.</p>
      </Dialog>
    </div>
  );
}
