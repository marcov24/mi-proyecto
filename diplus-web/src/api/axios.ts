import axios from 'axios';

// Configuración base de Axios
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4080',
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor para responses - manejar errores globalmente
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Manejar errores comunes
    if (error.response?.status === 401) {
      // Token expirado o no válido
      localStorage.removeItem('authToken');
      sessionStorage.removeItem('authToken');
      localStorage.removeItem('email');
      sessionStorage.removeItem('email');
      localStorage.removeItem('rememberMe');
      // Redirigir al login si es necesario
      // window.location.href = '/login';
    }

    if (error.response?.status === 403) {
      console.error('No tienes permisos para realizar esta acción');
    }

    if (error.response?.status >= 500) {
      console.error('Error del servidor');
    }

    return Promise.reject(error);
  }
);

export default api;