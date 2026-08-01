import amqp, { AmqpConnectionManager, ChannelWrapper, Options } from "amqp-connection-manager";
import { ConfirmChannel, ConsumeMessage } from "amqplib";
import { randomUUID } from "crypto";

export interface ExchangeConfig {
    name: string;
    type: 'topic' | 'direct' | 'fanout' | 'headers',
    options?: Options.AssertExchange
}

export interface BindingConfig {
    exchange: string,
    routingKey: string
}

export interface DeadLetterConfig {
    exchange: string;
    routingKey: string;
    queueName?: string;
    queueOptions?: Options.AssertQueue;
}

export interface RetryConfig {
    maxRetries?: number; // default 3
    initialDelayMs?: number; // default 1000
    backoffMultiplier?: number; // default 2
    maxDelayMs?: number; // default 60_000
}

export interface QueueConfig {
    name: string;
    options?: Options.AssertQueue;
    bindings?: BindingConfig[];
    deadLetter?: DeadLetterConfig;
    retry?: RetryConfig;
    prefetch?: number; // default 10
}

export interface TopologyConfig {
    exchanges?: ExchangeConfig[];
    queues?: QueueConfig[];
}

class RabbitMQClient {
    private connection: AmqpConnectionManager | null = null;
    private channelWrapper: ChannelWrapper | null = null;
    private topology: TopologyConfig = {};
    private consumerChannels: Map<string, ChannelWrapper> = new Map();

    public initialize(rabbitmqUri: string, topology: TopologyConfig): void {
        if (this.connection) {
            console.warn("[RabbitMQ] initialize() called again — ignoring, connection already exists.");
            return;
        }

        this.topology = topology;
        console.log("[RabbitMQ] Initializing resilient connection...");

        this.connection = amqp.connect([rabbitmqUri], {
            heartbeatIntervalInSeconds: 10, // send heartbeat every 10s
            reconnectTimeInSeconds: 5, // try to reconnect every 5s
        });

        this.connection.on("connect", () => console.log("[RabbitMQ] Connected successfully."));
        this.connection.on("disconnect", (err) => console.error("[RabbitMQ] Connection lost:", err.err));
        this.connection.on("connectFailed", (err) =>
            console.error("[RabbitMQ] Connection attempt failed:", err.err)
        );

        this.channelWrapper = this.connection.createChannel({
            json: true, // auto-serialize to JSON and parse
            confirm: true, // ensure messages are received by the broker
            setup: async (channel: ConfirmChannel) => {
                // Assert Exchanges
                for (const exchange of topology.exchanges ?? []) {
                    await channel.assertExchange(exchange.name, exchange.type, {
                        durable: true,
                        ...exchange.options,
                    });
                    console.log(`[RabbitMQ] Asserted exchange "${exchange.name}" (${exchange.type})`);
                }

                // Assert Queues + Bindings + Retry topologies
                for (const queue of topology.queues ?? []) {
                    const args: Record<string, unknown> = { ...(queue.options?.arguments ?? {}) };

                    if (queue.deadLetter) {
                        args["x-dead-letter-exchange"] = queue.deadLetter.exchange;
                        args["x-dead-letter-routing-key"] = queue.deadLetter.routingKey;
                    }

                    await channel.assertQueue(queue.name, {
                        durable: true,
                        ...queue.options,
                        arguments: args,
                    });
                    console.log(`[RabbitMQ] Asserted queue "${queue.name}"`);

                    for (const binding of queue.bindings ?? []) {
                        await channel.bindQueue(queue.name, binding.exchange, binding.routingKey);
                        console.log(
                            `[RabbitMQ] Bound queue "${queue.name}" to exchange "${binding.exchange}" via key "${binding.routingKey}"`
                        );
                    }

                    // Assert and Bind Dead Letter Queues (DLQ)
                    if (queue.deadLetter?.queueName) {
                        const dlq = queue.deadLetter;
                        await channel.assertQueue(dlq.queueName!, {
                            durable: true,
                            ...dlq.queueOptions,
                        });
                        await channel.bindQueue(dlq.queueName!, dlq.exchange, dlq.routingKey);
                        console.log(
                            `[RabbitMQ] Asserted + bound DLQ "${dlq.queueName}" to "${dlq.exchange}" via key "${dlq.routingKey}"`
                        );
                    }

                    // Assert native Retry Parking Queues
                    if (queue.retry) {
                        const retryQueueName = `${queue.name}.retry`;
                        await channel.assertQueue(retryQueueName, {
                            durable: true,
                            arguments: {
                                "x-dead-letter-exchange": "", // default exchange
                                "x-dead-letter-routing-key": queue.name,
                            },
                        });
                        console.log(`[RabbitMQ] Asserted retry queue "${retryQueueName}" -> "${queue.name}"`);
                    }
                }

                console.log("[RabbitMQ] Core topologies dynamically established.");
            },
        });

        this.channelWrapper.on("error", (err, info) =>
            console.error("[RabbitMQ] Channel error:", err, info)
        );
    }

