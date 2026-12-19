import asyncio
import sys
from collections.abc import Callable


def loop_factory(use_subprocess: bool = False) -> Callable[[], asyncio.AbstractEventLoop]:
    if sys.platform == 'win32':
        return asyncio.ProactorEventLoop()

    from uvicorn.loops.auto import auto_loop_factory

    return auto_loop_factory(use_subprocess=use_subprocess)
