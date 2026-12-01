import { Component, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { CampaignService } from '../../core/campaign.service';
import { Campaign } from '../../core/models';

@Component({
  selector: 'app-campaigns',
  templateUrl: './campaigns.html',
  styleUrl: './campaigns.css',
})
export class Campaigns {
  private readonly auth = inject(AuthService);
  private readonly campaignService = inject(CampaignService);

  protected readonly campaigns = signal<Campaign[] | null>(null);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.campaignService.list().subscribe({
      next: (list) => this.campaigns.set(list),
      error: () => this.error.set('No se han podido cargar las campañas'),
    });
  }

  protected logout(): void {
    this.auth.logout();
  }
}