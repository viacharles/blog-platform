import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HostOverlayComponent } from '@blog/ui';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HostOverlayComponent],
  template: `
    <router-outlet />
    <blog-host-overlay />
  `
})
export class App {}
