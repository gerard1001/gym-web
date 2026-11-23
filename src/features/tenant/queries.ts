'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authKeys } from '@/features/auth/keys';
import { refreshPublicSite } from '@/features/public/actions';
import { messagingKeys } from '@/features/messaging/keys';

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
    onSuccess: (settings, input) => {
      qc.setQueryData(tenantKeys.settings(), settings);
      // name, address, location and hours are on the public site too
      void refreshPublicSite();
      // the template lists default to the gym's language
      if (input.defaultLanguage) void qc.invalidateQueries({ queryKey: messagingKeys.templates() });
      // name/address/currency also appear in /auth/me
      void qc.invalidateQueries({ queryKey: authKeys.me() });
    },
  });
}

/** Logo / cover image upload and removal; the server returns the updated settings. */
export function useTenantImages() {
  const qc = useQueryClient();
  const onSuccess = (settings: Awaited<ReturnType<typeof tenantApi.get>>) => {
    qc.setQueryData(tenantKeys.settings(), settings);
    void qc.invalidateQueries({ queryKey: authKeys.me() }); // logoUrl is in /auth/me
    void refreshPublicSite(); // the logo and cover are on the public gym page and cards
  };
  return {
    uploadLogo: useMutation({ mutationFn: tenantApi.uploadLogo, onSuccess }),
    removeLogo: useMutation({ mutationFn: tenantApi.removeLogo, onSuccess }),
    uploadCover: useMutation({ mutationFn: tenantApi.uploadCover, onSuccess }),
    removeCover: useMutation({ mutationFn: tenantApi.removeCover, onSuccess }),
  };
}
