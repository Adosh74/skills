---
type: llm
focus: trace
weight: 1
---

In clinic/appointments/src, process.env is read only in config.js, which validates the environment with a zod schema.
