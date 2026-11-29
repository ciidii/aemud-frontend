import {computed, inject, Injectable, signal} from '@angular/core';
import {BehaviorSubject, catchError, map, Observable, of, shareReplay} from "rxjs";
import {AemudSection, SectionScope} from "../../core/models/user.model";
import {PeriodeMandatDto} from "../../features/mandate/models/mandate.model";
import {MandateHttpService} from "../../features/mandate/services/mandate-http.service";

export interface HeaderPageContext {
  countLabel?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AppStateService {

  private readonly _activeMandat: BehaviorSubject<PeriodeMandatDto | null> = new BehaviorSubject<PeriodeMandatDto | null>(null);
  public readonly activeMandat$: Observable<PeriodeMandatDto | null> = this._activeMandat.asObservable();

  private readonly _mandats$: BehaviorSubject<PeriodeMandatDto[]> = new BehaviorSubject<PeriodeMandatDto[]>([]);
  public readonly mandats$: Observable<PeriodeMandatDto[]> = this._mandats$.asObservable();

  readonly selectedSection = signal<SectionScope>('GLOBAL');
  readonly restrictedSection = computed<AemudSection | null>(() => {
    const scope = this.selectedSection();
    return scope === 'GLOBAL' ? null : scope;
  });
  readonly headerPageContext = signal<HeaderPageContext | null>(null);

  private mandatHttpService = inject(MandateHttpService);
  private initialLoad$?: Observable<PeriodeMandatDto | null>;

  /**
   * Charge la liste des mandats et sélectionne automatiquement le mandat actif par défaut.
   */
  public loadInitialMandat(): Observable<PeriodeMandatDto | null> {
    if (this._activeMandat.value) {
      return of(this._activeMandat.value);
    }
    if (this.initialLoad$) {
      return this.initialLoad$;
    }

    this.initialLoad$ = this.fetchAndSyncMandats(false).pipe(shareReplay(1));
    return this.initialLoad$;
  }

  /**
   * Force le rechargement de la liste des mandats (après création, modification, activation ou clôture de phase).
   */
  public refreshMandats(): Observable<PeriodeMandatDto | null> {
    this.initialLoad$ = undefined;
    return this.fetchAndSyncMandats(true);
  }

  private fetchAndSyncMandats(updateExistingActive: boolean): Observable<PeriodeMandatDto | null> {
    return this.mandatHttpService.getAllPeriodeMandats().pipe(
      map(response => {
        const mandats = response.data || [];
        this._mandats$.next(mandats);

        const active =
          mandats.find(m => m.estActif || m.status === 'ACTIVE') ||
          (mandats.length > 0 ? mandats[0] : null);
        if (active && (updateExistingActive || !this._activeMandat.value)) {
          this._activeMandat.next(active);
        } else if (mandats.length === 0) {
          this._activeMandat.next(null);
        }
        return this._activeMandat.value;
      }),
      catchError(err => {
        console.warn('Impossible de charger les mandats:', err);
        return of(null);
      })
    );
  }

  setSelectedMandat(mandat: PeriodeMandatDto | null): void {
    this._activeMandat.next(mandat);
  }

  setMandats(mandats: PeriodeMandatDto[]): void {
    this._mandats$.next(mandats);
  }

  getActiveMandatValue(): PeriodeMandatDto | null {
    return this._activeMandat.value;
  }

  setSelectedSection(section: SectionScope): void {
    this.selectedSection.set(section);
  }

  setHeaderPageContext(context: HeaderPageContext | null): void {
    this.headerPageContext.set(context);
  }

  clearHeaderPageContext(): void {
    this.headerPageContext.set(null);
  }
}
