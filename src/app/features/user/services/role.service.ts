import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {Observable} from 'rxjs';
import {environment} from '../../../../environments/environment';
import {ResponseEntityApi} from '../../../core/models/response-entity-api';
import {PermissionDto, RoleDto, RoleRequestDto} from '../../../core/models/user.model';

@Injectable({
  providedIn: 'root',
})
export class RoleHttpService {
  private readonly apiUrl = environment.API_URL;
  private readonly http = inject(HttpClient);

  getPermissions(): Observable<ResponseEntityApi<PermissionDto[]>> {
    return this.http.get<ResponseEntityApi<PermissionDto[]>>(`${this.apiUrl}/permissions`);
  }

  getRoles(): Observable<ResponseEntityApi<RoleDto[]>> {
    return this.http.get<ResponseEntityApi<RoleDto[]>>(`${this.apiUrl}/roles`);
  }

  getRoleById(id: string): Observable<ResponseEntityApi<RoleDto>> {
    return this.http.get<ResponseEntityApi<RoleDto>>(`${this.apiUrl}/roles/${id}`);
  }

  createRole(payload: RoleRequestDto): Observable<ResponseEntityApi<RoleDto>> {
    return this.http.post<ResponseEntityApi<RoleDto>>(`${this.apiUrl}/roles`, payload);
  }

  updateRole(id: string, payload: RoleRequestDto): Observable<ResponseEntityApi<RoleDto>> {
    return this.http.put<ResponseEntityApi<RoleDto>>(`${this.apiUrl}/roles/${id}`, payload);
  }

  deleteRole(id: string): Observable<ResponseEntityApi<void>> {
    return this.http.delete<ResponseEntityApi<void>>(`${this.apiUrl}/roles/${id}`);
  }
}
