# Code style

How a service's code looks. The template in `assets/service-template/` already follows all of this; this file is
for writing the parts the template can't hold: resources, validators, models and controllers.

## Contents

1. Stack and tooling
2. Layout and names
3. Startup order
4. Config
5. Logging
6. Errors
7. A resource, end to end (model → validator → controller → route)
8. Responses
9. Comments and naming

## 1. Stack and tooling

- Node ≥ 22.9, ES modules (`"type": "module"`), Express 5, Mongoose 9, zod 4, pino + pino-pretty, cors.
- Gateways add ioredis, jsonwebtoken, axios, socket.io and `@socket.io/redis-adapter`; queue users add amqplib.
- ESLint is `@antfu/eslint-config` (`eslint.config.mjs` in the template): 2 spaces, semicolons, single quotes,
  camelCase file names, `node/no-process-env` as an error. There is no Prettier; ESLint formats.
- Scripts: `start`, `dev` (nodemon with `--env-file-if-exists=.env`), `lint`, `lint:fix`. Run `npm run lint:fix`
  after editing and fix what it can't.
- Every service is its own npm package with its own `node_modules`, `eslint.config.mjs`, `Dockerfile`,
  `.dockerignore` and `.env.example`. There is no root `package.json`.

## 2. Layout and names

```
<service>/
├── Dockerfile  .dockerignore  .env.example  eslint.config.mjs  package.json
└── src/
    ├── server.js                 process handlers, startApp(), connectDB()
    ├── app.js                    express app, /health, /api/v1, 404, error handler
    ├── config.js                 zod env schema → serverEnv (the only file that reads process.env)
    ├── logging.js                LOGGER (pino)
    ├── config/                   connections: database.js, redis.js, rabbitmq.js, socket.js
    ├── models/                   productModel.js
    ├── middlewares/              productValidatorMiddleware.js, errorHandlerMiddleware.js, ...
    ├── controllers/              productController.js
    ├── routes/indexRoute.js      mounts each resource router
    ├── routes/APIs/              productRoute.js
    ├── handlers/                 work triggered by queue messages or events, not HTTP
    ├── services/  cron/  seeds/  only when the service needs them
    └── utils/                    appError.js, catchAsync.js, validator.js, requestWrapper.js
```

| Thing | File | Export |
| --- | --- | --- |
| Model | `models/productModel.js` | `export default Product` |
| Validators | `middlewares/productValidatorMiddleware.js` | `validateCreateProduct`, `validateUpdateProduct`, `validateGetProducts` |
| Controller | `controllers/productController.js` | `createProduct`, `getAllProducts`, `getProduct`, `updateProduct`, `deleteProduct` |
| Route | `routes/APIs/productRoute.js` | `export { routes as productRoutes }` |
| Index route | `routes/indexRoute.js` | `export { routes as indexRoutes }`, mounts `/products` |

File names are camelCase (`productValidatorMiddleware.js`, never `product-validator.js` or
`productvalidatorMiddleware.js`). URL paths are plural and lowercase (`/api/v1/products`).

## 3. Startup order

`server.js` starts listening **before** it connects to the database, so `GET /health` answers 503 while Mongo is
still connecting and Docker's healthcheck waits. `connectDB()` (template `config/database.js`) retries forever with
a delay and reconnects on `disconnected`.

`app.js`, in this order:
1. `json` and `urlencoded` body parsers with `limit: serverEnv.bodyLimit`, then `cors()`.
2. `GET /health` outside `/api/v1`, 200 `{ status: 'ok', db: true }` or 503 `{ status: 'unavailable', db: false }`.
   It checks what the service can't work without (Mongo here; Redis in a gateway).
