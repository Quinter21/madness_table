export interface TokenResponse {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
}

export type CampaignRole = 'GUARDIAN' | 'PLAYER';

export interface Campaign {
  id: number;
  name: string;
  descrpition: string | null;
  myRole: CampaignRole;
  inviteCode: string;
  createdAt: string;
}
