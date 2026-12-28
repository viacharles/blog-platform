import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { catchError, map, Observable, of, tap } from 'rxjs';

import { API_BASE_URL } from './api';
import { CurrentUser } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);
  private readonly currentUserSignal = signal<CurrentUser | null | undefined>(undefined);

  readonly currentUser = this.currentUserSignal.asReadonly();

  loadCurrentUser(): Observable<CurrentUser | null> {
    return this.http.get<CurrentUser>(`${this.apiBaseUrl}/auth/me`).pipe(
      tap((user) => this.currentUserSignal.set(user)),
      catchError(() => {
        this.currentUserSignal.set(null);
        return of(null);
      })
    );
  }

  login(email: string, password: string): Observable<CurrentUser> {
    return this.http.post<CurrentUser>(`${this.apiBaseUrl}/auth/login`, { email, password }).pipe(
      tap((user) => this.currentUserSignal.set(user))
    );
  }

  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiBaseUrl}/auth/forgot-password`, { email });
  }

  resetPassword(token: string, newPassword: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiBaseUrl}/auth/reset-password`, {
      token,
      newPassword
    });
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.apiBaseUrl}/auth/logout`, {}).pipe(
      tap(() => this.currentUserSignal.set(null))
    );
  }

  isAuthenticated(): Observable<boolean> {
    const user = this.currentUserSignal();
    if (user !== undefined) {
      return of(user !== null);
    }

    return this.loadCurrentUser().pipe(map((loadedUser) => loadedUser !== null));
  }
}

