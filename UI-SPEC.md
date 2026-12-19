# UI-SPEC — OpenLibrary

## Intent

Raffiner l'accueil, le catalogue et les surfaces d'authentification sans transformer
l'application en démonstration spectaculaire. La nouvelle interface doit mettre
rapidement en avant la recherche, l'ouverture du document et le choix de langue.

## Visual contract

- Palette existante : indigo nuit, bleu de marque, creme, or et surfaces neutres.
- Typographie : Cormorant Garamond pour les titres d'apparat, sans-serif pour le
  contenu et les controles.
- Rayons : 6 px pour les controles, 8 px pour les cartes et panneaux.
- Espace : scale Tailwind existante, aucun padding arbitraire.
- Aucun gradient decoratif. Les surfaces d'apparat utilisent des couleurs pleines.

## Learning surfaces

- Les annotations sont présentes dans un panneau privé du lecteur, associées au document et à la page.
- L'assistant documentaire affiche les réponses et les pages sources utilisées.
- Les quiz et flashcards utilisent des surfaces compactes, lisibles et progressives.
- Le tableau de bord affiche uniquement les compteurs provenant de l'activité réelle.

## Material — adaptations web du Liquid Glass

- Effet reserve aux champs, barres d'outils et overlays sur une surface coloree.
- Maximum : une ou deux surfaces verrees visibles dans le meme viewport.
- Realisation CSS : `backdrop-filter: blur(16px) saturate(125%)`,
  bordure translucide et fond colore translucide.
- Texte et controles doivent conserver un contraste suffisant en l'absence de
  prise en charge du flou. Le fond non flou reste un fallback lisible.
- Ne pas appliquer le verre au texte courant, aux tableaux ou aux panneaux PDF.

## Motion contract

- Apparition du titre du hero : 600 ms, translation verticale inferieure a 12 px.
- Apparition des cartes : 380 ms, translation verticale inferieure a 8 px.
- Cartes documentaires : mouvement 3D limite a 1 degre sur pointeur fin.
- Lecteur illustré : léger basculement 3D au survol, uniquement sur pointeur fin.
- Aucun mouvement continu. Aucun carrousel automatique.
- `prefers-reduced-motion` doit supprimer les transformations et les animations.

## Responsive

- 320 px : une colonne, hero compact, recherche puis bouton pleine largeur.
- 768 px : deux colonnes pour les cartes, controles confortables.
- 1024 px : navigation complete, catalogue sur trois colonnes, lecteur illustre.
- 1440 px : largeur maximale 1280 px environ, pas d'extension excessive.

## Accessibility

- Tous les controles restent natifs et accessibles au clavier.
- Le menu mobile se ferme avec Echappe et expose son état via `aria-expanded`.
- Toutes les illustrations decoratives sont masquees aux lecteurs d'ecran.
- Les surfaces verrees conservent un contraste visible sans flou.
- La cible tactile minimale vise 44 px pour les actions principales.

## Verification

- `npm run typecheck`
- `npm test`
- `npm run build`
- Parcours accueil -> catalogue -> connexion -> fiche document -> lecteur
- Test visuel desktop 1440 px, tablette 768 px et mobile 320 px
- Test clavier et activation de `prefers-reduced-motion`
