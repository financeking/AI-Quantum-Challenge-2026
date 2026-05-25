from __future__ import annotations

from fastapi import FastAPI

from .categorization import categorize_many
from .forecasting import mock_forecast
from .schemas import (
    CategorizeRequest,
    CategorizeResponse,
    ForecastRequest,
    ForecastResponse,
    RiskSignalsRequest,
    RiskSignalsResponse,
    ScoreRequest,
    ScoreResponse,
)
from .scoring import mock_score

app = FastAPI(
    title="SME Health Score AI Service",
    version="1.0.0",
    description="Mock AI service with stable contracts for scoring, forecasting, categorization, and risk signals.",
)


@app.get("/healthz")
def healthz() -> dict[str, str]:
    return {"status": "ok", "service": "sme-health-ai"}


@app.post("/ai/v1/score", response_model=ScoreResponse)
def score(request: ScoreRequest) -> ScoreResponse:
    return mock_score(request)


@app.post("/ai/v1/forecast", response_model=ForecastResponse)
def forecast(request: ForecastRequest) -> ForecastResponse:
    return mock_forecast(request)


@app.post("/ai/v1/categorize-transactions", response_model=CategorizeResponse)
def categorize_transactions(request: CategorizeRequest) -> CategorizeResponse:
    return CategorizeResponse(categories=categorize_many(request.transactions))


@app.post("/ai/v1/risk-signals", response_model=RiskSignalsResponse)
def risk_signals(request: RiskSignalsRequest) -> RiskSignalsResponse:
    signals = []
    if request.score < 60:
        signals.append(
            {
                "severity": "high",
                "signal_type": "score",
                "title": "Health score below lender comfort range",
                "description": "Mock model recommends tightening cash controls before submission.",
            }
        )
    signals.append(
        {
            "severity": "medium",
            "signal_type": "cashflow",
            "title": "Receivable timing should be monitored",
            "description": "Late collections can reduce short-term runway under downside scenarios.",
        }
    )
    return RiskSignalsResponse(risk_signals=signals)
