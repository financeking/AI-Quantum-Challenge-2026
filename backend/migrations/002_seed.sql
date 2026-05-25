INSERT INTO roles (name, description) VALUES
  ('sme', 'SME owner or finance operator'),
  ('lender', 'Bank, fintech, or lending analyst'),
  ('admin', 'Platform administrator')
ON CONFLICT (name) DO NOTHING;

INSERT INTO users (id, email, password_hash, full_name, role, email_verified) VALUES
  ('00000000-0000-0000-0000-000000000001', 'admin@example.com', crypt('password123', gen_salt('bf', 10)), 'Avery Nguyen', 'admin', true),
  ('00000000-0000-0000-0000-000000000002', 'sme@example.com', crypt('password123', gen_salt('bf', 10)), 'Linh Tran', 'sme', true),
  ('00000000-0000-0000-0000-000000000003', 'lender@example.com', crypt('password123', gen_salt('bf', 10)), 'Maya Patel', 'lender', true)
ON CONFLICT (email) DO NOTHING;

INSERT INTO companies (id, owner_id, name, legal_name, industry, size, estimated_revenue, tax_id, country) VALUES
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'Aurora Textiles', 'Aurora Textiles Co., Ltd.', 'Manufacturing', '42 employees', 1840000, 'VN-ATX-001', 'Vietnam'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', 'Mekong Fresh Foods', 'Mekong Fresh Foods JSC', 'Food Distribution', '28 employees', 1260000, 'VN-MFF-002', 'Vietnam'),
  ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000002', 'Lotus Logistics', 'Lotus Logistics Services', 'Logistics', '65 employees', 2380000, 'VN-LLS-003', 'Vietnam')
ON CONFLICT (id) DO NOTHING;

INSERT INTO company_members (company_id, user_id, role) VALUES
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'owner'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', 'owner'),
  ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000002', 'owner')
ON CONFLICT (company_id, user_id) DO NOTHING;

INSERT INTO financial_accounts (company_id, provider, account_name, account_type, currency, balance, connected) VALUES
  ('10000000-0000-0000-0000-000000000001', 'VCB', 'Operating Account', 'checking', 'USD', 218500, true),
  ('10000000-0000-0000-0000-000000000002', 'ACB', 'Main Collections', 'checking', 'USD', 98500, true),
  ('10000000-0000-0000-0000-000000000003', 'HSBC', 'Treasury Account', 'checking', 'USD', 312200, true);

WITH company_profile(company_id, base_revenue, supplier_ratio, payroll_ratio, debt_ratio) AS (
  VALUES
    ('10000000-0000-0000-0000-000000000001'::uuid, 145000::numeric, 0.38::numeric, 0.18::numeric, 0.07::numeric),
    ('10000000-0000-0000-0000-000000000002'::uuid, 98000::numeric, 0.52::numeric, 0.16::numeric, 0.11::numeric),
    ('10000000-0000-0000-0000-000000000003'::uuid, 188000::numeric, 0.34::numeric, 0.22::numeric, 0.06::numeric)
),
months AS (
  SELECT idx, (date_trunc('month', current_date) - ((11 - idx) || ' months')::interval)::date AS month_start
  FROM generate_series(0, 11) AS idx
)
INSERT INTO transactions (company_id, posted_at, description, counterparty, amount, direction, category, ai_category, confidence, source)
SELECT company_id, month_start + 3, 'Customer invoice settlement', 'Northstar Retail', round(base_revenue * (0.62 + idx * 0.012), 2), 'inflow', 'revenue', 'revenue', 0.94, 'seed'
FROM company_profile, months
UNION ALL
SELECT company_id, month_start + 14, 'Recurring wholesale revenue', 'Harbor Trading', round(base_revenue * (0.28 + (idx % 3) * 0.018), 2), 'inflow', 'revenue', 'revenue', 0.91, 'seed'
FROM company_profile, months
UNION ALL
SELECT company_id, month_start + 19, 'Receivables collection', 'Metro Commercial', round(base_revenue * (0.18 + (idx % 4) * 0.01), 2), 'inflow', 'receivable', 'receivable', 0.88, 'seed'
FROM company_profile, months
UNION ALL
SELECT company_id, month_start + 5, 'Supplier and inventory purchase', 'Core Supplier Network', round(base_revenue * supplier_ratio * (0.94 + (idx % 5) * 0.012), 2), 'outflow', 'inventory', 'inventory', 0.90, 'seed'
FROM company_profile, months
UNION ALL
SELECT company_id, month_start + 25, 'Payroll and benefits', 'Employees', round(base_revenue * payroll_ratio, 2), 'outflow', 'payroll', 'payroll', 0.96, 'seed'
FROM company_profile, months
UNION ALL
SELECT company_id, month_start + 21, 'Loan repayment', 'Commercial Bank', round(base_revenue * debt_ratio, 2), 'outflow', 'debt', 'debt', 0.93, 'seed'
FROM company_profile, months
UNION ALL
SELECT company_id, month_start + 28, 'VAT and tax payment', 'Tax Authority', round(base_revenue * 0.045, 2), 'outflow', 'tax', 'tax', 0.92, 'seed'
FROM company_profile, months
UNION ALL
SELECT company_id, month_start + 12, 'Rent, utilities, SaaS, and operations', 'Operating Vendors', round(base_revenue * 0.11, 2), 'outflow', 'expense', 'expense', 0.86, 'seed'
FROM company_profile, months;

