import { describe, expect, it } from 'vitest';
import type { CurrentHotelProgress } from '../contexts/GameContext';
import type { TempBookingFormData } from '../data/hotels-data/hotelTypes';
import { evaluateConditions } from './evaluateConditions';
import {
  chainStep,
  loadCatalog,
  loadCatalogArtefacts,
  loadCatalogChain,
  loadCatalogHotel,
} from './catalogChains.fixtures';

/**
 * Betis Motel (id 11) — реальные данные из серверного каталога.
 * Механика: good-end бронирования = промокод MOTHER (качалка на террасе)
 * ИЛИ ключ betis-room1-key + любой номер, кроме кабины №1. Иначе — wrong-end.
 * Ключ лежит прямо на доске капчи Дельфина (item.artifact), потеряшки
 * отеля скрыты до прохождения (lostandfaundLocked).
 */
const chain = loadCatalogChain('11');
const hotel = loadCatalogHotel('11');
const artefacts = loadCatalogArtefacts();
const KEY = 'betis-room1-key';

function tempForm(overrides: Partial<TempBookingFormData> = {}): TempBookingFormData {
  return {
    guests: 1,
    rooms: 1,
    roomType: 'cabin-3',
    checkInDate: null,
    checkOutDate: null,
    mealType: 'mother-sandwich',
    needTransfer: false,
    checkInTime: '14:00',
    selectedServices: [],
    ...overrides,
  };
}

function progress(overrides: Partial<CurrentHotelProgress> = {}): CurrentHotelProgress {
  return { tempBookingForm: tempForm(), ...overrides } as CurrentHotelProgress;
}

describe('Betis — ключ №1 лежит на доске капчи Дельфина', () => {
  it('клик по ключу «1» в капче Дельфина отдаёт артефакт betis-room1-key', () => {
    const dolphin = loadCatalogHotel('5').captcha!;
    const keyItem = dolphin.items.find((item) => item.id === '01')!;
    expect(keyItem.isCorrect).toBe(false);
    expect(keyItem.artifact).toBe(KEY);
    // Правильный ответ капчи не тронут
    expect(dolphin.correctSequence).toEqual([1408]);
  });

  it('артефакт по ключу существует, ведёт к Бетису и картинка на месте', () => {
    expect(artefacts[KEY]?.hotelId).toBe('11');
    expect(artefacts[KEY]?.image).toBe('/images/Dolphin/1.jpg');
    expect(artefacts[KEY]?.caption).toBeTruthy();
  });

  it('остальные ключи доски — резерв под будущие отели: артефакты у «1» (Бетис) и «5» (State Line)', () => {
    const withArtifact = loadCatalogHotel('5')
      .captcha!.items.filter((item) => item.artifact)
      .map((item) => item.id);
    expect(withArtifact).toEqual(['01', '05']);
  });
});

