import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';

const STORAGE_KEY = 'madness.auth';
const API_URL = `${environment.apiUrl}/api/campaigns`;
const LOGIN_URL = `${environment.apiUrl}/api/auth/login`;
const OTHER_URL = 'https://other.example.com/data';

function storeSession(token: string, expiresAt: number): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, expiresAt }));
}

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  // Se llama después de preparar la sesión: el servicio la lee al crearse
  const spyOnLogout = () =>
    vi.spyOn(TestBed.inject(AuthService), 'logout').mockImplementation(() => undefined);

  it('adds the bearer token to requests to our API', () => {
    storeSession('my-token', Date.now() + 60_000);

    http.get(API_URL).subscribe();

    const req = httpMock.expectOne(API_URL);
    expect(req.request.headers.get('Authorization')).toBe('Bearer my-token');
    req.flush([]);
  });

  it('sends no Authorization header when there is no session', () => {
    http.get(API_URL).subscribe();

    const req = httpMock.expectOne(API_URL);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });

  it('sends no Authorization header when the session has expired', () => {
    storeSession('old-token', Date.now() - 1000);

    http.get(API_URL).subscribe();

    const req = httpMock.expectOne(API_URL);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });

  it('never sends the token to a different origin', () => {
    storeSession('my-token', Date.now() + 60_000);

    http.get(OTHER_URL).subscribe();

    const req = httpMock.expectOne(OTHER_URL);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('logs out and propagates the error when the API answers 401', () => {
    storeSession('my-token', Date.now() + 60_000);
    const logout = spyOnLogout();
    let status = 0;

    http.get(API_URL).subscribe({ error: (e: HttpErrorResponse) => (status = e.status) });
    httpMock.expectOne(API_URL).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(logout).toHaveBeenCalledOnce();
    expect(status).toBe(401);
  });

  it('does not log out when the login itself answers 401', () => {
    const logout = spyOnLogout();
    let status = 0;

    http.post(LOGIN_URL, {}).subscribe({ error: (e: HttpErrorResponse) => (status = e.status) });
    httpMock.expectOne(LOGIN_URL).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(logout).not.toHaveBeenCalled();
    expect(status).toBe(401);
  });

  it('does not log out on other errors', () => {
    storeSession('my-token', Date.now() + 60_000);
    const logout = spyOnLogout();

    http.get(API_URL).subscribe({ error: () => undefined });
    httpMock.expectOne(API_URL).flush({}, { status: 500, statusText: 'Server Error' });

    expect(logout).not.toHaveBeenCalled();
  });
});