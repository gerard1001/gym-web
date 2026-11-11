'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authKeys } from '@/features/auth/keys';

import { tenantApi } from './api';
import { tenantKeys } from './keys';

export { tenantKeys };

/** The current gym's full settings (GET /tenant). */
export function useTenantSettings() {
  return useQuery({ queryKey: tenantKeys.settings(), queryFn: tenantApi.get });
}

export function useUpdateTenant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: tenantApi.update,
    onSuccess: (settings) => {
      qc.setQueryData(tenantKeys.settings(), settings);
      // name/address/currency also appear in /auth/me
      void qc.invalidateQueries({ queryKey: authKeys.me() });
    },
  });
}
