# 08 — Structure Commune des Pages

Pour garantir une expérience homogène sur l'ensemble des modules (`Membres`, `Finances`, `Mandats`, `Notifications`, `Configuration`, `Utilisateurs`), **toutes les pages internes partagent une anatomie unique** orchestrée par le composant `app-ui-page-shell`.

---

## 1. Anatomie Universelle (5 Zones)

```text
┌─────────────────────────────────────────────────────────────────┐
│ ZONE 1 — Page Header (app-ui-page-header)                       │
│   Fil d'Ariane / Retour                                         │
│   Titre H1  +  [title-meta: badges / compteur]     [actions]    │
│   Sous-titre descriptif                                         │
├─────────────────────────────────────────────────────────────────┤
│ ZONE 2 — Résumé / KPIs (optionnel : [page-summary])             │
│   Grille 1 col (mobile) -> 2 col (@sm) -> 4 col (@xl)           │
├─────────────────────────────────────────────────────────────────┤
│ ZONE 3 — Barre d'Outils (optionnel : app-ui-toolbar)            │
│   [Recherche]          [Filtres / Chips]      [Actions / Export]│
├─────────────────────────────────────────────────────────────────┤
│ ZONE 4 — Corps Principal (ng-content)                           │
│   Gère systématiquement les 4 états :                           │
│   Loading (Skeleton) | Error | Empty | Populated                │
├─────────────────────────────────────────────────────────────────┤
│ ZONE 5 — Pied de Page (optionnel : [page-footer])               │
│   Pagination, total de sélection ou barre sticky de validation  │
└─────────────────────────────────────────────────────────────────┘
```

### Règles de conteneur (`app-ui-page-shell`)
* **Centrage & Largeurs maximales** :
  * `narrow` (`max-w-[920px]`) : formulaires longs, création/édition (`member-add`, `mandat-add-edit`, `user-add`, `finance-desk`), paramètres (`configuration-page`).
  * `default` (`max-w-[1360px]`) : pages listes et fiches de détail (`member-list`, `mandat-list`, `user-list`, `member-detail`).
  * `wide` (`max-w-[1440px]`) : tableaux de bord analytiques (`finance-dashboard`, `notification-dashboard`).
* **Rythme vertical uniforme** : `gap: 20px` sur mobile, `gap: 24px` sur tablette/desktop.
* **Container Query natif** : `app-ui-page-shell` pose `@container` sur sa racine afin que tous les blocs enfants (`@sm:`, `@md:`, `@lg:`, `@xl:`) s'adaptent automatiquement, que la sidebar soit ouverte, repliée ou sur smartphone.

---

## 2. Les 4 Archétypes de Pages

### Archétype A — Page Liste / Annuaire
*Exemples : `member-list`, `periode-mandat-list`, `user-list`, `donations-list`, `campaigns-list`.*
1. `app-ui-page-header` : Titre + badge compteur total + 1 bouton CTA primaire (`+ Nouveau ...`) + actions secondaires regroupées.
2. `app-ui-toolbar` : champ de recherche pleine largeur sur mobile, chips/tabs de statut défilables horizontalement, bouton « Filtres (N) » et Export.
3. Corps : **`<app-ui-data-table>`** — composant unique d'affichage de données qui gère automatiquement le tableau épuré sur `>= md`, les cartes empilées sur `< md` (génériques ou via `appTableMobileCard`), le tri, la sélection multiple + barre flottante `[bulk-actions]`, les skeletons, l'état vide et la pagination.
4. Plus besoin de dupliquer des composants `table-header`, `table-body` et `table-footer` par module : chaque écran utilise `<app-ui-page-header>` + `<app-ui-toolbar>` + `<app-ui-data-table>`.

### Archétype B — Page Dashboard / Pilotage
*Exemples : `finance-dashboard`, `notification-dashboard`, `member-dashboard`.*
1. `app-ui-page-header` : Titre + indicateur du mandat actif + bouton « Actualiser » + CTA métier.
2. `[page-summary]` : Grille de 3 ou 4 `app-ui-kpi-card` (1 carte `highlight` pour la métrique phare, les autres `default`).
3. Corps : Bento Grid (`grid-cols-1 @lg:grid-cols-12`) avec graphiques (8 col) et activité récente (4 col).

### Archétype C — Page Détail / Fiche
*Exemples : `member-detail`, `mandat-detail`, `user-details`.*
1. `app-ui-page-header` : `backLink` vers la liste parente, titre = identité, `[title-meta]` = matricule + badge statut, `[actions]` = actions rapides (WhatsApp, Éditer, Imprimer).
2. Navigation par onglets horizontaux défilables sur mobile (`no-scrollbar`).
3. Corps : Grille de `app-ui-card` (`1 col` mobile, `2 col` desktop) avec sections éditables via `UiDialogService` (modale / bottom sheet).

### Archétype D — Page Formulaire / Paramétrage
*Exemples : `member-add`, `mandat-add-edit`, `user-add`, `finance-desk`, `configuration-page`.*
1. `app-ui-page-shell size="narrow"` : largeur de lecture confortable (`<= 920px`).
2. Stepper ou onglets de sections en haut.
3. Sections regroupées dans des `app-ui-card` espacées de `20px`.
4. `[page-footer]` : barre de validation collante en bas sur mobile (`sticky bottom`) avec `Annuler / Précédent` et `Enregistrer`.

---

## 3. Checklist d'Harmonisation lors de la Migration d'une Page

1. Envelopper la vue dans `<app-ui-page-shell [size]="...">`.
2. Remplacer le `<header>` / `<div class="page-header">` local par `<app-ui-page-header>`.
3. Si la page a une barre de recherche/filtres, utiliser `<app-ui-toolbar>`.
4. Remplacer les spinners centrés bruts par `<app-ui-skeleton>`, les alertes d'erreur brutes par `<app-ui-error-state>` et les listes vides par `<app-ui-empty-state>`.
5. Supprimer les `padding`, `max-width` et `background` redondants du `.scss` de la page (déjà gérés par `.main-content` + `app-ui-page-shell`).
