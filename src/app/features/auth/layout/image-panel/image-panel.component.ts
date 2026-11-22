import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LucideSend, LucideTrendingUp, LucideUsers } from '@lucide/angular';

@Component({
  selector: 'app-image-panel',
  templateUrl: './image-panel.component.html',
  styleUrls: ['./image-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideUsers, LucideTrendingUp, LucideSend],
})
export class ImagePanelComponent {}
