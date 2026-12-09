import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@clerk/expo';

export type AppRole = 'developer' | 'standard';

export interface MeResponse {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  role: AppRole;
  permissions: {
    canTrade: boolean;
    canManageStrategies: boolean;
    canEditWatchlist: boolean;
    canRunInsights: boolean;
    canManageUsers: boolean;
  };
}

export function useMe() {
  const { isSignedIn, isLoaded, getToken } = useAuth();

  const query = useQuery<MeResponse>({
    queryKey: ['/api/me'],
    queryFn: async () => {
      const token = await getToken();
      const base = process.env.EXPO_PUBLIC_DOMAIN
        ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
        : '';
      const res = await fetch(`${base}/api/me`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Failed to load user profile');
      return res.json() as Promise<MeResponse>;
    },
    enabled: Boolean(isLoaded && isSignedIn),
    staleTime: 30_000,
  });

  return {
    me: query.data,
    isLoading: !isLoaded || (Boolean(isSignedIn) && query.isLoading),
    isDeveloper: query.data?.role === 'developer',
    isStandard: query.data?.role === 'standard',
  };
}
