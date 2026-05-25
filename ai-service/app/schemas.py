from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any

from pydantic import BaseModel, Field


class ScoreRequest(BaseModel):
    company_id: str
    transactions: dict[str, Any] = Field(default_factory=dict)
    model_version: str = "mock-v1"


class ScoreComponent(BaseModel):
    key: str
    label: str
    weight: float
    score: int
    explanation: str
    trend: str
    recommendation: str


class ScoreResponse(BaseModel):
    company_id: str
    score: int
    risk_level: str
    summary: str
    source: str = "ai-mock"
    created_at: datetime = Field(default_factory=datetime.utcnow)
    components: list[ScoreComponent]


class ForecastRequest(BaseModel):
    company_id: str
    scenario: str = "Base case"
    horizon_days: int = 90
    model_version: str = "mock-v1"


class ForecastPoint(BaseModel):
    date: date
    balance: float
    inflow: float
    outflow: float


class ForecastResponse(BaseModel):
    company_id: str
    scenario: str
    horizon_days: int
    opening_cash: float
    closing_cash: float
    net_cashflow: float
    runway_days: int
    points: list[ForecastPoint]
    warnings: list[str]
    created_at: datetime = Field(default_factory=datetime.utcnow)


class CategorizeRequest(BaseModel):
    transactions: list[dict[str, Any]]


class CategorizeResponse(BaseModel):
    categories: list[dict[str, Any]]


class RiskSignalsRequest(BaseModel):
    company_id: str
    score: int = 70
    metrics: dict[str, Any] = Field(default_factory=dict)


class RiskSignalsResponse(BaseModel):
    risk_signals: list[dict[str, Any]]


def future_points(opening_cash: float, daily_inflow: float, daily_outflow: float, horizon: int) -> list[ForecastPoint]:
    balance = opening_cash
    points: list[ForecastPoint] = []
    for day in range(1, horizon + 1):
        multiplier = 1.25 if day % 30 < 8 else 0.82 if day % 30 > 23 else 1
        inflow = daily_inflow * multiplier
        outflow = daily_outflow * (1.35 if day % 30 == 25 else 1)
        balance += inflow - outflow
        points.append(
            ForecastPoint(
                date=date.today() + timedelta(days=day),
                balance=round(balance, 2),
                inflow=round(inflow, 2),
                outflow=round(outflow, 2),
            )
        )
    return points
