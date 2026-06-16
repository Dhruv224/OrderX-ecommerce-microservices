// Original file: proto/inventory.proto

import type * as grpc from '@grpc/grpc-js'
import type { MethodDefinition } from '@grpc/proto-loader'
import type { ProductsRequest as _inventory_ProductsRequest, ProductsRequest__Output as _inventory_ProductsRequest__Output } from '../inventory/ProductsRequest';
import type { ProductsResponse as _inventory_ProductsResponse, ProductsResponse__Output as _inventory_ProductsResponse__Output } from '../inventory/ProductsResponse';

export interface InventoryServiceClient extends grpc.Client {
  GetProducts(argument: _inventory_ProductsRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_inventory_ProductsResponse__Output>): grpc.ClientUnaryCall;
  GetProducts(argument: _inventory_ProductsRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_inventory_ProductsResponse__Output>): grpc.ClientUnaryCall;
  GetProducts(argument: _inventory_ProductsRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_inventory_ProductsResponse__Output>): grpc.ClientUnaryCall;
  GetProducts(argument: _inventory_ProductsRequest, callback: grpc.requestCallback<_inventory_ProductsResponse__Output>): grpc.ClientUnaryCall;
  getProducts(argument: _inventory_ProductsRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_inventory_ProductsResponse__Output>): grpc.ClientUnaryCall;
  getProducts(argument: _inventory_ProductsRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_inventory_ProductsResponse__Output>): grpc.ClientUnaryCall;
  getProducts(argument: _inventory_ProductsRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_inventory_ProductsResponse__Output>): grpc.ClientUnaryCall;
  getProducts(argument: _inventory_ProductsRequest, callback: grpc.requestCallback<_inventory_ProductsResponse__Output>): grpc.ClientUnaryCall;
  
}

export interface InventoryServiceHandlers extends grpc.UntypedServiceImplementation {
  GetProducts: grpc.handleUnaryCall<_inventory_ProductsRequest__Output, _inventory_ProductsResponse>;
  
}

export interface InventoryServiceDefinition extends grpc.ServiceDefinition {
  GetProducts: MethodDefinition<_inventory_ProductsRequest, _inventory_ProductsResponse, _inventory_ProductsRequest__Output, _inventory_ProductsResponse__Output>
}
