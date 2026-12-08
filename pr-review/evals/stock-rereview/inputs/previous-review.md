# API PR 12 at `a120001`

1. Deployed clients still read `available`. The response drops that field.
2. Old rows omit `reserved`. Subtracting it produces `NaN`.

Request changes. The companion client's fallback works for both shapes.
