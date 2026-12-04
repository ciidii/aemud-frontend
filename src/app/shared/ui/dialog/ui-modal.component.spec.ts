import {Component, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {UiDrawerComponent} from './ui-drawer.component';
import {UiModalComponent} from './ui-modal.component';

@Component({
  standalone: true,
  imports: [UiModalComponent, UiDrawerComponent],
  template: `
    <button #triggerBtn type="button" (click)="openOuter.set(true)">Ouvrir</button>

    <app-ui-drawer [open]="openOuter()" title="Tiroir externe" (closed)="openOuter.set(false)">
      <p>Contenu tiroir</p>
      <app-ui-modal
        [open]="openInner()"
        title="Modale interne"
        (closed)="openInner.set(false)"
      >
        <button type="button" (click)="openInner.set(false)">Action interne</button>
      </app-ui-modal>
    </app-ui-drawer>
  `,
})
class StackedDialogHostComponent {
  readonly openOuter = signal(false);
  readonly openInner = signal(false);
}

describe('UiModalComponent', () => {
  let fixture: ComponentFixture<StackedDialogHostComponent>;

  beforeEach(async () => {
    document.documentElement.style.overflow = '';
    await TestBed.configureTestingModule({
      imports: [StackedDialogHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(StackedDialogHostComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    document.documentElement.style.overflow = '';
  });

  it('acquires scroll lock across stacked dialogs and releases only when the last dialog closes', () => {
    const triggerBtn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    triggerBtn.focus();

    fixture.componentInstance.openOuter.set(true);
    fixture.detectChanges();
    TestBed.flushEffects();
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(fixture.nativeElement.querySelectorAll('[role="dialog"]').length).toBe(1);

    fixture.componentInstance.openInner.set(true);
    fixture.detectChanges();
    TestBed.flushEffects();
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(fixture.nativeElement.querySelectorAll('[role="dialog"]').length).toBe(2);

    // Closing inner modal keeps scroll locked while outer drawer stays open
    fixture.componentInstance.openInner.set(false);
    fixture.detectChanges();
    TestBed.flushEffects();
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(fixture.nativeElement.querySelectorAll('[role="dialog"]').length).toBe(1);

    // Closing outer drawer unlocks root scroll
    fixture.componentInstance.openOuter.set(false);
    fixture.detectChanges();
    TestBed.flushEffects();
    expect(document.documentElement.style.overflow).toBe('');
    expect(fixture.nativeElement.querySelectorAll('[role="dialog"]').length).toBe(0);
  });

  it('closes only the topmost dialog on Escape when stacked', () => {
    fixture.componentInstance.openOuter.set(true);
    fixture.componentInstance.openInner.set(true);
    fixture.detectChanges();
    TestBed.flushEffects();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    fixture.detectChanges();
    TestBed.flushEffects();

    expect(fixture.componentInstance.openInner()).toBeFalse();
    expect(fixture.componentInstance.openOuter()).toBeTrue();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    fixture.detectChanges();
    TestBed.flushEffects();

    expect(fixture.componentInstance.openOuter()).toBeFalse();
  });

  it('restores focus to the triggering element after closing', async () => {
    const triggerBtn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    triggerBtn.focus();

    fixture.componentInstance.openInner.set(false);
    fixture.componentInstance.openOuter.set(true);
    fixture.detectChanges();
    TestBed.flushEffects();

    fixture.componentInstance.openOuter.set(false);
    fixture.detectChanges();
    TestBed.flushEffects();
    await Promise.resolve();

    expect(document.activeElement).toBe(triggerBtn);
  });
});
