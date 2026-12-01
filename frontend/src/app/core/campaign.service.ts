import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { Campaign } from './models';

@Injectable({ providedIn: 'root' })
export class CampaignService {
  private readonly http = inject(HttpClient);

  list() {
    return this.http.get<Campaign[]>(`${environment.apiUrl}/api/campaigns`);
  }
}