
import React, { useState, useCallback, useEffect } from 'react';
import { ActionMode, StyleOption, ProcessImageParams } from './types';
import { STYLES, VIDEO_GENERATION_MESSAGES, ART_MODELS } from './constants';
import { editImage, animateImage } from './services/geminiService';

import Header from './components/Header';
import Footer from './components/Footer';
import LoadingOverlay from './components/LoadingOverlay';

// Helper to provide more user-friendly error messages
const getFriendlyErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    if (message.includes('quota') || message.includes('limit')) {
      return 'Достигнут лимит запросов (квота). Бесплатный план Gemini API имеет ограничения. Пожалуйста, проверьте статус квоты.';
    }
    if (message.includes('api key') && (message.includes('invalid') || message.includes('not found'))) {
        return 'API-ключ недействителен или отсутствует. Убедитесь, что переменная окружения API_KEY настроена правильно.';
    }
    if (message.includes('invalid argument')) {
      return 'Неверный запрос к AI. Возможно, изображение имеет неподдерживаемый формат или промпт содержит недопустимые символы.';
    }
    return error.message;
  }
  return 'Произошла неизвестная ошибка.';
};


// Helper component to avoid re-rendering issues
const ResultPanel: React.FC<{
  type: 'image' | 'video' | null;
  src: string | null;
  title: string;
  isPlaceholder: boolean;
}> = ({ type, src, title, isPlaceholder }) => {
  return (
    <div className="bg-gray-800 rounded-xl flex flex-col items-center justify-center p-4 h-[50vh] md:h-full relative overflow-hidden">
      <h3 className="absolute top-4 left-4 text-lg font-bold text-gray-400 bg-gray-900/50 px-3 py-1 rounded-lg">{title}</h3>
      {isPlaceholder && (
        <div className="text-center text-gray-500">
            <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            <p className="mt-2">{title}</p>
        </div>
      )}
      {type === 'image' && src && <img src={src} alt={title} className="max-w-full max-h-full object-contain rounded-md" />}
      {type === 'video' && src && <video src={src} controls autoPlay loop className="max-w-full max-h-full object-contain rounded-md" />}
      {src && (
         <a href={src} download={`coool-result.${type === 'video' ? 'mp4' : 'png'}`} className="absolute bottom-4 right-4 bg-cyan-500 text-white py-2 px-4 rounded-lg hover:bg-cyan-600 transition-colors duration-200">
            Скачать
        </a>
      )}
    </div>
  );
};


