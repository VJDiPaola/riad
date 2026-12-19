import assert from "node:assert/strict"
import { test } from "node:test"
import { toolComparePlans, toolProjectYear } from "../../mcp/benefits-knowledge/tools"
import { applyScenario } from "./projection"
import { BASE_EVENTS, PLANS, SAMPLE_PROFILE, SCENARIOS } from "./sample-data"
import { getActiveEvents, projectPlan, scenarioToInjection } from "./year-ahead-utils"

const cases = [
  { id: null, annual: [5714, 8452], peak: ["Aug", "Aug"] },
  { id: "baby-earlier", annual: [5714, 8452], peak: ["Jun", "Jun"] },
  { id: "rough-year", annual: [6914, 12852], peak: ["Aug", "Mar"] },
  { id: "quiet-year", annual: [5464, 6052], peak: ["Aug", "Aug"] },
]

for (const { id, annual, peak } of cases) {
  test(`cards and both benefits tools agree for ${id ?? "the base year"}`, () => {
    const events = getActiveEvents(id)
    const scenario = scenarioToInjection(id)
    const { rows } = toolComparePlans({ planIds: PLANS.map((plan) => plan.id), scenario })

    for (const [index, plan] of PLANS.entries()) {
      const card = projectPlan(plan, events)
      const row = rows[index]
      const { months, narration } = toolProjectYear({ profile: SAMPLE_PROFILE, planId: plan.id, scenario })
      assert.equal(card.totalAnnual, annual[index])
      assert.equal(card.months[card.worstMonthIndex].monthLabel, peak[index])
      assert.equal(row.planId, plan.id)
      assert.equal(row.totalAnnual, card.totalAnnual)
      assert.equal(row.paycheckBiweekly, card.paycheckBiweekly)
      assert.deepEqual(row.worstMonth, { monthIndex: card.worstMonthIndex, amount: card.worstMonthAmount })
      assert.ok(narration.includes(`$${row.totalAnnual.toLocaleString()} all-in`))
      assert.ok(narration.includes(`heaviest month is ${peak[index]}`))
      assert.equal(months.length, 12)
      for (const [i, month] of months.entries()) {
        const slice = card.months[i]
        assert.equal(month.expectedOOP, slice.costThisMonth)
        assert.equal(month.cumulative, slice.cumulative)
        assert.deepEqual(month.events.map((e) => e.id), slice.events.map((e) => e.id))
      }
    }
  })
}

test("moving the birth and prenatal visit leaves the original year intact", () => {
  const dates = (id: string | null) => getActiveEvents(id)
    .filter((e) => e.id === "baby" || e.id === "ob-visit")
    .map((e) => e.monthIndex).sort()
  assert.deepEqual(dates("baby-earlier"), [4, 5])
  assert.deepEqual(dates(null), [6, 7])
})

test("shifts preserve costs while complete event overrides replace costs and add new IDs once", () => {
  const original = structuredClone(BASE_EVENTS)
  const { events: [er, therapy] } = SCENARIOS.find((s) => s.id === "rough-year")!
  const result = applyScenario(BASE_EVENTS, {
    id: "custom",
    label: "Earlier delivery and no ER bill",
    shifts: [{ eventId: "baby", toMonthIndex: 0 }, { eventId: er.id, toMonthIndex: 8 }],
    adds: [er, therapy, { ...er, estCostByPlan: { "argan-ppo": 0, "atlas-hdhp": 0 } }, therapy],
  })
  assert.equal(result.length, original.length + 1)
  assert.equal(new Set(result.map((event) => event.id)).size, result.length)
  const baby = original.find((e) => e.id === "baby")!
  assert.deepEqual(result.find((e) => e.id === baby.id), { ...baby, monthIndex: 0 })
  assert.deepEqual(result.find((e) => e.id === er.id), { ...er, estCostByPlan: { "argan-ppo": 0, "atlas-hdhp": 0 } })
  assert.deepEqual(result.find((e) => e.id === therapy.id), therapy)
  assert.deepEqual(BASE_EVENTS, original)
})
