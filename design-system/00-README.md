# Design System — AEMUD Frontend

Ce dossier centralise la conception complète du **Design System AEMUD** avant la migration progressive de l'application (`aemud-frontend`).  
L'objectif est de doter la plateforme d'une **identité visuelle distinctive (« hors du commun »)**, d'une **expérience Mobile-First fluide** et d'une **architecture CSS maintenable** sous Angular 17+.

---

## 1. Vision & Principes Directeurs

L'application gère la vie associative, la gouvernance (mandats/phases), les finances (cotisations, dons) et la communication (campagnes SMS/Email) de l'AEMUD.  
La direction retenue est **« Modern Institutional Craft »** : un outil de gestion sobre et précis comme un cockpit financier moderne, réchauffé par l'identité historique de l'association (Teal profond + Or solaire).

1. **Clarté avant décoration** : hiérarchie visuelle nette, surfaces calmes, densité maîtrisée (style *Linear / Stripe / Vercel* adapté au monde associatif).
2. **Identité affirmée** : abandon du rendu Bootstrap générique au profit de surfaces soignées, d'une typographie expressive et de la signature *Deep Teal & Warm Gold*.
3. **Mobile-First natif** : chaque écran est d'abord conçu pour un usage à une main sur smartphone (cibles tactiles >= 44px, *bottom-sheets*, cartes adaptatives), puis enrichi sur tablette et desktop.
4. **Accessibilité & Performance** : contraste WCAG 2.1 AA garanti, navigation clavier complète, animations GPU fluides respectant `prefers-reduced-motion`.
5. **Cohabitation maîtrisée** : architecture pensée pour migrer progressivement depuis l'existant sans casser la production.

---

## 2. Synthèse de l'Existant (Point de départ)

D'après l'audit du dépôt actuel :

| Élément | État actuel | Décision pour la cible |
| :--- | :--- | :--- |
| **Framework** | Angular `^17.3.12` (Standalone) | Conserver et exploiter `withViewTransitions()`, `@defer`, Signals. |
| **CSS / Framework** | Bootstrap `^5.3.3` (chargé 2x : CSS minifié + SCSS) + `sass` | Remplacer progressivement par **Tailwind CSS + CSS Custom Properties**. |
| **JS UI tiers** | `bootstrap.bundle.js` + `jquery` + `@ng-bootstrap/ng-bootstrap` (inutilisé) | Supprimer `jquery`, `bootstrap.bundle.js` et `NgbModule` ; adopter **Angular CDK**. |
| **Design Tokens** | `src/assets/scss/_variables.scss` + `_typography.scss` (`1rem = 10px`) | Faire évoluer vers des **CSS Custom Properties** (`--aemud-*`) compatibles Light/Dark. |
| **Icônes** | `bootstrap-icons` (513 usages) | Migrer progressivement vers **Lucide Angular** (`lucide-angular`). |
| **Notifications** | `ngx-toastr` | Remplacer par **`ngx-sonner`** (toasts empilables modernes & mobile-friendly). |
| **Dettes identifiées** | Variables `var(--gray-*)` non définies dans 2 fichiers, doublons `.css`/`.scss`, pas de Stylelint | Assainir dès la Phase 0 et ajouter **Stylelint**. |

---

## 3. Stack Technique Cible

* **Style & Tokens** : Tailwind CSS + CSS Custom Properties (`:root` / `[data-theme="dark"]`).
* **Primitives UI accessibles** : `@angular/cdk` (`BreakpointObserver`, `Overlay`, `Dialog`, `A11y`) + primitives *headless* (**Spartan UI** ou **`ng-primitives`**).
* **Icônes** : `lucide-angular` (traits fins cohérents, `strokeWidth` configurable).
* **Typographie** : `Plus Jakarta Sans` (titres / marque), `Inter` (interface / corps), `JetBrains Mono` (montants FCFA, matricules, compteurs).
* **Animations & Feedback** : Angular View Transitions (`withViewTransitions()`), transitions CSS / Motion, `ngx-sonner`.
* **Data Visualization** : `ngx-echarts` (Apache ECharts) ou `ng-apexcharts` pour les tableaux de bord Finances & Communication.
* **Qualité & Documentation** : Stylelint + Storybook (`@storybook/angular`).

---

## 4. Sommaire de la Documentation

| Document | Contenu |
| :--- | :--- |
| [01 — Identité & Fondations](./01-identite-et-fondations.md) | Direction artistique, palettes Light/Dark, typographie, élévation et surfaces. |
| [02 — Tokens & Variables](./02-tokens-et-variables.md) | Architecture à 3 couches des tokens (`--aemud-*`), mapping SCSS historique et config Tailwind. |
| [03 — Grille & Responsive](./03-grille-et-responsive.md) | Stratégie Mobile-First, breakpoints, App Shell (desktop + mobile bottom nav), patterns adaptatifs. |
| [04 — Composants Atomiques](./04-composants-atomiques.md) | Spécifications des boutons, badges, inputs, selects, avatars, skeletons, toasts et popovers. |
| [05 — Composants Métier](./05-composants-metier.md) | Cartes KPI, annuaire membres, calendrier de cotisations, timeline de mandats, formulaires dynamiques. |
| [06 — Motion & Accessibilité](./06-motion-et-accessibilite.md) | Micro-interactions, View Transitions, états vides/erreurs/chargement, WCAG AA et ergonomie tactile. |
| [07 — Plan de Migration](./07-plan-de-migration.md) | Feuille de route incrémentale en 5 phases, critères de validation et stratégie de cohabitation. |
