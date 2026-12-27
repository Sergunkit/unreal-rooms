export interface Amenities {
  dining: string[];
  diningEn: string[];
  pools: string[];
  poolsEn: string[];
  transport: string[];
  transportEn: string[];
  sports: string[];
  sportsEn: string[];
  additional: string[];
  additionalEn: string[];
  restrictions: string[];
  restrictionsEn: string[];
  heart_tool_tip?: string;
  heart_tool_tipEn?: string;
  additionalServices?: { id: string; name: string; nameEn: string; price: number }[];
}

export interface ModalConfig {
  id: string;
  title?: string;
  titleEn?: string;
  message: string;
  messageEn: string;
  nextStep?: string;
}

// ==================== НОВЫЕ ТИПЫ ДЛЯ ЦЕПОЧЕК ====================

/**
 * Операторы для условий
 */
export type ConditionOperator =
  | 'eq'
  | 'ne'
  | 'gt'
  | 'lt'
  | 'includes'
  | 'notIncludes'
  | 'contains'
  | 'not-contains'
  | 'not-intersects'
  | 'is-before';

/**
 * Условие для проверки
 */
export interface Condition {
  field:
    | 'isSafeToBook'
    | 'inventory'
    | 'lostAndFound'
    | 'paymentMethod'
    | 'roomType'
    | 'additionalServices'
    | 'mealType'
    | 'dateRange'
    | 'dateOrder'
    | 'promoCode'
    | 'floor'
    | 'floorSelected'
    | 'bookingResult'
    | 'needTransfer';
  operator: ConditionOperator;
  value: unknown;
  or?: Condition[]; // ← Для сложных условий (A или B)
}

/**
 * Типы действий (триггеров)
 */
export type ActionType =
  | 'galleryClick'
  | 'buttonClick'
  | 'formSubmit'
  | 'formFieldChange'
  | 'roomSelect'
  | 'roomOpen'
  | 'inventoryUse'
  | 'paymentSelect'
  | 'timer'
  | 'chatMessage'
  | 'achievement'
  | 'externalLink';

/**
 * Триггер действия
 */
export interface ActionTrigger {
  imageIndex?: number;
  coords?: { x1: number; y1: number; x2: number; y2: number };
  elementId?: string;
  roomId?: string;
  field?: string;
  formId?: string;
  source?: string;
}

/**
 * Данные для galleryClick action
 */
export interface GalleryActionData {
  type: 'toggle' | 'hint' | 'figurines' | 'artifact-find' | 'capcha-get' | 'bug-find';
  alternateImage?: string;
  coords?: { x1: number; y1: number; x2: number; y2: number };
  triggerCoords?: { x1: number; y1: number; x2: number; y2: number };
  message?: string;
  messageEn?: string;
  artefact?: string; // id артефакта
  bugId?: string; // id жука (bug-find): входит в счёт «найдено всех»
  closeToggle?: boolean; // bug-find: вернуть галерею-тоггл в закрытое состояние (штора)
  completionArtefact?: string; // bug-find: артефакт за сбор всех жуков
  completionMessage?: string; // bug-find: текст вместо message, когда жуки кончились
  completionMessageEn?: string;
  resetOnReentry?: boolean;
}

/**
 * Действие в шаге цепочки
 */
export interface ActionTransition {
  conditions?: Condition[];
  nextStep: string;
  params?: Record<string, unknown>;
  modal?: ModalConfig;
}

export interface Action {
  id: string;
  type: ActionType;
  trigger?: ActionTrigger; // ← Опционально (например для formSubmit)
  nextStep: string;
  params?: Record<string, unknown>; // ← Параметры для передачи в контекст
  galleryData?: GalleryActionData; // ← Данные для galleryClick (альтернатива galleryActions)
  blocked?: {
    conditions: Condition[];
    message: string;
    messageEn: string;
  };
  modal?: ModalConfig;
  transitions?: Record<string, ActionTransition>;
}

/**
 * Переходы из шага
 */
export interface Transitions {
  [key: string]: {
    // 'submit', 'cancel', 'success', 'fail', 'confirm', 'default'
    conditions?: Condition[];
    nextStep: string;
    params?: Record<string, unknown>;
    delay?: number; // ← Задержка перед переходом (в мс)
    effects?: Array<{
      type: 'consumeInventory';
      item: string;
    }>;
    modal?: ModalConfig;
  };
}

