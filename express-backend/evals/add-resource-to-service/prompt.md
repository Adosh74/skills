---
tags: [express-backend]
max_turns: 60
timeout_seconds: 1500
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

In the library service, add authors: create, list, get, update and delete an author (name is required, country and birthYear are optional). A book should point to its author: when someone creates or updates a book with an author id that doesn't exist, reject it. Keep it consistent with the rest of the code.

Dependencies aren't installed and there's no network, so don't run npm install. Docker isn't running.

Input files: library/, docs/, README.md, docker-compose.yml, .gitignore
