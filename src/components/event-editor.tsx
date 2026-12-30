"use client";

import { useMutation } from "@tanstack/react-query";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { CATEGORIES, categoryStyle } from "@/lib/categories";
import { eventSchema, toPakistanInput, type EventErrors, type EventInput } from "@/lib/event-schema";
import { fetchJson } from "@/lib/fetch-json";
import type { Resource } from "@/lib/types";

interface Props {
  /** The event to change. Without it, the form creates a new one. */
  event?: Resource;
  className: string;
  children: ReactNode;
  onSaved: () => void;
}

export function EventEditor({ event, className, children, onSaved }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<EventErrors>({});
  const id = event?.id ?? "new";

  const save = useMutation({
    mutationFn: (input: EventInput) =>
      event
        ? fetchJson<Resource>(`/api/staff/events/${event.id}`, { method: "PUT", body: input })
        : fetchJson<Resource>("/api/staff/events", { method: "POST", body: input }),
    onSuccess: ({ name }) => {
      toast.success(event ? `${name} is saved` : `${name} is published`);
      dialog.current?.close();
      onSaved();
    },
  });

  function onSubmit(submit: FormEvent<HTMLFormElement>) {
    submit.preventDefault();
    const result = eventSchema.safeParse(Object.fromEntries(new FormData(submit.currentTarget)));
    if (!result.success) {
      // the first message of each field
      return setErrors(Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]).reverse()));
    }
    setErrors({});
    save.mutate(result.data);
  }

  const field = (name: keyof EventInput) => ({
    id: `${id}-${name}`,
    name,
    className: "field",
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": `${id}-${name}-error`,
  });
  const wrap = (name: keyof EventInput, label: string, input: ReactNode) => (
    <div>
      <label htmlFor={`${id}-${name}`} className="label">
        {label}
      </label>
      {input}
      <p id={`${id}-${name}-error`} className="mt-1 text-sm font-semibold text-bad">
        {errors[name]}
      </p>
    </div>
  );

  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={event && `Edit ${event.name}`}
        onClick={() => {
          form.current?.reset();
          setErrors({});
          save.reset();
          dialog.current?.showModal();
        }}
      >
        {children}
      </button>
      <dialog ref={dialog} aria-label={event ? `Edit ${event.name}` : "New event"}>
        <h2 className="text-2xl font-bold">{event ? "Edit event" : "New event"}</h2>
        <form ref={form} onSubmit={onSubmit} noValidate className="mt-4 grid gap-3">
          {save.isError && (
            <p role="alert" className="alert animate-nudge">
              {save.error.message}
            </p>
          )}
          {wrap("name", "Name", <input {...field("name")} defaultValue={event?.name} />)}
          <div className="grid gap-3 sm:grid-cols-2">
            {wrap(
              "category",
              "Category",
              <select {...field("category")} defaultValue={event?.category ?? "talk"}>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {categoryStyle[category].label}
                  </option>
                ))}
              </select>,
            )}
            {wrap("location", "Place", <input {...field("location")} defaultValue={event?.location} />)}
            {wrap(
              "startTime",
              "Starts (Pakistan time)",
              <input
                type="datetime-local"
                {...field("startTime")}
                defaultValue={event && toPakistanInput(event.startTime)}
              />,
            )}
            {wrap(
              "endTime",
              "Ends (Pakistan time)",
              <input
                type="datetime-local"
                {...field("endTime")}
                defaultValue={event && toPakistanInput(event.endTime)}
              />,
            )}
          </div>
          {wrap(
            "totalSeats",
            "Seats",
            <input type="number" min={1} {...field("totalSeats")} defaultValue={event?.totalSeats ?? 30} />,
          )}
          {wrap(
            "description",
            "Description",
            <textarea rows={3} {...field("description")} defaultValue={event?.description} />,
          )}
          <div className="mt-2 flex flex-wrap justify-end gap-3">
            <button type="button" className="btn btn-quiet" onClick={() => dialog.current?.close()}>
              Close
            </button>
            <button className="btn btn-primary" disabled={save.isPending}>
              {save.isPending ? "Saving…" : event ? "Save changes" : "Publish event"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
