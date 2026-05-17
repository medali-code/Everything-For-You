import {
  Component, inject, signal, ViewChild, ElementRef, AfterViewChecked
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChatService } from '../../../../core/services/chat.service';

@Component({
  selector:    'app-chatbot',
  standalone:  true,
  imports:     [CommonModule],
  templateUrl: './chatbot.component.html',
  styleUrls:   ['./chatbot.component.css'],
})
export class ChatbotComponent implements AfterViewChecked {

  chatService = inject(ChatService);

  inputValue = signal('');

  @ViewChild('messagesEnd') messagesEnd!: ElementRef<HTMLDivElement>;

  private shouldScroll = false;

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  send(): void {
    const text = this.inputValue().trim();
    if (!text || this.chatService.loading()) return;
    this.inputValue.set('');
    this.chatService.sendMessage(text); // ✅ méthode maintenant définie
    this.shouldScroll = true;
  }

  sendQuick(text: string): void {
    this.inputValue.set(text);
    this.send();
  }

  trackMsg(_: number, msg: any): string {
    return msg.id ?? msg.time;
  }

  private scrollToBottom(): void {
    try {
      this.messagesEnd?.nativeElement?.scrollIntoView({ behavior: 'smooth' });
    } catch (_) {}
  }
}