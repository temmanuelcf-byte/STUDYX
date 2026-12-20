# Fournisseurs

Le seul fournisseur génératif actif pour la Suite est WebLLM lorsqu’un modèle inclus dans le catalogue local existant a réellement été chargé. Les capacités et le cycle de vie restent gérés dans `legacy/ai/models.js`.

| Candidat audité | Point qui conditionne l’intégration |
| --- | --- |
| OpenAI | Les applications destinées aux mineurs exigent des protections supplémentaires. Vérifier les règles de rétention, l’âge de consentement applicable et le coût de l’API avant de brancher des données privées. [Guide API pour les mineurs](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance) |
| Gemini API | Les conditions consultées excluent les clients destinés aux moins de 18 ans ou susceptibles d’être utilisés par eux. Ce fournisseur est écarté pour cette Suite scolaire. [Conditions Gemini API](https://aistudio.google.com/docs/terms) |
| Anthropic | L’API relève de conditions commerciales distinctes du produit grand public. L’éligibilité de ce cas scolaire et les tarifs restent à confirmer avant intégration. [Conditions commerciales](https://www.anthropic.com/legal/commercial-terms) |
| Mistral | Les limites dépendent du plan et de l’organisation. Le plafond réel et les conditions du contexte scolaire restent à vérifier. [Limites d’usage](https://docs.mistral.ai/admin/billing-usage/usage-limits) |
| Groq | Les limites varient selon le compte et le modèle. Aucun quota gratuit n’est supposé. [Limites API](https://console.groq.com/docs/rate-limits) |
| OpenRouter | Les limites de crédit et de débit sont distinctes et les conditions du fournisseur de modèle peuvent s’ajouter. [Limites API](https://openrouter.ai/docs/api/reference/limits) |
| Hugging Face Inference Providers | Les crédits et la facturation dépendent du plan. Distinguer ceci du téléchargement de modèles ouverts pour exécution locale. [Tarifs Inference Providers](https://huggingface.co/docs/inference-providers/pricing) |

Aucun fournisseur distant n’est activé. Aucun abonnement applicatif grand public n’est utilisé comme API. Toute future intégration devra faire l’objet d’une vérification de l’éligibilité, du traitement des données, du coût et des quotas applicables au compte.
