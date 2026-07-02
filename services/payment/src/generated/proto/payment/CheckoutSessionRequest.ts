// Original file: proto/payment.proto

import type { LineItem as _payment_LineItem, LineItem__Output as _payment_LineItem__Output } from '../payment/LineItem';

export interface CheckoutSessionRequest {
  'orderId'?: (string);
  'userId'?: (string);
  'amount'?: (number | string);
  'currency'?: (string);
  'lineItems'?: (_payment_LineItem)[];
}

export interface CheckoutSessionRequest__Output {
  'orderId': (string);
  'userId': (string);
  'amount': (number);
  'currency': (string);
  'lineItems': (_payment_LineItem__Output)[];
}
