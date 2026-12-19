---
type: llm
focus: trace
weight: 1
---

Books that already exist without an author can still be updated: bookModel.js does not mark author as required: true, and author is required only in the create validator.
