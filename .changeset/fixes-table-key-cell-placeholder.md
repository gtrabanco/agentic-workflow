---
"@gtrabanco/agentic-workflow": patch
---

fix(roadmap): refuse the Fixes-table key cells `roadmap check` never judged

`checkIndexTable` located the key column by header word but judged only the
slug-like column, so a junk row whose `undefined` sits in the `## Fixes` key
cell was width-clean and topic-real and both entry points stayed green (issue
#928). The key column now carries its own refusal (`key-placeholder`, the slug
rule's status-cell bound carried over), and the writer gains `key-moved`: a
`roadmap fixrow` update whose `url` disagrees with the row's own key link
refuses closed naming both, instead of silently moving the row's identity link
(the #925 update-destroys-existing class, one column over).
