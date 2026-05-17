import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../app/environments/environment';

export interface ChatMessage {
  role: 'user' | 'bot';
  text: string;
  time: Date;
}

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly BASE = `${environment.apiUrl}/chat`;

  messages = signal<ChatMessage[]>([
    {
      role: 'bot',
      text: '👋 Bonjour ! Je suis votre assistant. Comment puis-je vous aider ?',
      time: new Date(),
    },
  ]);

  isOpen = signal(false);
  loading = signal(false);

  // Nombre de messages non lus (messages bot reçus quand le chat est fermé)
  private _unreadCount = signal(0);
  unreadCount = this._unreadCount.asReadonly();

  constructor(private http: HttpClient) {}

  toggle(): void {
    this.isOpen.update((v) => !v);
    // Réinitialise le compteur quand on ouvre le chat
    if (this.isOpen()) {
      this._unreadCount.set(0);
    }
  }

  // Alias attendu par le composant
  sendMessage(text: string): void {
    this.send(text);
  }

  send(text: string): void {
    if (!text.trim()) return;

    this.messages.update((msgs) => [
      ...msgs,
      { role: 'user', text, time: new Date() },
    ]);

    this.loading.set(true);

    this.http.post<{ reply: string }>(this.BASE, { message: text }).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.messages.update((msgs) => [
          ...msgs,
          { role: 'bot', text: res.reply, time: new Date() },
        ]);
        if (!this.isOpen()) {
          this._unreadCount.update((n) => n + 1);
        }
      },
      error: () => {
        this.loading.set(false);
        this.messages.update((msgs) => [
          ...msgs,
          {
            role: 'bot',
            text: '❌ Désolé, une erreur est survenue. Réessayez plus tard.',
            time: new Date(),
          },
        ]);
        if (!this.isOpen()) {
          this._unreadCount.update((n) => n + 1);
        }
      },
    });
  }
}