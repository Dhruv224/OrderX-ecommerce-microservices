// Original file: proto/payment.proto

import type * as grpc from '@grpc/grpc-js'
import type { MethodDefinition } from '@grpc/proto-loader'
import type { PaymentIntentRequest as _payment_PaymentIntentRequest, PaymentIntentRequest__Output as _payment_PaymentIntentRequest__Output } from '../payment/PaymentIntentRequest';
import type { PaymentIntentResponse as _payment_PaymentIntentResponse, PaymentIntentResponse__Output as _payment_PaymentIntentResponse__Output } from '../payment/PaymentIntentResponse';

export interface PaymentServiceClient extends grpc.Client {
  CreatePaymentIntent(argument: _payment_PaymentIntentRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_PaymentIntentResponse__Output>): grpc.ClientUnaryCall;
  CreatePaymentIntent(argument: _payment_PaymentIntentRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_payment_PaymentIntentResponse__Output>): grpc.ClientUnaryCall;
  CreatePaymentIntent(argument: _payment_PaymentIntentRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_PaymentIntentResponse__Output>): grpc.ClientUnaryCall;
  CreatePaymentIntent(argument: _payment_PaymentIntentRequest, callback: grpc.requestCallback<_payment_PaymentIntentResponse__Output>): grpc.ClientUnaryCall;
  createPaymentIntent(argument: _payment_PaymentIntentRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_PaymentIntentResponse__Output>): grpc.ClientUnaryCall;
  createPaymentIntent(argument: _payment_PaymentIntentRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_payment_PaymentIntentResponse__Output>): grpc.ClientUnaryCall;
  createPaymentIntent(argument: _payment_PaymentIntentRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_PaymentIntentResponse__Output>): grpc.ClientUnaryCall;
  createPaymentIntent(argument: _payment_PaymentIntentRequest, callback: grpc.requestCallback<_payment_PaymentIntentResponse__Output>): grpc.ClientUnaryCall;
  
}

export interface PaymentServiceHandlers extends grpc.UntypedServiceImplementation {
  CreatePaymentIntent: grpc.handleUnaryCall<_payment_PaymentIntentRequest__Output, _payment_PaymentIntentResponse>;
  
}

export interface PaymentServiceDefinition extends grpc.ServiceDefinition {
  CreatePaymentIntent: MethodDefinition<_payment_PaymentIntentRequest, _payment_PaymentIntentResponse, _payment_PaymentIntentRequest__Output, _payment_PaymentIntentResponse__Output>
}
