import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-reset-password-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.page.html',
  styleUrl: './reset-password.page.scss'
})
export class ResetPasswordPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly error = signal('');
  readonly isSubmitting = signal(false);
  readonly completed = signal(false);
  readonly token = this.route.snapshot.queryParamMap.get('token') ?? '';

  readonly form = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(200)]],
    confirmation: ['', [Validators.required]]
  });

  submit() {
    const { password, confirmation } = this.form.getRawValue();
    if (!this.token) {
      this.error.set('重設連結無效。');
      return;
    }
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }
    if (password !== confirmation) {
      this.error.set('兩次輸入的密碼不一致。');
      return;
    }

    this.error.set('');
    this.isSubmitting.set(true);
    this.auth.resetPassword(this.token, password).subscribe({
      next: () => this.completed.set(true),
      error: (response) => {
        this.error.set(response?.error?.error ?? '重設連結無效或已過期。');
        this.isSubmitting.set(false);
      },
      complete: () => this.isSubmitting.set(false)
    });
  }

  goToLogin() {
    void this.router.navigateByUrl('/login');
  }
}
