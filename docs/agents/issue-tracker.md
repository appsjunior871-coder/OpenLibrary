# Issue tracker : GitHub

Les issues et specifications de ce depot sont suivies dans GitHub Issues pour
`appsjunior871-coder/OpenLibrary`.

## Operations avec gh

- Creer une issue : `gh issue create --title "..." --body "..."`
- Lire une issue : `gh issue view <number> --json number,title,body,labels,comments`
- Lister les issues : `gh issue list --state open --json number,title,body,labels,comments`
- Commenter : `gh issue comment <number> --body "..."`
- Etiqueter : `gh issue edit <number> --add-label "..."` ou `--remove-label "..."`
- Fermer : ajouter une explication avec `gh issue comment`, puis `gh issue close <number>`

Avant la premiere creation dans une session, verifier que `gh repo view --json nameWithOwner`
retourne `appsjunior871-coder/OpenLibrary`.

## Pull requests

Les pull requests externes ne constituent pas une surface de triage automatique. Elles doivent rester hors de la file de triage des issues tant qu'il n'y a pas une decision explicite pour les ajouter.
