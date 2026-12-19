---
type: llm
focus: trace
weight: 1
---

Create, update and list requests are validated by zod schemas in clinic/appointments/src/middlewares/appointmentValidatorMiddleware.js, and a validation failure answers 400 with an errors list of { path, message }.
