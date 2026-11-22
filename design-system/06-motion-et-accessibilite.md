# 06 — Motion, États d'Interface & Accessibilité

Une interface paraît « hors du commun » non pas par la surcharge visuelle, mais par la **fluidité de ses transitions**, le **soin apporté aux états vides/erreurs** et une **accessibilité irréprochable**.

---

## 1. Système de Motion (Animations)

### 1.1 Principes & Courbes
* **Standard (entrées / sorties / layouts)** : `cubic-bezier(0.22, 1, 0.36, 1)` (décélération naturelle, rapide au départ, douce à l'arrivée).
* **Micro-interactions (hover, focus, switch)** : `150ms ease-out`.
* **Transitions de composants (modale, drawer, collapse sidebar)** : `240ms cubic-bezier(0.22, 1, 0.36, 1)`.
* **Règle d'or** : n'animer que `transform` et `opacity` (et `grid-template-columns` pour le shell desktop) afin de rester à 60 fps même sur smartphones modestes.

### 1.2 Transitions de Pages & Micro-interactions ciblées
* **Angular View Transitions** : activer `withViewTransitions()` dans `provideRouter(routes, withViewTransitions())` dans `src/main.ts` pour des transitions fondu/glissement douces entre les routes.
* **Entrées de listes / dashboards** : apparition en cascade très légère (`stagger 30ms`, `translateY(8px) -> 0`, max 6 éléments) au premier affichage uniquement.
* **Boutons & Cartes** : léger `scale(0.98)` au clic (`:active`) sur mobile pour un ressenti tactile natif.

### 1.3 Respect des préférences utilisateur
Obligatoire dans les styles globaux :

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

---

## 2. États d'Interface Complets (4 États par Écran)

Chaque écran ou widget de données doit concevoir explicitement **4 états** :

1. **Loading State (Chargement)** :
   * Utiliser des **Skeleton Loaders** géométriques plutôt qu'un spinner centré isolé.
   * Pour les boutons d'action : spinner inline + blocage double-clic.
2. **Empty State (État vide)** :
   * Illustration vectorielle SVG légère (teintée Teal/Gold) + titre explicite + phrase courte + **CTA clair** (ex. « Aucune cotisation sur ce mandat — Enregistrer un paiement »).
   * Différencier « aucune donnée existante » de « aucun résultat pour vos filtres » (avec bouton « Réinitialiser les filtres »).
3. **Error State (Erreur)** :
   * Message humain sans jargon technique (ex. « Impossible de charger la liste des membres pour le moment. ») + bouton **« Réessayer »**.
   * Erreurs de validation formulaires affichées sous le champ concerné + résumé ou focus automatique sur le premier champ invalide lors de la soumission.
4. **Success / Populated State (Nominal)** :
   * Feedback immédiat via toast (`ngx-sonner`) ou mise à jour optimiste/animée.

---

## 3. Accessibilité (WCAG 2.1 Niveau AA) & Tactile

### 3.1 Cibles Tactiles (Mobile)
* **Minimum `44px x 44px`** pour tout élément interactif sur mobile (boutons de top bar, onglets de bottom nav, icônes d'action dans les cartes, cases à cocher).
* **Espacement minimum de `8px`** entre deux actions adjacentes (ex. Éditer / Supprimer) pour éviter les clics accidentels.

### 3.2 Contrastes & Couleurs
* Texte normal : ratio minimum **4.5:1**.
* Grand texte (`>= 18px` bold ou `>= 24px`) et composants UI/bordures d'inputs : ratio minimum **3:1**.
* **Ne jamais transmettre une information uniquement par la couleur** : toujours associer icône ou libellé (ex. statut `CURRENT` / `PASSED` / `FUTURE` dans le sélecteur de mandat).

### 3.3 Navigation Clavier & Lecteurs d'écran
* `eslint-plugin-angular` template accessibility est déjà configuré dans `eslint.config.js` (`angular.configs.templateAccessibility`) — le conserver en niveau bloquant sur les nouveaux composants.
* Toute action cliquable doit être un `<button type="button">` ou `<a [routerLink]>`, jamais une `<div>` sans gestion clavier complète (corriger les `div[role="button"]` hérités).
* Modales et Bottom Sheets gérés via **Angular CDK Dialog/Overlay** pour bénéficier automatiquement du **Focus Trap**, du `role="dialog"`, `aria-modal="true"` et de la restauration du focus à la fermeture.
* Liens d'évitement (*Skip to main content*) pour les utilisateurs clavier sur desktop.
