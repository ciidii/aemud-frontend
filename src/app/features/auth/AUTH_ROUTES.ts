import {Routes} from "@angular/router";
import {authGuard} from "../../core/guards/auth.guard";
import {LoginComponent} from "./pages/login/login.component";
import {PasswordForgottenComponent} from "./pages/password-forgotten/password-forgotten.component";
import {FirstConnectionPasswordComponent} from "./pages/first-connection-password/first-connection-password.component";
import {ChangePasswordComponent} from "./pages/change-password/change-password.component";
import {UnauthorizedComponent} from "./pages/unauthorized/unauthorized.component";
import {AuthLayoutComponent} from "./layout/auth-layout/auth-layout.component";

export const APP_ROUTES: Routes = [
  {
    path: '',
    component: AuthLayoutComponent,
    children: [
      {path: 'login', component: LoginComponent, title: 'AEMUD — Connexion'},
      {path: 'signup', redirectTo: 'login', pathMatch: 'full'},
      {path: 'password-forgotten', component: PasswordForgottenComponent, title: 'AEMUD — Mot de passe oublié'},
      {path: 'first-connection-password', component: FirstConnectionPasswordComponent, canActivate: [authGuard], title: 'AEMUD — Première connexion'},
      {path: 'change-password', component: ChangePasswordComponent, canActivate: [authGuard], title: 'AEMUD — Changer le mot de passe'},
      {path: 'unauthorized', component: UnauthorizedComponent, title: 'AEMUD — Accès non autorisé'},
      {path: '', redirectTo: 'login', pathMatch: 'full'},
    ]
  }
]
