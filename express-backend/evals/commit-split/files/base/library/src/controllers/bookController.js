import Book from '../models/bookModel.js';
import AppError from '../utils/appError.js';
import catchAsync from '../utils/catchAsync.js';
import { escapeRegex } from '../utils/escapeRegex.js';

export const createBook = catchAsync(async (req, res) => {
  const { title, isbn, publishedYear, copies } = req.body;

  const book = await Book.create({ title, isbn, publishedYear, copies });

  res.status(201).json({
    status: 'success',
    data: book,
  });
});

export const getAllBooks = catchAsync(async (req, res) => {
  const { title } = req.query;
  const filter = {};

  if (title) {
    filter.title = { $regex: escapeRegex(title), $options: 'i' };
  }

  const books = await Book.find(filter).sort({ title: 1 });

  res.status(200).json({
    status: 'success',
    results: books.length,
    data: books,
  });
});

export const getBook = catchAsync(async (req, res, next) => {
  const book = await Book.findById(req.params.id);

  if (!book) {
    return next(new AppError('No book found with that ID', 404));
  }

  res.status(200).json({
    status: 'success',
    data: book,
  });
});

export const updateBook = catchAsync(async (req, res, next) => {
  const { title, publishedYear, copies } = req.body;

  const book = await Book.findById(req.params.id);

  if (!book) {
    return next(new AppError('No book found with that ID', 404));
  }

  book.title = title ?? book.title;
  book.publishedYear = publishedYear ?? book.publishedYear;
  book.copies = copies ?? book.copies;

  await book.save();

  res.status(200).json({
    status: 'success',
    data: book,
  });
});
