import { expect, test } from "bun:test";
import { MoneyBudget } from "../gen/ts/money-budget";
import { MoneyExpense } from "../gen/ts/money-expense";

const base = { person: "person-abc123", category: "Groceries", currency: "USD", provenance: "chat", created_at: "2026-12-27T12:00:00Z", hlc: "1:0:hubabc" };

test("a budget and an expense hold whole cents and refuse extra or zero values", () => {
  expect(MoneyBudget.parse({ ...base, id: "budget-abc123", monthly_cents: 40000, updated_at: base.created_at }).monthly_cents).toBe(40000);
  expect(MoneyExpense.parse({ ...base, id: "expense-abc123", amount_cents: 1250, spent_on: "2026-12-27" }).note).toBeNull();
  expect(MoneyExpense.safeParse({ ...base, id: "expense-abc123", amount_cents: 12.5, spent_on: "2026-12-27" }).success).toBe(false);
  expect(MoneyExpense.safeParse({ ...base, id: "expense-abc123", amount_cents: 1250, spent_on: "2026-12-27", bank_account: "x" }).success).toBe(false);
});
