# Stack patterns

How services fit together. Read the section you need. The files named here are in `assets/addons/` and
`assets/project/`: copy them into the service, replace `__SERVICE_NAME__` / `__PROJECT__` and the example names
(`product`, `productUpdated`), then add the config keys they read to `config.js`, `.env.example` and compose.

## Contents

1. The shape of a stack
2. API gateway
3. Live updates with Socket.IO
4. Queues with RabbitMQ
5. Workers (no HTTP)
6. Redis cache
7. Users, passwords and the seeded admin
8. docker-compose.yml

## 1. The shape of a stack

```
client ──HTTP/Socket.IO──▶ api (gateway, :3000, the only public app port)
                              │  JWT check, role check, proxy
                              ├──▶ user     :3001  users, login
                              ├──▶ product  :3002  a domain service
                              └──▶ ...      :3003+
worker ──RabbitMQ──▶ product (consumer)        mongo / redis / rabbitmq: infrastructure
```

- One gateway (`api`) in front, one service per domain, workers for background jobs.
- Each service listens on its own port (3001, 3002, ...) and is reached inside Docker by name:
  `http://user:3001`. Only the gateway publishes an app port to the host. Infrastructure ports are published for
  local tools (Compass, the RabbitMQ UI).
- Services share one Mongo database named after the project; each service owns its own collections and never
  reads another service's collections. It asks that service over HTTP instead.
- Every HTTP service has `GET /health` and a compose healthcheck; dependents wait with
  `condition: service_healthy`.

## 2. API gateway

The gateway has no database. It authenticates, authorizes and forwards. Start from the service template, then:

1. Copy `addons/gateway/src/` into it: `config/redis.js`, `config/socket.js`, `middlewares/authMiddleware.js`,
   `utils/requestWrapper.js`.
2. Delete `config/database.js` and the `connectDB()` call in `server.js`; remove `mongoose` from `package.json`;
   add `axios`, `ioredis`, `jsonwebtoken`, `socket.io` and `@socket.io/redis-adapter`.
3. In `config.js` add `JWT_SECRET`, `SOCKET_ACCESS_TOKEN`, `REDIS_HOST`, `REDIS_PORT`, `USER_CACHE_TTL` and one
   `<NAME>_MICROSERVICE_URL` per service (default `http://<name>:<port>`). Remove `MONGO_URI`.
4. In `app.js`: `io.attach(server)` after creating the server, and `/health` checks Redis instead of Mongo:

```js
app.get('/health', (_req, res) => {
  const redisConnected = redis.status === 'ready';
  res.status(redisConnected ? 200 : 503).json({ status: redisConnected ? 'ok' : 'unavailable', redis: redisConnected });
});
```

**Routes.** Public routes first, then `protect`, then role checks per group or per route:

```js
routes.use('/auth', authRoutes);

routes.use(protect);

routes.use('/users', restrictTo('admin'), userRoutes);
routes.use('/products', productRoutes);
```

```js
routes.route('/').get(getAllProducts).post(restrictTo('admin'), createProduct);
routes.route('/:id').get(getProduct).patch(restrictTo('admin'), updateProduct);
```

**Controllers** proxy and return the service's status and body unchanged:

```js
export const getProduct = catchAsync(async (req, res) => {
  const response = await requestWrapper('product', 'GET', `/products/${encodeURIComponent(req.params.id)}`);

  res.status(response.status).json(response.data);
});

export const getProductHistory = catchAsync(async (req, res) => {
  const response = await requestWrapper('product', 'GET', `/products/${encodeURIComponent(req.params.id)}/history`, { params: req.query });

  res.status(response.status).json(response.data);
});
```

- Validation lives in the service, not the gateway. `requestWrapper` passes the service's status, message and
  `errors` through as an `AppError`; an unreachable service becomes 502.
- Who is calling comes from the token, never from the client. When a service needs the caller, the gateway adds
  `userId: req.user.id` to the body it forwards; the service validates it like any other field.
- `getUserFromToken` caches `{ id, name, email, role }` in Redis under `user:<id>` for `USER_CACHE_TTL` seconds.
  The user service writes the same key at login and should delete it when a user's role changes.
- The gateway path can differ from the service path when the public name reads better
  (`/devices/:id/rows` → `/devices/:id/playback`).

## 3. Live updates with Socket.IO

The gateway hosts Socket.IO (`addons/gateway/src/config/socket.js`) with the Redis adapter, so it can run more
than one instance.

- **Users** connect with `auth: { token: '<JWT>' }`. They join `users` and `user:<id>`.
- **Services** connect as clients with the shared `SOCKET_ACCESS_TOKEN` (`addons/socket-client/src/config/socket.js`,
  needs `socket.io-client`, `API_MICROSERVICE_URL`, `SOCKET_ACCESS_TOKEN`). They `socket.emit('productUpdated', payload)`;
  the gateway relays each named service event to clients under a `domain:action` name (`product:updated`).
