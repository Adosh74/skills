import { Router } from 'express';
import { createBook, getAllBooks, getBook, updateBook } from '../../controllers/bookController.js';
import { validateCreateBook, validateGetBooks, validateUpdateBook } from '../../middlewares/bookValidatorMiddleware.js';

const routes = Router();

routes.route('/').get(validateGetBooks, getAllBooks).post(validateCreateBook, createBook);

routes.route('/:id').get(getBook).patch(validateUpdateBook, updateBook);

export { routes as bookRoutes };
