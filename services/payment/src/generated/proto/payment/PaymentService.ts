// Original file: proto/payment.proto

import type * as grpc from '@grpc/grpc-js'
import type { MethodDefinition } from '@grpc/proto-loader'
import type { CheckoutSessionRequest as _payment_CheckoutSessionRequest, CheckoutSessionRequest__Output as _payment_CheckoutSessionRequest__Output } from '../payment/CheckoutSessionRequest';
import type { CheckoutSessionResponse as _payment_CheckoutSessionResponse, CheckoutSessionResponse__Output as _payment_CheckoutSessionResponse__Output } from '../payment/CheckoutSessionResponse';
import type { OnboardSellerRequest as _payment_OnboardSellerRequest, OnboardSellerRequest__Output as _payment_OnboardSellerRequest__Output } from '../payment/OnboardSellerRequest';
import type { OnboardSellerResponse as _payment_OnboardSellerResponse, OnboardSellerResponse__Output as _payment_OnboardSellerResponse__Output } from '../payment/OnboardSellerResponse';
import type { StripeAccountStatusRequest as _payment_StripeAccountStatusRequest, StripeAccountStatusRequest__Output as _payment_StripeAccountStatusRequest__Output } from '../payment/StripeAccountStatusRequest';
import type { StripeAccountStatusResponse as _payment_StripeAccountStatusResponse, StripeAccountStatusResponse__Output as _payment_StripeAccountStatusResponse__Output } from '../payment/StripeAccountStatusResponse';

export interface PaymentServiceClient extends grpc.Client {
  CreateCheckoutSession(argument: _payment_CheckoutSessionRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  CreateCheckoutSession(argument: _payment_CheckoutSessionRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  CreateCheckoutSession(argument: _payment_CheckoutSessionRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  CreateCheckoutSession(argument: _payment_CheckoutSessionRequest, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  createCheckoutSession(argument: _payment_CheckoutSessionRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  createCheckoutSession(argument: _payment_CheckoutSessionRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  createCheckoutSession(argument: _payment_CheckoutSessionRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  createCheckoutSession(argument: _payment_CheckoutSessionRequest, callback: grpc.requestCallback<_payment_CheckoutSessionResponse__Output>): grpc.ClientUnaryCall;
  
  GetStripeAccountStatus(argument: _payment_StripeAccountStatusRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_StripeAccountStatusResponse__Output>): grpc.ClientUnaryCall;
  GetStripeAccountStatus(argument: _payment_StripeAccountStatusRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_payment_StripeAccountStatusResponse__Output>): grpc.ClientUnaryCall;
  GetStripeAccountStatus(argument: _payment_StripeAccountStatusRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_StripeAccountStatusResponse__Output>): grpc.ClientUnaryCall;
  GetStripeAccountStatus(argument: _payment_StripeAccountStatusRequest, callback: grpc.requestCallback<_payment_StripeAccountStatusResponse__Output>): grpc.ClientUnaryCall;
  getStripeAccountStatus(argument: _payment_StripeAccountStatusRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_StripeAccountStatusResponse__Output>): grpc.ClientUnaryCall;
  getStripeAccountStatus(argument: _payment_StripeAccountStatusRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_payment_StripeAccountStatusResponse__Output>): grpc.ClientUnaryCall;
  getStripeAccountStatus(argument: _payment_StripeAccountStatusRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_StripeAccountStatusResponse__Output>): grpc.ClientUnaryCall;
  getStripeAccountStatus(argument: _payment_StripeAccountStatusRequest, callback: grpc.requestCallback<_payment_StripeAccountStatusResponse__Output>): grpc.ClientUnaryCall;
  
  OnboardSeller(argument: _payment_OnboardSellerRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_OnboardSellerResponse__Output>): grpc.ClientUnaryCall;
  OnboardSeller(argument: _payment_OnboardSellerRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_payment_OnboardSellerResponse__Output>): grpc.ClientUnaryCall;
  OnboardSeller(argument: _payment_OnboardSellerRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_OnboardSellerResponse__Output>): grpc.ClientUnaryCall;
  OnboardSeller(argument: _payment_OnboardSellerRequest, callback: grpc.requestCallback<_payment_OnboardSellerResponse__Output>): grpc.ClientUnaryCall;
  onboardSeller(argument: _payment_OnboardSellerRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_OnboardSellerResponse__Output>): grpc.ClientUnaryCall;
  onboardSeller(argument: _payment_OnboardSellerRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_payment_OnboardSellerResponse__Output>): grpc.ClientUnaryCall;
  onboardSeller(argument: _payment_OnboardSellerRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_payment_OnboardSellerResponse__Output>): grpc.ClientUnaryCall;
  onboardSeller(argument: _payment_OnboardSellerRequest, callback: grpc.requestCallback<_payment_OnboardSellerResponse__Output>): grpc.ClientUnaryCall;
  
}

export interface PaymentServiceHandlers extends grpc.UntypedServiceImplementation {
  CreateCheckoutSession: grpc.handleUnaryCall<_payment_CheckoutSessionRequest__Output, _payment_CheckoutSessionResponse>;
  
  GetStripeAccountStatus: grpc.handleUnaryCall<_payment_StripeAccountStatusRequest__Output, _payment_StripeAccountStatusResponse>;
  
  OnboardSeller: grpc.handleUnaryCall<_payment_OnboardSellerRequest__Output, _payment_OnboardSellerResponse>;
  
}

export interface PaymentServiceDefinition extends grpc.ServiceDefinition {
  CreateCheckoutSession: MethodDefinition<_payment_CheckoutSessionRequest, _payment_CheckoutSessionResponse, _payment_CheckoutSessionRequest__Output, _payment_CheckoutSessionResponse__Output>
  GetStripeAccountStatus: MethodDefinition<_payment_StripeAccountStatusRequest, _payment_StripeAccountStatusResponse, _payment_StripeAccountStatusRequest__Output, _payment_StripeAccountStatusResponse__Output>
  OnboardSeller: MethodDefinition<_payment_OnboardSellerRequest, _payment_OnboardSellerResponse, _payment_OnboardSellerRequest__Output, _payment_OnboardSellerResponse__Output>
}
