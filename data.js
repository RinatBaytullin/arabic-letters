const letters = [
  { letter: 'ا', name: 'Алиф', initial: 'ا', medial: 'ـا', final: 'ـا' },
  { letter: 'ب', name: 'Ба', initial: 'بـ', medial: 'ـبـ', final: 'ـب' },
  { letter: 'ت', name: 'Та', initial: 'تـ', medial: 'ـتـ', final: 'ـت' },
  { letter: 'ث', name: 'Са', initial: 'ثـ', medial: 'ـثـ', final: 'ـث' },
  { letter: 'ج', name: 'Джим', initial: 'جـ', medial: 'ـجـ', final: 'ـج' },
  { letter: 'ح', name: 'Ха', initial: 'حـ', medial: 'ـحـ', final: 'ـح' },
  { letter: 'خ', name: 'Хо', initial: 'خـ', medial: 'ـخـ', final: 'ـخ' },
  { letter: 'د', name: 'Даль', initial: 'د', medial: 'ـد', final: 'ـد' },
  { letter: 'ذ', name: 'Заль', initial: 'ذ', medial: 'ـذ', final: 'ـذ' },
  { letter: 'ر', name: 'Ра', initial: 'ر', medial: 'ـر', final: 'ـر' },
  { letter: 'ز', name: 'Зайн', initial: 'ز', medial: 'ـز', final: 'ـز' },
  { letter: 'س', name: 'Син', initial: 'سـ', medial: 'ـسـ', final: 'ـس' },
  { letter: 'ش', name: 'Шин', initial: 'شـ', medial: 'ـشـ', final: 'ـش' },
  { letter: 'ص', name: 'Сод', initial: 'صـ', medial: 'ـصـ', final: 'ـص' },
  { letter: 'ض', name: 'Дод', initial: 'ضـ', medial: 'ـضـ', final: 'ـض' },
  { letter: 'ط', name: 'То', initial: 'طـ', medial: 'ـطـ', final: 'ـط' },
  { letter: 'ظ', name: 'Зо', initial: 'ظـ', medial: 'ـظـ', final: 'ـظ' },
  { letter: 'ع', name: 'Айн', initial: 'عـ', medial: 'ـعـ', final: 'ـع' },
  { letter: 'غ', name: 'Гайн', initial: 'غـ', medial: 'ـغـ', final: 'ـغ' },
  { letter: 'ف', name: 'Фа', initial: 'فـ', medial: 'ـفـ', final: 'ـف' },
  { letter: 'ق', name: 'Каф', initial: 'قـ', medial: 'ـقـ', final: 'ـق' },
  { letter: 'ك', name: 'Кяф', initial: 'كـ', medial: 'ـكـ', final: 'ـك' },
  { letter: 'ل', name: 'Лям', initial: 'لـ', medial: 'ـلـ', final: 'ـل' },
  { letter: 'م', name: 'Мим', initial: 'مـ', medial: 'ـمـ', final: 'ـم' },
  { letter: 'ن', name: 'Нун', initial: 'نـ', medial: 'ـنـ', final: 'ـن' },
  { letter: 'ه', name: 'Ха лёгкая', initial: 'هـ', medial: 'ـهـ', final: 'ـه' },
  { letter: 'و', name: 'Уау', initial: 'و', medial: 'ـو', final: 'ـو' },
  { letter: 'ي', name: 'Йа', initial: 'يـ', medial: 'ـيـ', final: 'ـي' }
];

const words = [
  { word: 'باب', translation: 'дверь' },
  { word: 'بيت', translation: 'дом' },
  { word: 'كتاب', translation: 'книга' },
  { word: 'قلم', translation: 'ручка' },
  { word: 'شمس', translation: 'солнце' },
  { word: 'قمر', translation: 'луна' },
  { word: 'ماء', translation: 'вода' },
  { word: 'خبز', translation: 'хлеб' },
  { word: 'مسجد', translation: 'мечеть' },
  { word: 'مدرسة', translation: 'школа' }
];

// Similar letters in the order specified for the lessons.
const SIMILAR_GROUPS = [
  ['ب', 'ت', 'ث', 'ن', 'ي'],
  ['ج', 'ح', 'خ'],
  ['د', 'ذ'],
  ['ر', 'ز'],
  ['س', 'ش'],
  ['ص', 'ض'],
  ['ط', 'ظ'],
  ['ع', 'غ'],
  ['ف', 'ق']
];
