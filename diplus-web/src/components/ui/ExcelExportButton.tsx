import React from 'react';
import { Button } from './button';
import * as XLSX from 'xlsx';
import { RiFileExcel2Line } from "react-icons/ri";

interface ExcelExportButtonProps<T = Record<string, unknown>> {
  data: T[];
  filename?: string;
  sheetName?: string;
  variant?: "destructive" | "outline" | "secondary" | "tertiary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
  children?: React.ReactNode;
  disabled?: boolean;
  iconColor?: string;
}

const ExcelExportButton = <T = Record<string, unknown>>({
  data,
  filename = 'export',
  sheetName = 'Datos',
  variant = 'outline',
  size = 'sm',
  className = '',
  children,
  disabled = false,
  iconColor
}: ExcelExportButtonProps<T>) => {
  const exportToExcel = () => {
    if (!data || data.length === 0) {
      alert('No hay datos para exportar');
      return;
    }

    try {
      const workbook = XLSX.utils.book_new();
      
      const worksheet = XLSX.utils.json_to_sheet(data);
      
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
      
      const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
      const finalFilename = `${filename}_${timestamp}.xlsx`;
      
      XLSX.writeFile(workbook, finalFilename);
    } catch (error) {
      console.error('Error al exportar a Excel:', error);
      alert('Error al exportar el archivo Excel');
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      className={`flex items-center gap-2 ${className}`}
      onClick={exportToExcel}
      disabled={disabled || !data || data.length === 0}
    >
      <RiFileExcel2Line size={16} color={iconColor || '#16971e'}/>
      {children || 'Exportar Excel'}
    </Button>
  );
};

export default ExcelExportButton;