/* eslint-disable @typescript-eslint/no-explicit-any */
import { createContext, useContext, useState, type ReactNode } from "react";
import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from "axios";

interface AxiosContextType {
  axiosInstance: AxiosInstance;
  isLoading: boolean;
  error: string | null;
  get: <T = any>(url: string, config?: AxiosRequestConfig) => Promise<T>;
  post: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) => Promise<T>;
  put: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) => Promise<T>;
  delete: <T = any>(url: string, config?: AxiosRequestConfig) => Promise<T>;
  clearError: () => void;
}

// Crear el contexto
const AxiosContext = createContext<AxiosContextType | null>(null);

// Proveedor del contexto
export const AxiosProvider = ({ children }: { children: ReactNode }) => {
  const isLoading = false;
  const [error, setError] = useState<string | null>(null);

  // Crear instancia de Axios con configuración base
  const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
    timeout: 40000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  axiosInstance.interceptors.request.use(
    (config) => {
      setError(null);
      
      // Agregar token si existe
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      
      return config;
    },
    (error) => {
      setError('Error en la configuración de la petición');
      console.error('❌ Request Error:', error);
      return Promise.reject(error);
    }
  );

  // Interceptor de response (sin loading global)
  axiosInstance.interceptors.response.use(
    (response: AxiosResponse) => {
      return response;
    },
    (error) => {
      let errorMessage = 'Error desconocido';
      
      if (error.response) {
        // Error del servidor (4xx, 5xx)
        errorMessage = error.response.data?.message || `Error ${error.response.status}`;
        console.error(`❌ Response Error: ${error.response.status}`, error.response.data);
      } else if (error.request) {
        // Error de red
        errorMessage = 'Error de conexión - Verifique su conexión a internet';
        console.error('❌ Network Error:', error.request);
      } else {
        // Error de configuración
        errorMessage = error.message;
        console.error('❌ Config Error:', error.message);
      }
      
      setError(errorMessage);
      return Promise.reject(error);
    }
  );

  // Método GET
  const get = async <T = any>(url: string, config?: AxiosRequestConfig): Promise<T> => {
    try {
      const response = await axiosInstance.get(url, config);
      return response.data;
    } catch (error) {
      console.log(error)
      throw error;
    }
  };

  // Método POST
  const post = async <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
    try {
      const response = await axiosInstance.post(url, data, config);
      return response.data;
    } catch (error) {
      console.log(error)
      throw error;
    }
  };

  // Método PUT
  const put = async <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
    try {
      const response = await axiosInstance.put(url, data, config);
      return response.data;
    } catch (error) {
      console.log(error)
      throw error;
    }
  };

  // Método DELETE
  const deleteMethod = async <T = any>(url: string, config?: AxiosRequestConfig): Promise<T> => {
    try {
      const response = await axiosInstance.delete(url, config);
      return response.data;
    } catch (error) {
      console.log(error)
      throw error;
    }
  };

  // Limpiar error
  const clearError = () => {
    setError(null);
  };

  const value: AxiosContextType = {
    axiosInstance,
    isLoading,
    error,
    get,
    post,
    put,
    delete: deleteMethod,
    clearError,
  };

  return (
    <AxiosContext.Provider value={value}>
      {children}
    </AxiosContext.Provider>
  );
};

// Hook para usar el contexto
export const useAxios = (): AxiosContextType => {
  const context = useContext(AxiosContext);
  if (!context) {
    throw new Error("useAxios must be used within an AxiosProvider");
  }
  return context;
};

// Hook personalizado para peticiones con estado local independiente
export const useApiCall = () => {
  const { get, post, put, delete: deleteMethod } = useAxios();
  const [localLoading, setLocalLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const apiCall = async <T = any>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<T | null> => {
    setLocalLoading(true);
    setLocalError(null);

    try {
      let response: T;
      
      switch (method) {
        case 'GET':
          response = await get<T>(url, config);
          break;
        case 'POST':
          response = await post<T>(url, data, config);
          break;
        case 'PUT':
          response = await put<T>(url, data, config);
          break;
        case 'DELETE':
          response = await deleteMethod<T>(url, config);
          break;
        default:
          throw new Error(`Método ${method} no soportado`);
      }

      setLocalLoading(false);
      return response;
    } catch (error: any) {
      setLocalLoading(false);
      setLocalError(error.message || 'Error en la petición');
      return null;
    }
  };

  return {
    apiCall,
    isLoading: localLoading,
    error: localError,
    clearError: () => setLocalError(null),
  };
};

// Hook específico para requests independientes
export const useIndependentRequest = () => {
  const { axiosInstance } = useAxios();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const makeRequest = async <T = any>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<T | null> => {
    setIsLoading(true);
    setError(null);

    try {
      let response;
      switch (method) {
        case 'GET':
          response = await axiosInstance.get(url, config);
          break;
        case 'POST':
          response = await axiosInstance.post(url, data, config);
          break;
        case 'PUT':
          response = await axiosInstance.put(url, data, config);
          break;
        case 'DELETE':
          response = await axiosInstance.delete(url, config);
          break;
        default:
          throw new Error(`Método ${method} no soportado`);
      }
      
      setIsLoading(false);
      return response.data;
    } catch (error: any) {
      setIsLoading(false);
      const errorMessage = error.response?.data?.message || error.message || 'Error en la petición';
      setError(errorMessage);
      return null;
    }
  };

  // Métodos específicos para mayor comodidad
  const get = (url : string, config?: AxiosRequestConfig) => {
    makeRequest('GET', url, undefined, config);
  }
  
  const post = (url: string, data?: any, config?: AxiosRequestConfig) => {
    makeRequest('POST', url, data, config);
  }
  
  const put = (url: string, data?: any, config?: AxiosRequestConfig) => {
    makeRequest('PUT', url, data, config);
  }
  
  const deleteRequest = (url: string, config?: AxiosRequestConfig) => {
    makeRequest('DELETE', url, undefined, config);
  }

  return {
    get,
    post,
    put,
    delete: deleteRequest,
    isLoading,
    error,
    clearError: () => setError(null)
  };
};