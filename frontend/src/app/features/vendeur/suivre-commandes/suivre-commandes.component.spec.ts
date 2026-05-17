import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SuivreCommandesComponent } from './suivre-commandes.component';

describe('SuivreCommandesComponent', () => {
  let component: SuivreCommandesComponent;
  let fixture: ComponentFixture<SuivreCommandesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SuivreCommandesComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SuivreCommandesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
