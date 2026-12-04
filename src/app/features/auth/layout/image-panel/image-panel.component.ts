import {ChangeDetectionStrategy, Component} from '@angular/core';
import {
  LucideBookOpen,
  LucideGraduationCap,
  LucideHandshake,
  LucideHeartHandshake,
  LucideShieldCheck,
  LucideUsers,
} from '@lucide/angular';

@Component({
  selector: 'app-image-panel',
  templateUrl: './image-panel.component.html',
  styleUrls: ['./image-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LucideShieldCheck,
    LucideUsers,
    LucideBookOpen,
    LucideHeartHandshake,
    LucideGraduationCap,
    LucideHandshake,
  ],
})
export class ImagePanelComponent {
  readonly values = [
    {
      id: 'faith',
      title: 'Foi & Éthique',
      description:
        "Nous agissons selon les principes de l'islam, avec sincérité, respect et intégrité.",
    },
    {
      id: 'solidarity',
      title: 'Solidarité & Excellence',
      description:
        'Nous cultivons la fraternité étudiante et encourageons la réussite sur tous les plans.',
    },
  ] as const;

  readonly domains = [
    {
      id: 'religion',
      title: 'Religion',
      description: 'Apprentissage de la religion selon le Coran et la Sunnah.',
    },
    {
      id: 'social',
      title: 'Social',
      description:
        'Organiser des campagnes de charité pour venir en aide aux personnes dans le besoin.',
    },
    {
      id: 'pedagogic',
      title: 'Pédagogique',
      description: 'Accompagnement des membres dans le volet pédagogique.',
    },
    {
      id: 'partnerships',
      title: 'Partenariats',
      description: "Collaborations avec d'autres associations locales.",
    },
  ] as const;
}
