import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CandidateCard } from "./CandidateCard";

const candidate = {
  id: "candidate-271",
  state: "proposed",
  job_id: "job-271",
  fields: {
    display_name: { value: "Milk", confidence: 0.9, source_type: "extraction" },
    asset_type: { value: "product", confidence: null, source_type: "deterministic" },
    category_proposed: { value: "food_beverages", confidence: 0.9, source_type: "extraction" },
  },
  dedup_matches: [],
  review_task_ids: [],
  blocking_review_task_ids: [],
  evidence_ids: [],
};

describe("CandidateCard SG-271 G4", () => {
  test("kind and shelf life never both read as category", () => {
    const onDecision = vi.fn();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <CandidateCard candidate={candidate} householdId="hh-271" onDecision={onDecision} />
        </MemoryRouter>
      </QueryClientProvider>
    );
    // SG-356 G4b: asset_type stays out of the card; the shelf-life suggestion stays.
    expect(screen.queryByText("Kind of item")).not.toBeInTheDocument();
    expect(screen.getByText("Suggested shelf life")).toBeInTheDocument();
    expect(screen.queryByText("asset_type")).not.toBeInTheDocument();
    expect(screen.queryByText("category_proposed")).not.toBeInTheDocument();
    // The hidden kind still rides the Accept payload.
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    expect(onDecision).toHaveBeenCalledWith("accept", expect.objectContaining({ asset_type: "product" }));
  });
});