    public async publish(
        exchangeName: string,
        routingKey: string,
        message: any,
        options?: Options.Publish
    ): Promise<void> {
        if (!this.channelWrapper) {
            throw new Error("[RabbitMQ] Client not initialized. Call initialize() first.");
        }

        try {
            await this.channelWrapper.publish(exchangeName, routingKey, message, {
                persistent: true,
                messageId: randomUUID(),
                timestamp: Date.now(),
                contentType: "application/json",
                ...options,
            });
            console.log(`[RabbitMQ] Message published to exchange "${exchangeName}" via routing key "${routingKey}"`);
        } catch (error) {
            console.error(`[RabbitMQ] Publish failed to exchange "${exchangeName}" via key "${routingKey}":`, error);
            throw error;
        }
    }

    public async subscribe(
        queueName: string,
        handler: (content: any, rawMessage: ConsumeMessage) => Promise<void>
    ): Promise<void> {
        if (!this.connection) {
            throw new Error("[RabbitMQ] Client not initialized. Call initialize() first.");
        }

        const queueConfig = this.topology.queues?.find((q) => q.name === queueName);
        const retry = queueConfig?.retry;
        const maxRetries = retry?.maxRetries ?? 3;
        const initialDelayMs = retry?.initialDelayMs ?? 1000;
        const backoffMultiplier = retry?.backoffMultiplier ?? 2;
        const maxDelayMs = retry?.maxDelayMs ?? 60_000;
        const prefetch = queueConfig?.prefetch ?? 10;
        const retryQueueName = `${queueName}.retry`;

        const consumerChannel = this.connection.createChannel({
            setup: async (channel: ConfirmChannel) => {
                await channel.prefetch(prefetch);

                await channel.consume(
                    queueName,
                    async (msg: ConsumeMessage | null) => {
                        if (!msg) return;

                        let parsedContent;
                        try {
                            try {
                                parsedContent = JSON.parse(msg.content.toString());
                            } catch {
                                parsedContent = msg.content.toString();
                            }

                            await handler(parsedContent, msg);
                            channel.ack(msg);
                        } catch (error) {
                            console.error(`[RabbitMQ] Failed to process message in queue "${queueName}":`, error);

                            const headers = msg.properties.headers || {};
                            const retryCount = (headers["x-retry-count"] as number) || 0;
                            const originalRoutingKey = (headers["x-original-routing-key"] as string) || msg.fields.routingKey;

                            if (retryCount < maxRetries) {
                                const nextRetryCount = retryCount + 1;
                                const delayMs = Math.min(
                                    initialDelayMs * Math.pow(backoffMultiplier, retryCount),
                                    maxDelayMs
                                );

                                console.warn(
                                    `[RabbitMQ] Parking failed message from "${queueName}" in "${retryQueueName}" ` +
                                    `for ${delayMs}ms (attempt ${nextRetryCount}/${maxRetries})`
                                );

                                if (queueConfig?.retry) {
                                    await this.channelWrapper!.publish("", retryQueueName, parsedContent, {
                                        headers: {
                                            ...headers,
                                            "x-retry-count": nextRetryCount,
                                            "x-original-routing-key": originalRoutingKey,
                                        },
                                        persistent: true,
                                        expiration: String(delayMs),
                                    });
                                } else {
                                    await this.channelWrapper!.publish(msg.fields.exchange, msg.fields.routingKey, parsedContent, {
                                        headers: {
                                            ...headers,
                                            "x-retry-count": nextRetryCount,
                                            "x-original-routing-key": originalRoutingKey,
                                        },
                                        persistent: true,
                                    });
                                }

                                channel.ack(msg);
                            } else {
                                console.error(
                                    `[RabbitMQ] Message in "${queueName}" reached max retries (${maxRetries}). Directing to Dead Letter Queue.`
                                );
                                channel.nack(msg, false, false);
                            }
                        }
                    },
                    { noAck: false }
                );
            },
        });

        consumerChannel.on("error", (err, info) =>
            console.error(`[RabbitMQ] Consumer channel error for "${queueName}":`, err, info)
        );

        await consumerChannel.waitForConnect();
        this.consumerChannels.set(queueName, consumerChannel);
        console.log(`[RabbitMQ] Subscription listener active for queue "${queueName}"`);
    }

    public async unsubscribe(queueName: string): Promise<void> {
        const channel = this.consumerChannels.get(queueName);
        if (channel) {
            await channel.close();
            this.consumerChannels.delete(queueName);
            console.log(`[RabbitMQ] Consumer for "${queueName}" closed.`);
        }
    }

    public async close(): Promise<void> {
        for (const [queueName, channel] of this.consumerChannels) {
            await channel.close();
            console.log(`[RabbitMQ] Consumer for "${queueName}" closed.`);
        }
        this.consumerChannels.clear();

        if (this.connection) {
            await this.connection.close();
            this.connection = null;
            this.channelWrapper = null;
        }
    }
}

export const rabbitmq = new RabbitMQClient();
