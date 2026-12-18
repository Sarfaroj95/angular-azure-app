import { Component, computed, inject, signal } from '@angular/core';
import { Header } from '../header/header';
import { Footer } from '../footer/footer';
import { ThemeService } from '../../services/theme.service';
import { CardItem, CardService } from '../../services/card.service';

export type { CardItem };

@Component({
  selector: 'app-home',
  imports: [Header, Footer],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private themeService = inject(ThemeService);
  private cardService = inject(CardService);

  isDarkMode = this.themeService.isDarkMode;
  selectedCategory = signal<string>('All');

  categories = ['All', 'Quick', 'Development', 'Learn', 'Project', 'Personal'] as const;

  cards = this.cardService.cards;

  filteredCards = computed(() => {
    const active = this.selectedCategory();
    const list = this.cards();
    if (active === 'All') {
      return list;
    }
    return list.filter((card) => card.category === active);
  });

  selectCategory(category: string): void {
    this.selectedCategory.set(category);
  }

  getCategoryCount(category: string): number {
    const list = this.cards();
    if (category === 'All') {
      return list.length;
    }
    return list.filter((c) => c.category === category).length;
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }
}
