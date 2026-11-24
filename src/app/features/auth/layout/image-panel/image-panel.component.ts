import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LucideCalendarRange, LucideShieldCheck, LucideUsers } from '@lucide/angular';

@Component({
  selector: 'app-image-panel',
  templateUrl: './image-panel.component.html',
  styleUrls: ['./image-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideUsers, LucideCalendarRange, LucideShieldCheck],
})
export class ImagePanelComponent {}
