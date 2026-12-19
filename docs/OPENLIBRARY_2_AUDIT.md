# OpenLibrary 2.0 — audit initial

## Architecture

OpenLibrary reste une application Next.js 16 avec React 19, TypeScript, Drizzle,
PGlite en développement/test et PostgreSQL en production. Les routes passent par
des wrappers serveur avec sessions HttpOnly, permissions centrales et validation Zod.

## Fonctionnalités réellement présentes

- Catalogue, fiches, lecteurs PDF, authentification, favoris, historique, demandes.
- Traduction par page, résumé IA, cache, signalements, administration.
- Stockage local ou Vercel Blob privé.
- Annotations privées, conversation documentaire IA, flashcards et quiz persistés.
- Synthèse étudiante basée sur les données réelles.
- Documents similaires basés sur domaine, niveau et langue.

## Priorités identifiées

1. Déplacement du limiteur et du single-flight en mémoire vers un stockage partagé.
2. Ajout d'une recherche plein texte PostgreSQL avec classement.
3. Extension du lecteur aux signets PDF, miniatures et annotations visuelles.
4. Ajout de Playwright pour les parcours navigateur critiques.
5. Extension du fournisseur IA aux réponses JSON structurées pour quiz et vocabulaire.
6. Création d'une stratégie RGPD complète avec export/suppression auditée.

## Corrections de stabilisation vérifiées

- Migration PGlite/PostgreSQL `0003_learning_tools` validée par les tests.
- Migration `0004_document_search` ajoutée avec vecteur tsvector, index GIN et trigger.
- Références des réponses IA limitées aux pages explicitement citées par la réponse.
- Limiteur Redis REST Upstash optionnel ajouté avec fallback mémoire local.
- Validation Zod des quiz renforcée avant persistance.
- Suppression privée des flashcards et conversations ajoutée.
- Workflow CI corrigé pour éviter l'annulation pendant le lint, avec timeout augmenté.
- Playwright Chromium installé et le smoke test public passe.
- `https://openlibrary-opal.vercel.app`, `/catalog` et `/api/languages` répondent 200.

## Sécurité

Les protections existantes sont conservées : session opaque, cookie HttpOnly,
SameSite, CSRF par origine, permissions serveur, PDF privé et secrets serveur.
Une CSP adaptée est ajoutée avec fallback sans contenu en ligne arbitraire.
Les fichiers sont validés avant stockage et les routes d'apprentissage vérifient
les droits d'accès au document.

## Performance

- Les PDF restent privés et accessibles via Range.
- Les traductions sont mises en cache par segment.
- Les listes du tableau de bord doivent être paginées lorsqu'elles grandissent.
- Les textes PDF sont limités avant génération IA ou quiz.

## Limites restantes

- Le rate limiting reste en mémoire.
- Le limiter est distribué uniquement lorsque les variables Redis REST sont configurées.
- L'OCR réel reste dépendant d'un fournisseur externe.
- Playwright doit être ajouté aux outils locaux avant une batterie E2E complète.
- La recherche reste principalement ILIKE jusqu'à l'ajout de tsvector.
- Les tests API réels des fournisseurs externes nécessitent des clés.
