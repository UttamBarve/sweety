import {
  describe,
  it,
  expect,
  beforeEach,
  vi,
} from "vitest";

import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import ReadingForm from "../components/readings/ReadingForm.jsx";

import {
  createReading,
  updateReading,
} from "../api/readings.api.js";

vi.mock("../api/readings.api.js", () => ({
  createReading: vi.fn(),
  updateReading: vi.fn(),
}));

const sampleReading = {
  id: "reading-1",
  date: "2024-02-29",
  slot: "MORNING",
  value: 110,
};

const renderForm = (overrides = {}) => {
  const props = {
    initialDate: sampleReading.date,
    initialSlot: "MORNING",
    onSaved: vi.fn(),
    onCancel: vi.fn(),
    ...overrides,
  };

  const user = userEvent.setup();

  render(<ReadingForm {...props} />);

  return {
    user,
    ...props,
  };
};

const glucoseInput = () =>
  screen.getByRole("spinbutton", {
    name: /glucose value/i,
  });

const addButton = () =>
  screen.getByRole("button", {
    name: "Add reading",
  });

describe("ReadingForm", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("renders the form with its initial values", () => {
    renderForm();

    expect(
      screen.getByRole("heading", {
        name: "Add reading",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Date")
    ).toHaveValue("2024-02-29");

    expect(
      screen.getByLabelText("Time slot")
    ).toHaveValue("MORNING");

    expect(glucoseInput()).toHaveValue(null);
    expect(addButton()).toBeEnabled();
  });

  it("rejects a missing glucose value", async () => {
    const { user } = renderForm();

    await user.click(addButton());

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please enter a glucose value."
    );

    expect(createReading).not.toHaveBeenCalled();
  });

  it.each([39, 601, 110.5])(
    "rejects invalid glucose value %s",
    async (value) => {
      const { user } = renderForm();

      fireEvent.change(glucoseInput(), {
        target: {
          value: String(value),
        },
      });

      await user.click(addButton());

      expect(screen.getByRole("alert")).toHaveTextContent(
        "Value must be between 40 and 600 mg/dl."
      );

      expect(createReading).not.toHaveBeenCalled();
    }
  );

  it.each([40, 600])(
    "accepts boundary glucose value %s",
    async (value) => {
      const savedReading = {
        ...sampleReading,
        value,
      };

      createReading.mockResolvedValue(savedReading);

      const { user, onSaved } = renderForm();

      await user.type(glucoseInput(), String(value));
      await user.click(addButton());

      await waitFor(() => {
        expect(onSaved).toHaveBeenCalledWith(
          savedReading
        );
      });

      expect(createReading).toHaveBeenCalledWith({
        date: sampleReading.date,
        slot: "MORNING",
        value,
      });
    }
  );

  it("rejects a missing date", async () => {
    const { user } = renderForm();

    await user.type(glucoseInput(), "110");

    fireEvent.change(
      screen.getByLabelText("Date"),
      {
        target: { value: "" },
      }
    );

    await user.click(addButton());

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please enter a valid date."
    );

    expect(createReading).not.toHaveBeenCalled();
  });

  it("rejects a future date", async () => {
    const { user } = renderForm({
      initialDate: "9999-12-31",
    });

    await user.type(glucoseInput(), "110");
    await user.click(addButton());

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Date cannot be in the future."
    );

    expect(createReading).not.toHaveBeenCalled();
  });

  it("successfully creates a reading", async () => {
    const savedReading = {
      ...sampleReading,
      slot: "AFTER_LUNCH",
      value: 150,
    };

    createReading.mockResolvedValue(savedReading);

    const { user, onSaved } = renderForm();

    await user.selectOptions(
      screen.getByLabelText("Time slot"),
      "AFTER_LUNCH"
    );

    await user.type(glucoseInput(), "150");
    await user.click(addButton());

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledWith(
        savedReading
      );
    });

    expect(createReading).toHaveBeenCalledExactlyOnceWith({
      date: sampleReading.date,
      slot: "AFTER_LUNCH",
      value: 150,
    });
  });

  it("prefills and updates an existing reading", async () => {
    const updatedReading = {
      ...sampleReading,
      value: 160,
    };

    updateReading.mockResolvedValue(updatedReading);

    const { user, onSaved } = renderForm({
      reading: sampleReading,
    });

    expect(
      screen.getByRole("heading", {
        name: "Edit reading",
      })
    ).toBeInTheDocument();

    expect(glucoseInput()).toHaveValue(110);

    await user.clear(glucoseInput());
    await user.type(glucoseInput(), "160");

    await user.click(
      screen.getByRole("button", {
        name: "Save changes",
      })
    );

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledWith(
        updatedReading
      );
    });

    expect(updateReading).toHaveBeenCalledWith(
      sampleReading.id,
      {
        date: sampleReading.date,
        slot: sampleReading.slot,
        value: 160,
      }
    );

    expect(createReading).not.toHaveBeenCalled();
  });

  it("displays backend validation errors", async () => {
    const message =
      "You already have a morning reading for this date.";

    createReading.mockRejectedValue({
      response: {
        data: {
          message,
        },
      },
    });

    const { user, onSaved } = renderForm();

    await user.type(glucoseInput(), "110");
    await user.click(addButton());

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(message);

    expect(onSaved).not.toHaveBeenCalled();
    expect(addButton()).toBeEnabled();
  });

  it("prevents repeated submissions while saving", async () => {
    let resolveSave;

    createReading.mockReturnValue(
      new Promise((resolve) => {
        resolveSave = resolve;
      })
    );

    const { user, onSaved } = renderForm();

    await user.type(glucoseInput(), "110");
    await user.click(addButton());

    const savingButton = screen.getByRole("button", {
      name: "Saving...",
    });

    expect(savingButton).toBeDisabled();
    expect(glucoseInput()).toBeDisabled();

    await user.click(savingButton);

    expect(createReading).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveSave(sampleReading);
    });

    expect(onSaved).toHaveBeenCalledWith(sampleReading);
    expect(addButton()).toBeEnabled();
  });

  it("calls onCancel when the user cancels", async () => {
    const { user, onCancel } = renderForm();

    await user.click(
      screen.getByRole("button", {
        name: "Cancel",
      })
    );

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(createReading).not.toHaveBeenCalled();
  });
});