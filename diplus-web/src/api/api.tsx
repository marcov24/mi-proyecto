import axios from "axios";
import authApi from "./axios";

// Login
export const loginRequest = async (data: any) =>
  authApi.post("api/v1/auth/verify-login", data);

// Obtener datos
export const getDataRequest = (endpoint: string, config: any = {}) => authApi.get(`api/${endpoint}`, config);

// Postear datos
export const postDataRequest = (endpoint: string, data: any) =>
  authApi.post(`api/${endpoint}`, data);

// Actualizar datos (PUT)
export const putDataRequest = (endpoint: string, data: any) =>
  authApi.put(`api/${endpoint}`, data);

// Actualizar datos (PATCH)
export const patchDataRequest = (endpoint: string, data: any) =>
  authApi.patch(`api/${endpoint}`, data);

// Eliminar datos
export const deleteDataRequest = (endpoint: string) => authApi.delete(`api/${endpoint}`);

// Obtener datos Dashboard
export const getDataGraphicRequest = async (endpoint: string) => {
  const response = await authApi.get(`api/${endpoint}`);
  return response.data;
};

export const postUploadImage = async (formData: FormData) => {
  console.log("Subiendo imagen");
  const response = await axios.post(`${import.meta.env.VITE_URL_API_IMAGE}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;

};
