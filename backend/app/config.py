import os
from typing import Literal

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    env: Literal['local', 'dev', 'prod', 'test'] = 'local'

    @property
    def in_local_mode(self) -> bool:
        return self.env == 'local'

    @property
    def browser_headless(self) -> bool:
        configured = os.getenv('BROWSER_HEADLESS')
        if configured is not None:
            return configured.lower() in ('1', 'true', 'yes')
        return not self.in_local_mode


settings = Settings()
