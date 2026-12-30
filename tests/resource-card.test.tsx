import { render, screen } from "@testing-library/react";
import { ResourceCard } from "@/components/resource-card";
import type { Resource } from "@/lib/types";

const event: Resource = {
  id: "e1",
  name: "Tech Seminar",
  description: "",
  location: "Main Auditorium",
  startTime: "2027-02-01T05:00:00.000Z",
  endTime: "2027-02-01T07:00:00.000Z",
  totalSeats: 100,
  availableSeats: 42,
};

describe("ResourceCard", () => {
  it("shows the availability and links to the detail page", () => {
    render(<ResourceCard resource={event} />);
    expect(screen.getByText("42 of 100 seats left")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tech Seminar" })).toHaveAttribute("href", "/resources/e1");
  });

  it("says so when no seats are left", () => {
    render(<ResourceCard resource={{ ...event, availableSeats: 0 }} />);
    expect(screen.getByText("Fully booked")).toBeInTheDocument();
  });
});
