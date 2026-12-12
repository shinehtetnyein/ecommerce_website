import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAppDispatch, useAppSelector } from '../../../hooks/useAppDispatch';
import type { DeliveryMethod } from '../../../types';
import { setCartSummary } from '../cartSlice';
import { cartService } from '../services/cartService';

export const CART_QUERY_KEY = ['cart'] as const;

export function useCart(deliveryMethod: DeliveryMethod = 'standard', promoCode = '') {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const summary = useAppSelector((state) => state.cart.summary);

  const cartQuery = useQuery({
    queryKey: [...CART_QUERY_KEY, deliveryMethod, promoCode],
    queryFn: async () => {
      const data = await cartService.getCart(deliveryMethod, promoCode);
      dispatch(setCartSummary(data));
      return data;
    },
    enabled: false,
  });

  const addItemMutation = useMutation({
    mutationFn: cartService.addItem,
    onSuccess: (data) => {
      dispatch(setCartSummary(data));
      queryClient.setQueryData([...CART_QUERY_KEY, data.deliveryMethod, data.appliedPromo?.code ?? ''], data);
    },
  });

  const updateQtyMutation = useMutation({
    mutationFn: ({
      cartItemId,
      qty,
      method,
      code,
    }: {
      cartItemId: number;
      qty: number;
      method?: DeliveryMethod;
      code?: string;
    }) => cartService.updateItemQty(cartItemId, { qty, deliveryMethod: method, promoCode: code }),
    onSuccess: (data) => {
      dispatch(setCartSummary(data));
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: cartService.removeItem,
    onSuccess: (data) => {
      dispatch(setCartSummary(data));
    },
  });

  return {
    cart: summary,
    cartQuery,
    addItemMutation,
    updateQtyMutation,
    removeItemMutation,
  };
}
