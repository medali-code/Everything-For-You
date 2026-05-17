import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GererUtilisateursComponent } from './gerer-utilisateurs.component';

describe('GererUtilisateursComponent', () => {
  let component: GererUtilisateursComponent;
  let fixture: ComponentFixture<GererUtilisateursComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GererUtilisateursComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GererUtilisateursComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
