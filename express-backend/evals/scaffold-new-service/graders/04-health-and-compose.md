---
type: llm
focus: trace
weight: 1
---

The service has GET /health outside /api/v1 that answers 503 until MongoDB is connected, and clinic/docker-compose.yml gives Mongo and the service healthchecks, with the service depending on mongo with condition: service_healthy.
