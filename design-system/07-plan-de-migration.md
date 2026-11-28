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
- [x] Migrer les appels `ToastrService` (`ngx-toastr`) vers `ToastService` (`ngx-sonner`).

---

## Phase 3 — Migration des Écrans Prioritaires (Terminée)
*Appliquer le Design System sur l'ensemble des parcours applicatifs.*

1. [x] **Auth** (`auth-layout`, `image-panel`, `login`, `password-forgotten`, `first-connection-password`, `change-password`, `unauthorized`) : split screen desktop + hero mobile natif, thème Light/Dark, `appUiButton` + `app-ui-card` + `app-ui-form-field`.
2. [x] **Membres** (`member-list`, `member-detail` avec `<app-ui-tabs>` + modales `<app-ui-modal>`, `member-add` via `dynamic-form` + `<app-ui-stepper>`, `member-dashboard`).
3. [x] **Gouvernance & Mandats** (`mandate/*` : `periode-mandat-list` sur `<app-ui-data-table>`, `periode-mandat-detail`, `periode-mandat-add-edit`, `phase-edit`, `phase-timeline` et `timeline-range-picker`).
4. [x] **Organisation** (`organisation-page`, `club/*`, `commission/*`).
5. [x] **Paramétrage** (`configuration-page`, `bourse/*`, `form-schema-admin`, `system-settings-admin`).
6. [x] **Utilisateurs** (`user/*` : `user-list` KPIs + `<app-ui-data-table>`, `user-details` + `/profile`, `user-add`).

---

## Phase 4 — Finalisation & Retrait Bootstrap (Terminée hors Storybook optionnel)
*Terminer la bascule et supprimer définitivement l'ancienne stack.*

- [x] Migrer **Paramétrage** (`configuration/*`) et **Organisation** (`organisation/*`) vers les atomes `shared/ui/` (`<app-ui-tabs>`, `<app-ui-data-table>`, `<app-ui-section>`, `appUiControl`).
- [x] Migrer les dernières icônes `bi-*` (sidebar) vers `@lucide/angular` et finaliser la bascule `ToastrService` → `ToastService` (`ngx-sonner`).
- [x] Supprimer les anciens composants & SCSS morts (`header`, `confirm-delete-modal`, `info-section`, `modal`, `skeleton-loader`, `assets/scss/*`, `member-detail/*.scss`).
- [x] **Retirer définitivement** `bootstrap`, `bootstrap-icons`, `@popperjs/core`, `ngx-toastr`, réactiver `tailwindcss/preflight.css` et normaliser `html { font-size: 100%; }`.
- [ ] Mettre en place **Storybook** pour documenter les composants `shared/ui/` de façon vivante (optionnel).

---

## Critères de Validation (Checklist avant chaque PR de migration)

1. Aucun style hardcodé (couleurs hexadécimales ou rayons arbitraires) : utilisation exclusive des tokens `--aemud-*` ou classes Tailwind du thème.
2. Testé à **`375px` (mobile)**, **`768px` (tablette)** et **`1280px+` (desktop)**.
3. Testé en **Light Mode** et **Dark Mode**.
4. Tous les boutons/liens mobiles ont une zone cliquable >= `44px x 44px`.
5. `ng lint` + `ng build` passent sans erreur ni avertissement d'accessibilité.
