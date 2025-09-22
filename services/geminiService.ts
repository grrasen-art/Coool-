
import { GoogleGenAI, Modality } from "@google/genai";
import { EditImageResult, AnimateImageResult } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const fileToGenerativePart = async (file: File) => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
  };
};

export const editImage = async (file: File, prompt: string): Promise<EditImageResult> => {
    const imagePart = await fileToGenerativePart(file);

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image-preview',
      contents: {
        parts: [
          imagePart,
          { text: prompt },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return {
          type: 'image',
          base64Image: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`,
        };
      }
    }
    
    throw new Error("Не удалось получить изображение от AI. Попробуйте другой запрос.");
};


export const animateImage = async (file: File, prompt: string, onProgress: (message: string) => void): Promise<AnimateImageResult> => {
    const base64EncodedDataPromise = new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
        reader.readAsDataURL(file);
    });
    const base64Data = await base64EncodedDataPromise;

    onProgress("Отправка запроса на создание видео...");
    let operation = await ai.models.generateVideos({
        model: 'veo-2.0-generate-001',
        prompt: prompt,
        image: {
            imageBytes: base64Data,
            mimeType: file.type,
        },
        config: {
            numberOfVideos: 1,
        }
    });

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        onProgress("Проверяем статус генерации...");
        operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) {
        throw new Error("Не удалось сгенерировать видео. Ссылка для скачивания отсутствует.");
    }
    
    onProgress("Видео сгенерировано! Загружаем...");
    // The video URL requires the API key to be appended for access
    const videoUrlWithKey = `${downloadLink}&key=${process.env.API_KEY}`;
    
    try {
        const videoResponse = await fetch(videoUrlWithKey);
        if (!videoResponse.ok) {
            throw new Error(`Ошибка загрузки видео: ${videoResponse.status} ${videoResponse.statusText}`);
        }
        const videoBlob = await videoResponse.blob();
        const objectUrl = URL.createObjectURL(videoBlob);
        
        return {
            type: 'video',
            videoUrl: objectUrl,
        };
    } catch (e) {
        console.error("Video fetch error:", e);
        if (e instanceof Error) {
            throw new Error(`Не удалось загрузить сгенерированное видео: ${e.message}`);
        }
        throw new Error("Не удалось загрузить сгенерированное видео. Проверьте сетевое соединение.");
    }
};