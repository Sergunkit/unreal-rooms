import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from './catalogChains.fixtures';

/**
 * Каждая картинка, на которую ссылается каталог, должна лежать в public/.
 * nginx на проде чувствителен к регистру (macOS — нет), поэтому пути
 * проверяем ровно в том виде, в котором они записаны.
 */
const catalog = loadCatalog();

function collectImagePaths(): string[] {
  const paths: string[] = [];
  const add = (value: string | undefined) => {
    if (value?.startsWith('/images/')) paths.push(value);
  };

  for (const hotel of Object.values(catalog.hotels)) {
    add(hotel.image);
    hotel.images.forEach(add);
    hotel.rooms.forEach((room) => add(room.image));
    (hotel.galleryActions ?? []).forEach((action) => add(action.alternateImage));
    if (hotel.captcha) {
      hotel.captcha.items.forEach((item) => add(item.image));
      (hotel.captcha.alienItems ?? []).forEach((item) => add(item.image));
    }
  }

  for (const chain of Object.values(catalog.chains)) {
    for (const step of Object.values(chain.steps)) {
      (step.actions ?? []).forEach((action) => add(action.galleryData?.alternateImage));
    }
  }

  for (const artefact of Object.values(catalog.artefacts)) {
    add(artefact.image);
  }

  return paths;
}

describe('catalog — все картинки на месте', () => {
  const paths = collectImagePaths();

  it('каталог ссылается на картинки (тест не пустой)', () => {
    expect(paths.length).toBeGreaterThan(50);
  });

  it('каждый /images/... из hotels, chains и artefacts существует в public/', () => {
    const missing = paths.filter((path) => !existsSync(`public${path}`));
    expect(missing).toEqual([]);
  });
});
