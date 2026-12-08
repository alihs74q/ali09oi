export type MainCategory = 
  | 'Cold Drinks'
  | 'Hot Drinks'
  | 'Desserts'
  | 'Shisha'
  | 'Sandwiches'
  | 'Yogurt';

export interface NutritionInfo {
  calories: number;       // e.g. 182 Kcal
  protein: number;        // e.g. 12g
  carbs: number;          // e.g. 24g
  fat: number;            // e.g. 6g
  sugar?: number;         // e.g. 14g
  fiber?: number;         // e.g. 3g
  caffeine?: number;      // e.g. 150mg
  micronutrients?: string[]; // e.g. ['Vitamin B12', 'Antioxidants', 'Potassium']
}

export interface CoffeeItem {
  id: string;
  name: string;
  italianName: string;
  ingredients: string;
  detailedIngredients?: string[];
  price: number;
  originalPrice?: number;
  category: MainCategory;
  subCategory: string;
  italianSubCategory: string;
  description: string;
  image?: string;
  calories?: number;
  nutrition?: NutritionInfo;
  popular?: boolean;
  isNew?: boolean;
  temperature?: 'Iced' | 'Hot' | 'Frozen';
  row?: 1 | 2;
  likes?: number;
  gradient?: string;
  accentColor?: string;
}

export interface CartItem {
  coffee: CoffeeItem;
  quantity: number;
  selectedMilk?: string;
  selectedSweetness?: string;
  extraShots?: number;
}
