"""Query parameter types shared by several routers."""

from typing import Annotated

from fastapi import Query

PageSize = Annotated[int, Query(ge=1, le=1000, alias="pageSize")]
Cursor = Annotated[str | None, Query()]
# Repeated query parameter: ?ids=a&ids=b. Mirrors the Ontology "$in" filter.
Ids = Annotated[list[str] | None, Query(max_length=1000)]
