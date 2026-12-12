import { useMutation } from '@tanstack/react-query';
import { useAppDispatch, useAppSelector } from '../../../hooks/useAppDispatch';
import { setWishlistState } from '../../cart/cartSlice';
import { wishlistService } from '../services/wishlistService';

export function useWishlist() {
  const dispatch = useAppDispatch();
  const wishlistIds = useAppSelector((state) => state.cart.wishlistIds);
  const wishlistProducts = useAppSelector((state) => state.cart.wishlistProducts);

  const toggleMutation = useMutation({
    mutationFn: (productId: number) => wishlistService.toggle(productId),
    onSuccess: (data) => {
      dispatch(setWishlistState({ productIds: data.productIds, products: data.products }));
    },
  });

  return {
    wishlistIds,
    wishlistProducts,
    toggleMutation,
  };
}
