// Original file: proto/payment.proto

import type * as grpc from '@grpc/grpc-js'
import type { MethodDefinition } from '@grpc/proto-loader'
import type { CheckoutSessionRequest as _payment_CheckoutSessionRequest, CheckoutSessionRequest__Output as _payment_CheckoutSessionRequest__Output } from '../payment/CheckoutSessionRequest';
import type { CheckoutSessionResponse as _payment_CheckoutSessionResponse, CheckoutSessionResponse__Output as _payment_CheckoutSessionResponse__Output } from '../payment/CheckoutSessionResponse';

export interface PaymentServiceClient extends grpc.Client {
  CreateCheckoutSession(argument: _payment_CheckoutSessionRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  CreateCheckoutSession(argument: _payment_CheckoutSessionRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  CreateCheckoutSession(argument: _payment_CheckoutSessionRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  CreateCheckoutSession(argument: _payment_CheckoutSessionRequest, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  createCheckoutSession(argument: _payment_CheckoutSessionRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  createCheckoutSession(argument: _payment_CheckoutSessionRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  createCheckoutSession(argument: _payment_CheckoutSessionRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  createCheckoutSession(argument: _payment_CheckoutSessionRequest, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  
}

export interface PaymentServiceHandlers extends grpc.UntypedServiceImplementation {
  CreateCheckoutSession: grpc.handleUnaryCall<_payment_CheckoutSessionRequest__Output, _payment_CheckoutSessionResponse>;
  
}

export interface PaymentServiceDefinition extends grpc.ServiceDefinition {
  CreateCheckoutSession: MethodDefinition<_payment_CheckoutSessionRequest, _payment_CheckoutSessionResponse, _payment_CheckoutSessionRequest__Output, _payment_CheckoutSessionResponse__Output>
}
