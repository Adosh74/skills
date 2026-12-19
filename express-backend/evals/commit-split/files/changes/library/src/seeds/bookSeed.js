import { serverEnv } from '../config.js';
import { LOGGER } from '../logging.js';
import Book from '../models/bookModel.js';

const SAMPLE_BOOKS = [
  { title: 'The Cairo Trilogy', isbn: '9780385264662', publishedYear: 1956, copies: 3 },
  { title: 'Season of Migration to the North', isbn: '9781590173022', publishedYear: 1966, copies: 2 },
  { title: 'Men in the Sun', isbn: '9780894108570', publishedYear: 1963, copies: 1 },
];

async function seedBooks() {
  if (!serverEnv.seedSampleBooks)
    return;

  try {
    const count = await Book.estimatedDocumentCount();

    if (count > 0) {
      LOGGER.info('Book seed skipped: books already exist');
      return;
    }

    await Book.insertMany(SAMPLE_BOOKS);

    LOGGER.info(`Seeded ${SAMPLE_BOOKS.length} sample books`);
  }
  catch (error) {
    LOGGER.error({ err: error }, 'Error seeding sample books');
  }
}

export default seedBooks;
