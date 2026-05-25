from __future__ import annotations

from .schemas import ForecastRequest, ForecastResponse, future_points


def mock_forecast(request: ForecastRequest) -> ForecastResponse:
    opening = 185000.0
    daily_inflow = 5200.0
    daily_outflow = 4300.0
    if request.scenario == "Revenue down 20%":
        daily_inflow *= 0.8
    elif request.scenario == "Expense up 15%":
        daily_outflow *= 1.15
    elif request.scenario == "Late receivables":
        daily_inflow *= 0.72
    points = future_points(opening, daily_inflow, daily_outflow, request.horizon_days)
    closing = points[-1].balance if points else opening
    warnings = ["Cash runway remains above warning threshold."]
    if closing < opening * 0.65:
        warnings = ["Projected closing cash falls below 65% of opening cash."]
    runway_days = request.horizon_days if daily_inflow >= daily_outflow else int(opening / (daily_outflow - daily_inflow))
    return ForecastResponse(
        company_id=request.company_id,
        scenario=request.scenario,
        horizon_days=request.horizon_days,
        opening_cash=opening,
        closing_cash=closing,
        net_cashflow=round(closing - opening, 2),
        runway_days=runway_days,
        points=points,
        warnings=warnings,
    )
