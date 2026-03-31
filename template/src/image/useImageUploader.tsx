// ruta: src/hooks/useImageUploader.tsx
import { useState, useCallback } from "react";
import { postUploadImage } from "../api/api";

interface ImageFile {
  file: File;
  previewUrl: string;
  name: string;
  size: number;
  type: string;
}

interface UseImageUploader {
  uploadedFile: ImageFile | null;
  fileUrl: string | null;
  isUpLoading: boolean;
  error: string | null;
  handleFileUpload: (onSuccess?: (data: string) => void) => Promise<void>;
  handleFileSelect: (file: File) => void;
  removeFile: () => void;
};

export const useImageUploader = () : UseImageUploader => {
  const [uploadedFile, setUploadedFile] = useState<ImageFile | null>(null);
  const [isUpLoading, setIsUpLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateFile = useCallback((file: File) => {
    if (file.type !== 'application/pdf') {
      return 'El archivo debe ser un pdf';
    }
    
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return 'El archivo es muy grande.'
    };

    return null;
  }, []);

  const processFile = useCallback((file: File) => {
    setError(null);

    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const previewUrl = e.target?.result as string;
      setUploadedFile({
        file,
        previewUrl,
        name: file.name,
        size: file.size,
        type: file.type,
      });
    };
    reader.readAsDataURL(file);
  }, [validateFile]);

  const handleFileSelect = useCallback((file: File) => {
    processFile(file);
  }, [processFile]);

  const removeFile = useCallback(() => {
    setUploadedFile(null);
    setError(null);
  }, []);

  const handleFileUpload = useCallback(async (
    onSuccess?: (data: string) => void
  ) => {
    if (!uploadedFile) return null;

    setIsUpLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("pdf", uploadedFile.file);

      const response = await postUploadImage('cut_image', formData);

      if (onSuccess && typeof onSuccess === 'function') {
        onSuccess(response);
      }
      
      setIsUpLoading(false);
      console.log('Respuesta de la subida:', response);
      return response;
    } catch (err) {
      console.log('Error al subir la imagen:', err);
      // setError('Error al subir la imagen');
      return null;
    } finally {
      setIsUpLoading(false);
    }
  }, [uploadedFile]);

  return {
    uploadedFile,
    fileUrl: uploadedFile ? uploadedFile.previewUrl : null,
    isUpLoading,
    error,
    handleFileUpload,
    handleFileSelect,
    removeFile,
  };
};
