import {ChangeDetectionStrategy, Component} from '@angular/core';
import {LucideBookOpen, LucideHeartHandshake} from '@lucide/angular';

@Component({
  selector: 'app-image-panel',
  templateUrl: './image-panel.component.html',
  styleUrls: ['./image-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideBookOpen, LucideHeartHandshake],
})
export class ImagePanelComponent {
  readonly domains = ['Religion', 'Pédagogique', 'Social', 'Partenariats'] as const;
}
