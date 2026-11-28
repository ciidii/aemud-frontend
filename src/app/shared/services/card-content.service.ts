import {Injectable} from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class CardContentService {
  private cardContent = [
    {
      imageUrl: "bi bi-person-lines-fill",
      title: "Membres",
      description: "Inscription, Réinscription de membre, ...",
      linkTitle: "Gérer membre",
      retourLinh: "/members/register-form",
      disabled: ""
    },
    {
      imageUrl: "bi bi-gear-fill",
      title: "Configurations",
      description: "Configurations du système",
      linkTitle: "Configurations",
      retourLinh: "/configurations/config/shell",
      disabled: ""
    },
    {
      imageUrl: "bi bi-people-fill",
      title: "Jumellage",
      description: "Gérer le jumellage",
      linkTitle: "Génér jumellage",
      retourLinh: "/shared/multi-select",
      disabled: ""

    },
  ]

  constructor() {
  }

  public getCardContent() {
    return this.cardContent;
  }
}
