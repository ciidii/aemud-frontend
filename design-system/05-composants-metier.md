# 05 — Composants Métier & Patterns d'Écrans

Spécifications des patterns complexes propres aux modules de `src/app/features/`.

---

## 1. Module Authentification & Grand Recensement (`auth`, `census`)

* **Split Layout moderne sur Desktop (`auth-layout`)** :
  * Panneau gauche immersif (`45%`) : identité visuelle AEMUD sur fond *Deep Teal* avec motif géométrique subtil, citation / valeur associative et logo net.
  * Panneau droit (`55%`) : formulaire centré épuré, sans bordure de carte lourde.
* **Vue Mobile (`< lg`)** :
  * En-tête compact avec logo et dégradé Teal (hauteur ~`140px`), suivi d'une feuille blanche arrondie en haut (`border-radius: 24px 24px 0 0`) remontant sur le bandeau pour un rendu natif mobile moderne.
* **Grand Recensement (`census-page`)** :
  * Page publique vitrine : barre de progression claire en haut, étapes aérées, sauvegarde locale de brouillon conseillée sur mobile.

---

## 2. Tableaux de Bord & Cartes KPI (`finance-dashboard`, `notification-dashboard`)

* **Bento Grid Responsive** :
  * Grille modulable (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-4` pour les KPI, puis blocs asymétriques `8 / 4` colonnes pour graphiques + activité récente).
* **Anatomie d'une Carte KPI** :
  1. Label court en haut à gauche + icône dans un badge carré doux (`36px`) à droite.
  2. Valeur principale en `Plus Jakarta Sans` + `tabular-nums` (ex. `1 450 000 FCFA`).
  3. Tendance ou contexte en bas (ex. `+12% vs mandat précédent` avec badge vert/rouge, ou `84 / 120 membres à jour`).
* **Graphiques (`ngx-echarts` / `ng-apexcharts`)** :
  * Palette synchronisée sur nos tokens (`#1F7575`, `#D09C0A`, `#0284C7`, `#16A34A`).
  * Tooltips personnalisés respectant le Light/Dark Mode.

---

## 3. Listes & Annuaire (`member-list`, `donations-list`, `user-list`)

Pattern critique pour le passage au mobile :

### Desktop (`>= lg`)
* Barre d'outils unifiée : Recherche instantanée (avec raccourci `/`), filtres en pilules avec compteur actif, sélecteur de vue (Tableau / Grille), bouton Export.
* Tableau épuré : pas de bordures verticales, en-tête sticky discret (`--aemud-bg-subtle`), surbrillance de ligne douce, actions alignées à droite (icônes visibles au focus/hover + menu `...`).
* **Sélection multiple** : barre d'actions flottante en bas d'écran (*Floating Bulk Action Bar*) dès qu'au moins 1 ligne est cochée (ex. « 12 membres sélectionnés — Envoyer un SMS / Exporter »).

### Mobile (`< md`)
* Transformation automatique en **Liste de Cartes compactes** :
  * Ligne 1 : Avatar + Nom complet + Badge statut.
  * Ligne 2 : 2 informations clés (ex. Section / Filière + Téléphone ou Montant).
  * Action rapide : tap sur la carte -> page détail ; bouton `...` -> menu d'actions en *Bottom Sheet*.
* Pagination remplacée ou complétée par des contrôles tactiles larges (`Précédent` / `Page X sur Y` / `Suivant`).

---

## 4. Composants Spécifiques AEMUD

### 4.1 Calendrier de Cotisations (`contribution-calendar`)
* Grille de 12 mois (`grid-cols-3 sm:grid-cols-4 md:grid-cols-6`) :
  * **Payé** : fond `success-50`, bordure `success-500`, icône check.
  * **Partiel** : fond `warning-50`, bordure `warning-500`, montant restant visible.
  * **Non payé / Échu** : fond `danger-50` ou neutre, bordure pointillée ou rouge selon échéance.
  * **Mois futur** : neutre atténué.
* Clic sur un mois non soldé -> ouvre directement `record-payment-modal` pré-rempli pour ce mois.

### 4.2 Timeline de Mandats & Phases (`phase-timeline`)
* **Desktop** : timeline horizontale ou verticale structurée avec indicateur animé sur la phase en cours (`CURRENT`) et badge doré pour le mandat actif.
* **Mobile** : timeline verticale stricte à gauche (ligne fine `2px` + nœuds circulaires `16px`) et cartes de phase à droite.

### 4.3 Formulaires Multi-Étapes & Dynamiques (`member-add`, `dynamic-form`, `campaign-creation-wizard`)
* **Stepper adaptatif** :
  * Desktop : stepper horizontal avec numéro d'étape, titre et état (terminé / actif / à venir).
  * Mobile : barre de progression compacte + indicateur textuel `Étape 2 sur 4 — Parcours académique` (évite les steppers horizontaux illisibles sur 360px).
* **Barre de validation collante (Sticky Footer) sur mobile** : boutons `Précédent` et `Suivant / Enregistrer` toujours accessibles en bas d'écran lors de la saisie d'un long formulaire.

### 4.4 Reçus & Modales Métier (`receipt-modal`, `confirm-delete-modal`, `edit-*-modal`)
* **Modale adaptative (`app-ui-dialog`)** :
  * Sur `>= md` : centrée (`max-width: 480px / 640px / 800px`), fond flouté léger (`backdrop-filter: blur(4px)`).
  * Sur `< md` : glisse depuis le bas (*Bottom Sheet*), poignée visuelle en haut, fermeture par bouton `X`, `Escape` ou clic sur le backdrop.
* **`receipt-modal`** : aperçu stylé type ticket/reçu imprimable (`@media print` dédié) avec bouton d'impression / partage PDF.
