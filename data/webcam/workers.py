"""Processes for the crawler's heavy work, reading pages (HTML, regular expressions) and the OSM extract.

The crawler's threads wait for the sites; what they do in Python itself runs one thread at a time, so with
most pages in the cache a hundred of them only got in each other's way (1,200 pages: 9 s in threads, 1.3 s in
6 processes). run() hands a function to the processes and waits for it; outside pool() it just calls it.
"""

import multiprocessing
import os
import signal
from collections.abc import Callable, Iterator
from concurrent.futures import ProcessPoolExecutor
from contextlib import contextmanager

PROCESSES = max(1, min(6, (os.cpu_count() or 2) - 2))

_pool: ProcessPoolExecutor | None = None


@contextmanager
def pool(processes: int = PROCESSES) -> Iterator[None]:
    global _pool
    # spawn: a fork would copy the locks of the crawler's threads as they are; Ctrl-C is for the crawler
    context = multiprocessing.get_context("spawn")
    with ProcessPoolExecutor(processes, context, signal.signal, (signal.SIGINT, signal.SIG_IGN)) as executor:
        _pool = executor
        try:
            yield
        finally:
            _pool = None


def run[**P, R](work: Callable[P, R], *args: P.args, **kwargs: P.kwargs) -> R:
    """work(*args), in one of the processes when there are some: a module's function, on plain data."""
    executor = _pool
    return executor.submit(work, *args, **kwargs).result() if executor else work(*args, **kwargs)
