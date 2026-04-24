export interface Product {
  id: string; // Updated to string since we use Firestore IDs
  name: string;
  price: string;
  images: string[];
  category: string;
}

export interface Category {
  id: string;
  name: string;
  order: number;
}

export interface AppState {
  glitchLevel: number;
  isCrashed: boolean;
  cartCount: number;
  isAdmin: boolean;
  currentPage: 'home' | 'categories' | 'categoryView';
  selectedCategory?: string | null;
}
