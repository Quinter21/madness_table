import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { TokenResponse } from './models';

interface Session {
  token: string;
  expiresAt: number; // milisegundos desde 1970
}

const STORAGE_KEY = 'madness.auth';
const SAFETY_MARGIN_SECONDS = 10;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly session = signal<Session | null>(this.load());

  /** El token si hay sesión y no ha caducado; si no, null. */
  get token(): string | null {
    const session = this.session();
    if (!session || Date.now() >= session.expiresAt) {
      return null;
    }
    return session.token;
  }

  isAuthenticated(): boolean {
    return this.token !== null;
  }

  login(email: string, password: string) {
    return this.http
      .post<TokenResponse>(`${environment.apiUrl}/api/auth/login`, { email, password })
      .pipe(tap((response) => this.start(response)));
  }

  logout(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Almacenamiento no disponible: no hay nada que borrar
    }
    this.session.set(null);
    this.router.navigate(['/login']);
  }

  private start(response: TokenResponse): void {
    const session: Session = {
      token: response.accessToken,
      expiresAt: Date.now() + (response.expiresInSeconds - SAFETY_MARGIN_SECONDS) * 1000,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Sin almacenamiento la sesión dura lo que dure la pestaña
    }
    this.session.set(session);
  }

  private load(): Session | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const parsed: unknown = JSON.parse(raw);
      if (
        typeof parsed == 'object' && parsed !== null &&
        typeof (parsed as Session).token === 'string' &&
        typeof (parsed as Session).expiresAt === 'number'
      ) {
        return parsed as Session;
      }
      return null;
    } catch {
      return null;
    }
  }
}
