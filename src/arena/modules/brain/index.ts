/**
 * STUDYX Brain — module 01.
 * Export public : le module ne expose que sa page ; toute la logique partagée
 * passe par core/services et le bus d'événements typé.
 */
export { BrainPage as BrainModule } from './BrainPage';
export type { Concept, ConceptLink } from '../../core/types';
