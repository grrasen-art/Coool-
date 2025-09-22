export enum ActionMode {
  RESTORE = 'Восстановить',
  COLORIZE = 'Колоризация',
  STYLIZE = 'Стилизация',
  ANIMATE = 'Анимация',
}

export interface StyleOption {
  id: string;
  name: string;
  prompt: string;
}

export interface ProcessImageParams {
  file: File;
  mode: ActionMode;
  styleId?: string;
  animationPrompt?: string;
}

export interface EditImageResult {
  type: 'image';
  base64Image: string;
}

export interface AnimateImageResult {
  type: 'video';
  videoUrl: string;
}