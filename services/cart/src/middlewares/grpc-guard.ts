import grpc from "@grpc/grpc-js";
import env from "@config/env.js";

type GrpcUnaryHandler<Req, Res> = (
  call: grpc.ServerUnaryCall<Req, Res>,
  callback: grpc.sendUnaryData<Res>
) => void | Promise<void>;

/**
 * Higher-Order Function acting as a gRPC guard.
 * Validates the internal API token and wraps handlers in a try/catch block to prevent server crashes.
 */
export function grpcGuard<Req, Res>(
  handler: GrpcUnaryHandler<Req, Res>
): GrpcUnaryHandler<Req, Res> {
  return async (call, callback) => {
    const token = call.metadata.get("x-internal-token")[0];
    if (token !== env.INTERNAL_API_KEY) {
      return callback({
        code: grpc.status.UNAUTHENTICATED,
        details: "Access Denied: Invalid service token",
      });
    }

    try {
      await handler(call, callback);
    } catch (error: any) {
      console.error("[gRPC Guard Caught Error]:", error);
      callback({
        code: grpc.status.INTERNAL,
        details: error?.message || "Internal server error",
      });
    }
  };
}
