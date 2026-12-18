import type { WardrobeItem } from '../src/index.js';

export const mockWardrobe: WardrobeItem[] = [
  { id: '1', category: 'TOP', mainColor: '#FFFFFF', secondaryColors: [], formality: 'SMART_CASUAL', styles: ['MINIMALIST', 'CASUAL'], seasons: ['ALL_SEASON'], patterns: ['SOLID'] }, // white shirt
  { id: '2', category: 'TOP', mainColor: '#1A1A2E', secondaryColors: [], formality: 'SMART_CASUAL', styles: ['CLASSIC', 'FORMAL'], seasons: ['ALL_SEASON'], patterns: ['SOLID'] }, // navy shirt
  { id: '3', category: 'BOTTOM', mainColor: '#2D3436', secondaryColors: [], formality: 'SMART_CASUAL', styles: ['CLASSIC', 'MINIMALIST'], seasons: ['ALL_SEASON'], patterns: ['SOLID'] }, // charcoal pants
  { id: '4', category: 'BOTTOM', mainColor: '#DFE6E9', secondaryColors: [], formality: 'CASUAL', styles: ['CASUAL', 'MINIMALIST'], seasons: ['SPRING', 'SUMMER'], patterns: ['SOLID'] }, // light gray jeans
  { id: '5', category: 'SHOES', mainColor: '#000000', secondaryColors: [], formality: 'FORMAL', styles: ['CLASSIC', 'FORMAL'], seasons: ['ALL_SEASON'], patterns: ['SOLID'] }, // black shoes
  { id: '6', category: 'SHOES', mainColor: '#FFFFFF', secondaryColors: [], formality: 'CASUAL', styles: ['CASUAL', 'SPORTY'], seasons: ['SPRING', 'SUMMER'], patterns: ['SOLID'] }, // white sneakers
  { id: '7', category: 'OUTERWEAR', mainColor: '#B07D56', secondaryColors: [], formality: 'SMART_CASUAL', styles: ['CLASSIC'], seasons: ['FALL', 'WINTER'], patterns: ['SOLID'] }, // camel coat
  { id: '8', category: 'TOP', mainColor: '#C0392B', secondaryColors: [], formality: 'CASUAL', styles: ['CASUAL', 'STREETWEAR'], seasons: ['ALL_SEASON'], patterns: ['SOLID'] }, // red t-shirt
  { id: '9', category: 'ACCESSORY', mainColor: '#8E6F47', secondaryColors: [], formality: 'SMART_CASUAL', styles: ['CLASSIC'], seasons: ['ALL_SEASON'], patterns: ['SOLID'] }, // brown belt
];

export const ARABIC = /[؀-ۿ]/;
