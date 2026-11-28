# 03 — Grille, App Shell & Stratégie Responsive

L'application est conçue en **Mobile-First** : l'interface de base vise un écran `360px–430px` utilisable à une main, puis s'enrichit progressivement sur tablette et desktop.

---

## 1. Breakpoints Officiels

Alignés sur Tailwind CSS et observés côté TypeScript via `@angular/cdk/layout` (`BreakpointObserver`) :

| Clé | Largeur min | Cible typique | Comportement principal |
| :--- | :--- | :--- | :--- |
| **Base (`xs`)** | `0px` | Smartphone portrait (`360–430px`) | 1 colonne, Bottom Nav, Cartes à la place des tableaux, Bottom Sheets |
| **`sm`** | `640px` | Grand smartphone / paysage | Grilles 2 colonnes pour KPI et formulaires courts |
| **`md`** | `768px` | Tablette portrait | Filtres en ligne, modales centrées possibles, grilles 2–3 colonnes |
| **`lg`** | `1024px` | Laptop / Tablette paysage | **Bascule vers le Cockpit Desktop** (Sidebar persistante + grille complète) |
| **`xl`** | `1280px` | Desktop standard | Tableaux larges complets, dashboards multi-panneaux |
| **`2xl`** | `1536px` | Grand écran | Conteneur max centré (`max-w-[1440px]`) pour éviter les lignes trop longues |

---

## 2. App Shell Adaptatif (Navigation & Structure)

Actuellement, `layout.component.html` combine une `mobile-top-bar` et le tiroir `app-aside-bare`. Pour rendre l'expérience mobile nettement supérieure :

### 2.1 Vue Mobile (`< 1024px` / `< lg`)
1. **Top Bar Contextuelle (`56px` + `env(safe-area-inset-top)`)** :
   * Gauche : Logo compact / Bouton retour sur les pages de détail (`member-detail`, `mandat-detail`).
   * Centre : Titre court de la page courante.
   * Droite : Sélecteur de **Mandat actif** (pilule compacte) + Cloche notifications + Avatar profil.
2. **Zone de contenu (`100dvh`)** :
   * Padding horizontal `16px`, `padding-bottom: calc(64px + env(safe-area-inset-bottom) + 16px)` pour ne jamais masquer le contenu sous la barre inférieure.
3. **Bottom Navigation Bar (`64px` fixe en bas)** — *ergonomie pouce* :
   * 4 accès directs + 1 menu « Plus » (ouvrant le drawer complet des modules secondaires) :
     1. **Accueil / Dashboard** (`/members/list-contribution` ou dashboard unifié)
     2. **Membres** (`/members/list-members`)
     3. **Finances** (`/contributions`)
     4. **Notifs** (`/notifications/dashboard`)
     5. **Menu / Plus** (ouvre un *Bottom Sheet* ou *Drawer* avec Gouvernance & Mandats, Campagnes, Paramétrage, Utilisateurs, Grand Recensement, Déconnexion).

### 2.2 Vue Desktop (`>= 1024px` / `lg+`)
1. **Sidebar Cockpit (`app-aside-bare`)** :
   * Largeur étendue `260px` / rail réduit `72px` avec transition CSS fluide.
   * Identité visuelle *Deep Teal* (`#0C2E2E` -> `#071D1D`) conservée et raffinée :
     * En-tête marque + bouton collapse accessible.
     * **Mandat Switcher** en haut (pilule dorée/teal interactive).
     * Groupes de navigation épurés (`Principal`, `Gestion`, `Finances`, `Communication`, `Administration`).
     * Pied utilisateur avec avatar, rôle et accès rapide Thème Clair/Sombre + Déconnexion.
2. **En-tête de Page unifié (`PageHeaderComponent`)** :
   * Fil d'Ariane discret + Titre H1 + Sous-titre contextuel + Zone d'actions primaires (ex. « + Nouveau Membre », « Exporter »).

---

## 3. Patterns de Transformation Responsive

| Composant Desktop | Adaptation Mobile (`< md` / `< lg`) | Outil technique |
| :--- | :--- | :--- |
| **Tableaux de données** (`member-list`, `donations-list`, `user-list`) | **Vue Cartes empilées** affichant : Avatar + Nom + Badge statut + 2 méta-données clés + bouton d'action rapide. | `BreakpointObserver` ou double rendu CSS / `@container` |
| **Barre de filtres horizontale** | Barre de recherche pleine largeur + bouton **« Filtres (N) »** ouvrant un *Bottom Sheet* avec bouton « Appliquer ». | Angular CDK `Overlay` / `Dialog` |
| **Modales classiques** (`record-payment-modal`, `receipt-modal`, `edit-*-modal`) | **Bottom Sheet** ancré en bas (85% `dvh` max, poignée de glissement, coins supérieurs `20px`). | CDK Dialog + CSS responsive |
| **Onglets horizontaux** (`configuration-page`, `member-detail`) | Onglets défilables horizontalement (`overflow-x: auto`, `scroll-snap-type: x proximity`, sans barre de scroll visible). | CSS Scroll Snap |
| **Boutons d'action multiples** | 1 bouton primaire visible + menu contextuel `...` (ou Floating Action Button discret pour l'action de création). | Menu CDK / Primitive |
| **Formulaires multi-colonnes** | Toujours **1 colonne** sur mobile, 2 colonnes à partir de `md` (`grid-cols-1 md:grid-cols-2`). | CSS Grid / Tailwind |

---

## 4. Container Queries (`@container`)

Les composants réutilisables (cartes KPI, cartes de phase de mandat, fiches membre) doivent utiliser **`container-type: inline-size`** afin de s'adapter à l'espace réel de leur parent (ex. quand la sidebar est ouverte vs repliée, ou dans une modale) indépendamment de la largeur de l'écran.

Exemple d'usage :
* Une carte KPI passe automatiquement d'un layout empilé à un layout horizontal dès que son conteneur dépasse `320px`.
* Une fiche de membre dans un tiroir reste compacte même sur un écran `2xl`.
