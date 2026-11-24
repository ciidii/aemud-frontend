# 07 — Plan de Migration Progressive

L'objectif est de moderniser l'application **sans bloquer les développements métier** et **sans régression** sur les fonctionnalités existantes.

---

## Vue d'ensemble des Phases

```text
Phase 0 (Assainissement) ──> Phase 1 (Socle Tokens & Outils) ──> Phase 2 (Shell & Atomes) ──> Phase 3 (Écrans Clés Mobile-First) ──> Phase 4 (Généralisation & Retrait Bootstrap)
```

---

## Phase 0 — Assainissement Technique (Terminée)
*Nettoyer la dette CSS actuelle avant d'introduire de nouveaux outils.*

- [x] **Supprimer le double chargement de Bootstrap** : retrait de `node_modules/bootstrap/dist/css/bootstrap.min.css` de `angular.json` et import complet des modules requis dans `src/styles.scss`.
- [x] **Retirer les dépendances inutilisées** : suppression de `@ng-bootstrap/ng-bootstrap` (`NgbModule`), `@sentry/tracing`, `jquery`, `@types/jquery` et `intlTelInput.css`.
- [x] **Nettoyer les fichiers orphelins** : suppression des 14 fichiers `.css` doublons dans `src/app/`.
- [x] **Corriger les variables CSS cassées** : remplacement des `var(--color-text-secondary)` et `var(--gray-*)` dans `audiences.component.scss` et `campaigns-list.component.scss` par `--aemud-text-*`.
- [x] **Ajouter Stylelint** dans `devDependencies` (`.stylelintrc.json`) avec le script `npm run lint:styles`.

---

## Phase 1 — Upgrade Angular 22 & Socle du Design System (Terminée)
*Installer les nouveaux outils sans casser les écrans Bootstrap existants.*

- [x] **Upgrade Angular 17 → 22.3.0** (`@angular/build:application`, TypeScript `6.0.3`, control flow `@if`/`@for`).
- [x] Créer `src/styles/tokens.css` avec toutes les CSS Custom Properties (`--aemud-*`, Light + Dark) et `prefers-reduced-motion`.
- [x] Créer `ThemeService` (`src/app/core/services/theme.service.ts`) pour gérer Light / Dark Mode.
- [x] Installer et configurer **Tailwind CSS v4** (`.postcssrc.json`, `src/styles/tailwind.css` sans Preflight avec `--spacing: 4px` pour cohabiter avec `html { font-size: 62.5% }`).
- [x] Installer **`@angular/cdk`**, **`@angular/aria`**, **`@lucide/angular`**, **`ngx-sonner`** (`ToastService` + `<ngx-sonner-toaster />` dans `AppComponent`) et les polices **`@fontsource/plus-jakarta-sans`**, **`@fontsource/inter`**, **`@fontsource/jetbrains-mono`**.
- [x] Activer `withViewTransitions()` dans `provideRouter(routes, withViewTransitions())` (`src/main.ts`).

---

## Phase 2 — App Shell & Bibliothèque de Composants `shared/ui/` (Terminée)
*Construire les fondations visibles partout dans l'application.*

- [x] Créer les atomes dans `src/app/shared/ui/` :
  - `UiButtonDirective` (`primary`, `secondary`, `accent`, `ghost`, `danger`, `danger-soft`, `loading`)
  - `UiBadgeComponent` (statuts + dot)
  - `UiCardComponent` + `UiPageHeaderComponent`
  - `UiFormFieldComponent`
  - `UiDialogShellComponent` + `UiDialogService` (Modale desktop / Bottom Sheet mobile via `@angular/cdk/dialog`)
  - `UiAvatarComponent`, `UiSkeletonComponent`, `UiEmptyStateComponent`, `UiErrorStateComponent`
- [x] Refondre l'**App Shell** (`layout.component`, `aside-bare.component`, nouvelle **Bottom Navigation Bar mobile** `MobileBottomNavComponent` + **Top Bar contextuelle** avec pilule mandat).
- [x] Intégrer le basculeur **Light / Dark Mode** persisté (`ThemeService`) dans **Paramétrage → Apparence** (`configuration-page`).
- [x] Créer le **Component Lab** isolé sur **`/design-system`** (`DesignSystemShowcaseComponent` avec sélecteur de viewport 375px / 768px / Desktop et bascule Light/Dark) pour prévisualiser les nouveaux composants avant leur intégration métier.
- [ ] Migrer les 20 appels `ToastrService` (`ngx-toastr`) vers `ToastService` (`ngx-sonner`) au fil de la Phase 3.

---

## Phase 3 — Migration des Écrans Prioritaires (Mobile-First)
*Appliquer le Design System sur les parcours les plus utilisés.*

1. [x] **Auth** (`auth-layout`, `image-panel`, `login`, `password-forgotten`, `first-connection-password`, `change-password`, `signup`, `unauthorized`) : split screen desktop + hero mobile natif, thème Light/Dark, `appUiButton` + `app-ui-card` + `app-ui-form-field`.
2. **Membres** (`member-list`, `member-detail`, `member-add`) : tableau -> cartes mobiles, calendrier de cotisations tactile, modales -> bottom sheets.
3. **Finances & Contributions** (`finance-dashboard`, `finance-desk`, `donations-list`, `receipt-modal`) : cartes KPI Bento Grid, graphiques modernes, reçu imprimable.

---

## Phase 4 — Modules Secondaires & Finalisation
*Terminer la bascule et supprimer définitivement l'ancienne stack.*

- [x] Migrer **Gouvernance & Mandats** (`mandate/*` : `periode-mandat-list` sur `app-ui-data-table`, `periode-mandat-detail`, `periode-mandat-add-edit`, `phase-edit` et timeline responsive).
- [ ] Migrer **Notifications** (`notification/*`), **Paramétrage** (`configuration/*`) — **Utilisateurs** (`user/*` : `user-list` KPIs + `app-ui-data-table`, `user-details`, `user-add`) déjà migré.
- [ ] Migrer les dernières icônes `bi-*` vers `lucide-angular`.
- [ ] **Retirer définitivement** `bootstrap`, `bootstrap-icons`, `@popperjs/core`, `ngx-toastr` et réactiver `preflight: true` dans Tailwind + normaliser `html { font-size: 100%; }` (`1rem = 16px`).
- [ ] Mettre en place **Storybook** pour documenter les composants `shared/ui/` de façon vivante.

---

## Critères de Validation (Checklist avant chaque PR de migration)

1. Aucun style hardcodé (couleurs hexadécimales ou rayons arbitraires) : utilisation exclusive des tokens `--aemud-*` ou classes Tailwind du thème.
2. Testé à **`375px` (mobile)**, **`768px` (tablette)** et **`1280px+` (desktop)**.
3. Testé en **Light Mode** et **Dark Mode**.
4. Tous les boutons/liens mobiles ont une zone cliquable >= `44px x 44px`.
5. `ng lint` + `ng build` passent sans erreur ni avertissement d'accessibilité.
