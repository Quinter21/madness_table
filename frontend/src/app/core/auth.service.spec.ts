import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

const STORAGE_KEY = 'madness.auth';
const LOGIN_URL = `${environment.apiUrl}/api/auth/login`;

function storeSession(token: string, expiresAt: number): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, expiresAt }));
}

describe('AuthService', () => {
  let http: HttpTestingController;

  // El servicio lee el almacenamiento al crearse, así que se pide DESPUÉS de preparar el estado
  const createService = (): AuthService => TestBed.inject(AuthService);

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
    localStorage.clear();
  });

  it('starts without a session', () => {
    const auth = createService();

    expect(auth.token).toBeNull();
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('stores the token after a successful login', () => {
    const auth = createService();
    let completed = false;

    auth.login('angel@example.com', 'ClaveSegura123').subscribe(() => (completed = true));

    const req = http.expectOne(LOGIN_URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'angel@example.com', password: 'ClaveSegura123' });
    req.flush({ accessToken: 'abc.def.ghi', tokenType: 'Bearer', expiresInSeconds: 3600 });

    expect(completed).toBe(true);
    expect(auth.token).toBe('abc.def.ghi');
    expect(auth.isAuthenticated()).toBe(true);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).token).toBe('abc.def.ghi');
  });

  it('does not create a session when the login fails', () => {
    const auth = createService();
    let status = 0;

    auth.login('angel@example.com', 'mala').subscribe({ error: (e) => (status = e.status) });
    http.expectOne(LOGIN_URL).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('stops being valid shortly before the token really expires', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T10:00:00Z'));
    const auth = createService();

    auth.login('angel@example.com', 'x').subscribe();
    http
      .expectOne(LOGIN_URL)
      .flush({ accessToken: 't', tokenType: 'Bearer', expiresInSeconds: 100 });

    // Margen de seguridad de 10 s: el token deja de valer a los 90 s, no a los 100
    vi.setSystemTime(new Date('2026-01-01T10:01:29Z')); // +89 s
    expect(auth.isAuthenticated()).toBe(true);

    vi.setSystemTime(new Date('2026-01-01T10:01:31Z')); // +91 s
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('restores a valid session from storage', () => {
    storeSession('stored-token', Date.now() + 60_000);

    expect(createService().token).toBe('stored-token');
  });

  it('ignores a session that has already expired', () => {
    storeSession('old-token', Date.now() - 1);
    const auth = createService();

    expect(auth.token).toBeNull();
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('survives corrupt data in storage', () => {
    localStorage.setItem(STORAGE_KEY, '{esto no es json');

    expect(createService().isAuthenticated()).toBe(false);
  });

  it('does not trust stored data with the wrong shape', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ foo: 1 }));
    expect(createService().isAuthenticated()).toBe(false);
  });

  it('logout clears the session and goes to the login page', () => {
    storeSession('stored-token', Date.now() + 60_000);
    const auth = createService();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    auth.logout();

    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});