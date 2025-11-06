import { useQuery } from "@tanstack/react-query";
import { apiService } from "@/services/api";

/**
 * Hook to check if the current user has access to a specific AI service
 */
export function useAIAccess(serviceId: string) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["ai-access", serviceId],
    queryFn: () => apiService.checkAIAccess(serviceId),
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  return {
    hasAccess: data?.hasAccess ?? false,
    isLoading,
    error,
  };
}

