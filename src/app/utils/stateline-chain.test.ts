import { describe, expect, it } from 'vitest';
import type { CurrentHotelProgress } from '../contexts/GameContext';
import { evaluateConditions } from './evaluateConditions';
import {
  chainStep,
  loadCatalogArtefacts,
  loadCatalogChain,
  loadCatalogHotel,
} from './catalogChains.fixtures';

/**
 * The State Line Lodge (id 12) — реальные данные из серверного каталога.
 * Механика: охота на жуков (bug-find) выдаёт свечные провода, провода = условие
 * safe-брони; приз — бобина (film-reel) всем, деньги из номера №5 (room5-money)
 * только при ключе №5 (key-no5) в инвентаре. Ключ лежит на доске капчи Дельфина
 * (item «05»). Радиожучок у зеркала — единственный материальный жук: отдаёт
 * артефакт и закрывает штору (closeToggle).
 */
const chain = loadCatalogChain('12');
const hotel = loadCatalogHotel('12');
const artefacts = loadCatalogArtefacts();
const WIRES = 'spark-wires';
const KEY5 = 'key-no5';

const bugActions = Object.values(chain.steps.hotelPage.actions!).filter(
  (a) => a.galleryData?.type === 'bug-find'
);

describe('State Line — охота на жуков выдаёт провода', () => {
  it('ровно пять жуков, у всех уникальные bugId и одинаковая награда за сбор', () => {
    expect(bugActions.length).toBe(5);
    const bugIds = bugActions.map((a) => a.galleryData!.bugId);
    expect(new Set(bugIds).size).toBe(5);
    for (const action of bugActions) {
      expect(action.galleryData!.completionArtefact).toBe(WIRES);
      expect(action.galleryData!.message).toContain('{remaining}');
      expect(action.galleryData!.completionMessage).toContain(WIRES === 'spark-wires' ? 'искр' : '');
    }
  });

  it('радиожучок — материальный: артефакт + closeToggle, весит на картинке тоггла (9)', () => {
    const radio = bugActions.find((a) => a.galleryData!.bugId === 'radio')!;
    expect(radio.trigger?.imageIndex).toBe(9);
    expect(radio.galleryData!.artefact).toBe('radio-bug');
    expect(radio.galleryData!.closeToggle).toBe(true);
  });

  it('артефакты жуков существуют с картинками', () => {
    expect(artefacts['radio-bug']?.image).toBe('/images/artefacts/StateLine-radio-bug.jpg');
    expect(artefacts[WIRES]?.image).toBe('/images/stateline/wires.jpg');
  });
});

describe('State Line — safe-бронь только с проводами', () => {
  it('submitSafe требует spark-wires, submitUnsafe — безусловный fallback', () => {
    const bookingForm = chainStep(chain, 'bookingForm');
    const safe = bookingForm.transitions!.submitSafe!;
    expect(safe.params!.bookingResult).toBe('safe');
    expect(safe.conditions).toEqual([
      { field: 'inventory', operator: 'contains', value: WIRES },
    ]);
    expect(bookingForm.transitions!.submitUnsafe!.conditions).toBeUndefined();
    expect(bookingForm.transitions!.submitUnsafe!.params!.bookingResult).toBe('unsafe');
  });

  it('условие safe реально считается: без проводов — false, с проводами — true', () => {
    const conditions = chainStep(chain, 'bookingForm').transitions!.submitSafe!.conditions;
    const progress = {} as CurrentHotelProgress;
    expect(evaluateConditions(conditions, [], progress)).toBe(false);
    expect(evaluateConditions(conditions, [KEY5], progress)).toBe(false);
    expect(evaluateConditions(conditions, [WIRES], progress)).toBe(true);
    expect(evaluateConditions(conditions, [WIRES, KEY5], progress)).toBe(true);
  });
});

describe('State Line — призы: бобина всем, деньги только с ключом №5', () => {
  it('стандартный booking-хвост на месте', () => {
    expect(chainStep(chain, 'bookingConfirm').transitions!.confirm.nextStep).toBe(
      'bookingComplete'
    );
    expect(chainStep(chain, 'bookingComplete').transitions!.default.nextStep).toBe('prizeModal');
    const prize = chainStep(chain, 'prizeModal');
    expect(prize.conditions).toEqual([{ field: 'isSafeToBook', operator: 'eq', value: true }]);
    expect(prize.transitions!.continue.nextStep).toBe('myBookingsPage');
    expect(prize.transitions!.fallback.nextStep).toBe('myBookingsPage');
  });

  it('hotel.prize — кинолента; prizeExtra — деньги из №5 при ключе №5', () => {
    expect(hotel.prize).toBe('film-reel');
    expect(artefacts['film-reel']?.image).toBe('/images/artefacts/StateLine-film-reel.jpg');
    expect(hotel.prizeExtra?.artefact).toBe('room5-money');
    expect(hotel.prizeExtra?.conditions).toEqual([
      { field: 'inventory', operator: 'contains', value: KEY5 },
    ]);
    expect(artefacts['room5-money']?.hotelId).toBe('12');
  });

  it('prizeExtra считается по инвентарю: ключ №5 открывает, провода — нет', () => {
    const conditions = hotel.prizeExtra!.conditions!;
    const progress = {} as CurrentHotelProgress;
    expect(evaluateConditions(conditions, [], progress)).toBe(false);
    expect(evaluateConditions(conditions, [WIRES], progress)).toBe(false);
    expect(evaluateConditions(conditions, [KEY5], progress)).toBe(true);
  });
});

describe('State Line — кросс-ссылки: ключ №5 с капчи Дельфина, подсказка в Ашере', () => {
  it('клик по ключу «05» на доске Дельфина отдаёт key-no5', () => {
    const dolphin = loadCatalogHotel('5').captcha!;
    const item = dolphin.items.find((i) => i.id === '05')!;
    expect(item.isCorrect).toBe(false);
    expect(item.artifact).toBe(KEY5);
    expect(dolphin.correctSequence).toEqual([1408]);
    expect(artefacts[KEY5]?.image).toBe('/images/Dolphin/5.png');
    expect(artefacts[KEY5]?.hotelId).toBe('5');
  });

  it('золотой жук Ашера получил подпись-подсказку про пять жуков', () => {
    const goldBug = artefacts['gold-bug'];
    expect(goldBug?.caption).toContain('пять');
    expect(goldBug?.caption).toContain('ROYAL');
    expect(goldBug?.captionEn).toBeTruthy();
    // сам приз Ашера не тронут
    expect(goldBug?.hotelId).toBe('9');
  });
});