- Gateway controllers emit after a successful proxy call when a change concerns specific users:
  `io.to(\`user:${receiverId}\`).emit('chat:message', data)`.
- Client event names are `domain:action`, lowercase: `device:row`, `geofence:event`, `chat:message`, `chat:seen`.
- List every client event in the ERD's Socket.IO section.

## 4. Queues with RabbitMQ

High-volume or background work goes through RabbitMQ, not HTTP. Both sides use amqplib's built-in `recovery`
option, so they reconnect by themselves.

- **Consumer** (`addons/rabbitmq-consumer/src/config/rabbitmq.js`): durable queue, `prefetch(50)`, ack after the
  handler succeeds, `nack(msg, false, false)` (drop, no requeue) when it throws, so one bad message can't loop.
  The handler lives in `handlers/queueHandler.js` as `export const handleMessage = async (message) => { ... }`.
- Start the consumer when Mongo connects and stop it when Mongo drops, so messages wait in the queue instead of
  failing. In `config/database.js`:

```js
mongoose.connection.on('connected', async () => {
  try {
    await connectConsumer();
  }
  catch (err) {
    LOGGER.error({ err }, 'Error starting the queue consumer.');
  }
});
```

  and call `stopConsumer()` at the top of the existing `disconnected` handler.
- **Publisher** (`addons/rabbitmq-publisher/src/config/rabbitmq.js`): `await connectPublisher()` at startup, then
  `publish(message)`; it returns `false` while disconnected.
- Config: `RABBITMQ_URI` (`amqp://user:pass@rabbitmq:5672` in compose), `QUEUE_NAME` with a default.
- Name connections `<service>-consumer` / `<service>-publisher`; they show up in the RabbitMQ UI.

## 5. Workers (no HTTP)

A worker (simulator, scheduler, importer) has no Express app:

- Entry point `src/index.js` with top-level `await` for connections; Dockerfile `CMD ["node", "src/index.js"]`;
  no `/health` and no compose healthcheck.
- Keep `config.js` and `logging.js` from the template; delete `app.js`, routes, controllers and middlewares.
- Schedules use `node-schedule` in `cron/<name>Cron.js`, exporting the job function, a start function and a stop
  function.
- Shut down on `SIGINT` and `SIGTERM`: stop timers and jobs, close connections, then `process.exit(0)`.
- Read other services over HTTP with axios and catch per run, so one failed run logs and the next one tries again.

## 6. Redis cache

- One `ioredis` client in `config/redis.js` with `error` and `connect` listeners (copy the gateway's).
- Keys are `<thing>:<id>` (`user:<id>`) or a plain name for a single list (`devices`).
- Always set a TTL (`setex`) from config. A cache that can go stale needs the writer to delete the key on change.

## 7. Users, passwords and the seeded admin

- Users have `name`, `email` (unique, lowercased), `password` (`select: false`) and `role` (`enum: ['user',
  'admin']`, default `user`). Start with fixed roles; finer permissions are a later stretch goal.
- Hash with bcrypt plus a pepper from env (`PASSWORD_PEPPER`) in a `pre('save')` hook when the password changed;
  compare in a `correctPassword` model method.
- JWT signed with `{ id }`, expiry from env, longer when `rememberMe` is true.
- Seed one admin at startup, after `connectDB()`, from `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` with dev
  defaults like `admin@example.com` / `Pass1234`. Skip when the email exists, so restarts are safe. Never put a
  real person's email or password in a default, and say in the README that the defaults are for development.

```js
async function seedAdmin() {
  const { adminName: name, adminEmail: email, adminPassword: password } = serverEnv;

  try {
    const exists = await User.exists({ email });

    if (exists) {
      LOGGER.info(`Admin seed skipped: ${email} already exists`);
      return;
    }

    await User.create({ name, email, password, role: 'admin' });

    LOGGER.info(`Admin user seeded: ${email}`);
  }
  catch (error) {
    LOGGER.error({ err: error }, 'Error seeding admin user');
  }
}
```

## 8. docker-compose.yml

One `docker-compose.yml` at the project root (`assets/project/docker-compose.yml` is the skeleton), with:

- `name: <project>`.
- The `x-node-healthcheck` anchor, used by every HTTP service as `healthcheck: *node-healthcheck`. It calls the
  service's own `/health` with `fetch`, so the image needs nothing extra.
- Healthchecks on Mongo, Redis and RabbitMQ, and `depends_on: <x>: condition: service_healthy` for every
  dependency, so `docker compose up` starts things in order.
- Secrets as `${JWT_SECRET:-dev-jwt-secret}`: works with no `.env`, overridable in a real deploy.
- Named volumes for data. No `profiles`: `docker compose up --build` starts everything, workers included.
- Service `environment` mirrors `.env.example`, with Docker host names (`mongo`, `redis`, `rabbitmq`, `user`)
  instead of `localhost`.

Each service's `.env.example` uses `localhost` values for running one service with `npm run dev` against the
compose infrastructure.
