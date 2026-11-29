import {Component} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter, Router} from '@angular/router';
import {MemberSpaceNavComponent} from './member-space-nav.component';

@Component({ standalone: true, template: '' })
class DummyRouteComponent {}

describe('MemberSpaceNavComponent', () => {
  let fixture: ComponentFixture<MemberSpaceNavComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MemberSpaceNavComponent],
      providers: [
        provideRouter([
          { path: 'members/list-members', component: DummyRouteComponent },
          { path: 'members/dashboard', component: DummyRouteComponent },
        ]),
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(MemberSpaceNavComponent);
  });

  it('renders Annuaire and Statistiques links and tracks active route via aria-current', async () => {
    fixture.detectChanges();
    await router.navigateByUrl('/members/dashboard');
    await fixture.whenStable();
    fixture.detectChanges();

    const links = Array.from(fixture.nativeElement.querySelectorAll('a')) as HTMLAnchorElement[];
    expect(links.length).toBe(2);
    expect(links[0].textContent?.trim()).toBe('Annuaire');
    expect(links[1].textContent?.trim()).toBe('Statistiques');
    expect(links[0].getAttribute('aria-current')).toBeNull();
    expect(links[1].getAttribute('aria-current')).toBe('page');

    await router.navigateByUrl('/members/list-members');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(links[0].getAttribute('aria-current')).toBe('page');
    expect(links[1].getAttribute('aria-current')).toBeNull();
  });
});
