'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { bindContinueWatchingSyncLifecycle } from '@/features/watch/lib/continue-watching-sync';
import { queryKeys } from '@/lib/query/keys';

import { tStatic } from '@/i18n/t';
import { toast } from '@/lib/toast';

export function AuthQueryBridge() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    const unbind = bindContinueWatchingSyncLifecycle();
    const failed = () => toast.error(tStatic('watch.progressLocal'));
    window.addEventListener('waySyncFailed', failed);
    return () => {
      unbind();
      window.removeEventListener('waySyncFailed', failed);
    };
  }, []);

  useEffect(() => {
    if (!user) {
      queryClient.removeQueries({ queryKey: queryKeys.favorites });
      return;
    }
  }, [user, queryClient]);

  return null;
}
