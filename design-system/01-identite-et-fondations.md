# 01 — Identité Visuelle & Fondations

L'identité visuelle de l'AEMUD repose sur un équilibre entre **rigueur institutionnelle** (gestion financière, gouvernance, recensement) et **chaleur communautaire**.

---

## 1. Direction Artistique : « Modern Institutional Craft »

Ce qui différencie l'interface d'un template administratif classique :
* **Surfaces minérales et hiérarchie douce** : plutôt que des fonds `#F8F9FA` plats et des bordures épaisses, utilisation de surfaces nuancées (blanc pur sur fond ardoise très léger `#F6F8F8` avec une légère teinte teal imperceptible) et de bordures ultra-fines (`1px solid`).
* **Contraste signature Deep Teal / Warm Gold** : le Teal profond structure la navigation et les actions principales (héritage déjà amorcé dans le cockpit `aside-bare`), tandis que l'Or solaire sert d'accent de prestige (mandat actif, statuts clés, mises en avant).
* **Typographie tabulaire pour les chiffres** : les montants de cotisations, soldes et statistiques utilisent `font-variant-numeric: tabular-nums` pour un alignement impeccable dans les tableaux et cartes KPI.
* **Profondeur maîtrisée** : ombres colorées très subtiles (teintées sur la base du teal sombre plutôt que du noir pur), micro-bordures lumineuses en mode sombre.

---

## 2. Système Colorimétrique

### 2.1 Couleur Primaire — Deep Teal (Confiance & Ancrage)
Basée sur l'identité existante `#278F8F`, calibrée pour garantir les contrastes WCAG AA.

| Nuance | Hex | Usage principal |
| :--- | :--- | :--- |
| `teal-50` | `#EFF8F8` | Fonds de badges actifs, survols légers, états sélectionnés |
| `teal-100` | `#D5EEEE` | Fonds de cartes mises en avant, chips actives |
| `teal-200` | `#ADE0E0` | Bordures d'éléments sélectionnés |
| `teal-300` | `#74C7C7` | Accents en mode sombre |
| `teal-400` | `#3DA9A9` | Hover sur fonds sombres, anneaux focus |
| `teal-500` | `#278F8F` | **Couleur de marque** (icônes accent, indicateurs) |
| `teal-600` | `#1F7575` | **Bouton primaire (défaut)** — contraste texte blanc >= 5.2:1 (AA) |
| `teal-700` | `#185D5D` | Bouton primaire `:hover`, titres de marque |
| `teal-800` | `#124444` | Texte sur fond `teal-50` / `teal-100` |
| `teal-900` | `#0C2E2E` | Fond du cockpit latéral (sidebar) |
| `teal-950` | `#071D1D` | Dégradé bas du cockpit latéral |

> **Correction accessibilité importante** : la nuance historique `#278F8F` (`primary-500`) utilisée en fond avec du texte blanc donne un ratio de contraste d'environ `3.9:1` (limite pour du texte normal de 16px). En passant l'action primaire par défaut sur **`#1F7575` (`teal-600`)**, on atteint un contraste conforme **WCAG AA (>= 4.5:1)** tout en gardant exactement la même teinte perçue.

### 2.2 Couleur Secondaire — Warm Gold (Prestige & Mandats)
Basée sur l'or existant `#D09C0A`, recalibrée pour la lisibilité du texte.

| Nuance | Hex | Usage principal |
| :--- | :--- | :--- |
| `gold-50` | `#FDF8E8` | Fond d'alerte douce, badge mandat actif |
| `gold-100` | `#FAEDC6` | Surbrillance légère |
| `gold-300` | `#F0C954` | Icônes décoratives sur fond sombre (`teal-900`) |
| `gold-500` | `#D09C0A` | **Accent de marque** (bordures, indicateurs graphiques) |
| `gold-700` | `#966D05` | Texte doré lisible sur fond clair |
| `gold-900` | `#5C4103` | Texte sur fond `gold-50` / `gold-100` |

### 2.3 Neutres (Échelle minérale « Slate-Teal »)
Des gris légèrement refroidis pour s'harmoniser avec le Teal plutôt que des gris neutres ternes.

| Nuance | Hex | Usage principal |
| :--- | :--- | :--- |
| `neutral-0` | `#FFFFFF` | Surface élevée (cartes, modales, inputs) |
| `neutral-50` | `#F6F8F8` | Fond global de l'application (Light Mode) |
| `neutral-100` | `#EDF2F2` | Fonds secondaires, en-têtes de tableaux, hovers neutres |
| `neutral-200` | `#DCE4E4` | Bordures par défaut (`1px`), séparateurs |
| `neutral-300` | `#C2CECE` | Bordures renforcées, états désactivés |
| `neutral-400` | `#8FA0A0` | Placeholders, icônes inactives |
| `neutral-500` | `#667878` | Texte secondaire / métadonnées |
| `neutral-700` | `#394747` | Libellés de formulaires, sous-titres |
| `neutral-900` | `#121C1C` | Texte principal (remplace `#1B1B1B` pour plus de douceur) |
| `neutral-950` | `#0A1111` | Fond global (Dark Mode) |

### 2.4 Couleurs Sémantiques (Feedback & Statuts)

