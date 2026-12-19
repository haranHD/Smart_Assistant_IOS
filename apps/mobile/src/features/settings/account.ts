import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { API_ROUTES, type PersonalProfile, type PlannerPreferences } from '@smart-note/contracts';
import { apiClient } from '@/services/api/client';
import type { ApiSuccessResponse } from '@smart-note/shared-types';
import { selectionAsync } from 'expo-haptics';
export const usePreferences = () =>
  useQuery({
    queryKey: ['preferences'],
    queryFn: async () =>
      (await apiClient.get<ApiSuccessResponse<PlannerPreferences>>(API_ROUTES.PREFERENCES)).data
        .data,
  });
export const useProfile = () =>
  useQuery({
    queryKey: ['profile'],
    queryFn: async () =>
      (await apiClient.get<ApiSuccessResponse<PersonalProfile>>(API_ROUTES.PROFILE)).data.data,
  });
function useUpdate<T extends { language: string }>(key: string, url: string) {
  const client = useQueryClient();
  return useMutation({
    scope: { id: 'settings' },
    mutationFn: async (changes: Partial<T>) =>
      (await apiClient.patch<ApiSuccessResponse<T>>(url, changes)).data.data,
    onSuccess: async (data) => {
      const other = key === 'preferences' ? 'profile' : 'preferences';
      await Promise.all([key, other].map((k) => client.cancelQueries({ queryKey: [k] })));
      client.setQueryData([key], data);
      client.setQueryData([other], (old?: T) =>
        old ? { ...old, language: data.language } : undefined,
      );
      void selectionAsync().catch(() => undefined);
      await client.invalidateQueries({ queryKey: [other] });
    },
  });
}
export const useUpdateProfile = () => useUpdate<PersonalProfile>('profile', API_ROUTES.PROFILE);
export const useUpdatePreferences = () =>
  useUpdate<PlannerPreferences>('preferences', API_ROUTES.PREFERENCES);
