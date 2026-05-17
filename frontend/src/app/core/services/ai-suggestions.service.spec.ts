import { TestBed } from '@angular/core/testing';

import { AiSuggestionsService } from './ai-suggestions.service';

describe('AiSuggestionsService', () => {
  let service: AiSuggestionsService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AiSuggestionsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