INSERT INTO health_scores (id, company_id, score, risk_level, period_start, period_end, summary, source, model_version, created_at) VALUES
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 84, 'Low Risk', current_date - interval '12 months', current_date, 'Strong lender-ready profile with resilient cashflow and manageable obligations.', 'seed', 'mvp-v1', now() - interval '2 months'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 87, 'Low Risk', current_date - interval '12 months', current_date, 'Working capital improved and revenue volatility remains controlled.', 'seed', 'mvp-v1', now() - interval '12 days'),
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 68, 'Medium Risk', current_date - interval '12 months', current_date, 'Fundable profile with inventory pressure and debt capacity to monitor.', 'seed', 'mvp-v1', now() - interval '9 days'),
  ('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000003', 76, 'Medium Risk', current_date - interval '12 months', current_date, 'Healthy logistics profile with concentration and receivable timing risk.', 'seed', 'mvp-v1', now() - interval '7 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO score_components (health_score_id, component_key, label, weight, score, explanation, trend, recommendation) VALUES
  ('20000000-0000-0000-0000-000000000002', 'revenue_stability', 'Revenue Stability', 0.20, 88, 'Revenue has remained predictable across the last 12 months.', 'improving', 'Keep recurring purchase orders and reduce seasonal discounting.'),
  ('20000000-0000-0000-0000-000000000002', 'cashflow_strength', 'Cashflow Strength', 0.25, 91, 'Cash generation covers operating obligations with margin.', 'improving', 'Protect current cash buffer and add rolling 13-week cash planning.'),
  ('20000000-0000-0000-0000-000000000002', 'debt_burden', 'Debt Burden', 0.20, 82, 'Debt payments remain moderate versus revenue.', 'stable', 'Maintain DSCR above lender covenant thresholds.'),
  ('20000000-0000-0000-0000-000000000002', 'payment_discipline', 'Payment Discipline', 0.15, 90, 'Payroll and tax payments are consistently on schedule.', 'stable', 'Keep tax calendar controls in place.'),
  ('20000000-0000-0000-0000-000000000002', 'growth_quality', 'Growth Quality', 0.10, 78, 'Growth is steady without severe revenue spikes.', 'improving', 'Prioritize higher-margin repeat customers.'),
  ('20000000-0000-0000-0000-000000000002', 'customer_concentration', 'Customer Concentration', 0.10, 80, 'Top customer share is acceptable but should be monitored.', 'stable', 'Add two mid-sized customers to reduce concentration.'),
  ('20000000-0000-0000-0000-000000000003', 'revenue_stability', 'Revenue Stability', 0.20, 66, 'Revenue is seasonal due to distribution cycles.', 'stable', 'Use quarterly contracts to reduce sales troughs.'),
  ('20000000-0000-0000-0000-000000000003', 'cashflow_strength', 'Cashflow Strength', 0.25, 63, 'Inventory purchases absorb cash before collections arrive.', 'declining', 'Negotiate supplier terms and tighten stock turnover.'),
  ('20000000-0000-0000-0000-000000000003', 'debt_burden', 'Debt Burden', 0.20, 58, 'Debt service is above ideal lender comfort.', 'declining', 'Restructure short tenor debt into working capital lines.'),
  ('20000000-0000-0000-0000-000000000003', 'payment_discipline', 'Payment Discipline', 0.15, 74, 'Core obligations are paid but with limited buffer.', 'stable', 'Set cash reserve triggers before payroll week.'),
  ('20000000-0000-0000-0000-000000000003', 'growth_quality', 'Growth Quality', 0.10, 72, 'Growth is demand-led but margin sensitive.', 'improving', 'Track gross margin by customer segment.'),
  ('20000000-0000-0000-0000-000000000003', 'customer_concentration', 'Customer Concentration', 0.10, 69, 'A few restaurant chains dominate inflows.', 'stable', 'Diversify across retail and hospitality buyers.'),
  ('20000000-0000-0000-0000-000000000004', 'revenue_stability', 'Revenue Stability', 0.20, 77, 'Logistics revenue is consistent with a mild month-end peak.', 'stable', 'Convert recurring routes into annual contracts.'),
  ('20000000-0000-0000-0000-000000000004', 'cashflow_strength', 'Cashflow Strength', 0.25, 79, 'Cashflow is positive but receivables timing is important.', 'stable', 'Shorten payment terms for large shippers.'),
  ('20000000-0000-0000-0000-000000000004', 'debt_burden', 'Debt Burden', 0.20, 74, 'Vehicle financing is manageable.', 'stable', 'Avoid adding fixed debt without route utilization data.'),
  ('20000000-0000-0000-0000-000000000004', 'payment_discipline', 'Payment Discipline', 0.15, 86, 'Operating payments are timely.', 'improving', 'Maintain approval workflow for fuel and maintenance spend.'),
  ('20000000-0000-0000-0000-000000000004', 'growth_quality', 'Growth Quality', 0.10, 71, 'Growth is steady but capacity-constrained.', 'stable', 'Link fleet expansion to signed demand.'),
  ('20000000-0000-0000-0000-000000000004', 'customer_concentration', 'Customer Concentration', 0.10, 65, 'Top shipper concentration is visible.', 'declining', 'Develop at least three secondary shipper accounts.');

INSERT INTO risk_signals (company_id, severity, signal_type, title, description, occurred_at) VALUES
  ('10000000-0000-0000-0000-000000000001', 'low', 'customer_concentration', 'Top customer share trending down', 'Aurora reduced top customer dependence by adding two wholesale accounts.', now() - interval '6 days'),
  ('10000000-0000-0000-0000-000000000002', 'high', 'debt_burden', 'Debt payments near warning range', 'Monthly loan repayment consumes a rising share of operating inflows.', now() - interval '2 days'),
  ('10000000-0000-0000-0000-000000000002', 'medium', 'working_capital', 'Inventory cash conversion pressure', 'Supplier payments are due before receivable collection in several months.', now() - interval '4 days'),
  ('10000000-0000-0000-0000-000000000003', 'medium', 'receivables', 'Large shipper payment delays', 'Late receivables scenario could reduce 90-day closing cash by 22%.', now() - interval '3 days');

INSERT INTO cashflow_forecasts (company_id, scenario, horizon_days, opening_cash, closing_cash, net_cashflow, runway_days, points, warnings) VALUES
  ('10000000-0000-0000-0000-000000000001', 'Base case', 90, 218500, 292400, 73900, 90,
   '[{"date":"2026-06-01","balance":225200,"inflow":14200,"outflow":7500},{"date":"2026-07-01","balance":258600,"inflow":15600,"outflow":8200},{"date":"2026-08-01","balance":292400,"inflow":16100,"outflow":7900}]',
   '["Cash runway remains above lender comfort threshold."]'),
  ('10000000-0000-0000-0000-000000000002', 'Revenue down 20%', 90, 98500, 64200, -34300, 73,
   '[{"date":"2026-06-01","balance":91200,"inflow":7400,"outflow":9800},{"date":"2026-07-01","balance":75600,"inflow":7200,"outflow":10300},{"date":"2026-08-01","balance":64200,"inflow":7600,"outflow":9900}]',
   '["Projected cash drops below 75 days of runway under downside scenario."]'),
  ('10000000-0000-0000-0000-000000000003', 'Late receivables', 90, 312200, 286900, -25300, 90,
   '[{"date":"2026-06-01","balance":306800,"inflow":13200,"outflow":15100},{"date":"2026-07-01","balance":297400,"inflow":12800,"outflow":15900},{"date":"2026-08-01","balance":286900,"inflow":13400,"outflow":16200}]',
   '["Receivable delay creates temporary drawdown but does not breach runway threshold."]');

INSERT INTO credit_reports (id, company_id, health_score_id, report_number, status, content) VALUES
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', 'CR-DEMO-AURORA', 'ready',
   '{"business_overview":{"name":"Aurora Textiles","industry":"Manufacturing"},"health_score":{"score":87,"risk_level":"Low Risk"},"lender_ready_summary":"Strong repayment capacity and clean operating history."}'),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000003', 'CR-DEMO-MEKONG', 'ready',
   '{"business_overview":{"name":"Mekong Fresh Foods","industry":"Food Distribution"},"health_score":{"score":68,"risk_level":"Medium Risk"},"lender_ready_summary":"Review inventory cycle and debt service before approval."}')
