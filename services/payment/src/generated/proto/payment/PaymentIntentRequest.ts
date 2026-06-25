// Original file: proto/payment.proto


export interface PaymentIntentRequest {
  'orderId'?: (string);
  'userId'?: (string);
  'amount'?: (number | string);
  'currency'?: (string);
}

export interface PaymentIntentRequest__Output {
  'orderId': (string);
  'userId': (string);
  'amount': (number);
  'currency': (string);
}
