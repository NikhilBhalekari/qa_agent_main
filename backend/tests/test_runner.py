import asyncio

from types import SimpleNamespace

import pytest

from app.config import Settings
from app.services.runner import _agent_failure, _build_llm, _exception_message
from app.uvicorn_loop import loop_factory


def test_build_llm_returns_browser_use_google_model(monkeypatch):
    monkeypatch.setenv('GOOGLE_API_KEY', 'test-key')

    llm = _build_llm('gemini-3.1-pro-preview')

    assert llm.provider == 'google'
    assert llm.model == 'gemini-3.1-pro-preview'


def test_agent_failure_reports_provider_errors():
    result = SimpleNamespace(
        is_successful=lambda: None,
        errors=lambda: [None, 'provider quota exceeded'],
    )

    assert _agent_failure(result) == 'provider quota exceeded'


def test_agent_failure_accepts_successful_completion():
    result = SimpleNamespace(
        is_successful=lambda: True,
        errors=lambda: [],
    )

    assert _agent_failure(result) is None


def test_exception_message_falls_back_to_type_for_empty_message():
    assert _exception_message(RuntimeError()) == 'RuntimeError (empty exception message)'


def test_exception_message_preserves_existing_message():
    assert _exception_message(RuntimeError('browser startup failed')) == 'browser startup failed'


@pytest.mark.parametrize(('environment', 'expected'), [('local', False), ('prod', True)])
def test_browser_headless_default_matches_environment(monkeypatch, environment, expected):
    monkeypatch.delenv('BROWSER_HEADLESS', raising=False)

    assert Settings(env=environment).browser_headless is expected


@pytest.mark.parametrize(('configured', 'expected'), [('true', True), ('false', False)])
def test_browser_headless_environment_variable_overrides_default(monkeypatch, configured, expected):
    monkeypatch.setenv('BROWSER_HEADLESS', configured)

    assert Settings(env='prod').browser_headless is expected


def test_windows_loop_factory_supports_browser_subprocesses(monkeypatch):
    proactor_event_loop = getattr(asyncio, 'ProactorEventLoop', None)
    if proactor_event_loop is None:
        pytest.skip('Windows Proactor event loop is not available')

    monkeypatch.setattr('app.uvicorn_loop.sys.platform', 'win32')
    loop = loop_factory(use_subprocess=True)
    try:
        assert isinstance(loop, proactor_event_loop)
        assert type(loop)._make_subprocess_transport is not asyncio.BaseEventLoop._make_subprocess_transport
    finally:
        loop.close()
