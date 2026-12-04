import {Component, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {UiBadgeComponent, UiBadgeSize} from './ui-badge.component';

@Component({
  standalone: true,
  imports: [UiBadgeComponent],
  template: `<app-ui-badge [size]="size()" [dot]="true">Statut</app-ui-badge>`,
})
class BadgeHostComponent {
  readonly size = signal<UiBadgeSize>('md');
}

describe('UiBadgeComponent responsive sizing', () => {
  let fixture: ComponentFixture<BadgeHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BadgeHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(BadgeHostComponent);
  });

  it('uses compact padding and font sizing on mobile and scales cleanly on sm+', () => {
    fixture.detectChanges();
    const badgeSpan = fixture.nativeElement.querySelector('app-ui-badge > span') as HTMLSpanElement;
    expect(badgeSpan.className).toContain('text-[11px]');
    expect(badgeSpan.className).toContain('sm:text-xs');
    expect(badgeSpan.className).toContain('px-2 py-0.5');
    expect(badgeSpan.className).toContain('sm:px-2.5 sm:py-1');

    fixture.componentInstance.size.set('sm');
    fixture.detectChanges();
    expect(badgeSpan.className).toContain('text-[10px]');
    expect(badgeSpan.className).toContain('sm:text-[11px]');
    expect(badgeSpan.className).toContain('px-1.5');
  });
});
