import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth.service';
import { Campaigns } from './campaigns';

const CAMPAIGNS_URL = `${environment.apiUrl}/api/campaigns`;

const campaign = (id: number, name: string, myRole: 'GUARDIAN' | 'PLAYER') => ({
  id,
  name,
  description: null,
  myRole,
  inviteCode: 'ABCD2345',
  createdAt: '2026-01-01T10:00:00Z',
});

describe('Campaigns', () => {
  let fixture: ComponentFixture<Campaigns>;
  let http: HttpTestingController;

  const text = (): string => fixture.nativeElement.textContent ?? '';

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [Campaigns],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Campaigns); // la petición sale desde el constructor
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('shows a loading message and then the campaigns with the role in Spanish', () => {
    expect(text()).toContain('Cargando');

    http.expectOne(CAMPAIGNS_URL).flush([
      campaign(1, 'Las Máscaras de Nyarlathotep', 'GUARDIAN'),
      campaign(2, 'La Sombra sobre Innsmouth', 'PLAYER'),
    ]);
    fixture.detectChanges();

    expect(text()).not.toContain('Cargando');
    expect(text()).toContain('Las Máscaras de Nyarlathotep');
    expect(text()).toContain('Guardián');
    expect(text()).toContain('La Sombra sobre Innsmouth');
    expect(text()).toContain('Jugador');
  });

  it('shows a message when the user has no campaigns', () => {
    http.expectOne(CAMPAIGNS_URL).flush([]);
    fixture.detectChanges();

    expect(text()).toContain('Aún no participas en ninguna campaña');
  });

  it('shows an error when the campaigns cannot be loaded', () => {
    http.expectOne(CAMPAIGNS_URL).flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'No se han podido cargar las campañas',
    );
  });

  it('logs out when the user presses the exit button', () => {
    const logout = vi
      .spyOn(TestBed.inject(AuthService), 'logout')
      .mockImplementation(() => undefined);
    http.expectOne(CAMPAIGNS_URL).flush([]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('header button').click();

    expect(logout).toHaveBeenCalledOnce();
  });
});