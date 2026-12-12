export type {
  Product,
  ProductDetailResponse,
  ProductSpecs,
  ProductsResponse,
  ProductVariant,
} from '../../types';

export interface ProductFilterParams {
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStock?: boolean;
  collection?: string;
  q?: string;
  sort?: string;
  page?: number;
  limit?: number;
}
