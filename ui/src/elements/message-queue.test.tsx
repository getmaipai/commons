import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { MessageQueue } from "./message-queue";

afterEach(cleanup);

const queued = [
  { id: "m1", text: "First thing" },
  { id: "m2", text: "Second thing" },
];

describe("MessageQueue", () => {
  test("without onSendNow the waiting rows carry only the remove button", () => {
    const view = render(<MessageQueue running="Working" queued={queued} onCancel={() => {}} />);
    expect(view.getByText("2 queued")).toBeTruthy();
    expect(view.queryAllByRole("button", { name: /Send now/ })).toHaveLength(0);
    expect(view.getAllByRole("button")).toHaveLength(2);
  });

  test("onSendNow gives every waiting row a Send now button naming its message", () => {
    const sent: string[] = [];
    const view = render(
      <MessageQueue running="Working" queued={queued} onSendNow={(id) => sent.push(id)} />,
    );
    const buttons = view.getAllByRole("button", { name: /Send now/ });
    expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[0]!);
    fireEvent.click(buttons[1]!);
    expect(sent).toEqual(["m1", "m2"]);
  });

  test("the remove button still works beside Send now", () => {
    const cancelled: string[] = [];
    const view = render(
      <MessageQueue
        running="Working"
        queued={queued}
        onSendNow={() => {}}
        onCancel={(id) => cancelled.push(id)}
      />,
    );
    fireEvent.click(view.getByRole("button", { name: /Remove "Second thing"/ }));
    expect(cancelled).toEqual(["m2"]);
  });
});