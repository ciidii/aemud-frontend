import {BreakpointObserver, BreakpointState} from '@angular/cdk/layout';
import {OverlayContainer} from '@angular/cdk/overlay';
import {Component, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {BehaviorSubject} from 'rxjs';
import {CustomMultiselectComponent} from './custom-multiselect.component';

@Component({
  standalone: true,
  imports: [CustomMultiselectComponent],
  template: `
    <app-custom-multiselect
      [items]="items()"
      placeholder="Sélectionner des clubs"
    />
  `,
})
class MultiselectHostComponent {
  readonly items = signal([
    { id: '1', name: 'Club Informatique' },
    { id: '2', name: 'Club Coranique' },
    { id: '3', name: 'Club Culturel' },
  ]);
}

describe('CustomMultiselectComponent', () => {
  let fixture: ComponentFixture<MultiselectHostComponent>;
  let overlayContainer: OverlayContainer;
  let overlayContainerEl: HTMLElement;
  let mobile$: BehaviorSubject<BreakpointState>;
  let currentMatches = false;

  beforeEach(async () => {
    currentMatches = false;
    mobile$ = new BehaviorSubject<BreakpointState>({ matches: false, breakpoints: {} });

    await TestBed.configureTestingModule({
      imports: [MultiselectHostComponent],
      providers: [
        {
          provide: BreakpointObserver,
          useValue: {
            observe: () => mobile$.asObservable(),
            isMatched: () => currentMatches,
          },
        },
      ],
    }).compileComponents();

    overlayContainer = TestBed.inject(OverlayContainer);
    overlayContainerEl = overlayContainer.getContainerElement();
    fixture = TestBed.createComponent(MultiselectHostComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    overlayContainer.ngOnDestroy();
  });

  it('opens a bottom-sheet modal on mobile and filters/toggles/clears items', () => {
    currentMatches = true;
    mobile$.next({ matches: true, breakpoints: {} });
    fixture.detectChanges();

    const triggerBtn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    triggerBtn.click();
    fixture.detectChanges();
    TestBed.flushEffects();

    const dialog = fixture.nativeElement.querySelector('[role="dialog"]') as HTMLElement | null;
    expect(dialog).toBeTruthy();
    expect(overlayContainerEl.querySelector('.cdk-overlay-pane')).toBeNull();

    const checkboxes = Array.from(
      dialog!.querySelectorAll('input[type="checkbox"]')
    ) as HTMLInputElement[];
    expect(checkboxes.length).toBe(3);

    checkboxes[0].click();
    fixture.detectChanges();
    expect(dialog!.textContent).toContain('1 sélectionné(s)');

    const clearBtn = Array.from(dialog!.querySelectorAll('button')).find(btn =>
      btn.textContent?.includes('Effacer (1)')
    ) as HTMLButtonElement;
    expect(clearBtn).toBeTruthy();
    clearBtn.click();
    fixture.detectChanges();
    expect(dialog!.textContent).not.toContain('1 sélectionné(s)');

    const validateBtn = Array.from(dialog!.querySelectorAll('button')).find(btn =>
      btn.textContent?.includes('Valider')
    ) as HTMLButtonElement;
    validateBtn.click();
    fixture.detectChanges();
    TestBed.flushEffects();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('opens a CDK Connected Overlay panel on desktop viewports', () => {
    currentMatches = false;
    mobile$.next({ matches: false, breakpoints: {} });
    fixture.detectChanges();

    const triggerBtn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    triggerBtn.click();
    fixture.detectChanges();
    TestBed.flushEffects();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
    const pane = overlayContainerEl.querySelector('.cdk-overlay-pane');
    expect(pane).toBeTruthy();
    expect(pane!.textContent).toContain('Club Informatique');
  });
});
