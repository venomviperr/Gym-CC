import { useQuery } from "@tanstack/react-query";

interface User {
  id: string;
  guildId: string;
  username: string;
  isAuthenticated: boolean;
}

export function useAuth() {
  const { data: user, isLoading, error } = useQuery<User>({
    queryKey: ["/api/auth/me"],
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  return {
    user,
    isLoading,
    isAuthenticated: user?.isAuthenticated ?? false,
    userId: user?.id,
    guildId: user?.guildId,
    username: user?.username,
    error,
  };
}