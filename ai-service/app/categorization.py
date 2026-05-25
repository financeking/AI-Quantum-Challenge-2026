from __future__ import annotations


KEYWORDS = {
    "revenue": ["invoice", "sale", "customer", "settlement", "revenue"],
    "debt": ["loan", "interest", "repayment", "debt"],
    "tax": ["tax", "vat", "customs"],
    "payroll": ["salary", "payroll", "benefit"],
    "inventory": ["inventory", "supplier", "stock", "raw material"],
    "receivable": ["receivable", "collection"],
}


def categorize(description: str) -> tuple[str, float]:
    text = description.lower()
    for category, words in KEYWORDS.items():
        if any(word in text for word in words):
            return category, 0.9
    return "expense", 0.72


def categorize_many(transactions: list[dict]) -> list[dict]:
    output: list[dict] = []
    for item in transactions:
        category, confidence = categorize(str(item.get("description", "")))
        output.append(
            {
                "id": item.get("id"),
                "suggested_category": category,
                "confidence": confidence,
                "reason": "Keyword-based mock categorization. Swap with NLP classifier later.",
            }
        )
    return output
