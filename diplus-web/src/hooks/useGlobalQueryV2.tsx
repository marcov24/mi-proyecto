/* eslint-disable @typescript-eslint/no-explicit-any */
import { getDataRequest, postDataRequest } from "../api/api";
import type { UseQueryOptions, UseMutationOptions } from "@tanstack/react-query";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

interface Sortable {
  updatedAt: string;
}

export function useFetchData<TQueryData = any, TData = TQueryData>(
  queryKey: string,
  endpoint: string,
  filters = "",
  options?: Partial<
    UseQueryOptions<TQueryData, Error, TData, readonly unknown[]>
  >
) {
  return useQuery<TQueryData, Error, TData>({
    queryKey: ["crud", queryKey, { filters }],
    queryFn: async () => {
      const response = await getDataRequest(`${endpoint}?${filters}`);
      return response.data as TQueryData;
    },
    staleTime: Infinity,
    refetchOnReconnect: true,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    retry: 1,
    retryDelay: 2000,

    select: (raw: any) => {
      if (Array.isArray(raw)) {
        const sorted = (raw as Sortable[]).sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
        return options?.select ? options.select(sorted as any) : (sorted as any);
      }
      if (raw && typeof raw === 'object' && Array.isArray(raw.data)) {
        const sortedArray = (raw.data as Sortable[]).sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
        const processed = { ...raw, data: sortedArray };
        return options?.select ? options.select(processed as any) : processed;
      }
      return options?.select ? options.select(raw as TQueryData) as TData : (raw as unknown as TData);
    },

    ...(options || {}),
  });
}

export function useCreateData<TData = any, TVariables = any>(
  endpoint: string,
  options?: Partial<UseMutationOptions<TData, Error, TVariables>>
) {
  const queryClient = useQueryClient();

  return useMutation<TData, Error, TVariables>({
    mutationFn: async (data: TVariables) => {
      const response = await postDataRequest(endpoint, data);
      return response.data as TData;
    },
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({
        queryKey: ["crud"]
      });

      if (options?.onSuccess) {
        options.onSuccess(data, variables, context);
      }
    },
    retry: 1,
    retryDelay: 2000,
    ...(options || {}),
  });
}


// export function useFetchInfinityScroll(
//   queryKey: string,
//   endpoint: string,
//   limit = 20,
//   filters = ""
// ) {
//   return useInfiniteQuery({
//     queryKey: ["crud",queryKey],
//     queryFn: async ({ pageParam = 1 }) => {
//       const response = await getDataRequest(`${endpoint}?page=${pageParam}&limit=${limit}&${filters}`);
//       return response;
//     },
//     getNextPageParam: (lastPage : any) => {
//       return lastPage.data.page < lastPage.data.total_pages ? lastPage.data.page + 1 : undefined;
//     },
//     cacheTime: Infinity,
//     staleTime: Infinity,
//     refetchOnReconnect: true,
//     refetchOnMount: false,
//     refetchOnWindowFocus: false,
//     retry: 1,
//     retryDelay: 2000,
//     select: (data) => {
//       // Aquí aplanamos los datos correctamente con el doble `.data`
//       return data.pages.map(page => page.data.data).flat() || [];
//     },
//   });
// }
