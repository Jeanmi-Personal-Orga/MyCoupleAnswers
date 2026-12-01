import type { Database } from './database.types';
import type { PetSpecies } from './pet';
import { supabase } from './supabase';

export type FoodItem = Database['public']['Tables']['food_items']['Row'];

/** Plat préféré de chaque espèce (aligné avec favorite_food() en SQL). */
export const FAVORITE_FOOD: Record<PetSpecies, string> = {
  chat: 'poisson',
  renard: 'poulet',
  lapin: 'carotte',
  panda_roux: 'bambou',
  chien: 'os',
  axolotl: 'ver',
  panda: 'bambou',
  koala: 'eucalyptus',
  ours: 'miel',
  hamster: 'graines',
  cochon: 'pomme',
  mouton: 'trefle',
  herisson: 'fraise',
  tigre: 'steak',
  souris: 'fromage',
  dino: 'salade',
};

export async function fetchFoods(): Promise<FoodItem[]> {
  const { data, error } = await supabase.from('food_items').select('*').order('sort');
  if (error) throw error;
  return data ?? [];
}

/** Lui donne à manger : payé seulement s'il mange (s'il n'a plus faim, l'or est rendu). */
export async function feedFood(id: string): Promise<{ refused: boolean; favorite: boolean; gold: number }> {
  const { data, error } = await supabase.rpc('feed_food', { food: id });
  if (error) throw error;
  const row = data?.[0];
  return { refused: !!row?.refused, favorite: !!row?.favorite, gold: row?.gold ?? 0 };
}
