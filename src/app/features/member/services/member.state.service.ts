import {inject, Injectable} from '@angular/core';
import {BehaviorSubject, map, tap} from 'rxjs';
import {MemberHttpService, MemberSegmentsSummary} from './member.http.service';
import {MemberDataResponse} from '../../../core/models/member-data.model';
import {MemberSegment, SearchParams} from '../../../core/models/SearchParams';
import {AemudSection} from '../../../core/models/user.model';
import {AppStateService} from '../../../core/services/app-state.service';

export type SortDirection = 'asc' | 'desc' | '';

export interface PaginationInfo {
  pageIndex: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

@Injectable({
  providedIn: 'root',
})
export class MemberStateService {
  private readonly _searchMemberParamsObject$ = new BehaviorSubject<SearchParams>({
    page: 1,
    rpp: 10,
    keyword: null,
    segment: 'ALL',
    section: null,
    status: null,
    club: [],
    commission: [],
    paymentStatus: '',
    bourse: [],
    registrationStatus: null,
    mandatIds: [],
    phaseIds: [],
    registrationType: null,
    sortColumn: 'personalInfo.name',
    sortDirection: true,
  });

  private readonly _selectedMemberIds = new BehaviorSubject<string[]>([]);
  readonly searchMemberParamsObject$ = this._searchMemberParamsObject$.asObservable();
  readonly selectedMemberIds$ = this._selectedMemberIds.asObservable();
  readonly selectedMembersCount$ = this.selectedMemberIds$.pipe(map(ids => ids.length));
  readonly hasSelection$ = this.selectedMembersCount$.pipe(map(count => count > 0));
  readonly sortDirection$ = this.searchMemberParamsObject$.pipe(map(params => (params.sortDirection ? 'asc' : 'desc')));
  readonly sortColumn$ = this.searchMemberParamsObject$.pipe(map(params => params.sortColumn));
  readonly activeSegment$ = this.searchMemberParamsObject$.pipe(map(params => params.segment ?? 'ALL'));
  readonly activeStatusTab$ = this.searchMemberParamsObject$.pipe(map(params => params.status ?? null));

  private memberHttpService = inject(MemberHttpService);
  private appStateService = inject(AppStateService);
  private readonly _paginatedMemberSubject = new BehaviorSubject<MemberDataResponse[]>([]);
  readonly paginatedMembers$ = this._paginatedMemberSubject.asObservable();

  private readonly _segmentsSummarySubject = new BehaviorSubject<MemberSegmentsSummary | null>(null);
  readonly segmentsSummary$ = this._segmentsSummarySubject.asObservable();

  private readonly _paginationInfoSubject = new BehaviorSubject<PaginationInfo>({
    pageIndex: 1,
    pageSize: 10,
    totalItems: 0,
    totalPages: 0,
  });
  readonly paginationInfo$ = this._paginationInfoSubject.asObservable();
  readonly totalItems$ = this.paginationInfo$.pipe(map(info => info.totalItems));

  private readonly _loading = new BehaviorSubject<boolean>(false);
  readonly loading$ = this._loading.asObservable();

  fetchMembers(clear = false) {
    this._loading.next(true);
    if (clear) {
      this.clearSelection();
    }
    return this.memberHttpService.searchMember(this._searchMemberParamsObject$.getValue()).pipe(
      tap(response => {
        this._paginatedMemberSubject.next(response.items || []);
        this._paginationInfoSubject.next({
          pageIndex: response.page || 1,
          pageSize: this._searchMemberParamsObject$.getValue().rpp,
          totalItems: response.records || 0,
          totalPages: response.pages || 1,
        });
        this._loading.next(false);
      })
    );
  }

  fetchSegmentsSummary() {
    const params = this._searchMemberParamsObject$.getValue();
    const currentSection = params.section ?? null;
    const explicitMandatId = params.mandatIds?.length === 1 ? params.mandatIds[0] : null;
    const activeMandatId = explicitMandatId ?? this.appStateService.getActiveMandatValue()?.id ?? null;
    return this.memberHttpService.getSegmentsSummary(currentSection, activeMandatId).pipe(
      tap(summary => this._segmentsSummarySubject.next(summary))
    );
  }

  setSectionFilter(section: AemudSection | null): void {
    this.clearSelection();
    this.updateSearchParams({ section, page: 1 });
    this.fetchSegmentsSummary().subscribe();
    this.fetchMembers().subscribe();
  }

  setSegment(segment: MemberSegment): void {
    const patch: Partial<SearchParams> = {
      segment,
      status: null,
      page: 1,
    };

    if (segment === 'ALUMNI') {
      patch.paymentStatus = '';
      patch.bourse = [];
      patch.mandatIds = [];
      patch.phaseIds = [];
      patch.registrationStatus = null;
      patch.registrationType = null;
    } else if (segment === 'UNPAID_REGISTRATIONS') {
      patch.paymentStatus = '';
    }

    this.clearSelection();
    this.updateSearchParams(patch);
    this.fetchMembers().subscribe();
  }

  setStatusTab(status: string | null): void {
    if (status === 'ACTIVE') {
      this.setSegment('STUDENTS');
    } else if (status === 'ALUMNI') {
      this.setSegment('ALUMNI');
    } else if (status === 'INACTIVE') {
      this.setSegment('INACTIVE');
    } else {
      this.setSegment('ALL');
    }
  }

  setPageSize(pageSize: number): void {
    this.updateSearchParams({
      rpp: pageSize,
      page: 1,
    });
    this.fetchMembers().subscribe();
  }

  goToPage(page: number): void {
    this.updateSearchParams({ page });
    this.fetchMembers().subscribe();
  }

  updateSort(column: string): void {
    const currentParams = this._searchMemberParamsObject$.getValue();
    const newDirectionBool = column === currentParams.sortColumn ? !currentParams.sortDirection : true;

    this.updateSearchParams({
      sortColumn: column,
      sortDirection: newDirectionBool,
    });

    this.fetchMembers().subscribe();
  }

  toggleMemberSelection(id: string): void {
    const currentIds = this._selectedMemberIds.getValue();
    const index = currentIds.indexOf(id);

    if (index > -1) {
      this._selectedMemberIds.next(currentIds.filter(i => i !== id));
    } else {
      this._selectedMemberIds.next([...currentIds, id]);
    }
  }

  toggleSelectAll(pageMemberIds: string[], isPageSelected: boolean): void {
    const currentIds = new Set(this._selectedMemberIds.getValue());

    if (isPageSelected) {
      pageMemberIds.forEach(id => currentIds.delete(id));
    } else {
      pageMemberIds.forEach(id => currentIds.add(id));
    }
    this._selectedMemberIds.next(Array.from(currentIds));
  }

  clearSelection(): void {
    this._selectedMemberIds.next([]);
  }

  updateSearchParams(partial: Partial<SearchParams>): void {
    const current = this._searchMemberParamsObject$.getValue();
    this._searchMemberParamsObject$.next({ ...current, ...partial });
  }

  getCurrentSearchParams(): SearchParams {
    return this._searchMemberParamsObject$.getValue();
  }
}