/**
 * Входные данные для шага (для UI)
 */
export interface StepInput {
  [key: string]: unknown;
}

/**
 * Шаг цепочки
 */
export interface ChainStep {
  id: string;
  step: number;
  conditions?: Condition[]; // ← Условия для входа на шаг
  input?: StepInput; // ← Данные для UI (показать/скрыть элементы)
  actions?: Action[]; // ← Триггеры (клики, выборы, отправки)
  transitions?: Transitions; // ← Куда идём после действия
  fallback?: { nextStep: string }; // ← Если условия не выполнены
  modal?: ModalConfig; // ← Модалка, которая должна открыться как часть перехода по цепочке
  nextStep?: string; // ← Куда идти после того, как модалка будет закрыта
  formConfig?: {
    initialStateId: string;
    conditionalStates?: Array<{
      condition: Condition[];
      stateId: string;
    }>;
  };
}

/**
 * Тип цепочки
 */
export type ChainType = 'standard' | 'custom';

/**
 * Цепочка шагов отеля
 */
export interface Chain {
  hotelId: number;
  type: ChainType;
  steps: Record<string, ChainStep>; // { hotelPage: {...}, bookingForm: {...} }
}

// ==================== СТАРЫЕ ТИПЫ (для обратной совместимости) ====================

export interface PromoCode {
  code: string;
  discount: number; // percentage
  description?: string;
  descriptionEn?: string;
}

export interface RoomType {
  value: string;
  label: string;
  labelEn: string;
  price: number;
  size: number;
  capacity: number;
  beds: string;
  bedsEn: string;
  amenities: string[];
  amenitiesEn: string[];
  image: string;
}

export interface MealType {
  value: string;
  label: string;
  labelEn: string;
  price: number;
  description?: string;
  descriptionEn?: string;
}

export interface FeedBack {
  id: number;
  author: string;
  text: string;
  textEn: string;
}

export interface LostAndFoundItem {
  id: string;
}

export interface Room {
  id: number;
  roomNumber: number | null;
  name: string;
  nameEn: string;
  price: number;
  size: number;
  capacity: number;
  beds: string;
  bedsEn: string;
  amenities: string[];
  amenitiesEn: string[];
  image: string;
  value?: string;
}

export interface GalleryImageAction {
  imageIndex: number;
  type: 'toggle' | 'hint' | 'figurines' | 'artifact-find' | 'capcha-get';
  alternateImage?: string;
  coords?: { x1: number; y1: number; x2: number; y2: number };
  message?: string;
  messageEn?: string;
  artefact?: string; // id артефакта
  capcha?: Captcha; // Капча для capcha-get действия
  actionChain?: LegacyActionChain;
  resetOnReentry?: boolean; // Сбрасывать прогресс при повторном входе
}
export interface InitialFlow {
  steps: string[];
  transitions: Record<string, string>;
}

// ==================== УСТАРЕВШИЕ ТИПЫ (для обратной совместимости) ====================
// Эти типы используются только в старых данных отелей и будут удалены после полной миграции

export type LegacyChainStep =
  | 'hotelPage'
  | 'roomCard'
  | 'bookingForm'
  | 'captcha'
  | 'floorSelect'
  | 'bookingConfirm'
  | 'bookingComplete'
  | 'prizeModal'
  | 'myBookingsPage'
  | 'gallery';

export interface LegacyTransitionCondition {
  requires?: {
    roomType?: string;
    roomTypes?: string[];
    mealType?: string;
    mealTypes?: string[];
    services?: string[];
    inventory?: string[];
    floor?: number;
    promoCode?: string;
  };
  alternative?: {
    step: LegacyChainStep;
    reason?: 'alien' | 'wrong' | 'blocked';
  };
}

export interface LegacyChainConfig {
  steps: LegacyChainStep[];
  transitions?: {
    [from: string]: LegacyTransitionCondition;
  };
}

export interface LegacyActionChain {
  steps: LegacyChainStep[];
}

export interface BookingFormDataConditions {
  conditionsNotDone: string;
  conditionsIsDone: string;
  afterReset: string;
  afterComeback: string;
  conditionType?: string;
}

