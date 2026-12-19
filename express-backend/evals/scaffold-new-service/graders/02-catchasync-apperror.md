---
type: llm
focus: trace
weight: 1
---

Every exported async controller in clinic/appointments/src/controllers is wrapped in catchAsync, and a missing appointment is answered with next(new AppError(..., 404)).
