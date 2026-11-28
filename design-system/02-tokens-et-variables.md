# 02 — Tokens & Variables

Pour permettre **le thème clair/sombre dynamique**, **Tailwind CSS** et une **migration progressive sans rupture** avec l'existant SCSS, les tokens sont organisés en **3 couches** via des **CSS Custom Properties** (`--aemud-*`).

---

## 1. Architecture en 3 Couches

1. **Couche 1 — Primitives** : valeurs brutes (`--aemud-teal-600`, `--aemud-space-4`). Ne doivent pas être utilisées directement dans les écrans métier.
2. **Couche 2 — Tokens Sémantiques** : intention d'usage (`--aemud-bg-surface`, `--aemud-text-primary`, `--aemud-action-primary`). Changent automatiquement selon le thème (`light` / `dark`).
3. **Couche 3 — Tokens de Composants** : valeurs spécifiques réutilisables (`--aemud-sidebar-width`, `--aemud-header-height`, `--aemud-bottom-nav-height`).

---

## 2. Spécification des CSS Custom Properties

Fichier cible recommandé : `src/styles/tokens.css` (ou `_tokens.scss`).

```css
:root {
  /* =========================================================
     1. PRIMITIVES
     ========================================================= */
  --aemud-teal-50: #eff8f8;
  --aemud-teal-100: #d5eeee;
  --aemud-teal-200: #ade0e0;
  --aemud-teal-300: #74c7c7;
  --aemud-teal-400: #3da9a9;
  --aemud-teal-500: #278f8f;
  --aemud-teal-600: #1f7575;
  --aemud-teal-700: #185d5d;
  --aemud-teal-800: #124444;
  --aemud-teal-900: #0c2e2e;
  --aemud-teal-950: #071d1d;

  --aemud-gold-50: #fdf8e8;
  --aemud-gold-100: #faedc6;
  --aemud-gold-300: #f0c954;
  --aemud-gold-500: #d09c0a;
  --aemud-gold-700: #966d05;
  --aemud-gold-900: #5c4103;

  --aemud-neutral-0: #ffffff;
  --aemud-neutral-50: #f6f8f8;
  --aemud-neutral-100: #edf2f2;
  --aemud-neutral-200: #dce4e4;
  --aemud-neutral-300: #c2cece;
  --aemud-neutral-400: #8fa0a0;
  --aemud-neutral-500: #667878;
  --aemud-neutral-700: #394747;
  --aemud-neutral-900: #121c1c;
  --aemud-neutral-950: #0a1111;

  --aemud-success-50: #ecfdf3;
  --aemud-success-500: #16a34a;
  --aemud-success-700: #15803d;

  --aemud-warning-50: #fffbeb;
  --aemud-warning-500: #d97706;
  --aemud-warning-700: #b45309;

  --aemud-danger-50: #fef2f2;
  --aemud-danger-500: #dc2626;
  --aemud-danger-700: #b91c1c;

  --aemud-info-50: #f0f9ff;
  --aemud-info-500: #0284c7;
  --aemud-info-700: #0369a1;

  /* Typographie */
  --aemud-font-display: 'Plus Jakarta Sans', 'Inter', sans-serif;
  --aemud-font-sans: 'Inter', system-ui, -apple-system, sans-serif;
  --aemud-font-mono: 'JetBrains Mono', ui-monospace, monospace;

  /* Rayons */
  --aemud-radius-xs: 4px;
  --aemud-radius-sm: 6px;
  --aemud-radius-md: 10px;
  --aemud-radius-lg: 14px;
  --aemud-radius-xl: 20px;
  --aemud-radius-full: 9999px;

  /* =========================================================
     2. TOKENS SÉMANTIQUES (LIGHT MODE PAR DÉFAUT)
     ========================================================= */
  --aemud-bg-canvas: var(--aemud-neutral-50);
  --aemud-bg-surface: var(--aemud-neutral-0);
  --aemud-bg-subtle: var(--aemud-neutral-100);
  --aemud-bg-elevated: var(--aemud-neutral-0);
  --aemud-bg-hover: var(--aemud-neutral-100);

  --aemud-text-primary: var(--aemud-neutral-900);
  --aemud-text-secondary: var(--aemud-neutral-500);
  --aemud-text-muted: var(--aemud-neutral-400);
  --aemud-text-on-primary: #ffffff;
  --aemud-text-link: var(--aemud-teal-600);

  --aemud-border-default: var(--aemud-neutral-200);
  --aemud-border-strong: var(--aemud-neutral-300);
  --aemud-border-focus: var(--aemud-teal-600);

  --aemud-action-primary: var(--aemud-teal-600);
  --aemud-action-primary-hover: var(--aemud-teal-700);
  --aemud-action-primary-soft: var(--aemud-teal-50);
  --aemud-action-accent: var(--aemud-gold-500);

  --aemud-shadow-sm: 0 1px 2px rgba(12, 46, 46, 0.05);
  --aemud-shadow-md: 0 8px 24px -4px rgba(12, 46, 46, 0.08), 0 2px 6px -1px rgba(12, 46, 46, 0.04);
  --aemud-shadow-lg: 0 20px 40px -12px rgba(12, 46, 46, 0.18);
  --aemud-focus-ring: 0 0 0 3px rgba(31, 117, 117, 0.25);

  /* =========================================================
     3. TOKENS DE COMPOSANTS
     ========================================================= */
  --aemud-sidebar-width: 260px;
  --aemud-sidebar-collapsed-width: 72px;
  --aemud-mobile-topbar-height: 56px;
  --aemud-mobile-bottomnav-height: 64px;
  --aemud-touch-target-min: 44px;
}

/* =========================================================
   DARK MODE
   ========================================================= */
[data-theme="dark"] {
  --aemud-bg-canvas: var(--aemud-neutral-950);
  --aemud-bg-surface: #111c1c;
  --aemud-bg-subtle: #162424;
  --aemud-bg-elevated: #1b2b2b;
  --aemud-bg-hover: rgba(255, 255, 255, 0.06);

  --aemud-text-primary: #f1f5f5;
  --aemud-text-secondary: #9baeae;
  --aemud-text-muted: #6e8282;
  --aemud-text-link: var(--aemud-teal-300);

  --aemud-border-default: rgba(255, 255, 255, 0.09);
  --aemud-border-strong: rgba(255, 255, 255, 0.16);
  --aemud-border-focus: var(--aemud-teal-400);

  --aemud-action-primary: #2ba3a3;
  --aemud-action-primary-hover: #38b8b8;
  --aemud-action-primary-soft: rgba(43, 163, 163, 0.15);

  --aemud-shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.35);
  --aemud-shadow-md: 0 10px 28px -4px rgba(0, 0, 0, 0.45);
  --aemud-shadow-lg: 0 24px 48px -12px rgba(0, 0, 0, 0.65);
  --aemud-focus-ring: 0 0 0 3px rgba(61, 169, 169, 0.35);
}
```