describe('Betis — good-end: MOTHER или ключ + не №1', () => {
  const transitions = chainStep(chain, 'bookingForm').transitions!;
  const submitSafe = transitions.submitSafe;

  it('safe-ветка помечает бронирование как safe и ведёт на подтверждение', () => {
    expect(submitSafe.nextStep).toBe('bookingConfirm');
    expect(submitSafe.params?.bookingResult).toBe('safe');
  });

  it('промокод MOTHER — safe, даже на кабине №1', () => {
    const form = tempForm({ roomType: 'cabin-1', promoCode: 'MOTHER' });
    expect(evaluateConditions(submitSafe.conditions, [], progress({ tempBookingForm: form }))).toBe(
      true
    );
  });

  it('промокод вводится в любом регистре', () => {
    const form = tempForm({ promoCode: 'mother' });
    expect(evaluateConditions(submitSafe.conditions, [], progress({ tempBookingForm: form }))).toBe(
      true
    );
  });

  it('ключ из Дельфина + кабина №3 — safe', () => {
    expect(evaluateConditions(submitSafe.conditions, [KEY], progress())).toBe(true);
  });

  it('ключ из Дельфина + кабина №7 — safe', () => {
    const form = tempForm({ roomType: 'cabin-7' });
    expect(evaluateConditions(submitSafe.conditions, [KEY], progress({ tempBookingForm: form }))).toBe(
      true
    );
  });

  it('ключ + кабина №1 — unsafe: номер, который не сдаётся', () => {
    const form = tempForm({ roomType: 'cabin-1' });
    expect(evaluateConditions(submitSafe.conditions, [KEY], progress({ tempBookingForm: form }))).toBe(
      false
    );
  });

  it('без ключа и без промокода — unsafe', () => {
    expect(evaluateConditions(submitSafe.conditions, [], progress())).toBe(false);
  });

  it('submitUnsafe — fallback без условий', () => {
    expect(transitions.submitUnsafe.conditions).toBeUndefined();
    expect(evaluateConditions(transitions.submitUnsafe.conditions, [], progress())).toBe(true);
    expect(transitions.submitUnsafe.params?.bookingResult).toBe('unsafe');
    expect(transitions.submitUnsafe.nextStep).toBe('bookingConfirm');
  });

  it('conditionalStates формы (motherOk) совпадают с условием safe-брони', () => {
    const states = chainStep(chain, 'bookingForm').formConfig!.conditionalStates!;
    const matches = (inventory: string[], form: TempBookingFormData) =>
      states.some((state) =>
        evaluateConditions(state.condition, inventory, progress({ tempBookingForm: form }))
      );

    expect(matches([], tempForm({ promoCode: 'MOTHER', roomType: 'cabin-1' }))).toBe(true);
    expect(matches([KEY], tempForm())).toBe(true);
    expect(matches([KEY], tempForm({ roomType: 'cabin-1' }))).toBe(false);
    expect(matches([], tempForm())).toBe(false);
  });
});

describe('Betis — после бронирования', () => {
  it('подтверждение ведёт на bookingComplete, отмена — назад на форму', () => {
    const transitions = chainStep(chain, 'bookingConfirm').transitions!;
    expect(transitions.confirm.nextStep).toBe('bookingComplete');
    expect(transitions.cancel.nextStep).toBe('bookingForm');
  });

  it('bookingComplete → prizeModal → myBookingsPage', () => {
    expect(chainStep(chain, 'bookingComplete').transitions!.default.nextStep).toBe('prizeModal');
    const prize = chainStep(chain, 'prizeModal');
    // Как у Dolphin/Usher: fallback лежит внутри transitions (continue — первая ветка без условий)
    expect(prize.transitions!.fallback.nextStep).toBe('myBookingsPage');
    expect(prize.transitions!.continue.nextStep).toBe('myBookingsPage');
  });

  it('prizeModal открывается только после safe-брони (wrong-end идёт мимо)', () => {
    const entry = chainStep(chain, 'prizeModal').conditions!;
    expect(evaluateConditions(entry, [], progress({ bookingResult: 'safe' }))).toBe(true);
    expect(evaluateConditions(entry, [], progress({ bookingResult: 'unsafe' }))).toBe(false);
  });

  it('отель без приза: чемодан приходит через потеряшки, а не через prize', () => {
    expect(hotel.prize ?? '').toBe('');
    expect(hotel.lostandfaund).toEqual(['suitcase-money']);
    expect(artefacts['suitcase-money']?.hotelId).toBe('11');
  });

  it('потеряшки скрыты до прохождения — флаг стоит только у Бетиса', () => {
    expect(hotel.lostandfaundLocked).toBe(true);
    expect(hotel.lostandfaundLockedMessage).toBeTruthy();
    const lockedElsewhere = Object.entries(loadCatalog().hotels)
      .filter(([id, other]) => id !== '11' && other.lostandfaundLocked)
      .map(([id]) => id);
    expect(lockedElsewhere).toEqual([]);
  });
});
