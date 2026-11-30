from types import SimpleNamespace

from app.services.runner import _agent_failure, _build_llm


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
