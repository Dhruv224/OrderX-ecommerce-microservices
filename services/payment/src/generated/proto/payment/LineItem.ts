// Original file: proto/payment.proto


export interface LineItem {
  'name'?: (string);
  'quantity'?: (number);
  'price'?: (number | string);
}

export interface LineItem__Output {
  'name': (string);
  'quantity': (number);
  'price': (number);
}
