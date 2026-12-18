import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Header } from '../header/header';
import { Footer } from '../footer/footer';
import { ThemeService } from '../../services/theme.service';
import { CardCategory, CardItem, CardService } from '../../services/card.service';

@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, RouterLink, Header, Footer],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private themeService = inject(ThemeService);
  private cardService = inject(CardService);

  isDarkMode = this.themeService.isDarkMode;
  cards = this.cardService.cards;

  readonly cardCategories: CardCategory[] = ['Quick', 'Development', 'Learn', 'Project', 'Personal'];
  readonly filterCategories = ['All', ...this.cardCategories] as const;
  readonly pageSize = 20;

  selectedCategory = signal<string>('All');
  currentPage = signal<number>(1);

  // Form fields
  title = signal<string>('');
  description = signal<string>('');
  link = signal<string>('');
  category = signal<CardCategory>('Development');

  // Modal & Edit state (editingCardId === null means creating a new card)
  isModalOpen = signal<boolean>(false);
  editingCardId = signal<number | null>(null);
  isCategoryDropdownOpen = signal<boolean>(false);

  // Delete confirmation modal state
  cardToDelete = signal<CardItem | null>(null);

  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  filteredCards = computed(() => {
    const active = this.selectedCategory();
    const list = this.cards();
    if (active === 'All') {
      return list;
    }
    return list.filter((card) => card.category === active);
  });

  totalPages = computed(() => Math.max(1, Math.ceil(this.filteredCards().length / this.pageSize)));

  paginatedCards = computed(() => {
    const safePage = Math.min(this.currentPage(), this.totalPages());
    const start = (safePage - 1) * this.pageSize;
    return this.filteredCards().slice(start, start + this.pageSize);
  });

  pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1)
  );

  pageStart = computed(() => {
    if (this.filteredCards().length === 0) {
      return 0;
    }
    const safePage = Math.min(this.currentPage(), this.totalPages());
    return (safePage - 1) * this.pageSize + 1;
  });

  pageEnd = computed(() => {
    const total = this.filteredCards().length;
    if (total === 0) {
      return 0;
    }
    const safePage = Math.min(this.currentPage(), this.totalPages());
    return Math.min(safePage * this.pageSize, total);
  });

  selectCategory(category: string): void {
    this.selectedCategory.set(category);
    this.currentPage.set(1);
  }

  goToPage(page: number): void {
    const clamped = Math.max(1, Math.min(page, this.totalPages()));
    this.currentPage.set(clamped);
  }

  previousPage(): void {
    this.goToPage(this.currentPage() - 1);
  }

  nextPage(): void {
    this.goToPage(this.currentPage() + 1);
  }

  getCategoryCount(category: string): number {
    const list = this.cards();
    if (category === 'All') {
      return list.length;
    }
    return list.filter((c) => c.category === category).length;
  }

  toggleCategoryDropdown(): void {
    this.isCategoryDropdownOpen.update((open) => !open);
  }

  selectFormCategory(cat: CardCategory): void {
    this.category.set(cat);
    this.isCategoryDropdownOpen.set(false);
  }

  getCategoryDotClass(cat: CardCategory): string {
    switch (cat) {
      case 'Quick':
        return 'bg-amber-400';
      case 'Development':
        return 'bg-[#06bee1]';
      case 'Learn':
        return 'bg-emerald-400';
      case 'Project':
        return 'bg-purple-400';
      case 'Personal':
        return 'bg-pink-400';
    }
  }

  openAddModal(): void {
    this.resetFormFields();
    this.isCategoryDropdownOpen.set(false);
    this.errorMessage.set(null);
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
    this.isCategoryDropdownOpen.set(false);
    this.resetFormFields();
    this.errorMessage.set(null);
  }

  onSubmit(): void {
    const titleVal = this.title().trim();
    const descriptionVal = this.description().trim();
    const linkVal = this.link().trim();

    if (!titleVal || !descriptionVal || !linkVal) {
      this.errorMessage.set('Please fill in Title, Link, and Description.');
      this.successMessage.set(null);
      return;
    }

    const editId = this.editingCardId();
    if (editId !== null) {
      const updated = this.cardService.updateCard(editId, {
        title: titleVal,
        description: descriptionVal,
        link: linkVal,
        category: this.category(),
      });
      if (updated) {
        this.errorMessage.set(null);
        this.successMessage.set(`Card "${updated.title}" (#${updated.id}) updated successfully.`);
        this.isModalOpen.set(false);
        this.resetFormFields();
      } else {
        this.errorMessage.set(`Card #${editId} could not be found.`);
        this.successMessage.set(null);
      }
      return;
    }

    const added = this.cardService.addCard({
      title: titleVal,
      description: descriptionVal,
      link: linkVal,
      category: this.category(),
    });

    this.errorMessage.set(null);
    this.successMessage.set(`Card "${added.title}" (#${added.id}) added successfully.`);
    this.isModalOpen.set(false);
    this.resetFormFields();
  }

  editCard(card: CardItem): void {
    this.editingCardId.set(card.id);
    this.title.set(card.title);
    this.description.set(card.description);
    this.link.set(card.link);
    this.category.set(card.category);
    this.errorMessage.set(null);
    this.isModalOpen.set(true);
  }

  resetForm(): void {
    this.resetFormFields();
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }

  private resetFormFields(): void {
    this.editingCardId.set(null);
    this.title.set('');
    this.description.set('');
    this.link.set('');
    this.category.set('Development');
  }

  openDeleteModal(card: CardItem): void {
    this.cardToDelete.set(card);
  }

  cancelDelete(): void {
    this.cardToDelete.set(null);
  }

  confirmDelete(): void {
    const card = this.cardToDelete();
    if (!card) {
      return;
    }
    this.cardService.deleteCard(card.id);
    if (this.editingCardId() === card.id) {
      this.closeModal();
    }
    if (this.currentPage() > this.totalPages()) {
      this.currentPage.set(this.totalPages());
    }
    this.cardToDelete.set(null);
    this.successMessage.set(`Card "${card.title}" (#${card.id}) deleted successfully.`);
  }

  handleEscape(): void {
    if (this.isCategoryDropdownOpen()) {
      this.isCategoryDropdownOpen.set(false);
    } else if (this.cardToDelete() !== null) {
      this.cancelDelete();
    } else if (this.isModalOpen()) {
      this.closeModal();
    }
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }
}
