export type MealType = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks';

export interface FoodItem {
  id: string;
  name: string;
  calories: number;
  sugar: number;
  protein: number;
  carbs: number;
  fat: number;
  mealType: MealType;
  date: string;
  uid?: string;
  createdAt?: any;
}

export interface UserGoal {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  sugar?: number;
  uid?: string;
  updatedAt?: any;
}

export const MEAL_TYPES: MealType[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
