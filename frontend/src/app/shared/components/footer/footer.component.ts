import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink ,CommonModule, FormsModule],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.css']
})
export class FooterComponent implements OnInit {

  /** Current year for the copyright line */
  currentYear: number = new Date().getFullYear();

  /** Two-way bound newsletter email value */
  email: string = '';

  /** Controls success / error feedback (optional) */
  subscribeStatus: 'idle' | 'success' | 'error' = 'idle';

  /** Dot array used by *ngFor in the ribbon — length drives the number of dots */
  readonly ribbonDots: number[] = Array.from({ length: 10 }, (_, i) => i + 1);

  ngOnInit(): void {
    // Lifecycle hook — extend with analytics or lazy-load logic if needed
  }

  /**
   * Handles newsletter form submission.
   * Replace the console.log call with your actual newsletter service.
   */
  onSubscribe(event: Event): void {
    event.preventDefault();

    if (!this.email || !this.isValidEmail(this.email)) {
      this.subscribeStatus = 'error';
      return;
    }

    // TODO: inject & call your NewsletterService here
    // Example: this.newsletterService.subscribe(this.email).subscribe(...)
    console.log('[Footer] Newsletter subscription:', this.email);

    this.subscribeStatus = 'success';
    this.email = '';

    // Reset status after 3 s
    setTimeout(() => (this.subscribeStatus = 'idle'), 3000);
  }

  /** Basic e-mail format guard */
  private isValidEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }
}