# 08 — Structure Commune des Pages

Pour garantir une expérience homogène sur l'ensemble des modules (`Membres`, `Mandats`, `Paramétrage`, `Utilisateurs`), **toutes les pages internes partagent une anatomie unique** orchestrée par le composant `app-ui-page-shell`.

---

## 1. Anatomie Universelle (6 Zones)

```text
┌─────────────────────────────────────────────────────────────────┐
│ ZONE 1 — Page Header (app-ui-page-header)                       │
│   Fil d'Ariane / Retour                                         │
│   Titre H1  +  [title-meta: badges / compteur]     [actions]    │
│   Sous-titre descriptif                                         │
├─────────────────────────────────────────────────────────────────┤
│ ZONE 2 — Onglets de Page (optionnel : [page-tabs])              │
│   app-ui-tabs (underline / pills / segmented), défilable mobile │
├─────────────────────────────────────────────────────────────────┤
│ ZONE 3 — Résumé / KPIs (optionnel : [page-summary])             │
│   Grille 1 col (mobile) -> 2 col (@sm) -> 4 col (@xl)           │
├─────────────────────────────────────────────────────────────────┤
│ ZONE 4 — Barre d'Outils (optionnel : app-ui-toolbar)            │
│   [Recherche]          [Filtres / Chips]      [Actions / Export]│
├─────────────────────────────────────────────────────────────────┤
│ ZONE 5 — Corps Principal (ng-content)                           │
│   Gère systématiquement les 4 états :                           │
│   Loading (Skeleton) | Error | Empty | Populated                │
├─────────────────────────────────────────────────────────────────┤
│ ZONE 6 — Pied de Page (optionnel : [page-footer])               │
│   Pagination, total de sélection ou barre sticky de validation  │
└─────────────────────────────────────────────────────────────────┘
```

### Règles de conteneur (`app-ui-page-shell`)
* **Centrage & Largeurs maximales** :
  * `narrow` (`max-w-[920px]`) : formulaires longs, création/édition (`member-add`, `mandat-add-edit`, `user-add`, `phase-edit`).
  * `default` (`max-w-[1360px]`) : pages listes, paramétrage et fiches de détail (`member-list`, `mandat-list`, `user-list`, `member-detail`, `configuration-page`).
  * `wide` (`max-w-[1440px]`) : tableaux de bord analytiques (`member-dashboard`).
* **Rythme vertical uniforme** : `gap: 20px` sur mobile, `gap: 24px` sur tablette/desktop.
* **Container Query natif** : `app-ui-page-shell` pose `@container` sur sa racine afin que tous les blocs enfants (`@sm:`, `@md:`, `@lg:`, `@xl:`) s'adaptent automatiquement, que la sidebar soit ouverte, repliée ou sur smartphone.

---

## 2. Système Unifié d'Onglets (`app-ui-tabs` & `app-ui-tab`)

Toutes les interfaces à onglets (sous-vues métier, filtres segmentés, panneaux de paramétrage) utilisent **`<app-ui-tabs>`** et **`<app-ui-tab>`** :

* **3 variantes visuelles** :
  * `underline` *(défaut)* : barre d'onglets avec bordure inférieure active, recommandée dans `[page-tabs]` ou les pages multi-sections (`configuration-page`, `member-detail`).
  * `pills` : pilules arrondies adaptées aux filtres rapides avec compteurs (`periode-mandat-list`, barre de catégories).
  * `segmented` : sélecteur compact sur fond `bg-subtle` idéal pour basculer entre 2–4 vues dans une carte ou un aperçu mobile.
* **Modes d'affichage** :
  * *Mode complet (par défaut)* : chaque `<app-ui-tab>` embarque son panneau (`role="tabpanel"`). L'option `[keepAlive]="true"` conserve l'état DOM des formulaires lors des changements d'onglet.
  * *Mode navigation seule (`[navOnly]="true"`)* : affiche uniquement le `role="tablist"` synchronisé avec `[(activeTab)]`, utile pour filtrer une vue unique (`app-ui-data-table`).
* **Accessibilité & Mobile-First** : navigation clavier complète (`ArrowLeft`, `ArrowRight`, `Home`, `End`), attributs ARIA (`role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`), badges de comptage et icônes via `ng-template[appTabIcon]`, défilement horizontal fluide (`overflow-x-auto no-scrollbar`) sur smartphone.

---

## 3. Composants d'Affichage Structuré (Alternatifs aux Cartes)

