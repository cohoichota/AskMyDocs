import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

export function useSession() {
  const queryClient = useQueryClient();

  const getSessionsQuery = useQuery({
    queryKey: ['sessions'],
    queryFn: async () => {
      const res = await api.get('/sessions');
      return res.data.sessions;
    }
  });

  const createSessionMutation = useMutation({
    mutationFn: async ({ title, documentIds, model }: { title?: string, documentIds?: string[], model?: string }) => {
      const res = await api.post('/sessions', { title, documentIds, model });
      return res.data.session;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    }
  });

  const updateSessionModelMutation = useMutation({
    mutationFn: async ({ id, model }: { id: string, model: string }) => {
      const res = await api.patch(`/sessions/${id}/model`, { model });
      return res.data.session;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    }
  });

  const deleteSessionMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/sessions/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    }
  });

  return {
    sessions: getSessionsQuery.data || [],
    isLoading: getSessionsQuery.isLoading,
    createSession: createSessionMutation.mutateAsync,
    updateSessionModel: updateSessionModelMutation.mutateAsync,
    deleteSession: deleteSessionMutation.mutate
  };
}
