import amqp from 'amqplib';
import { serverEnv } from '../config.js';
import { handleMessage } from '../handlers/queueHandler.js';
import { LOGGER } from '../logging.js';

const PREFETCH = 50;

let connection = null;

const onMessage = ch => async (msg) => {
  if (!msg)
    return;

  try {
    await handleMessage(JSON.parse(msg.content.toString()));
    ch.ack(msg);
  }
  catch (err) {
    LOGGER.error({ err }, 'Failed to process message, dropping it (consumer).');
    ch.nack(msg, false, false);
  }
};

export const connectConsumer = async () => {
  if (connection)
    return;

  connection = await amqp.connect(serverEnv.rabbitmqUri, {
    clientProperties: { connection_name: '__SERVICE_NAME__-consumer' },
    recovery: {
      maxDelay: 5000,
      waitForConnect: false,
      async setup(model) {
        const ch = await model.createChannel();
        ch.on('error', err => LOGGER.error({ err }, 'RabbitMQ channel error (consumer).'));
        await ch.assertQueue(serverEnv.queueName, { durable: true });
        await ch.prefetch(PREFETCH);

        const handle = onMessage(ch);
        await ch.consume(serverEnv.queueName, msg => handle(msg).catch(err =>
          LOGGER.warn({ err }, 'Could not ack message, channel closed (consumer).')));
      },
    },
  });

  connection.on('error', err => LOGGER.error({ err }, 'RabbitMQ connection error (consumer).'));
  connection.on('connect', () => LOGGER.info('RabbitMQ connected (consumer).'));
  connection.on('disconnect', () => LOGGER.warn('RabbitMQ disconnected (consumer), reconnecting.'));
};

export const stopConsumer = async () => {
  if (!connection)
    return;

  const current = connection;
  connection = null;
  await current.close();
  LOGGER.info('RabbitMQ consumer stopped.');
};
