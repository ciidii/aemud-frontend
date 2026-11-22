# 07 — Plan de Migration Progressive

L'objectif est de moderniser l'application **sans bloquer les développements métier** et **sans régression** sur les fonctionnalités existantes.

---

## Vue d'ensemble des Phases

```text
Phase 0 (Assainissement) ──> Phase 1 (Socle Tokens & Outils) ──> Phase 2 (Shell & Atomes) ──> Phase 3 (Écrans Clés Mobile-First) ──> Phase 4 (Généralisation & Retrait Bootstrap)
```

---

## Phase 0 — Assainissement Technique (Faible risque, gain immédiat)
*Nettoyer la dette CSS actuelle avant d'introduire de nouveaux outils.*

- [ ] **Supprimer le double chargement de Bootstrap** : retirer `node_modules/bootstrap/dist/css/bootstrap.min.css` de `angular.json` (ou ne garder qu'une seule source de vérité Bootstrap pendant la transition).
- [ ] **Retirer les dépendances inutilisées** : supprimer `@ng-bootstrap/ng-bootstrap` (`NgbModule` dans `main.ts`), `jquery` et `intlTelInput.css` (ou encapsuler proprement ce dernier si prévu).
- [ ] **Nettoyer les fichiers orphelins** : supprimer les `.css` doublons dans `src/app/` et uniformiser les 6 composants restants vers `.scss`.
- [ ] **Corriger les variables CSS cassées** : remplacer les `var(--color-text-secondary)` et `var(--gray-*)` dans `audiences.component.scss` et `campaigns-list.component.scss`.
- [ ] **Ajouter Stylelint** dans `devDependencies` avec un script `npm run lint:styles`.

---

## Phase 1 — Socle du Design System (Cohabitation)
*Installer les nouveaux outils sans casser les écrans Bootstrap existants.*

- [ ] Créer `src/styles/tokens.css` avec toutes les CSS Custom Properties (`--aemud-*`, Light + Dark).
- [ ] Brancher `src/assets/scss/_variables.scss` sur les tokens CSS lorsque possible.
- [ ] Installer et configurer **Tailwind CSS** (avec `preflight: false` temporairement pour ne pas perturber Bootstrap).
- [ ] Installer **`@angular/cdk`**, **`lucide-angular`**, **`ngx-sonner`** et les polices **`@fontsource/plus-jakarta-sans`**, **`@fontsource/inter`**, **`@fontsource/jetbrains-mono`**.
- [ ] Activer `withViewTransitions()` dans `provideRouter(routes, withViewTransitions())` (`src/main.ts`).

---

## Phase 2 — App Shell & Bibliothèque de Composants `shared/ui/`
*Construire les fondations visibles partout dans l'application.*

- [ ] Créer les atomes dans `src/app/shared/ui/` :
  - `Button` (`primary`, `secondary`, `accent`, `ghost`, `danger`, `loading`)
  - `Badge` (statuts + dot)
  - `Card` + `PageHeader`
  - `FormField` + `Select` + `Date/Phone input`
  - `Dialog / BottomSheet` (via Angular CDK)
  - `Avatar`, `Skeleton`, `EmptyState`, `ErrorState`
- [ ] Refondre l'**App Shell** (`layout.component`, `aside-bare.component`, nouvelle **Bottom Navigation Bar mobile** + **Top Bar contextuelle**).
- [ ] Ajouter le basculeur **Light / Dark Mode** persisté (`ThemeService`).
- [ ] Remplacer `ToastrService` (`ngx-toastr`) par `ngx-sonner` via un service façade `NotificationToastService` (20 occurrences à migrer proprement).

---

## Phase 3 — Migration des Écrans Prioritaires (Mobile-First)
*Appliquer le Design System sur les parcours les plus utilisés.*

1. **Auth & Grand Recensement** (`auth/*`, `census-page`) : fort impact visuel immédiat, vitrine externe.
2. **Membres** (`member-list`, `member-detail`, `member-add`) : tableau -> cartes mobiles, calendrier de cotisations tactile, modales -> bottom sheets.
3. **Finances & Contributions** (`finance-dashboard`, `finance-desk`, `donations-list`, `receipt-modal`) : cartes KPI Bento Grid, graphiques modernes, reçu imprimable.

---

## Phase 4 — Modules Secondaires & Finalisation
*Terminer la bascule et supprimer définitivement l'ancienne stack.*

- [ ] Migrer **Gouvernance & Mandats** (`mandate/*` : timeline responsive).
- [ ] Migrer **Notifications** (`notification/*`), **Paramétrage** (`configuration/*`) et **Utilisateurs** (`user/*`).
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