const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<File | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  const [result, setResult] = useState<{ type: 'image' | 'video'; url: string } | null>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Обработка...');
  const [error, setError] = useState<string | null>(null);
  
  const [mode, setMode] = useState<ActionMode>(ActionMode.RESTORE);
  const [selectedStyleId, setSelectedStyleId] = useState<string>(STYLES[0].id);
  const [animationPrompt, setAnimationPrompt] = useState('animate this image with subtle motion, like wind in the trees and flowing water.');
  const [colorizePrompt, setColorizePrompt] = useState('');
  const [restorePrompt, setRestorePrompt] = useState('');
  const [selectedArtModelId, setSelectedArtModelId] = useState<string>(ART_MODELS[0].id);


  useEffect(() => {
    // FIX: Replaced NodeJS.Timeout with ReturnType<typeof setInterval> for browser compatibility.
    let interval: ReturnType<typeof setInterval>;
    if (isLoading && mode === ActionMode.ANIMATE) {
      let messageIndex = 0;
      setLoadingMessage(VIDEO_GENERATION_MESSAGES[messageIndex]);
      interval = setInterval(() => {
        messageIndex = (messageIndex + 1) % VIDEO_GENERATION_MESSAGES.length;
        setLoadingMessage(VIDEO_GENERATION_MESSAGES[messageIndex]);
      }, 5000);
    }
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isLoading, mode]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setOriginalImage(file);
      setOriginalImageUrl(URL.createObjectURL(file));
      setResult(null);
      setError(null);
    }
  };

  const processImage = useCallback(async () => {
    if (!originalImage) {
      setError("Пожалуйста, сначала загрузите изображение.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setResult(null);

    let prompt = '';
    switch (mode) {
      case ActionMode.RESTORE:
        prompt = `restore this old photo, fix scratches, tears, and improve the quality and sharpness without changing the content. ${restorePrompt ? `Specific instructions: ${restorePrompt}`: ''}`;
        break;
      case ActionMode.COLORIZE:
        prompt = `colorize this black and white photo with realistic and natural colors. ${colorizePrompt ? `Specific instructions: ${colorizePrompt}` : ''}`;
        break;
      case ActionMode.STYLIZE:
        const style = STYLES.find(s => s.id === selectedStyleId);
        const model = ART_MODELS.find(m => m.id === selectedArtModelId);
        prompt = `${style?.prompt || "enhance this image."} ${model?.prompt || ''}`.trim();
        break;
      case ActionMode.ANIMATE:
        try {
          const result = await animateImage(originalImage, animationPrompt, setLoadingMessage);
          setResult({ type: 'video', url: result.videoUrl });
        } catch (e) {
          setError(getFriendlyErrorMessage(e));
        } finally {
          setIsLoading(false);
        }
        return;
    }

    try {
      const result = await editImage(originalImage, prompt);
      setResult({ type: 'image', url: result.base64Image });
    } catch (e) {
      setError(getFriendlyErrorMessage(e));
    } finally {
      setIsLoading(false);
    }
  }, [originalImage, mode, selectedStyleId, animationPrompt, colorizePrompt, selectedArtModelId, restorePrompt]);

  const renderControls = () => {
    if (mode === ActionMode.RESTORE) {
      return (
          <div className="mt-4">
              <label htmlFor="restore-prompt" className="block text-sm font-medium text-gray-400 mb-2">Опишите детали восстановления</label>
              <textarea
                  id="restore-prompt"
                  value={restorePrompt}
                  onChange={(e) => setRestorePrompt(e.target.value)}
                  rows={3}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-cyan-500 focus:border-cyan-500"
                  placeholder="Например: уберите царапины, сделайте лицо четче"
              />
          </div>
      )
    }
    if (mode === ActionMode.COLORIZE) {
      return (
          <div className="mt-4">
              <label htmlFor="colorize-prompt" className="block text-sm font-medium text-gray-400 mb-2">Опишите желаемую колоризацию</label>
              <textarea
                  id="colorize-prompt"
                  value={colorizePrompt}
                  onChange={(e) => setColorizePrompt(e.target.value)}
                  rows={3}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-cyan-500 focus:border-cyan-500"
                  placeholder="Например: красное платье, синее небо"
              />
          </div>
      )
    }
    if (mode === ActionMode.STYLIZE) {
      return (
        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="style-select" className="block text-sm font-medium text-gray-400 mb-2">Выберите стиль</label>
            <select
              id="style-select"
              value={selectedStyleId}
              onChange={(e) => setSelectedStyleId(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-cyan-500 focus:border-cyan-500"
            >
              {STYLES.map(style => (
                <option key={style.id} value={style.id}>{style.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="model-select" className="block text-sm font-medium text-gray-400 mb-2">Выберите модель</label>
            <select
              id="model-select"
              value={selectedArtModelId}
              onChange={(e) => setSelectedArtModelId(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-cyan-500 focus:border-cyan-500"
            >
              {ART_MODELS.map(model => (
                <option key={model.id} value={model.id}>{model.name}</option>
              ))}
            </select>
          </div>
        </div>
      );
    }
    if (mode === ActionMode.ANIMATE) {
        return (
            <div className="mt-4">
                <label htmlFor="animation-prompt" className="block text-sm font-medium text-gray-400 mb-2">Опишите анимацию</label>
                <textarea
                    id="animation-prompt"
                    value={animationPrompt}
                    onChange={(e) => setAnimationPrompt(e.target.value)}
                    rows={3}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-cyan-500 focus:border-cyan-500"
                    placeholder="Например: легкое движение облаков и колыхание травы"
                />
            </div>
        )
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto p-4 md:p-8 flex flex-col">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 flex-grow">
          {/* Controls Column */}
          <div className="md:col-span-1 bg-gray-800/50 p-6 rounded-2xl border border-gray-700 flex flex-col">
            <h2 className="text-xl font-semibold mb-4 text-cyan-400">Панель управления</h2>
            
            <div>
              <label htmlFor="file-upload" className="w-full cursor-pointer bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-4 rounded-lg inline-flex items-center justify-center transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                <span>{originalImage ? 'Изменить изображение' : 'Загрузить изображение'}</span>
              </label>
              <input id="file-upload" type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
              {originalImage && <p className="text-sm text-gray-400 mt-2 truncate">Выбрано: {originalImage.name}</p>}
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-400 mb-2">Выберите действие</label>
              <div className="grid grid-cols-2 gap-2">
                {(Object.values(ActionMode)).map((action) => (
                  <button
                    key={action}
                    onClick={() => setMode(action)}
                    className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-cyan-500 ${
                      mode === action ? 'bg-cyan-500 text-white shadow-lg' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {action}
                  </button>
                ))}
              </div>
            </div>

            {renderControls()}
            
            <div className="mt-auto pt-6">
              <button
                onClick={processImage}
                disabled={!originalImage || isLoading}
                className="w-full bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-bold py-3 px-4 rounded-lg hover:from-cyan-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 shadow-lg"
              >
                {isLoading ? 'Генерация...' : 'Запустить магию'}
              </button>
              {error && (
                <div className="text-red-400 mt-4 text-sm text-center">
                  <p>{error}</p>
                  {(error.includes('квот') || error.includes('лимит')) && (
                    <a
                      href="https://aistudio.google.com/app/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-red-300"
                    >
                      Проверить в Google AI Studio
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Results Column */}
          <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-8 relative">
            {isLoading && <LoadingOverlay message={loadingMessage} />}
            <ResultPanel type="image" src={originalImageUrl} title="Оригинал" isPlaceholder={!originalImageUrl} />
            <ResultPanel type={result?.type || null} src={result?.url || null} title="Результат" isPlaceholder={!result} />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default App;
