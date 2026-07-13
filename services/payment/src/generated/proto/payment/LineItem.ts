// Original file: proto/payment.proto


export interface LineItem {
  'name'?: (string);
  'quantity'?: (number);
  'price'?: (number | string);
  'orderItemId'?: (string);
  'sellerId'?: (string);
  'stripeAccountId'?: (string);
}

export interface LineItem__Output {
  'name': (string);
  'quantity': (number);
  'price': (number);
  'orderItemId': (string);
  'sellerId': (string);
  'stripeAccountId': (string);
}
