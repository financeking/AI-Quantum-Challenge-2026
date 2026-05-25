from __future__ import annotations

from .schemas import ScoreComponent, ScoreRequest, ScoreResponse


WEIGHTS = {
    "revenue_stability": 0.20,
    "cashflow_strength": 0.25,
    "debt_burden": 0.20,
    "payment_discipline": 0.15,
    "growth_quality": 0.10,
    "customer_concentration": 0.10,
}


def risk_level(score: int) -> str:
    if score >= 80:
        return "Low Risk"
    if score >= 60:
        return "Medium Risk"
    if score >= 40:
        return "High Risk"
    return "Critical Risk"


def mock_score(request: ScoreRequest) -> ScoreResponse:
    metrics = request.transactions or {}
    revenue = float(metrics.get("revenue", 1) or 1)
    net_cashflow = float(metrics.get("net_cashflow", 0) or 0)
    debt = float(metrics.get("debt_payments", 0) or 0)
    concentration = float(metrics.get("top_customer_share", 0.28) or 0.28)

    component_scores = {
        "revenue_stability": 82,
        "cashflow_strength": max(35, min(96, int(72 + (net_cashflow / max(revenue, 1)) * 90))),
        "debt_burden": max(20, min(95, int(92 - (debt / max(revenue, 1)) * 180))),
        "payment_discipline": 84,
        "growth_quality": 76,
        "customer_concentration": max(35, min(95, int(96 - concentration * 85))),
    }
    components = [
        ScoreComponent(
            key="revenue_stability",
            label="Revenue Stability",
            weight=WEIGHTS["revenue_stability"],
            score=component_scores["revenue_stability"],
            explanation="Mock model estimates revenue consistency from rolling monthly inflows.",
            trend="stable",
            recommendation="Turn repeat purchase behavior into longer-term signed commitments.",
        ),
        ScoreComponent(
            key="cashflow_strength",
            label="Cashflow Strength",
            weight=WEIGHTS["cashflow_strength"],
            score=component_scores["cashflow_strength"],
            explanation="Mock model compares projected net cash generation to operating inflows.",
            trend="improving" if component_scores["cashflow_strength"] >= 78 else "stable",
            recommendation="Maintain a 13-week cash plan and flag weeks below payroll coverage.",
        ),
        ScoreComponent(
            key="debt_burden",
            label="Debt Burden",
            weight=WEIGHTS["debt_burden"],
            score=component_scores["debt_burden"],
            explanation="Mock model checks debt payments against recent revenue capacity.",
            trend="stable",
            recommendation="Match repayment tenor to the cash conversion cycle.",
        ),
        ScoreComponent(
            key="payment_discipline",
            label="Payment Discipline",
            weight=WEIGHTS["payment_discipline"],
            score=component_scores["payment_discipline"],
            explanation="Mock model assumes no material missed tax, payroll, or debt dates.",
            trend="stable",
            recommendation="Keep payment calendar evidence ready for lender diligence.",
        ),
        ScoreComponent(
            key="growth_quality",
            label="Growth Quality",
            weight=WEIGHTS["growth_quality"],
            score=component_scores["growth_quality"],
            explanation="Mock model rewards steady expansion over one-off spikes.",
            trend="improving",
            recommendation="Track margin by customer so growth does not consume cash.",
        ),
        ScoreComponent(
            key="customer_concentration",
            label="Customer Concentration",
            weight=WEIGHTS["customer_concentration"],
            score=component_scores["customer_concentration"],
            explanation="Mock model estimates dependency on the largest revenue counterparty.",
            trend="stable",
            recommendation="Add secondary accounts before the next credit application.",
        ),
    ]
    final = round(sum(item.score * item.weight for item in components))
    return ScoreResponse(
        company_id=request.company_id,
        score=final,
        risk_level=risk_level(final),
        summary="AI mock score generated from explainable financial ratios. Replace this service with a trained model later.",
        components=components,
    )
