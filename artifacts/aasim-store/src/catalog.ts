export type Category =
  | 'atta-rice-dal'
  | 'oil-ghee'
  | 'dairy-bread-eggs'
  | 'fruits-vegetables'
  | 'snacks-beverages'
  | 'household-cleaning'
  | 'personal-care'
  | 'baby-care';

export type Product = {
  id: string;
  name: string;
  price: number;
  mrp: number;
  category: Category;
  stock: number;
  image?: string;
  desc: string;
  featured?: boolean;
};

export type CartLine = { id: string; qty: number };
export type OrderStatus = 'new' | 'pending' | 'packed' | 'out_for_delivery' | 'delivered' | 'cancelled';
export type Order = {
  id: string;
  customer: { name: string; phone: string; address: string };
  items: Array<{ productId: string; name: string; qty: number; price: number }>;
  total: number;
  status: OrderStatus;
  placedAt: unknown;
};

export const CATEGORY_LABELS: Record<Category, string> = {
  'atta-rice-dal': 'Atta, Rice & Dal',
  'oil-ghee': 'Oil & Ghee',
  'dairy-bread-eggs': 'Dairy, Bread & Eggs',
  'fruits-vegetables': 'Fruits & Vegetables',
  'snacks-beverages': 'Snacks & Beverages',
  'household-cleaning': 'Household & Cleaning',
  'personal-care': 'Personal Care',
  'baby-care': 'Baby Care',
};

export const CATEGORY_ICONS: Record<Category, string> = {
  'atta-rice-dal': 'Wheat',
  'oil-ghee': 'Droplets',
  'dairy-bread-eggs': 'Milk',
  'fruits-vegetables': 'Leaf',
  'snacks-beverages': 'CupSoda',
  'household-cleaning': 'Sparkles',
  'personal-care': 'SoapDispenserDroplets',
  'baby-care': 'Heart',
};

export const seedCatalog: Product[] = [
  { id: 'p1', name: 'Aashirvaad Atta, 5kg', price: 249, mrp: 279, category: 'atta-rice-dal', stock: 42, desc: 'Whole wheat atta, stone-ground for soft rotis.', featured: true },
  { id: 'p2', name: 'Tata Sampann Toor Dal, 1kg', price: 159, mrp: 175, category: 'atta-rice-dal', stock: 30, desc: 'Unpolished toor dal, rich in protein.', featured: true },
  { id: 'p3', name: 'Fortune Sunflower Oil, 1L', price: 139, mrp: 155, category: 'oil-ghee', stock: 60, desc: 'Light, refined sunflower oil for everyday cooking.', featured: true },
  { id: 'p4', name: 'Amul Gold Milk, 500ml', price: 33, mrp: 33, category: 'dairy-bread-eggs', stock: 80, desc: 'Full-cream, homogenised toned milk.', featured: true },
  { id: 'p5', name: 'Nendran Banana, 1kg', price: 59, mrp: 69, category: 'fruits-vegetables', stock: 25, desc: 'Farm-fresh Kerala nendran bananas.', featured: true },
  { id: 'p6', name: 'Tomato, 1kg', price: 29, mrp: 35, category: 'fruits-vegetables', stock: 50, desc: 'Locally sourced, hand-picked tomatoes.' },
  { id: 'p7', name: 'Lays Classic Salted, 52g', price: 20, mrp: 20, category: 'snacks-beverages', stock: 100, desc: 'Crispy potato chips, classic salted.' },
  { id: 'p8', name: 'Vim Dishwash Bar, 200g', price: 22, mrp: 25, category: 'household-cleaning', stock: 70, desc: 'Grease-cutting dishwash bar.' },
];
