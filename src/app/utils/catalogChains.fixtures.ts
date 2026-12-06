import { readFileSync } from 'node:fs';
import type { Artefact, Chain, Hotel } from '../data/hotels-data/hotelTypes';

// jsdom в vitest подменяет import.meta.url на http-URL, а vitest всегда
// запускается из корня репо — относительный путь читается от cwd.
const catalogPath = 'server/catalog/catalog.json';

export interface CatalogSeed {
  version: number;
  hotels: Record<string, Hotel>;
  chains: Record<string, Chain>;
  artefacts: Record<string, Artefact>;
}

/** Загружает РЕАЛЬНЫЙ каталог сервера (тот же файл, что сидируется в API). */
export function loadCatalog(): CatalogSeed {
  return JSON.parse(readFileSync(catalogPath, 'utf8')) as CatalogSeed;
}

/**
 * Загружает РЕАЛЬНУЮ цепочку отеля из серверного каталога.
 * Тесты идут по тем же данным, что и прод-фронт, — без ручных фикстур.
 */
export function loadCatalogChain(hotelId: string): Chain {
  const chain = loadCatalog().chains[hotelId];
  if (!chain) throw new Error(`catalog: chain for hotel ${hotelId} not found`);
  return chain;
}

/** Карточка отеля из серверного каталога. */
export function loadCatalogHotel(hotelId: string): Hotel {
  const hotel = loadCatalog().hotels[hotelId];
  if (!hotel) throw new Error(`catalog: hotel ${hotelId} not found`);
  return hotel;
}

/** Все артефакты из серверного каталога. */
export function loadCatalogArtefacts(): Record<string, Artefact> {
  return loadCatalog().artefacts;
}

/** Шаг цепочки по id (с проверкой, что он существует). */
export function chainStep(chain: Chain, stepId: string) {
  const step = chain.steps[stepId];
  if (!step) throw new Error(`chain ${chain.hotelId}: step "${stepId}" not found`);
  return step;
}

/** Действие шага по id (с проверкой). */
export function chainAction(chain: Chain, stepId: string, actionId: string) {
  const actions = chainStep(chain, stepId).actions ?? [];
  const action = actions.find((a) => a.id === actionId);
  if (!action) throw new Error(`chain ${chain.hotelId}: action "${actionId}" not found`);
  return action;
}
