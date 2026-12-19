import { model, Schema } from 'mongoose';

const bookSchema = new Schema({
  title: {
    type: String,
    required: true,
  },
  isbn: {
    type: String,
    required: true,
    unique: true,
  },
  publishedYear: {
    type: Number,
    default: null,
  },
  copies: {
    type: Number,
    default: 1,
  },
}, {
  timestamps: true,
});

bookSchema.index({ title: 1 });

const Book = model('Book', bookSchema);

export default Book;
