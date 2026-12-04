import {BreakpointObserver} from '@angular/cdk/layout';
import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {RouterOutlet} from '@angular/router';
import {NgxSonnerToaster, Position} from 'ngx-sonner';
import {map} from 'rxjs';
import {ThemeService} from './core/services/theme.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, NgxSonnerToaster],
})
export class AppComponent {
  readonly themeService = inject(ThemeService);
  private readonly breakpointObserver = inject(BreakpointObserver);

  readonly toastPosition = toSignal<Position, Position>(
    this.breakpointObserver
      .observe('(max-width: 1023.98px)')
      .pipe(map((state): Position => (state.matches ? 'top-center' : 'bottom-right'))),
    {
      initialValue:
        typeof window !== 'undefined' && window.innerWidth < 1024 ? 'top-center' : 'bottom-right',
    }
  );
}
