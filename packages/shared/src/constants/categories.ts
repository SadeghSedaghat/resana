export interface Category {
  id: string;
  nameFa: string;
  slug: string;
  iconName: string;
}

export const CATEGORIES: Category[] = [
  { id: 'cat-digital', nameFa: 'کالای دیجیتال و جانبی', slug: 'digital', iconName: 'Laptop' },
  { id: 'cat-fashion', nameFa: 'مد و پوشاک', slug: 'fashion', iconName: 'Shirt' },
  { id: 'cat-home', nameFa: 'لوازم خانگی و آشپزخانه', slug: 'home', iconName: 'Home' },
  { id: 'cat-beauty', nameFa: 'زیبایی و سلامت', slug: 'beauty', iconName: 'Sparkles' },
  { id: 'cat-books', nameFa: 'کتاب، هنر و صنایع دستی', slug: 'books', iconName: 'Book' },
  { id: 'cat-sports', nameFa: 'ورزش و سفر', slug: 'sports', iconName: 'Compass' },
  { id: 'cat-tools', nameFa: 'ابزارآلات و تجهیزات', slug: 'tools', iconName: 'Wrench' },
  { id: 'cat-supermarket', nameFa: 'سوپرمارکت و خوراکی', slug: 'supermarket', iconName: 'ShoppingBag' },
];
