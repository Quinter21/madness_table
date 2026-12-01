import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { Login } from './login';

const LOGIN_URL = `${environment.apiUrl}/api/auth/login`;

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let http: HttpTestingController;

  const root = (): HTMLElement => fixture.nativeElement;
  const text = (): string => root().textContent ?? '';
  const button = (): HTMLButtonElement => root().querySelector('button')!;

  function type(selector: string, value: string): void {
    const input = root().querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  function submit(): void {
    root().querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  function fillAndSubmit(email: string, password: string): void {
    type('#email', email);
    type('#password', password);
    submit();
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    fixture = TestBed.createComponent(Login);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('shows no errors until the user tries to submit', () => {
    expect(text()).not.toContain('Introduce un email válido');
    expect(text()).not.toContain('La contraseña es obligatoria');
  });

  it('does not call the API when the form is empty, and shows what is missing', () => {
    submit();

    http.expectNone(LOGIN_URL);
    expect(text()).toContain('Introduce un email válido');
    expect(text()).toContain('La contraseña es obligatoria');
  });

  it('does not call the API with a malformed email', () => {
    fillAndSubmit('no-es-un-email', 'ClaveSegura123');

    http.expectNone(LOGIN_URL);
    expect(text()).toContain('Introduce un email válido');
  });

  it('navigates to the campaigns page after a successful login', () => {
    const navigateByUrl = vi
      .spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true);

    fillAndSubmit('angel@example.com', 'ClaveSegura123');

    const req = http.expectOne(LOGIN_URL);
    expect(req.request.body).toEqual({ email: 'angel@example.com', password: 'ClaveSegura123' });
    req.flush({ accessToken: 'tok', tokenType: 'Bearer', expiresInSeconds: 3600 });

    expect(navigateByUrl).toHaveBeenCalledWith('/campaigns');
  });

  it('disables the button while the request is in flight', () => {
    fillAndSubmit('angel@example.com', 'ClaveSegura123');

    expect(button().disabled).toBe(true);
    expect(button().textContent).toContain('Entrando');

    http.expectOne(LOGIN_URL).flush({}, { status: 401, statusText: 'Unauthorized' });
  });

  it('shows a generic message on bad credentials and lets the user retry', () => {
    fillAndSubmit('angel@example.com', 'mala');

    http.expectOne(LOGIN_URL).flush({}, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    expect(root().querySelector('[role="alert"]')?.textContent).toContain(
      'Email o contraseña incorrectos',
    );
    expect(button().disabled).toBe(false);
  });

  it('explains when the server cannot be reached', () => {
    fillAndSubmit('angel@example.com', 'ClaveSegura123');

    http.expectOne(LOGIN_URL).error(new ProgressEvent('error'));
    fixture.detectChanges();

    expect(root().querySelector('[role="alert"]')?.textContent).toContain(
      'No se puede conectar con el servidor',
    );
  });
});