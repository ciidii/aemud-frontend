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
| **Framework** | Angular `^22.3.0` (Standalone, `@angular/build:application`) | Migration Angular 17 → 22 effectuée (`withViewTransitions()`, Signals). |
| **CSS / Framework** | Tailwind CSS v4 + CSS Custom Properties + Bootstrap 5.3 (en transition) | Cohabitation propre (`bootstrap.min.css` & `jquery` retirés). |
| **JS UI tiers** | `@angular/cdk` + `@angular/aria` (`^22.3.0`) | `NgbModule` et `jquery` supprimés ; `bootstrap.bundle.js` sera retiré en Phase 4. |
| **Design Tokens** | `src/styles/tokens.css` (`--aemud-*`) + `src/styles/tailwind.css` (`@theme`) | Light + Dark Mode actifs (`ThemeService`), sans casser `1rem = 10px` historique. |
| **Icônes** | `@lucide/angular` (`^1.77.0`) + `bootstrap-icons` (en transition) | Migrer progressivement les `bi-*` vers `@lucide/angular`. |
| **Notifications** | `ngx-sonner` (`^3.1.0`) via `ToastService` + `ngx-toastr` (en transition) | Migrer les 20 appels `ToastrService` vers `ToastService`. |
| **Qualité** | ESLint (`angular-eslint` `^22.8.0`) + Stylelint (`npm run lint:styles`) | Variables CSS orphelines réparées et doublons `.css` supprimés. |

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
| [08 — Structure Commune des Pages](./08-structure-commune-pages.md) | Anatomie universelle en 5 zones (`app-ui-page-shell`, `app-ui-toolbar`, `app-ui-kpi-card`) et les 4 archétypes d'écrans. |
