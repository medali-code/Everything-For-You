import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReviewService } from '../../../core/services/review.service';
import { AuthService }   from '../../../core/services/auth.service';

@Component({
  selector: 'client-avis',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './avis.component.html',
  styleUrl: './avis.component.css'
})
export class AvisComponent implements OnInit {

  message        = '';
  rating         = 0;
  hovered        = 0;
  submitted      = false;
  loading        = false;
  error          = '';
  charCount      = 0;
  messageFocused = false;
  readonly maxChars = 500;

  userEmail = '';
  userName  = '';

  readonly stars        = [1, 2, 3, 4, 5];
  readonly ratingLabels = ['', 'Mauvais', 'Passable', 'Bien', 'Très bien', 'Excellent'];

  constructor(
    private reviewService: ReviewService,
    private authService: AuthService
  ) {}

  ngOnInit() {
    const user = this.authService.currentUser();
    if (user) {
      this.userEmail = user.email ?? '';
      this.userName  = user.nom   ?? '';
    }
  }

  setRating(star: number)  { this.rating  = star; }
  setHovered(star: number) { this.hovered = star; }
  clearHovered()           { this.hovered = 0; }

  starState(star: number): 'full' | 'empty' {
    return star <= (this.hovered || this.rating) ? 'full' : 'empty';
  }

  onMessageChange() { this.charCount = this.message.length; }

  onSubmit() {
    if (!this.message.trim()) return;
    if (!this.rating) { this.error = 'Veuillez attribuer une note.'; return; }

    this.loading = true;
    this.error   = '';

    this.reviewService.createReview({
      nom:     this.userName,
      email:   this.userEmail,
      message: this.message,
      rating:  this.rating
    }).subscribe({
      next: () => { this.loading = false; this.submitted = true; },
      error: (err) => {
        this.loading = false;
        this.error   = err?.error?.msg || 'Une erreur est survenue.';
      }
    });
  }

  resetForm() {
    this.submitted     = false;
    this.message       = '';
    this.rating        = 0;
    this.hovered       = 0;
    this.charCount     = 0;
    this.messageFocused = false;
    this.error         = '';
  }
}