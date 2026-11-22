# 04 — Composants Atomiques (`ui-*`)

Les composants atomiques remplacent progressivement les classes Bootstrap (`btn`, `form-control`, `badge`, `modal`, `ngx-toastr`) par des primitives maison stylées par le Design System et accessibles via **Angular CDK / Spartan UI**.

Convention de sélecteur recommandée : préfixe `app-` (existant dans `eslint.config.js`) avec sous-dossier dédié `src/app/shared/ui/` (ex. `app-ui-button`, `app-ui-badge`, `app-ui-card`).

---

## 1. Boutons (`app-ui-button` / directive `appUiButton`)

### Variantes
| Variante | Style visuel | Usage |
| :--- | :--- | :--- |
| **`primary`** | Fond `--aemud-action-primary` (`#1F7575`), texte blanc, léger relief | Action principale unique par section/écran (Valider, Enregistrer, Créer). |
| **`secondary`** | Fond `--aemud-bg-surface`, bordure `--aemud-border-strong`, texte `--aemud-text-primary` | Actions secondaires (Annuler, Filtrer, Exporter). |
| **`accent`** | Fond `--aemud-gold-500` / `--aemud-gold-50` + texte `--aemud-gold-900` | Actions liées aux mandats, campagnes spéciales ou mise en avant. |
| **`ghost`** | Transparent, fond `--aemud-bg-hover` au survol | Boutons d'icônes, actions tertiaires dans les tableaux et barres d'outils. |
| **`danger`** | Fond `--aemud-danger-500` (ou variante `danger-soft` en `--aemud-danger-50`) | Suppression, déconnexion, annulation irréversible. |

### Tailles & Ergonomie tactile
* `sm` : hauteur `36px` (actions de tableau desktop uniquement).
* `md` *(défaut)* : hauteur `42px` desktop / **`44px` minimum sur tactile (`@media (pointer: coarse)`)**.
* `lg` : hauteur `48px` (écrans Auth, CTA principaux sur mobile).
* `icon` : carré `40px x 40px` (`44px` sur mobile).

### États obligatoires
* `hover` : transition couleur `150ms` + léger soulèvement ou changement de bordure.
* `active` : `transform: scale(0.98)` (retour tactile immédiat).
* `focus-visible` : anneau `--aemud-focus-ring` visible au clavier uniquement.
* `disabled` : opacité `0.5`, curseur `not-allowed`, aucune interaction.
* `loading` : affiche un spinner SVG inline (largeur conservée pour éviter tout *layout shift*), `aria-busy="true"`, clics bloqués.

---

## 2. Badges & Pills de Statut (`app-ui-badge`)

Remplace les badges disparates pour les statuts de membres, cotisations, mandats (`CURRENT`, `PASSED`, `FUTURE`) et rôles (`SUPER_ADMIN`, `ADMIN`, `USER`).

* **Forme** : `border-radius: 9999px`, padding `2px 10px`, police `12px` (`font-weight: 600`), option **dot indicateur** (`6px` rond coloré) devant le libellé.
* **Variantes sémantiques** : `neutral`, `brand` (teal), `gold`, `success`, `warning`, `danger`, `info`.
* **Style** : fond pastel (`-50`) + texte contrasté (`-700/-800`) + bordure subtile `1px` à `15%` d'opacité (beaucoup plus raffiné que des badges pleins saturés).

---

## 3. Champs de Saisie & Formulaires

### 3.1 Input standard / flottant (`app-ui-field`)
* **Correction de l'existant** : les *floating labels* Bootstrap nécessitaient un hack CSS dans `styles.scss`. Le nouveau composant privilégie un **label fixe au-dessus du champ** (plus lisible, plus accessible, zéro chevauchement avec `intl-tel-input` ou les préfixes).
* **Hauteur** : `44px` minimum (`font-size: 16px` sur mobile pour éviter le zoom iOS).
* **Anatomie** :
  * Label (`13px`, `font-weight: 500`) + astérisque discret si requis + texte d'aide optionnel.
  * Conteneur input avec **slot icône gauche / droite** (ex. œil mot de passe, icône recherche, unité `FCFA`).
  * Message de validation sous le champ (`app-validation-message` modernisé avec icône alerte et `aria-live="polite"`).

### 3.2 Select & Multiselect (`app-custom-multiselect`)
* Basé sur **Angular CDK Overlay** (plus de problème de `z-index` ou de coupure dans une carte/modale `overflow: hidden`).
* Sur **mobile (`< md`)**, un multiselect comportant > 5 options s'ouvre dans un **Bottom Sheet plein écran/partiel avec barre de recherche intégrée** et cases à cocher `44px`.

### 3.3 Saisie Téléphone International
* Remplacer le CSS brut de `intl-tel-input` (actuellement chargé dans `angular.json` sans usage actif) par un wrapper Angular dédié utilisant les tokens du Design System (drapeau + indicatif Sénégal `+221` par défaut + validation `google-libphonenumber` déjà présent dans `package.json`).

---

## 4. Cartes & Surfaces (`app-ui-card`)

* **Standard** : fond `--aemud-bg-surface`, bordure `1px solid var(--aemud-border-default)`, rayon `14px`, padding `20px` (`16px` sur mobile).
* **Interactive** *(carte cliquable)* : bordure passe à `--aemud-teal-300` au survol, ombre niveau 2 (sans déplacement brutal de `3px` vers le haut qui déstabilise les tableaux/listes actuels).
* **Glass / Highlight** *(ex. carte mandat actif ou hero dashboard)* : léger dégradé `teal-900 -> teal-800` avec texte clair et accent `gold-300`.

---

## 5. Avatars (`app-ui-avatar`)

* Tailles : `xs (24px)`, `sm (32px)`, `md (40px)`, `lg (56px)`, `xl (80px)`.
* Si pas de photo : initiales centrées sur fond généré de manière déterministe dans une palette harmonisée (Teal, Gold, Indigo doux, Sauge) avec contraste vérifié.
* Option **pastille de présence / statut** en bas à droite.

---

## 6. Feedback & Chargement

### 6.1 Skeleton Loader (`app-skeleton-loader`)
* Shimmer fluide (`linear-gradient` animé 1.5s) adapté au Light et Dark Mode.
* Variantes prêtes : `text-line`, `avatar`, `kpi-card`, `table-row`, `member-card`.
* Doit reproduire fidèlement la géométrie du contenu final pour éviter le *Cumulative Layout Shift (CLS)*.

### 6.2 Notifications Toast (`ngx-sonner`)
* Remplace `ngx-toastr`.
* Position : en bas à droite sur desktop, en haut centré (ou au-dessus de la Bottom Nav) sur mobile.
* Empilement élégant, fermeture par glissement tactile (*swipe-to-dismiss*), bouton d'action optionnel (« Annuler », « Voir le reçu »).

### 6.3 Tooltips & Popovers
* Gérés par **Angular CDK Overlay** (et non les tooltips CSS statiques actuels de `aside-bare` ou les `dropdown` Bootstrap).
* Fermeture automatique au clic extérieur et à la touche `Escape`.
