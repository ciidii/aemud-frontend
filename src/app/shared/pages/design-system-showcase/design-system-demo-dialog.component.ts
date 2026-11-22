import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  UiBadgeComponent,
  UiButtonDirective,
  UiDialogShellComponent,
} from '../../ui';

@Component({
  selector: 'app-design-system-demo-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiDialogShellComponent, UiButtonDirective, UiBadgeComponent],
  template: `
    <app-ui-dialog-shell
      title="Aperçu Modale & Bottom Sheet"
      subtitle="Centrée sur desktop, tiroir tactile en bas sur mobile"
    >
      <div class="flex flex-col gap-3">
        <div class="flex items-center gap-2">
          <app-ui-badge variant="gold" [dot]="true">Mandat Actif</app-ui-badge>
          <app-ui-badge variant="brand">Angular CDK Dialog</app-ui-badge>
        </div>
        <p class="text-sm text-ink-muted m-0">
          {{ data?.message || 'Cette fenêtre utilise @angular/cdk/dialog avec Focus Trap, fermeture Escape et adaptation responsive automatique.' }}
        </p>
      </div>

      <ng-container dialog-footer>
        <button type="button" appUiButton variant="secondary" (click)="dialogRef.close()">
          Fermer
        </button>
        <button type="button" appUiButton variant="primary" (click)="dialogRef.close(true)">
          Confirmer
        </button>
      </ng-container>
    </app-ui-dialog-shell>
  `,
})
export class DesignSystemDemoDialogComponent {
  readonly dialogRef = inject(DialogRef<boolean>);
  readonly data = inject<{ message?: string } | null>(DIALOG_DATA, { optional: true });
}
