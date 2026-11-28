import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {SessionService} from '../../../core/services/session.service';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  templateUrl: './not-found.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './not-found.component.scss',
})
export class NotFoundComponent {
  private readonly sessionService = inject(SessionService);
  readonly homeRoute = this.sessionService.getDefaultLandingRoute();
}
