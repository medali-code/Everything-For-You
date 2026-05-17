import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GererProduitsComponent } from './gerer-produits.component';

describe('GererProduitsComponent', () => {
  let component: GererProduitsComponent;
  let fixture: ComponentFixture<GererProduitsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GererProduitsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GererProduitsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
