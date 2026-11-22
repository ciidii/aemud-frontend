import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideHouse, LucideLock } from '@lucide/angular';
import { UiButtonDirective, UiCardComponent } from '../../../../shared/ui';

@Component({
  selector: 'app-unauthorized',
  imports: [RouterLink, UiCardComponent, UiButtonDirective, LucideLock, LucideHouse],
  templateUrl: './unauthorized.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './unauthorized.component.css',
})
export class UnauthorizedComponent {}
