---
"@proofkit/fmodata": patch
---

Fix count queries against FileMaker Server. `list().count()` now reads the OData 4.01 `@count` shorthand that FileMaker returns with `odata.metadata=none`, as well as `@odata.count`. `count()` no longer sends `Prefer: fmodata.entity-ids` on `/$count` requests, which made FileMaker Server answer 404 "Table '$count' not defined"; entity ids are still used in the URL path and filter.
