import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BookingForm } from "@/components/booking-form";
import { BookingList } from "@/components/booking-list";

const EVENT = {
  id: "e1",
  name: "Project Clinic",
  category: "workshop",
  description: "",
  location: "Room A",
  startTime: "2027-02-01T05:00:00.000Z",
  endTime: "2027-02-01T07:00:00.000Z",
  totalSeats: 2,
  availableSeats: 2,
};
const reply = (status: number, body: unknown) => ({ ok: status < 400, status, json: async () => body }) as Response;

/** Fake Route Handlers. `answerPost` finishes the POST request when the test says so. */
function setup() {
  let answerPost: (res: Response) => void = () => {};
  const fetchMock = jest.fn((url: string, init?: RequestInit) => {
    if (init?.method === "POST") return new Promise<Response>((resolve) => (answerPost = resolve));
    return Promise.resolve(reply(200, { data: url === "/api/resources" ? [EVENT] : [] }));
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  Object.defineProperty(global.crypto, "randomUUID", { value: () => "test-id", configurable: true });

  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <BookingForm />
      <BookingList />
    </QueryClientProvider>,
  );
  return { fetchMock, answerPost: (res: Response) => answerPost(res) };
}

describe("BookingForm", () => {
  it("chooses seats on the seat map and with the buttons", async () => {
    setup();
    const user = userEvent.setup();
    await screen.findByRole("option", { name: "Project Clinic" });
    await user.selectOptions(screen.getByLabelText("Event"), "e1");

    const secondSeat = screen.getByTestId("seat-map").querySelector('[data-seat="1"]');
    document.elementFromPoint = () => secondSeat; // jsdom has no layout
    fireEvent.pointerDown(secondSeat!);
    expect(screen.getByLabelText("Seats")).toHaveValue(2);
    expect(screen.getByRole("button", { name: "Reserve 2 seats" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "One seat less" }));
    expect(screen.getByLabelText("Seats")).toHaveValue(1);
  });

  it("shows validation messages for empty input and sends nothing", async () => {
    const { fetchMock } = setup();
    const user = userEvent.setup();
    await screen.findByRole("option", { name: "Project Clinic" });

    await user.clear(screen.getByLabelText("Seats"));
    await user.click(screen.getByRole("button", { name: /^Reserve/ }));

    expect(screen.getByLabelText("Event")).toHaveAccessibleDescription("Choose an event");
    expect(screen.getByLabelText("Seats")).toHaveAccessibleDescription("Enter the number of seats");
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);
  });

  it("adds the booking at once, then rolls back and shows the API message on 409", async () => {
    const { answerPost } = setup();
    const user = userEvent.setup();
    await screen.findByText("You have no reservations yet.");
    await screen.findByRole("option", { name: "Project Clinic" });

    await user.selectOptions(screen.getByLabelText("Event"), "e1");
    await user.clear(screen.getByLabelText("Seats"));
    await user.type(screen.getByLabelText("Seats"), "3");
    await user.click(screen.getByRole("button", { name: /^Reserve/ }));

    // The API has not answered yet, but the row is already there.
    const list = await screen.findByRole("list", { name: "My reservations" });
    expect(within(list).getByText("Project Clinic")).toBeInTheDocument();
    expect(within(list).getByText("Saving…")).toBeInTheDocument();

    answerPost(reply(409, { error: "NO_SEATS_LEFT", message: "Not enough seats left: only 2 available" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Not enough seats left: only 2 available");
    await waitFor(() => expect(screen.queryByRole("list", { name: "My reservations" })).not.toBeInTheDocument());
  });
});
