import { useRef } from "react";
import { RiFileExcel2Line } from "react-icons/ri";

function SubirExcel() {
  const fileInputRef = useRef(null);

  const handleButtonClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = null; // Permite volver a seleccionar el mismo archivo
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(
        `http://172.236.110.18:4070/api/importacion/excel`,
        {
          method: "POST",
          body: formData,
        }
      );
      const data = await response.json();
      console.log("Respuesta del backend:", data);
      // Aquí puedes mostrar el resultado en pantalla
    } catch (error) {
      console.error("Error al subir el archivo:", error);
    }
  };

  return (
    <div>
      <input
        type="file"
        accept=".xlsx,.xls"
        ref={fileInputRef}
        onChange={handleFileChange}
        style={{ display: "none" }}
      />
      <button
        onClick={handleButtonClick}
        className="bg-green-700 hover:bg-green-800 px-3 flex items-center gap-1 text-xs text-white rounded-lg h-10 shadow-sm cursor-pointer"
      >
        <RiFileExcel2Line className="size-3 text-white" />
        Seleccionar y subir Excel
      </button>
    </div>
  );
}

export default SubirExcel;