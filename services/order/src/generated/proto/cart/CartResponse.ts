// Original file: proto/cart.proto

import type { CartItem as _cart_CartItem, CartItem__Output as _cart_CartItem__Output } from '../cart/CartItem';

export interface CartResponse {
  'userId'?: (string);
  'items'?: (_cart_CartItem)[];
}

export interface CartResponse__Output {
  'userId': (string);
  'items': (_cart_CartItem__Output)[];
}
