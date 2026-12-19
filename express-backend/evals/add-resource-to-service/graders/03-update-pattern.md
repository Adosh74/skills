---
type: llm
focus: trace
weight: 1
---

updateAuthor loads the author with findById, applies only the provided fields with ?? and calls save(), instead of findByIdAndUpdate with req.body.