Pour éviter d'empiler des `app-ui-card` imbriquées sur mobile et alléger la lecture :
- **`app-ui-section`** (`plain` | `subtle` | `bordered`) : découpage hiérarchique avec icône, titre, métadonnées et `[section-actions]` sans boîte superflue.
- **`app-ui-description-list` / `app-ui-description-item`** (`layout="grid" | "rows"`, `columns=1|2|3`, `[mono]`, `[copyable]`) : rendu homogène des couples Clé/Valeur (fiches membre, utilisateur, mandat, récapitulatifs).
- **`app-ui-list` / `app-ui-list-row`** (`divided` | `spaced`) : liste verticale épurée pour référentiels courts (`Clubs`, `Commissions`, `Bourses`, contacts d'urgence) ne nécessitant pas un tableau complet.
- **`app-ui-accordion` / `app-ui-accordion-item`** : panneaux dépliables accessibles avec `[accordion-leading]` et `[accordion-actions]` (remplace l'accordéon Bootstrap dans `form-schema-admin`).
- **`app-ui-callout`** (`info` | `success` | `warning` | `danger` | `brand`) : bandeaux d'alerte ou de contexte uniformisés.

---

## 4. Les 4 Archétypes de Pages

### Archétype A — Page Liste / Annuaire
*Exemples : `member-list`, `periode-mandat-list`, `user-list`.*
1. `app-ui-page-header` : Titre + badge compteur total + 1 bouton CTA primaire (`+ Nouveau ...`) + actions secondaires regroupées.
2. `[page-tabs]` *(optionnel)* : `<app-ui-tabs variant="pills" [navOnly]="true">` pour les segments rapides avec compteurs.
3. `app-ui-toolbar` : champ de recherche pleine largeur sur mobile, filtres complémentaires et Export.
4. Corps : **`<app-ui-data-table>`** — composant unique d'affichage de données qui gère automatiquement le tableau épuré sur `>= md`, les cartes empilées sur `< md` (génériques ou via `appTableMobileCard`), le tri, la sélection multiple + barre flottante `[bulk-actions]`, les skeletons, l'état vide et la pagination.

### Archétype B — Page Dashboard / Pilotage
*Exemples : `member-dashboard`.*
1. `app-ui-page-header` : Titre + indicateur du mandat actif + bouton « Actualiser » + CTA métier.
2. `[page-summary]` : Grille de 3 ou 4 `app-ui-kpi-card` (1 carte `highlight` pour la métrique phare, les autres `default`).
3. Corps : Bento Grid (`grid-cols-1 @lg:grid-cols-12`) avec graphiques (8 col) et activité récente (4 col).

### Archétype C — Page Détail / Fiche & Paramétrage Multi-Sections
*Exemples : `member-detail`, `mandat-detail`, `user-details`, `configuration-page`.*
1. `app-ui-page-header` : `backLink` vers la liste parente, titre = identité, `[title-meta]` = matricule + badge statut, `[actions]` = actions rapides (WhatsApp, Éditer, Imprimer).
2. `app-ui-tabs` (`variant="underline"`, `[keepAlive]="true"` si formulaires) pour basculer proprement entre les sections sans empilement vertical excessif sur mobile.
3. Corps : Grille de `app-ui-card` (`1 col` mobile, `2 col` desktop) avec sections éditables via `UiDialogService` (modale / bottom sheet).

### Archétype D — Page Formulaire / Édition
*Exemples : `member-add`, `mandat-add-edit`, `user-add`, `phase-edit`.*
1. `app-ui-page-shell size="narrow"` : largeur de lecture confortable (`<= 920px`).
2. Stepper ou `<app-ui-tabs>` de sections en haut.
3. Sections regroupées dans des `app-ui-card` espacées de `20px`.
4. `[page-footer]` : barre de validation collante en bas sur mobile (`sticky bottom`) avec `Annuler / Précédent` et `Enregistrer`.

---

## 5. Checklist d'Harmonisation lors de la Migration d'une Page

1. Envelopper la vue dans `<app-ui-page-shell [size]="...">`.
2. Remplacer le `<header>` / `<div class="page-header">` local par `<app-ui-page-header>`.
3. Si la page comporte plusieurs vues/sous-sections ou segments, utiliser `<app-ui-tabs>` + `<app-ui-tab>`.
4. Si la page a une barre de recherche/filtres, utiliser `<app-ui-toolbar>`.
5. Remplacer les spinners centrés bruts par `<app-ui-skeleton>`, les alertes d'erreur brutes par `<app-ui-error-state>` et les listes vides par `<app-ui-empty-state>`.
6. Supprimer les `padding`, `max-width` et `background` redondants du `.scss` de la page (déjà gérés par `.main-content` + `app-ui-page-shell`).
