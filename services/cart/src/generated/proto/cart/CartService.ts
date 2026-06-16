// Original file: proto/cart.proto

import type * as grpc from '@grpc/grpc-js'
import type { MethodDefinition } from '@grpc/proto-loader'
import type { CartRequest as _cart_CartRequest, CartRequest__Output as _cart_CartRequest__Output } from '../cart/CartRequest';
import type { CartResponse as _cart_CartResponse, CartResponse__Output as _cart_CartResponse__Output } from '../cart/CartResponse';

export interface CartServiceClient extends grpc.Client {
  GetCart(argument: _cart_CartRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_cart_CartResponse__Output>): grpc.ClientUnaryCall;
  GetCart(argument: _cart_CartRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_cart_CartResponse__Output>): grpc.ClientUnaryCall;
  GetCart(argument: _cart_CartRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_cart_CartResponse__Output>): grpc.ClientUnaryCall;
  GetCart(argument: _cart_CartRequest, callback: grpc.requestCallback<_cart_CartResponse__Output>): grpc.ClientUnaryCall;
  getCart(argument: _cart_CartRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_cart_CartResponse__Output>): grpc.ClientUnaryCall;
  getCart(argument: _cart_CartRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_cart_CartResponse__Output>): grpc.ClientUnaryCall;
  getCart(argument: _cart_CartRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_cart_CartResponse__Output>): grpc.ClientUnaryCall;
  getCart(argument: _cart_CartRequest, callback: grpc.requestCallback<_cart_CartResponse__Output>): grpc.ClientUnaryCall;
  
}

export interface CartServiceHandlers extends grpc.UntypedServiceImplementation {
  GetCart: grpc.handleUnaryCall<_cart_CartRequest__Output, _cart_CartResponse>;
  
}

export interface CartServiceDefinition extends grpc.ServiceDefinition {
  GetCart: MethodDefinition<_cart_CartRequest, _cart_CartResponse, _cart_CartRequest__Output, _cart_CartResponse__Output>
}
