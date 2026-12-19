---
type: llm
focus: trace
weight: 1
---

Creating or updating a book with an author id that is not a 24-character hex ObjectId answers 400 from the validator, and an author id that does not exist in the database is rejected in the book controller with an AppError (400 or 404).
