import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GererAvisComponent } from './gerer-avis.component';

describe('GererAvisComponent', () => {
  let component: GererAvisComponent;
  let fixture: ComponentFixture<GererAvisComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GererAvisComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GererAvisComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
