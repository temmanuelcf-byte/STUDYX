/**
 * Abonnements transverses installés une seule fois.
 * Ils garantissent la cohérence de l'index de recherche sans coupler les modules.
 */
import { bus } from './bus';
import { getDB } from '../database/db';
import { indexDocument, removeDocument } from '../search';

export function installDemoEventListeners(): void {
  bus.on('homework:created', async ({ homeworkId }) => {
    const hw = await getDB().homework.get(homeworkId);
    if (!hw) return;
    await indexDocument({
      id: `idx_h_${hw.id}`,
      module: 'briefing',
      type: 'devoir',
      title: hw.title,
      subtitle: hw.details,
      body: hw.details,
      route: '/briefing',
      subjectId: hw.subjectId,
    });
  });

  bus.on('project:created', async ({ projectId }) => {
    const project = await getDB().projects.get(projectId);
    if (!project) return;
    await indexDocument({
      id: `idx_p_${project.id}`,
      module: 'projects',
      type: 'projet',
      title: project.title,
      subtitle: project.description,
      body: project.description,
      route: `/projects/${project.id}`,
      subjectId: project.subjectId,
    });
  });

  bus.on('project:updated', async ({ projectId }) => {
    const project = await getDB().projects.get(projectId);
    if (!project) {
      await removeDocument(`idx_p_${projectId}`);
      return;
    }
    await indexDocument({
      id: `idx_p_${project.id}`,
      module: 'projects',
      type: 'projet',
      title: project.title,
      subtitle: project.description,
      body: project.description,
      route: `/projects/${project.id}`,
      subjectId: project.subjectId,
    });
  });

  bus.on('flashcard:created', async ({ cardId }) => {
    const card = await getDB().flashcards.get(cardId);
    if (!card) return;
    await indexDocument({
      id: `idx_f_${card.id}`,
      module: 'languages',
      type: 'flashcard',
      title: card.front,
      subtitle: card.back,
      body: card.back,
      route: '/languages?tab=revision',
      subjectId: card.subjectId ?? null,
    });
  });

  bus.on('concept:created', async ({ conceptId }) => {
    const concept = await getDB().concepts.get(conceptId);
    if (!concept) return;
    await indexDocument({
      id: `idx_c_${concept.id}`,
      module: 'brain',
      type: 'notion',
      title: concept.title,
      subtitle: concept.description.slice(0, 90),
      body: concept.description,
      route: `/brain?concept=${concept.id}`,
      subjectId: concept.subjectId,
    });
  });

  bus.on('mistake:created', async ({ mistakeId }) => {
    const mistake = await getDB().mistakes.get(mistakeId);
    if (!mistake) return;
    await indexDocument({
      id: `idx_m_${mistake.id}`,
      module: 'mistakes',
      type: 'erreur',
      title: mistake.title,
      subtitle: mistake.prompt.slice(0, 90),
      body: `${mistake.prompt} ${mistake.correctAnswer}`,
      route: `/mistakes?id=${mistake.id}`,
      subjectId: mistake.subjectId,
    });
  });

  bus.on('data:reset', () => {
    console.info('[studyx] données réinitialisées — rechargement recommandé');
  });
}
