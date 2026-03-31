/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postDataRequest, patchDataRequest, putDataRequest } from "../api/api";
import { useToast } from "./useToaster";

interface MutationParams {
  isEdit: boolean;
  isPatch?: boolean;
  postId?: boolean;
  endpoint: string;
  id?: string | number;
  data: any;
  invalidateKey?: string[];
}

interface HandleFormSubmitParams extends MutationParams {
  setLoadingGlobal: (loading: boolean) => void;
  onClose?: () => void;
  reset?: () => void;
}

export function useHandleFormSubmit() {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  
  const mutation = useMutation<unknown, Error, MutationParams>({
    mutationFn: async ({ isEdit, isPatch, postId, endpoint, id, data }: MutationParams) => {
        if(isPatch) {
          return await patchDataRequest(`${endpoint}/${id}`, data);
        } else if (isEdit) {
          return await putDataRequest(`${endpoint}/${id}`, data);
        } else {
          return await postDataRequest(`${endpoint}${postId ? `/${id}` : ""}`, data);
        }
    },
    onSuccess: (_, variables: MutationParams) => {
      const invalidateKey = variables.invalidateKey || ["crud", variables.endpoint];
      queryClient.invalidateQueries({ queryKey: invalidateKey });

      const isUpdating = variables.isEdit || variables.isPatch;

      addToast({
        title: isUpdating ? "Editado correctamente" : "Creado correctamente",
        message: isUpdating ? "Los cambios se han guardado con éxito." : "Dato creado con éxito.",
        variant: "success",
      });
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }, variables: MutationParams) => {
      console.error("Error en la solicitud:", error);

      const isUpdating = variables.isEdit || variables.isPatch;

      addToast({
        title: isUpdating ? "Error al editar" : "Error al crear",
        message: error?.response?.data?.message || "Revise la información e intente nuevamente.",
        variant: "destructive",
      });
    },
  });

  return async function handleFormSubmit({
    isEdit,
    isPatch,
    postId,
    endpoint,
    id,
    data,
    setLoadingGlobal,
    onClose,
    reset,
    invalidateKey,
  }: HandleFormSubmitParams) {
    try {
      setLoadingGlobal(true);
      await mutation.mutateAsync({ isEdit, isPatch, postId, endpoint, id, data, invalidateKey });

      if (onClose) onClose();
      if (reset) reset();
    } finally {
      setLoadingGlobal(false);
    }
  };
}