3. `requestLoggerMiddleware` (after `/health`, so healthchecks don't flood the log).
4. `app.use('/api/v1', indexRoutes)`.
5. A catch-all `next(new AppError(\`Cannot find ${req.method} ${req.path}\`, 404))`.
6. `errorHandlerMiddleware`, last.

`server.js` logs `uncaughtException` and `unhandledRejection`, and exits on `SIGTERM` so `docker compose down`
doesn't wait 10 seconds per container. `startApp()` exits with code 1 when the port can't be bound, instead of
leaving a process that never listens.

## 4. Config

`config.js` is the only place that reads `process.env`, under an `// eslint-disable-next-line node/no-process-env`.
It validates with a zod schema and maps to a camelCase `serverEnv`:

```js
const envSchema = z.object({
  NODE_ENV: NodeEnvEnum.default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),
  REDIS_HOST: z.string().default('redis'),
  CACHE_TTL: z.coerce.number().int().positive().default(3600),
  JWT_SECRET: z.string().min(1, 'JWT_SECRET is required'),
});
```

- Numbers use `z.coerce.number()`. URLs use `z.string().url()`.
- Give a default when a local Docker value works (host names like `redis`, ports, TTLs). Secrets and connection
  strings have no default; docker-compose gives them dev values.
- An invalid env prints the zod errors and throws, so a misconfigured container fails at start, not at first use.
- Every new variable goes in the service's `.env.example` with a local value, and in `docker-compose.yml`.

## 5. Logging

- `import { LOGGER } from '../logging.js'`. No `console` outside `config.js` (the logger needs config first).
- Log an object first, then a short message: `LOGGER.error({ err }, 'Error starting device rows consumer.')`,
  `LOGGER.warn({ imei: row.imei }, 'Device not found, skipping row')`. Use the key `err` for errors.
- `logging.js` redacts passwords and tokens under `body.*`; that only works when you log objects, not strings.
- Pretty output in development, JSON in production.
- Request errors are logged once, by the error handler. Don't log and then also `next(err)`.

## 6. Errors

- Every async controller is wrapped in `catchAsync`, which forwards rejections to `next`.
- Expected failures are `return next(new AppError(message, statusCode))`. The `return` matters.
- `AppError(message, statusCode, errors)`: 4xx gets `status: 'fail'`, 5xx `status: 'error'`; `errors` is an optional
  list of `{ path, message }` shown to the client.
- Messages are short sentences for the client: `No product found with that ID`, `Email already in use`,
  `One or more devices do not exist`, `You do not have permission to perform this action`.
- `errorHandlerMiddleware` turns library errors into client errors: Mongoose `CastError` → 400, duplicate key
  (`11000`) → 409, `ValidationError` → 400, `JsonWebTokenError`/`TokenExpiredError` → 401, invalid JSON → 400.
  Unknown errors are 500 with `Something went wrong!` outside development. Don't catch errors in a controller
  just to re-shape them; let them reach the handler.

## 7. A resource, end to end

### Model: `models/productModel.js`

```js
import { model, Schema } from 'mongoose';

const productSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  sku: {
    type: String,
    required: true,
    unique: true,
  },
  price: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ['active', 'archived'],
    default: 'active',
  },
  category: {
    type: Schema.Types.ObjectId,
    ref: 'Category',
    default: null,
  },
}, {
  timestamps: true,
});

productSchema.index({ name: 1 });
productSchema.index({ category: 1 });

const Product = model('Product', productSchema);

export default Product;
```

- Every field as an object with `type`; `required`, `default`, `enum`, `unique`, `ref` as needed.
- `timestamps: true` always. Indexes after the schema, for the fields lists filter or sort on.
- Secrets get `select: false` (`password`). Hooks and methods use `function` so `this` works; Mongoose 9 hooks
  are `async function ()` with no `next`.
- When the project is a smaller copy of an existing system, take field names and enum values from that system.
- **A new field on a model that already has data** is not `required: true` in the schema: every old document
  would then fail its next `save()`, so updates to old records break. Give it `default: null`, require it in the
  create validator, and say in the reply that old records have no value yet.

### Validators: `middlewares/productValidatorMiddleware.js`

```js
import { z } from 'zod';
import { validate } from '../utils/validator.js';

const objectId = name => z.string(`${name} is required`).trim().toLowerCase().regex(/^[0-9a-f]{24}$/, `Invalid ${name}`);

const createProductSchema = z.object({
  name: z.string('Name is required').trim().min(1, 'Name is required'),
  sku: z.string('SKU is required').trim().min(1, 'SKU is required'),
  price: z.number('Price must be a number').positive('Price must be positive'),
  category: objectId('Category ID').optional(),
});

const updateProductSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').optional(),
  price: z.number('Price must be a number').positive('Price must be positive').optional(),
  status: z.enum(['active', 'archived'], 'Status must be active or archived').optional(),
  category: objectId('Category ID').optional(),
});

const getProductsSchema = z.object({
  category: objectId('Category ID').optional(),
  from: z.coerce.date('Invalid from date').optional(),
  to: z.coerce.date('Invalid to date').optional(),
});

export const validateCreateProduct = validate(createProductSchema);
export const validateUpdateProduct = validate(updateProductSchema);
export const validateGetProducts = validate(getProductsSchema, 'query');
```

- One file per resource. `validate(schema)` checks `req.body`; `validate(schema, 'query')` checks query params.
  It replaces `req[source]` with the parsed value, so unknown keys are dropped and coerced values arrive typed.
- A failure is `400 { status: 'fail', message: 'Validation failed', errors: [{ path, message }] }`.
- Write the message for each rule. Use `objectId(name)` for IDs, `z.coerce` for query numbers and dates,
  `z.discriminatedUnion` for shapes that depend on a `type` field.
- Validators check shape. Checks that need the database (does that category exist, is that email taken) go in the
  controller.

### Controller: `controllers/productController.js`

```js
import Category from '../models/categoryModel.js';
import Product from '../models/productModel.js';
import AppError from '../utils/appError.js';
import catchAsync from '../utils/catchAsync.js';

export const createProduct = catchAsync(async (req, res, next) => {
  const { name, sku, price, category } = req.body;

  if (category && !(await Category.exists({ _id: category }))) {
    return next(new AppError('No category found with that ID', 400));
  }

  const product = await Product.create({ name, sku, price, category });

  res.status(201).json({
    status: 'success',
    data: product,
  });
});

export const getAllProducts = catchAsync(async (req, res) => {
  const { category, from, to } = req.query;
  const filter = {};

  if (category) {
    filter.category = category;
  }

  if (from || to) {
    filter.createdAt = {};
    if (from)
      filter.createdAt.$gte = from;
    if (to)
      filter.createdAt.$lte = to;
  }

  const products = await Product.find(filter).sort({ createdAt: -1 });

  res.status(200).json({
    status: 'success',
    results: products.length,
    data: products,
  });
});

export const getProduct = catchAsync(async (req, res, next) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return next(new AppError('No product found with that ID', 404));
  }

  res.status(200).json({
    status: 'success',
    data: product,
  });
});

export const updateProduct = catchAsync(async (req, res, next) => {
  const { name, price, status, category } = req.body;

  const product = await Product.findById(req.params.id);

  if (!product) {
    return next(new AppError('No product found with that ID', 404));
  }

  if (category && !(await Category.exists({ _id: category }))) {
    return next(new AppError('No category found with that ID', 400));
  }

  product.name = name ?? product.name;
  product.price = price ?? product.price;
  product.status = status ?? product.status;
  product.category = category ?? product.category;

  await product.save();

  res.status(200).json({
    status: 'success',
    data: product,
  });
});

export const deleteProduct = catchAsync(async (req, res, next) => {
  const product = await Product.findByIdAndDelete(req.params.id);

  if (!product) {
    return next(new AppError('No product found with that ID', 404));
  }

  res.status(204).send();
});
```

- Destructure the fields you accept from `req.body`; never pass `req.body` straight to `create` or `save`.
- Put each input in a named const, then the call, then respond. Don't nest calls inside arguments.
- Update with `findById`, `field = value ?? field`, `save()`, so schema validation and hooks run. Don't use
  `findByIdAndUpdate` with the raw body.
- A referenced ID that doesn't exist is a 400 on the referencing request; a missing `:id` is a 404.
- Delete what depends on a deleted record in the same controller (events of a deleted geofence, and so on).
- Let a unique index catch duplicates (the handler answers 409), or check first with `findOne` when you want a
  friendlier message.
- Never put request text into `$regex` as it is: `(` makes a 500 and a crafted pattern can hang the database.
  Escape it with a helper in `utils/escapeRegex.js`, or match exactly:

```js
export const escapeRegex = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
```

```js
filter.name = { $regex: escapeRegex(name), $options: 'i' };
```

### Route: `routes/APIs/productRoute.js`

```js
import { Router } from 'express';
import { createProduct, deleteProduct, getAllProducts, getProduct, updateProduct } from '../../controllers/productController.js';
import { validateCreateProduct, validateGetProducts, validateUpdateProduct } from '../../middlewares/productValidatorMiddleware.js';

const routes = Router();

routes.route('/').get(validateGetProducts, getAllProducts).post(validateCreateProduct, createProduct);

routes.route('/:id').get(getProduct).patch(validateUpdateProduct, updateProduct).delete(deleteProduct);

export { routes as productRoutes };
```

- `routes.route(path)` chains methods; validators go right before their controller.
- Static paths (`/events`, `/me`) are declared before `/:id`, or `/:id` swallows them.
- Updates are `PATCH`. A sub-collection is `/:id/messages`.

### Register it: `routes/indexRoute.js`

```js
import { Router } from 'express';
import { productRoutes } from './APIs/productRoute.js';

const routes = Router();

routes.use('/products', productRoutes);

export { routes as indexRoutes };
```

## 8. Responses

| Case | Status | Body |
| --- | --- | --- |
| Read one, update | 200 | `{ status: 'success', data }` |
| List | 200 | `{ status: 'success', results, data: [...] }` |
| Create | 201 | `{ status: 'success', data }` |
| Delete | 204 | no body (`res.status(204).send()`) |
| Login / register | 200 / 201 | `{ status: 'success', token, data: { user } }` |
| Client error | 4xx | `{ status: 'fail', message, errors }` |
| Server error | 5xx | `{ status: 'error', message }` |

Never send password hashes or internal fields; pick the fields for user responses.

## 9. Comments and naming

- Few comments. Add one only when the code can't say it: a non-obvious ordering, a library quirk, a "why".
  Don't narrate what the next line does, and don't leave commented-out code. Explain changes in the chat reply.
- Spell names right; a typo in a name (`exitingDevice`, `syncDeicesCron.js`) stays forever. Prefer `const`.
- Unused handler params start with `_` (`_req`, `_res`).
- When a service calls another service's path, wrap the param: `` `/devices/${encodeURIComponent(req.params.id)}` ``.
