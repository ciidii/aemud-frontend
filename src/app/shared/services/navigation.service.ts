import {inject, Injectable} from "@angular/core";
import {Router} from "@angular/router";

@Injectable({providedIn: 'root'})
export class NavigationService {
  private readonly router = inject(Router);
  // Chemins de base
  public readonly HOME = 'home-layout';
  public readonly LOGIN = 'login';

  // Chemins pour les membres
  public readonly MEMBERS = '/members';
  public readonly MEMBER_LIST = `${this.MEMBERS}/list-members`;
  public readonly MEMBER_DETAILS = `${this.MEMBERS}/member-details`;
  public readonly MEMBER_REGISTRATION = `${this.MEMBERS}/member-registration`;
  public readonly MEMBER_ADD_FORM = `${this.MEMBERS}/register-form`;
  public readonly MEMBER_DASHBOARD = `${this.MEMBERS}/dashboard`;

  // Chemins pour les configurations
  public readonly CONFIGURATIONS = '/configurations/l/';
  public readonly CONFIGURATIONS_BOURSE_ADMIN = `${this.CONFIGURATIONS}bourse-admin`;
  public readonly CONFIGURATIONS_COMMISSION_ADMIN = `${this.CONFIGURATIONS}commission-admin`;
  public readonly CONFIGURATIONS_CLUB_ADMIN = `${this.CONFIGURATIONS}club-admin`;
  public readonly CONFIGURATIONS_SESSION_ADMIN = `${this.CONFIGURATIONS}session-admin`;
  public readonly CONFIGURATIONS_EVENT_ADMIN = `${this.CONFIGURATIONS}event-admin`;

  // Méthodes pour naviguer
  navigateToMemberDetails(memberId: number) {
    this.router.navigate([this.MEMBER_DETAILS, memberId]);
  }

  navigateToLogin() {
    this.router.navigate([this.LOGIN]);
  }
}