| Rôle | Base (Icône/Bord) | Fond doux (`-50`) | Texte lisible (`-700/-800`) | Usages AEMUD |
| :--- | :--- | :--- | :--- | :--- |
| **Success** | `#16A34A` | `#ECFDF3` | `#15803D` | Cotisation payée, membre actif, campagne envoyée |
| **Warning** | `#D97706` | `#FFFBEB` | `#B45309` | Paiement partiel, mandat bientôt clos, en attente |
| **Danger** | `#DC2626` | `#FEF2F2` | `#B91C1C` | Retard, erreur formulaire, suppression, compte bloqué |
| **Info** | `#0284C7` | `#F0F9FF` | `#0369A1` | Mandat futur, brouillon, information système |

---

## 3. Mode Sombre (Dark Mode)

Le mode sombre est conçu nativement dès le départ (basé sur des surfaces profondes teintées teal plutôt que du noir pur `#000000`) :

* **Fond principal (`bg-canvas`)** : `#0A1111`
* **Surface carte (`bg-surface`)** : `#111C1C`
* **Surface élevée / modale / dropdown (`bg-elevated`)** : `#182626`
* **Bordure subtile (`border-default`)** : `rgba(255, 255, 255, 0.09)`
* **Texte principal** : `#F1F5F5`
* **Texte secondaire** : `#9BAEAE`
* **Action primaire** : `#2BA3A3` (éclaircie pour maintenir >= 4.5:1 sur fond sombre)

---

## 4. Typographie

### 4.1 Familles de polices
1. **Display / Titres** : `'Plus Jakarta Sans', 'Inter', sans-serif` — caractère géométrique moderne et chaleureux pour les titres de pages, KPI et branding AEMUD.
2. **Interface / Corps** : `'Inter', system-ui, -apple-system, sans-serif` — lisibilité maximale dans les tableaux, formulaires et petits corps sur mobile.
3. **Monospace / Données** : `'JetBrains Mono', ui-monospace, monospace` — pour les montants (`FCFA`), numéros de reçus, codes membres et identifiants.

> Les fichiers `.ttf` historiques dans `src/assets/fonts/` (`Montserrat`, `Nunito`) seront remplacés par les paquets `@fontsource/plus-jakarta-sans`, `@fontsource/inter` et `@fontsource/jetbrains-mono` (ou `.woff2` auto-hébergés) pour un chargement rapide (`font-display: swap`).

### 4.2 Échelle Typographique Fluide (Mobile -> Desktop)

Utilisation de `1rem = 16px` standard (voir note de transition dans [02 — Tokens & Variables](./02-tokens-et-variables.md)) et de `clamp()` pour éviter les sauts brutaux :

| Rôle | Token | Taille Mobile -> Desktop | Poids | Hauteur de ligne | Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display / Hero** | `text-display` | `clamp(1.75rem, 3vw, 2.25rem)` (28 -> 36px) | `700` | `1.15` | `-0.025em` |
| **Page Title (H1)** | `text-h1` | `clamp(1.375rem, 2vw, 1.75rem)` (22 -> 28px) | `700` | `1.2` | `-0.02em` |
| **Section Title (H2)** | `text-h2` | `1.25rem` (20px) | `600` | `1.25` | `-0.015em` |
| **Card Title (H3)** | `text-h3` | `1.0625rem` (17px) | `600` | `1.35` | `-0.01em` |
| **Body Default** | `text-body` | `0.9375rem` (15px) | `400` | `1.5` | `0` |
| **Body Compact / Table** | `text-sm` | `0.875rem` (14px) | `400` / `500` | `1.45` | `0` |
| **Caption / Label** | `text-xs` | `0.75rem` (12px) | `500` / `600` | `1.35` | `0.01em` |
| **Overline / Group** | `text-overline` | `0.6875rem` (11px) uppercase | `700` | `1.2` | `0.08em` |

> **Règle Mobile iOS/Android** : les champs `<input>`, `<select>` et `<textarea>` doivent avoir une taille de police minimale de **`16px` (`1rem`) sur mobile** pour éviter le zoom automatique d'iOS Safari au focus.

---

## 5. Formes, Rayons & Élévation

### 5.1 Rayons de bordure (`border-radius`)
* `radius-xs` (`4px`) : indicateurs internes, petits tags
* `radius-sm` (`6px`) : badges, checkboxes, petits boutons
* `radius-md` (`10px`) : inputs, boutons standards, items de navigation
* `radius-lg` (`14px`) : cartes, panneaux, alertes
* `radius-xl` (`20px`) : modales, *bottom sheets* mobiles, cartes de login
* `radius-full` (`9999px`) : avatars, pills de statut, boutons icônes ronds

### 5.2 Ombres & Bordures (Élévation moderne)
On privilégie **bordure fine + ombre très douce** plutôt que de grosses ombres portées :
* **Niveau 0 (Canvas)** : aucune ombre.
* **Niveau 1 (Cartes)** : `border: 1px solid var(--aemud-border-default)` + `0 1px 2px rgba(12, 46, 46, 0.04)`.
* **Niveau 2 (Hover carte / Dropdown)** : `0 8px 24px -4px rgba(12, 46, 46, 0.08), 0 2px 6px -1px rgba(12, 46, 46, 0.04)`.
* **Niveau 3 (Modale / Bottom Sheet / Popover)** : `0 20px 40px -12px rgba(12, 46, 46, 0.18)`.
* **Anneau de Focus (Accessibilité)** : `0 0 0 3px rgba(31, 117, 117, 0.25)` sur bordure `var(--aemud-border-focus)`.
