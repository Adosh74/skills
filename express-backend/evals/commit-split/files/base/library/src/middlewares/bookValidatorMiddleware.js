import { z } from 'zod';
import { validate } from '../utils/validator.js';

const createBookSchema = z.object({
  title: z.string('Title is required').trim().min(1, 'Title is required'),
  isbn: z.string('ISBN is required').trim().min(1, 'ISBN is required'),
  publishedYear: z.number('Published year must be a number').int().optional(),
  copies: z.number('Copies must be a number').int().min(0, 'Copies cannot be negative').optional(),
});

const updateBookSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').optional(),
  publishedYear: z.number('Published year must be a number').int().optional(),
  copies: z.number('Copies must be a number').int().min(0, 'Copies cannot be negative').optional(),
});

const getBooksSchema = z.object({
  title: z.string().trim().optional(),
});

export const validateCreateBook = validate(createBookSchema);
export const validateUpdateBook = validate(updateBookSchema);
export const validateGetBooks = validate(getBooksSchema, 'query');
