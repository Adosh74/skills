---
tags: [express-backend]
max_turns: 60
timeout_seconds: 1500
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

I'm starting a backend for a small clinic booking app. Make the first service, `appointments`, in ./clinic/appointments with Express and MongoDB. It needs endpoints to create, list, get one and update appointments. Fields: patientName, doctorName, startsAt (a date) and status (booked, cancelled or done; booked by default). The list should filter by doctorName and by a from/to range on startsAt. Also add ./clinic/docker-compose.yml that runs it with Mongo.

Dependencies aren't installed and there's no network, so don't run npm install. Docker isn't running.
