import { StyleOption } from './types';

export const STYLES: StyleOption[] = [
  { id: 'none', name: 'По умолчанию', prompt: 'Enhance this image with better lighting and details.' },
  { id: 'van-gogh', name: 'Ван Гог', prompt: 'Recreate this image in the style of Vincent van Gogh\'s Starry Night, with swirling brushstrokes and vibrant colors.' },
  { id: 'cyberpunk', name: 'Киберпанк', prompt: 'Transform this image into a cyberpunk scene, with neon lights, futuristic elements, and a gritty, high-tech atmosphere.' },
  { id: 'anime', name: 'Аниме', prompt: 'Redraw this image in a modern Japanese anime style, with clean lines, expressive eyes, and vibrant cell shading.' },
  { id: 'watercolor', name: 'Акварель', prompt: 'Convert this image into a soft and delicate watercolor painting, with bleeding colors and a textured paper look.' },
  { id: 'fantasy', name: 'Фэнтези', prompt: 'Turn this image into a piece of epic fantasy art, with magical elements, dramatic lighting, and an ethereal quality.' },
  { id: 'pixel-art', name: 'Пиксель-арт', prompt: 'Recreate this image as detailed 16-bit pixel art, like a classic video game.' },
];

export const ART_MODELS: StyleOption[] = [
  { id: 'default', name: 'Стандартная', prompt: '' },
  { id: 'detailed', name: 'Детализированная', prompt: 'with a high level of detail and sharp focus.' },
  { id: 'expressive', name: 'Экспрессивная', prompt: 'with expressive and visible brushstrokes.' },
  { id: 'minimalist', name: 'Минималистичная', prompt: 'in a minimalist style with simplified forms and a limited color palette.' },
];

export const VIDEO_GENERATION_MESSAGES = [
    "Пробуждаем искусственный интеллект...",
    "Начинаем синтез видео...",
    "ИИ рисует первый кадр...",
    "Обрабатываем временные потоки...",
    "Генерация может занять несколько минут. Не закрывайте вкладку.",
    "Собираем пиксели в единое целое...",
    "Добавляем немного магии...",
    "Калибруем цвета и свет...",
    "Почти готово, наводим последний блеск...",
];