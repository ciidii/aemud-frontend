import {inject, Injectable} from '@angular/core';
import {HttpClient, HttpHeaders, HttpParams, HttpResponse} from "@angular/common/http";
import {environment} from "../../../../environments/environment";
import {MemberDataResponse, RegistrationResponse} from "../../../core/models/member-data.model";
import {map, Observable} from "rxjs";

import {ResponseEntityApi} from "../../../core/models/response-entity-api";
import {RegistrationModel} from "../../../core/models/RegistrationModel";
import {MandateTimelineItem} from "../../../core/models/timeline.model";
import {SearchParams} from "../../../core/models/SearchParams";
import {AemudSection} from "../../../core/models/user.model";
import {ResponsePageableApi} from "../../../core/models/response-pageable-api";
import {MemberExportRequestDto} from "../../../core/models/member-export-request.model";

export interface MemberSegmentsSummary {
  allCount: number;
  studentsCount: number;
  notRegisteredCount: number;
  registeredCount: number;
  unpaidRegistrationsCount: number;
  alumniCount: number;
  inactiveCount: number;
}

export interface ReregisterMemberRequest {
  memberId: string;
  phaseId: string;
  registrationType?: string;
  institutionName?: string;
  studiesDomain?: string;
  studiesLevel?: string;
  email?: string;
  phoneNumber?: string;
  addressInDakar?: string;
  addressToCampus?: string;
  holidayAddress?: string;
  bourseId?: string;
  maritalStatus?: string;
  clubIds?: string[];
  commissionIds?: string[];
  coranLevel?: string;
  arabicProficiency?: string;
  statusPayment: boolean;
  paymentAmount?: number;
  paymentMethod?: string;
}

@Injectable({
  providedIn: 'root'
})
export class MemberHttpService {
  httpClient = inject(HttpClient);
  private readonly _http = inject(HttpClient);
  private readonly _url = `${environment.API_URL}/members`;

  searchMember(searchParams: SearchParams): Observable<ResponsePageableApi<MemberDataResponse[]>> {
    return this.httpClient.post<ResponsePageableApi<MemberDataResponse[]>>(`${environment.API_URL}/members/search`, searchParams);
  }

  getSegmentsSummary(section?: AemudSection | null, mandatId?: string | null): Observable<MemberSegmentsSummary> {
    let params = new HttpParams();
    if (section) {
      params = params.set('section', section);
    }
    if (mandatId) {
      params = params.set('mandatId', mandatId);
    }
    return this._http
      .get<ResponseEntityApi<MemberSegmentsSummary>>(`${this._url}/segments-summary`, { params })
      .pipe(map(res => res.data));
  }

  exportMembers(request: MemberExportRequestDto): Observable<HttpResponse<Blob>> {
    return this._http.post(`${this._url}/export`, request, {
      responseType: 'blob',
      observe: 'response'
    });
  }

  addMember(member: any): Observable<ResponseEntityApi<MemberDataResponse>> {
    const options = {
      headers: new HttpHeaders().set("Content-Type", "application/json")
    };
    return this.httpClient.post<ResponseEntityApi<MemberDataResponse>>(environment.API_URL + `/members`, member, options);
  }

  getMemberById(id: string): Observable<ResponseEntityApi<MemberDataResponse>> {
    return this._http.get<ResponseEntityApi<MemberDataResponse>>(`${this._url}/${id}`);
  }

  getMemberByPhoneNumber(numberPhone: string): Observable<ResponseEntityApi<MemberDataResponse>> {
    return this._http.get<ResponseEntityApi<MemberDataResponse>>(`${this._url}/numberphone`, {
      params: { numberphone: numberPhone }
    });
  }

  updateMemberStatus(memberId: string, status: string): Observable<ResponseEntityApi<MemberDataResponse>> {
    return this._http.patch<ResponseEntityApi<MemberDataResponse>>(`${this._url}/${memberId}/status`, { status });
  }

  getMemberRegistrationTimeline(memberId: string): Observable<MandateTimelineItem[]> {
    return this._http
      .get<ResponseEntityApi<MandateTimelineItem[]>>(`${environment.API_URL}/registration/member/${memberId}/history`)
      .pipe(map(response => response.data));
  }

  register(registrationData: any): Observable<RegistrationResponse> {
    return this._http.post<RegistrationResponse>(`${environment.API_URL}/registration`, registrationData);
  }

  reregisterMember(payload: ReregisterMemberRequest): Observable<ResponseEntityApi<RegistrationModel>> {
    return this._http.post<ResponseEntityApi<RegistrationModel>>(
      `${environment.API_URL}/registration/reregister`,
      payload
    );
  }

  payRegistrationFee(registrationId: string, payload: { amount?: number; paymentMethod: string; notes?: string }): Observable<ResponseEntityApi<RegistrationModel>> {
    return this._http.post<ResponseEntityApi<RegistrationModel>>(`${environment.API_URL}/registration/${registrationId}/pay-fee`, payload);
  }

  updateMember(member: any): Observable<ResponseEntityApi<MemberDataResponse>> {
    return this._http.put<ResponseEntityApi<MemberDataResponse>>(`${this._url}`, member);
  }

  deleteMember(id: string): Observable<void> {
    return this._http.delete<void>(`${this._url}/${id}`);
  }
}