ON CONFLICT (id) DO NOTHING;

INSERT INTO lender_applications (id, company_id, lender_id, loan_amount, purpose, status, submitted_at, updated_at) VALUES
  ('40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003', 250000, 'Working capital line for export orders', 'review', now() - interval '8 days', now() - interval '1 day'),
  ('40000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003', 180000, 'Inventory financing for peak season', 'review', now() - interval '5 days', now() - interval '2 days'),
  ('40000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000003', 420000, 'Fleet expansion for signed route contracts', 'approve', now() - interval '12 days', now() - interval '3 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO lender_decisions (application_id, decision, notes, decided_by) VALUES
  ('40000000-0000-0000-0000-000000000003', 'approve', 'Approved subject to vehicle invoice and route utilization evidence.', '00000000-0000-0000-0000-000000000003');

INSERT INTO lender_notes (application_id, author_id, note) VALUES
  ('40000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003', 'Ask Aurora for updated export purchase orders.'),
  ('40000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003', 'Inventory cash conversion needs a downside scenario.');

INSERT INTO notifications (user_id, type, title, body) VALUES
  ('00000000-0000-0000-0000-000000000002', 'score', 'Aurora score improved to 87', 'Your lender-ready profile is now in the Low Risk band.'),
  ('00000000-0000-0000-0000-000000000002', 'risk', 'Mekong inventory pressure detected', 'Working capital stress increased under the late receivables scenario.'),
  ('00000000-0000-0000-0000-000000000003', 'application', 'New SME application ready for review', 'Aurora Textiles submitted a working capital request.');

INSERT INTO scoring_configs (component_key, weight) VALUES
  ('revenue_stability', 0.20),
  ('cashflow_strength', 0.25),
  ('debt_burden', 0.20),
  ('payment_discipline', 0.15),
  ('growth_quality', 0.10),
  ('customer_concentration', 0.10)
ON CONFLICT (component_key) DO NOTHING;
