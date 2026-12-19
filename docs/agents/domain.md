# Documentation du domaine

OpenLibrary utilise un contexte unique.

## Localisation

- Glossaire racine : `GLOSSARY.md`, si un glossaire est ajoute au projet.
- Decisions architecturales : `docs/adr/`.

Avant une modification qui touche au domaine, lire les termes existants dans le glossaire, puis les ADRs qui concernent les routes, les services, la base de donnees ou les fournisseurs modifies.

## Termes de produit

Conserver les distinctions suivantes :

- **Document** : ressource PDF gouvernee par une licence et un statut de diffusion.
- **Ouverture** : action authentifiee qui donne acces au lecteur et enregistre l'activite.
- **Traduction** : couche de comprehension page par page, jamais modification du PDF original.
- **Resume** : synthese IA d'une plage de pages configurable.
- **Lecture originale** : affichage du contenu source avant toute traduction.
- **Diffusion approuvee** : validation administrative necessaire avant publication.

Si une modification contredit une decision architecturale, l'identifier explicitement au lieu de la remplacer silencieusement.