export type LockedFormField =
  | 'guests'
  | 'rooms'
  | 'roomType'
  | 'mealType'
  | 'needTransfer'
  | 'checkInDate'
  | 'checkOutDate'
  | 'dateRange'
  | 'checkInTime'
  | 'selectedServices'
  | 'promoCode'
  | 'paymentMethod'
  | 'roomNumber';

export interface CaptchaItem {
  id: string;
  isCorrect: boolean;
  label: string;
  image: string;
  artifact?: string; // id артефакта: клик по item'у отдаёт артефакт в чемодан, выбор капчи не меняется
}

export interface Captcha {
  question: string;
  questionEn: string;
  items: CaptchaItem[];
  errorResponse: string;
  errorResponseEn: string;
  successResponse?: string;
  successResponseEn?: string;
  correctSequence?: Array<string | number>;
  alienQuestion?: string;
  alienQuestionEn?: string;
  alienItems?: CaptchaItem[];
  alienCorrectAnswers?: string[];
  humanCorrectAnswers?: string[];
}

export interface InitialBookingState {
  roomNumber?: string;
  roomNumberTemplate?: string; // e.g. '{floor}{suffix}'
  defaultFloor?: number;
  floorOptions?: number[];
  suffixByRoomType?: Record<string, string>;
  roomType?: string;
  guests?: number;
  rooms?: number;
  mealType?: string;
  needTransfer?: boolean;
  checkInDate?: string;
  checkOutDate?: string;
  checkInTime?: string;
  dateRange?: { from: string; to: string }; // Pre-set date range (YYYY-MM-DD)
  selectedServices?: string[];
  promoCode?: string;
  paymentMethod?: string;
  hasCoin?: boolean;
  lockedFields?: LockedFormField[];
}

// Временные данные формы бронирования
export interface TempBookingFormData {
  guests: number;
  rooms: number;
  roomType: string;
  checkInDate: string | null;
  checkOutDate: string | null;
  mealType: string;
  needTransfer: boolean;
  checkInTime: string;
  selectedServices: string[];
  promoCode?: string;
  paymentMethod?: 'cash' | 'card';
}

export interface Hotel {
  id: number;
  name: string;
  nameEn: string;
  stars: number;
  rating: number;
  price: number;
  slogan: string;
  sloganEn: string;
  description: string;
  descriptionEn: string;
  location: string;
  locationEn: string;
  commonFeedback: string;
  commonFeedbackEn: string;
  image: string;
  images: string[];
  galleryActions?: GalleryImageAction[]; // ← Устарело, используйте chain.steps.hotelPage.actions с galleryData
  amenities: Amenities;
  heart_tool_tip?: string;
  heart_tool_tipEn?: string;
  feedBacks: FeedBack[];
  lostandfaund: string[];
  rooms: Room[];
  roomTypes?: RoomType[];
  mealTypes?: MealType[];
  prize?: string;
  // Второй приз за good-end (например, деньги из номера №5 при ключе №5 в инвентаре)
  prizeExtra?: {
    artefact: string;
    conditions?: Condition[];
  };
  chatMassages?: string[];
  chatMassegesEn?: string[];
  noise?: string;
  endBookingMassege?: string;
  endBookingMassegeEn?: string;
  endAlienBookingMassege?: string;
  endAlienBookingMassegeEn?: string;
  endWrongBookingMassege?: string;
  endWrongBookingMassegeEn?: string;
  captcha?: Captcha;
  promoCodes?: PromoCode[];
  bookingStates?: { [id: string]: InitialBookingState };
  // Потеряшки отеля скрыты до прохождения (good-end бронирования): вместо списка — сообщение
  lostandfaundLocked?: boolean;
  lostandfaundLockedMessage?: string;
  lostandfaundLockedMessageEn?: string;
  // Устаревшие поля (для обратной совместимости)
  initialFlow?: InitialFlow;
  customBookingChain?: LegacyChainConfig;
}

export interface Artefact {
  id: string;
  name: string;
  nameEn: string;
  description?: string;
  descriptionEn?: string;
  image: string;
  hotelId?: string;
  caption?: string; // подпись при находке вместо стандартного «Вы нашли артефакт!»
  captionEn?: string;
}
