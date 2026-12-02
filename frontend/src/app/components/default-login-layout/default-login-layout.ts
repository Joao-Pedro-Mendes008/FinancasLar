import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { ThemeService } from '../../services/theme.service';

@Component({
  imports: [],
  selector: 'app-default-login-layout',
  styleUrl: './default-login-layout.scss',
  templateUrl: './default-login-layout.html',
})
export class DefaultLoginLayout {
  readonly themeService = inject(ThemeService);

  @Input() title: string = '';
  @Input() primaryBtnText: string = '';
  @Input() secondaryBtnText: string = '';
  @Input() disablePrimaryBtn: boolean = true;
  @Output('submit') onSubmit = new EventEmitter();
  @Output('navigate') onNavigate = new EventEmitter();

  submit(): void {
    this.onSubmit.emit();
  }

  navigate(): void {
    this.onNavigate.emit();
  }
}
