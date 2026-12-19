import { Buffer } from 'node:buffer';
import amqp from 'amqplib';
import { serverEnv } from '../config.js';
import { LOGGER } from '../logging.js';

let connection = null;
let channel = null;

export const connectPublisher = async () => {
  connection = await amqp.connect(serverEnv.rabbitmqUri, {
    clientProperties: { connection_name: '__SERVICE_NAME__-publisher' },
    recovery: {
      maxDelay: 5000,
      initialMaxRetries: 10,
      async setup(model) {
        channel = await model.createChannel();
        channel.on('error', err => LOGGER.error({ err }, 'RabbitMQ channel error (publisher).'));
        await channel.assertQueue(serverEnv.queueName, { durable: true });
      },
    },
  });

  connection.on('error', err => LOGGER.error({ err }, 'RabbitMQ connection error (publisher).'));
  connection.on('connect', () => LOGGER.info('RabbitMQ reconnected (publisher).'));
  connection.on('disconnect', () => {
    channel = null;
    LOGGER.warn('RabbitMQ disconnected (publisher), reconnecting.');
  });

  LOGGER.info('RabbitMQ connected (publisher).');
};

export const publish = (message) => {
  if (!channel)
    return false;

  return channel.sendToQueue(serverEnv.queueName, Buffer.from(JSON.stringify(message)), { persistent: true });
};

export const stopPublisher = async () => {
  await connection?.close();
  connection = null;
  channel = null;
};
