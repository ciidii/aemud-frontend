import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  OnDestroy,
  OnInit,
  output,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideRotateCcw,
  LucideSearch,
  LucideSlidersHorizontal,
  LucideX,
} from '@lucide/angular';
import { debounceTime, distinctUntilChanged, Subject, takeUntil } from 'rxjs';
import { SearchParams } from '../../../../../core/models/SearchParams';
import { UiButtonDirective, UiToolbarComponent } from '../../../../../shared/ui';
import { MemberStateService } from '../../../services/member.state.service';

export interface FilterChip {
  key: string;
  label: string;
  value: unknown;
}

@Component({
  selector: 'app-table-filters',
  imports: [
    FormsModule,
    UiToolbarComponent,
    UiButtonDirective,
    LucideSearch,
    LucideX,
    LucideSlidersHorizontal,
    LucideRotateCcw,
  ],
  templateUrl: './table-filters.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './table-filters.component.scss',
})
export class TableFiltersComponent implements OnInit, OnDestroy {
  readonly openFilterPanel = output<void>();

  filtersActive = false;
  activeFilterCount = 0;
  activeChips: FilterChip[] = [];
  searchTerm = '';

  private memberStateService = inject(MemberStateService);
  private cdr = inject(ChangeDetectorRef);
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();

  ngOnInit(): void {
    this.searchSubject
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(term => {
        this.memberStateService.updateSearchParams({
          keyword: term ? term.trim() : null,
          page: 1,
        });
        this.memberStateService.fetchMembers().subscribe();
      });

    this.memberStateService.searchMemberParamsObject$
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.searchTerm = params.keyword || '';
        this.calculateActiveFiltersAndChips(params);
        this.cdr.markForCheck();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSearchInput(value: string): void {
    this.searchSubject.next(value);
  }

  applySearchTerm(): void {
    this.memberStateService.updateSearchParams({
      keyword: this.searchTerm ? this.searchTerm.trim() : null,
      page: 1,
    });
    this.memberStateService.fetchMembers().subscribe();
  }

  clearSearchTerm(): void {
    this.searchTerm = '';
    this.searchSubject.next('');
  }

  removeChip(chip: FilterChip): void {
    const update: Partial<SearchParams> = { page: 1 };
    if (chip.key === 'keyword') {
      update.keyword = null;
      this.searchTerm = '';
    } else if (chip.key === 'status') {
      update.status = null;
    } else if (chip.key === 'paymentStatus') {
      update.paymentStatus = '';
    } else if (chip.key === 'registrationStatus') {
      update.registrationStatus = null;
    } else if (chip.key === 'club') {
      update.club = [];
    } else if (chip.key === 'commission') {
      update.commission = [];
    } else if (chip.key === 'bourse') {
      update.bourse = [];
    } else if (chip.key === 'mandatIds') {
      update.mandatIds = [];
    } else if (chip.key === 'phaseIds') {
      update.phaseIds = [];
    }

    this.memberStateService.updateSearchParams(update);
    this.memberStateService.fetchMembers().subscribe();
  }

  clearAllFilters(): void {
    this.searchTerm = '';
    this.memberStateService.updateSearchParams({
      page: 1,
      keyword: null,
      status: null,
      club: [],
      commission: [],
      paymentStatus: '',
      bourse: [],
      registrationStatus: null,
      mandatIds: [],
      phaseIds: [],
    });
    this.memberStateService.fetchMembers().subscribe();
  }

  private calculateActiveFiltersAndChips(params: Partial<SearchParams>): void {
    const chips: FilterChip[] = [];

    if (params.keyword && params.keyword.trim() !== '') {
      chips.push({ key: 'keyword', label: `Recherche : "${params.keyword}"`, value: params.keyword });
    }

    if (params.status && (!params.segment || params.segment === 'ALL')) {
      const statusLabel =
        params.status === 'ACTIVE'
          ? 'Étudiants Actifs'
          : params.status === 'ALUMNI'
            ? 'Alumni / Diplômés'
            : params.status === 'INACTIVE'
              ? 'Inactifs'
              : params.status;
      chips.push({ key: 'status', label: `Statut : ${statusLabel}`, value: params.status });
    }

    if (params.paymentStatus && params.paymentStatus !== '') {
      const payLabel = params.paymentStatus === 'PAID' ? 'Frais d\'adhésion réglés' : 'Frais en attente';
      chips.push({ key: 'paymentStatus', label: payLabel, value: params.paymentStatus });
    }

    if (params.registrationStatus) {
      const regLabel =
        params.registrationStatus === 'COMPLETED'
          ? 'Dossier : Complété'
          : params.registrationStatus === 'UNCOMPLETED'
            ? 'Dossier : Incomplet'
            : params.registrationStatus === 'EXPIRED'
              ? 'Dossier : Expiré'
              : `Inscription : ${params.registrationStatus}`;
      chips.push({ key: 'registrationStatus', label: regLabel, value: params.registrationStatus });
    }

    if (params.club && params.club.length > 0) {
      chips.push({ key: 'club', label: `Clubs (${params.club.length})`, value: params.club });
    }

    if (params.commission && params.commission.length > 0) {
      chips.push({
        key: 'commission',
        label: `Commissions (${params.commission.length})`,
        value: params.commission,
      });
    }

    if (params.bourse && params.bourse.length > 0) {
      chips.push({ key: 'bourse', label: `Bourses (${params.bourse.length})`, value: params.bourse });
    }

    if (params.mandatIds && params.mandatIds.length > 0) {
      chips.push({ key: 'mandatIds', label: `Mandats (${params.mandatIds.length})`, value: params.mandatIds });
    }

    if (params.phaseIds && params.phaseIds.length > 0) {
      chips.push({ key: 'phaseIds', label: `Phases (${params.phaseIds.length})`, value: params.phaseIds });
    }

    this.activeChips = chips;
    this.activeFilterCount = chips.length;
    this.filtersActive = chips.length > 0;
  }
}
