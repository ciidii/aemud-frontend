import {Directive, effect, inject, input, TemplateRef, ViewContainerRef} from '@angular/core';
import {SessionService} from '../../core/services/session.service';

/**
 * Directive structurelle réactive affichant l'élément uniquement si l'utilisateur
 * possède la ou l'une des permissions requises.
 * Exemple : *appHasPermission="'MEMBER_EXPORT'" ou *appHasPermission="['ROLE_READ', 'ROLE_MANAGE']"
 */
@Directive({
  selector: '[appHasPermission]',
  standalone: true,
})
export class HasPermissionDirective {
  readonly appHasPermission = input.required<string | readonly string[]>();

  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly sessionService = inject(SessionService);
  private hasView = false;

  constructor() {
    effect(() => {
      this.sessionService.currentUser();
      const raw = this.appHasPermission();
      const codes = Array.isArray(raw) ? raw : [raw];
      const allowed = this.sessionService.hasAnyPermission(codes);

      if (allowed && !this.hasView) {
        this.viewContainer.createEmbeddedView(this.templateRef);
        this.hasView = true;
      } else if (!allowed && this.hasView) {
        this.viewContainer.clear();
        this.hasView = false;
      }
    });
  }
}
