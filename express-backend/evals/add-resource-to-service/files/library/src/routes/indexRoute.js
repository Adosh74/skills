import { Router } from 'express';
import { bookRoutes } from './APIs/bookRoute.js';

const routes = Router();

routes.use('/books', bookRoutes);

export { routes as indexRoutes };
