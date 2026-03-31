// ruta: src/components/Configuration/UploaderImage/ImageUploader.tsx
import React, { useRef, useState, useContext } from "react";
import { GlobalConfigContext } from "@/context/ConfigurationContext";
import { useImageUploader } from "@/hooks/useImageUploader";
import { useHandleFormSubmit } from "@/hooks/useMutation";
import { ImageDragDrop } from "./ImageDragDrop";
import { Button } from "@/components/ui/button";
import IconMore from "@/icons/IconMore";
import { MineralChargeModal } from "../Modal/MineralChargeModal";

export const ImageUploader = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showDragDrop, setShowDragDrop] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const {
    uploadedFile,
    isUpLoading,
    error,
    handleFileUpload: uploadFile,
    handleFileSelect,
    removeFile,
  } = useImageUploader();

  const handleFormSubmit = useHandleFormSubmit();
  const globalConfigData = useContext(GlobalConfigContext);

  const handleButtonClick = () => {
    setShowDragDrop(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragDropFileSelect = (file: File) => {
    handleFileSelect(file);
  };

  const handleCloseDragDrop = () => {
    setShowDragDrop(false);
  };

  const clearFile = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    removeFile();
  };

  return (
    <div className="h-full w-full flex flex-col justify-start p-4 gap-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleFileChange}
        className="hidden"
      />
      <div>
        <div className="flex flex-wrap gap-2 justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold leading-6">
                Cambiar imagen
              </h1>
            </div>
            <p className="text-zinc-400 text-xs">
              Cambia la imagen del mapa.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleButtonClick}
              className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors flex items-center gap-2 font-medium"
            >
              Importar imagen
            </Button>
          </div>
        </div>
      </div>
      <ImageDragDrop
        isVisible={showDragDrop}
        onFileSelect={handleDragDropFileSelect}
        onClose={handleCloseDragDrop}
      />
      {error && (
        <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-md">
          {error}
        </div>
      )}
      {uploadedFile && (
        <div className="p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p>{uploadedFile.name}</p>
              {isUpLoading && (
                <p className="text-sm text-blue-600 flex items-center gap-2">
                  <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                  Subiendo imagen...
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => uploadFile((data) => {
                  const imageUrl = data?.url || "";
                  if (!imageUrl) return;

                  let existingImage = null;
                  if (Array.isArray(globalConfigData?.imagen)) {
                    existingImage = globalConfigData.imagen.find(
                      (item) => item.type === "imagen" && item.isActive
                    );
                  }

                  const payload = {
                    type: "imagen",
                    key: "map_image",
                    value: String(imageUrl),
                    valueType: "string",
                  };

                  if (existingImage) {
                    handleFormSubmit({
                      isEdit: true,
                      isPatch: true,
                      endpoint: `system-config/${existingImage.id}`,
                      data: payload,
                      setLoadingGlobal: () => {},
                      onClose: () => {
                        setShowDragDrop(false);
                        removeFile();
                      },
                    })
                  } else {
                    handleFormSubmit({
                      isEdit: false,
                      isPatch: false,
                      endpoint: "system-config",
                      data: payload,
                      setLoadingGlobal: () => {},
                      onClose: () => {
                        setShowDragDrop(false);
                        removeFile();
                      }
                    });
                  }
                })}
                disabled={isUpLoading || !uploadedFile}
                className="px-3 py-2 bg-primary text-white rounded-md hover:bg-primary-dark disabled:bg-gray-400 transition-colors text-sm"
              >
                {isUpLoading ? 'Subiendo imagen...' : 'Subir imagen'}
              </button>
              <button
                onClick={clearFile}
                disabled={isUpLoading}
                className="px-3 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:bg-gray-400 transition-colors text-sm"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2 justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold leading-6">
              Agregar nuevo campo
            </h1>
          </div>
          <p className="text-zinc-400 text-xs">
            Añadir un nuevo campo a la configuración.
          </p>
        </div>
        <div>
          <Button
            disabled={false}
            onClick={() => setDialogOpen(true)}
            className="w-fit"
          >
            <IconMore className="w-5 h-5 fill-white" />
            Añadir nuevo
          </Button>
        </div>
      </div>
      
      <MineralChargeModal
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
        isEdit={false}
      />
    </div>
  );
};
