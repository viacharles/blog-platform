import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { API_BASE_URL } from './api';
import { UploadResponse } from './models';

@Injectable({ providedIn: 'root' })
export class ImageUploadService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  upload(file: File) {
    const body = new FormData();
    body.append('file', file);

    return this.http.post<UploadResponse>(`${this.apiBaseUrl}/uploads/images`, body);
  }
}

