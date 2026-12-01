import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../environments/environment';
import { CampaignService } from './campaign.service';

describe('CampaignService', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists my campaigns from the API', () => {
    let result: unknown;

    TestBed.inject(CampaignService).list().subscribe((campaigns) => (result = campaigns));

    const req = http.expectOne(`${environment.apiUrl}/api/campaigns`);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1, name: 'Las Máscaras de Nyarlathotep' }]);

    expect(result).toEqual([{ id: 1, name: 'Las Máscaras de Nyarlathotep' }]);
  });
});