import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getWishlist, saveWishlist } from '@/services/accountApi';
import { useCart } from '@/features/cart/context/useCart';

const wishlistKey = ['account', 'wishlist'];

export function useWishlist() {
  const queryClient = useQueryClient();
  const { showToast } = useCart();
  const [busyId, setBusyId] = useState('');
  const query = useQuery({
    queryKey: wishlistKey,
    queryFn: getWishlist,
    initialData: [],
  });
  const mutation = useMutation({
    mutationFn: saveWishlist,
    onSuccess: (saved) => {
      queryClient.setQueryData(wishlistKey, Array.isArray(saved) ? saved : undefined);
    },
    onError: (error) => showToast(error.message || 'This item could not be saved.'),
  });

  const toggle = useCallback(async (product) => {
    if (busyId || mutation.isPending) return;
    setBusyId(product.id);
    const alreadySaved = query.data.includes(product.id);
    const next = alreadySaved
      ? query.data.filter((id) => id !== product.id)
      : [...query.data, product.id];
    try {
      await mutation.mutateAsync(next);
      queryClient.setQueryData(wishlistKey, next);
      showToast(alreadySaved ? 'Removed from saved items' : 'Saved for later');
    } catch {
      return false;
    } finally {
      setBusyId('');
    }
    return true;
  }, [busyId, mutation, query.data, queryClient, showToast]);

  const isBusy = useCallback(
    (id) => busyId === id || mutation.isPending,
    [busyId, mutation.isPending],
  );

  return {
    ids: query.data,
    error: query.error,
    isLoading: query.isPending,
    isBusy,
    toggle,
  };
}