---

## 3. Attention critique : Base `rem` (`62.5%` vs `100%`)

Dans le code actuel (`src/styles.scss`), `html { font-size: 62.5%; }` force **`1rem = 10px`**.  
Or **Tailwind CSS** (et presque toutes les librairies modernes comme Spartan UI, Angular Primitives ou `ngx-sonner`) supposent **`1rem = 16px`** (ex. `p-4` = `1rem` = `16px`, avec `62.5%` cela deviendrait `10px` et rendrait l'UI minuscule).

### Stratégie de transition sans casse :
1. **Ne pas utiliser `rem` dans les nouveaux tokens CSS** tant que `html { font-size: 62.5% }` est actif (utiliser `px` dans les CSS variables ou isoler les valeurs), **OU**
2. **Basculer proprement vers `1rem = 16px`** au moment d'activer Tailwind (en Phase 1/2), en convertissant les `rem` historiques de `_variables.scss` (facteur `0.625`, ex. `1.6rem -> 1rem`, `24rem -> 15rem`).  
   C'est le choix le plus propre à moyen terme et il doit être fait en une seule passe contrôlée.

---

## 4. Correspondance avec `_variables.scss` existant

Pendant la phase de cohabitation, les variables SCSS de `src/assets/scss/_variables.scss` peuvent être branchées sur les CSS Custom Properties :

| Ancien token SCSS | Nouveau token CSS |
| :--- | :--- |
| `$primary-500` / `$color-background-primary` | `var(--aemud-action-primary)` |
| `$secondary-500` | `var(--aemud-action-accent)` |
| `$color-background-body` | `var(--aemud-bg-canvas)` |
| `$color-background-panel` | `var(--aemud-bg-surface)` |
| `$color-text-primary` | `var(--aemud-text-primary)` |
| `$color-text-secondary` | `var(--aemud-text-secondary)` |
| `$color-border-default` | `var(--aemud-border-default)` |
| `$radius-sm / md / lg` | `var(--aemud-radius-sm / md / lg)` |
| `$shadow-sm / md / lg` | `var(--aemud-shadow-sm / md / lg)` |

> Cela permet également de réparer immédiatement les `var(--color-text-secondary)` et `var(--gray-400/500/600)` actuellement orphelins dans les modules Notifications (`audiences.component.scss`, `campaigns-list.component.scss`).

---

## 5. Intégration Tailwind CSS

Dans `tailwind.config.js` (ou `@theme` en Tailwind v4), les tokens sémantiques sont exposés directement comme classes utilitaires :

* Couleurs : `bg-canvas`, `bg-surface`, `bg-subtle`, `text-primary`, `text-secondary`, `border-default`, `bg-brand`, `text-brand`, `bg-gold`, `text-gold`.
* Polices : `font-display`, `font-sans`, `font-mono`.
* Rayons : `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl`.
* Ombres : `shadow-ds-sm`, `shadow-ds-md`, `shadow-ds-lg`.
* **Préfixe / Preflight** : pendant la cohabitation avec Bootstrap, désactiver `preflight: false` (ou le réactiver uniquement après retrait de Bootstrap `reboot`) afin d'éviter tout conflit de styles globaux sur les anciens écrans.
