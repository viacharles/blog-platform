import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HostOverlayComponent } from '@blog/ui';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HostOverlayComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {}
