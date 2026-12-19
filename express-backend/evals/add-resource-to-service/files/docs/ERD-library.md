# ERD: Library

The library service stores the books a small library owns.

## Storage

MongoDB database `library`.

### books

| Field | Type | Notes |
| --- | --- | --- |
| `title` | String | required, indexed |
| `isbn` | String | required, unique |
| `publishedYear` | Number | default `null` |
| `copies` | Number | default `1` |
| `createdAt`, `updatedAt` | Date | timestamps |

## Clients

### HTTP (prefix `/api/v1`)

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/books` | List books; `?title=` searches by title |
| POST | `/books` | Create a book |
| GET | `/books/:id` | Get one book |
| PATCH | `/books/:id` | Update a book |
