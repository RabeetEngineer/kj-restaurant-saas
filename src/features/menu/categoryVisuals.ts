import type React from 'react';
import {
  Beef,
  CakeSlice,
  ChefHat,
  Coffee,
  CookingPot,
  Croissant,
  CupSoda,
  Drumstick,
  EggFried,
  Fish,
  Flame,
  IceCreamCone,
  Pizza,
  Salad,
  Sandwich,
  Soup,
  Utensils,
  Wheat,
} from 'lucide-react';

export interface CategoryVisual {
  cls: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const FALLBACK_CATEGORY_VISUALS: CategoryVisual[] = [
  {
    cls: 'bg-[#F0F7F4] text-[#0F6B4E] border-[#C5DDD1] dark:bg-[#142720] dark:text-[#6EE7B7] dark:border-[#244537]',
    Icon: ChefHat,
  },
  {
    cls: 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA] dark:bg-[#2C1514] dark:text-[#FDA29B] dark:border-[#4D2422]',
    Icon: Croissant,
  },
  {
    cls: 'bg-[#EEF4FF] text-[#3538CD] border-[#C7D7FE] dark:bg-[#161B33] dark:text-[#A4BCFD] dark:border-[#262E57]',
    Icon: CookingPot,
  },
  {
    cls: 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89] dark:bg-[#2B2210] dark:text-[#FEC84B] dark:border-[#4D3B1A]',
    Icon: Utensils,
  },
  {
    cls: 'bg-[#FDF2FA] text-[#C11574] border-[#FCCEEE] dark:bg-[#2B1422] dark:text-[#FAA7E0] dark:border-[#4D223C]',
    Icon: Flame,
  },
  {
    cls: 'bg-[#ECFDFF] text-[#0E7090] border-[#A5F0FC] dark:bg-[#10262E] dark:text-[#67E3F9] dark:border-[#1B4452]',
    Icon: Salad,
  },
];

function includesAny(value: string, keywords: string[]): boolean {
  return keywords.some((kw) => value.includes(kw));
}

export function getCategoryVisual(categoryName: string): CategoryVisual {
  const lower = (categoryName || '').trim().toLowerCase();

  // Chinese / Asian / Noodles / Wok / Thai / Soup
  if (
    includesAny(lower, [
      'chinese',
      'asian',
      'noodle',
      'chow',
      'manchur',
      'wok',
      'thai',
      'sushi',
      'momos',
      'dumpling',
      'soup',
      'چائنیز',
      'نوڈلز',
      'سوپ',
    ])
  ) {
    return {
      cls: 'bg-[#FEF0F0] text-[#B92B27] border-[#F6C8C7] dark:bg-[#2E1717] dark:text-[#F59A98] dark:border-[#4F2626]',
      Icon: Soup,
    };
  }

  // BBQ / Grill / Tikka / Kebab / Chargha / Platter
  if (
    includesAny(lower, [
      'bbq',
      'grill',
      'tikka',
      'kebab',
      'kabab',
      'chargha',
      'platter',
      'باربی کیو',
      'تکہ',
      'کباب',
    ])
  ) {
    return {
      cls: 'bg-[#FFF3EB] text-[#C25A1A] border-[#F6D5BE] dark:bg-[#2C1E14] dark:text-[#F4A26E] dark:border-[#4D301D]',
      Icon: Flame,
    };
  }

  // Desi / Karahi / Handi / Curry / Nihari / Haleem / Korma
  if (
    includesAny(lower, [
      'desi',
      'karahi',
      'handi',
      'curry',
      'nihari',
      'haleem',
      'korma',
      'دیسی',
      'کڑاہی',
      'ہانڈی',
      'نہاری',
    ])
  ) {
    return {
      cls: 'bg-[#EEF4FB] text-[#285A99] border-[#CFE0F5] dark:bg-[#142030] dark:text-[#86B4EC] dark:border-[#243955]',
      Icon: CookingPot,
    };
  }

  // Rice / Biryani / Pulao
  if (includesAny(lower, ['rice', 'biryani', 'pulao', 'چاول', 'بریانی', 'پلاؤ'])) {
    return {
      cls: 'bg-[#F4F0FD] text-[#6B3FA0] border-[#DFD2F8] dark:bg-[#211830] dark:text-[#C0A0EC] dark:border-[#392854]',
      Icon: Utensils,
    };
  }

  // Pizza / Italian / Pasta
  if (includesAny(lower, ['pizza', 'italian', 'pasta', 'پیزا', 'پاستا'])) {
    return {
      cls: 'bg-[#FFF6EB] text-[#B54708] border-[#F7D9B0] dark:bg-[#2B1F11] dark:text-[#F8B868] dark:border-[#4E381E]',
      Icon: Pizza,
    };
  }

  // Fast Food / Burger / Sandwich / Fries / Wrap / Shawarma / Roll
  if (
    includesAny(lower, [
      'fast',
      'burger',
      'sandwich',
      'fries',
      'wrap',
      'shawarma',
      'roll',
      'فاسٹ فوڈ',
      'برگر',
      'شاورما',
    ])
  ) {
    return {
      cls: 'bg-[#E9F6EE] text-[#1D7346] border-[#C3E5D0] dark:bg-[#14271D] dark:text-[#6FD19B] dark:border-[#224532]',
      Icon: Sandwich,
    };
  }

  // Chicken / Broast / Wings / Fried
  if (includesAny(lower, ['chicken', 'broast', 'wings', 'fried', 'چکن', 'بروسٹ'])) {
    return {
      cls: 'bg-[#FDF6E7] text-[#A46313] border-[#EED5A4] dark:bg-[#2A2011] dark:text-[#EBB963] dark:border-[#4A381D]',
      Icon: Drumstick,
    };
  }

  // Steak / Beef / Mutton
  if (includesAny(lower, ['steak', 'beef', 'mutton', 'اسٹیک', 'بیف', 'مٹن'])) {
    return {
      cls: 'bg-[#FCEEEF] text-[#9E2A3A] border-[#F2C6CC] dark:bg-[#2B1519] dark:text-[#EE96A2] dark:border-[#4D252C]',
      Icon: Beef,
    };
  }

  // Tea / Chai / Coffee / Cafe
  if (
    includesAny(lower, [
      'tea',
      'chai',
      'coffee',
      'cafe',
      'espresso',
      'چائے',
      'کافی',
    ])
  ) {
    return {
      cls: 'bg-[#F7EFE8] text-[#7C4A26] border-[#E4CEBA] dark:bg-[#2A1E15] dark:text-[#E2B48E] dark:border-[#4A3525]',
      Icon: Coffee,
    };
  }

  // Drinks / Beverage / Shake / Juice / Mocktail / Lassi / Soda
  if (
    includesAny(lower, [
      'drink',
      'bev',
      'shake',
      'juice',
      'mocktail',
      'lassi',
      'soda',
      'مشروبات',
      'جوس',
      'شیک',
    ])
  ) {
    return {
      cls: 'bg-[#ECFAFC] text-[#177486] border-[#C5EBF1] dark:bg-[#12262B] dark:text-[#72CFDE] dark:border-[#21454E]',
      Icon: CupSoda,
    };
  }

  // Ice Cream / Gelato / Kulfi / Falooda
  if (
    includesAny(lower, [
      'ice cream',
      'icecream',
      'gelato',
      'kulfi',
      'falooda',
      'آئس کریم',
      'قلفی',
    ])
  ) {
    return {
      cls: 'bg-[#F3F1FE] text-[#5746AF] border-[#D8D2FA] dark:bg-[#1D1A33] dark:text-[#B4A7F5] dark:border-[#342E5C]',
      Icon: IceCreamCone,
    };
  }

  // Dessert / Sweet / Cake / Mithai / Bakery
  if (
    includesAny(lower, [
      'dessert',
      'sweet',
      'cake',
      'mithai',
      'bakery',
      'میٹھا',
      'مٹھائی',
      'کیک',
    ])
  ) {
    return {
      cls: 'bg-[#FDF2FA] text-[#B82874] border-[#F8CFEA] dark:bg-[#2B1422] dark:text-[#F4A0D0] dark:border-[#4D223C]',
      Icon: CakeSlice,
    };
  }

  // Seafood / Fish / Prawn
  if (includesAny(lower, ['fish', 'sea', 'prawn', 'مچھلی'])) {
    return {
      cls: 'bg-[#E8F4F8] text-[#15607A] border-[#BFE0EC] dark:bg-[#11252C] dark:text-[#74C5DF] dark:border-[#1E404C]',
      Icon: Fish,
    };
  }

  // Breakfast / Nashta / Egg / Omelette / Halwa Puri
  if (
    includesAny(lower, [
      'breakfast',
      'nashta',
      'egg',
      'omelette',
      'halwa puri',
      'ناشتہ',
    ])
  ) {
    return {
      cls: 'bg-[#FEF8E8] text-[#9E6B10] border-[#F2DEA8] dark:bg-[#2A2210] dark:text-[#ECC868] dark:border-[#4A3C1C]',
      Icon: EggFried,
    };
  }

  // Salad / Veg / Healthy / Starter / Appetizer
  if (
    includesAny(lower, [
      'salad',
      'veg',
      'healthy',
      'starter',
      'appet',
      'سلاد',
    ])
  ) {
    return {
      cls: 'bg-[#F0F9EC] text-[#3B7A23] border-[#CBE6BF] dark:bg-[#182913] dark:text-[#98D680] dark:border-[#2B4722]',
      Icon: Salad,
    };
  }

  // Bread / Naan / Roti / Paratha / Side
  if (
    includesAny(lower, [
      'bread',
      'naan',
      'side',
      'roti',
      'paratha',
      'نان',
      'روٹی',
      'پراٹھا',
    ])
  ) {
    return {
      cls: 'bg-[#FAF5E8] text-[#9A6B19] border-[#ECDAB0] dark:bg-[#292112] dark:text-[#E8C070] dark:border-[#4A3B1F]',
      Icon: Wheat,
    };
  }

  // Deterministic hash fallback across varied culinary visuals
  let hash = 0;
  for (let i = 0; i < lower.length; i += 1) {
    hash = (hash * 31 + lower.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_CATEGORY_VISUALS[hash % FALLBACK_CATEGORY_VISUALS.length];
}

export const getCategoryBadgeStyle = getCategoryVisual;
