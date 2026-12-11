/**
 * Exercices de programmation — tests d'exécution réels.
 * Chaque test est évalué par Pyodide (jamais par une correspondance de texte).
 */
export interface CodeExercise {
  id: string;
  title: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  chapter: string;
  statement: string;
  starter: string;
  hints: string[];
  /** Code Python de test exécuté après le code de l'élève. */
  tests: string;
  /** Solution de référence (affichée après tentative). */
  solution: string;
  conceptId: string;
}

export const CODE_EXERCISES: CodeExercise[] = [
  {
    id: 'code_var',
    title: 'Variables et affichage',
    difficulty: 1,
    chapter: 'Variables',
    conceptId: 'c_variables',
    statement:
      'Créez une variable `prix` valant 12 et une variable `quantite` valant 3. Affichez le total avec `print`.',
    starter: '# Complétez…\nprix = \nquantite = \nprint(...)\n',
    hints: ['Une affectation s’écrit nom = valeur.', 'Le total est prix * quantite.', 'print(total) affiche la valeur.'],
    tests: `
assert prix == 12, "prix doit valoir 12"
assert quantite == 3, "quantite doit valoir 3"
assert total == 36, "total doit valoir 36"
print("TESTS_OK")
`,
    solution: 'prix = 12\nquantite = 3\ntotal = prix * quantite\nprint(total)\n',
  },
  {
    id: 'code_cond',
    title: 'Conditions',
    difficulty: 2,
    chapter: 'Conditions',
    conceptId: 'c_conditions',
    statement:
      'Écrivez une fonction `mention(note)` qui renvoie "très bien" si note ≥ 16, "bien" si note ≥ 14, "passable" si note ≥ 10, sinon "insuffisant".',
    starter: 'def mention(note):\n    pass\n',
    hints: ['Utilisez if / elif / else.', 'Testez les bornes dans l’ordre décroissant.', 'N’oubliez pas return dans chaque branche.'],
    tests: `
assert mention(17) == "très bien", "17 doit donner très bien"
assert mention(15) == "bien"
assert mention(11) == "passable"
assert mention(8) == "insuffisant"
print("TESTS_OK")
`,
    solution: 'def mention(note):\n    if note >= 16:\n        return "très bien"\n    elif note >= 14:\n        return "bien"\n    elif note >= 10:\n        return "passable"\n    return "insuffisant"\n',
  },
  {
    id: 'code_boucle',
    title: 'Boucles et accumulateur',
    difficulty: 2,
    chapter: 'Boucles',
    conceptId: 'c_boucles',
    statement: 'Écrivez `somme_jusqua(n)` qui renvoie la somme des entiers de 1 à n (inclus).',
    starter: 'def somme_jusqua(n):\n    total = 0\n    # complétez\n    return total\n',
    hints: ['for i in range(1, n + 1) : la borne de fin est exclue.', 'Ajoutez i à total à chaque tour.'],
    tests: `
assert somme_jusqua(5) == 15
assert somme_jusqua(1) == 1
assert somme_jusqua(100) == 5050
print("TESTS_OK")
`,
    solution: 'def somme_jusqua(n):\n    total = 0\n    for i in range(1, n + 1):\n        total += i\n    return total\n',
  },
  {
    id: 'code_fonction',
    title: 'Fonctions et listes',
    difficulty: 3,
    chapter: 'Fonctions',
    conceptId: 'c_fonctions',
    statement: 'Écrivez `moyenne(valeurs)` qui renvoie la moyenne d’une liste non vide de nombres.',
    starter: 'def moyenne(valeurs):\n    pass\n',
    hints: ['sum(valeurs) donne la somme.', 'len(valeurs) donne l’effectif.', 'Pensez à la division par zéro si la liste est vide.'],
    tests: `
assert moyenne([12, 15, 9]) == 12
assert moyenne([20]) == 20
assert abs(moyenne([1, 2]) - 1.5) < 1e-9
print("TESTS_OK")
`,
    solution: 'def moyenne(valeurs):\n    if not valeurs:\n        return 0\n    return sum(valeurs) / len(valeurs)\n',
  },
  {
    id: 'code_algo',
    title: 'Algorithme de recherche',
    difficulty: 3,
    chapter: 'Algorithmes',
    conceptId: 'c_boucles',
    statement: 'Écrivez `indice_max(valeurs)` qui renvoie l’indice de la plus grande valeur (le premier en cas d’égalité).',
    starter: 'def indice_max(valeurs):\n    pass\n',
    hints: ['Parcourez avec enumerate.', 'Gardez le meilleur indice dans une variable.'],
    tests: `
assert indice_max([3, 9, 2]) == 1
assert indice_max([5, 5, 1]) == 0
assert indice_max([-4, -9]) == 0
print("TESTS_OK")
`,
    solution: 'def indice_max(valeurs):\n    best = 0\n    for i, v in enumerate(valeurs):\n        if v > valeurs[best]:\n            best = i\n    return best\n',
  },
  {
    id: 'code_csv',
    title: 'Données structurées',
    difficulty: 4,
    chapter: 'Données CSV',
    conceptId: 'c_csv',
    statement:
      'Le fichier `notes.csv` contient `nom,note`. Écrivez `meilleure_note()` qui lit le fichier et renvoie le nom de l’élève ayant la meilleure note.',
    starter: 'import csv\n\ndef meilleure_note():\n    pass\n',
    hints: ['Ouvrez le fichier avec open("notes.csv").', 'csv.DictReader renvoie des dictionnaires.', 'Comparez les notes converties en int.'],
    tests: `
resultat = meilleure_note()
assert resultat == "Nina", f"attendu Nina, obtenu {resultat}"
print("TESTS_OK")
`,
    solution: 'import csv\n\ndef meilleure_note():\n    best_name, best_note = None, -1\n    with open("notes.csv", newline="") as f:\n        for row in csv.DictReader(f):\n            n = int(row["note"])\n            if n > best_note:\n                best_name, best_note = row["nom"], n\n    return best_name\n',
  },
];

export const NOTES_CSV = 'nom,note\nLina,14\nSami,11\nNina,18\nTom,9\n';
