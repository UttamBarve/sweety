import {
  describe,
  it,
  expect,
  vi,
} from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import Pagination from "../components/common/Pagination.jsx";

const defaultPagination = {
  page: 2,
  limit: 20,
  total: 45,
  totalPages: 3,
};

const renderPagination = (overrides = {}) => {
  const props = {
    pagination: defaultPagination,
    onPageChange: vi.fn(),
    loading: false,
    ...overrides,
  };

  render(<Pagination {...props} />);

  return {
    user: userEvent.setup(),
    ...props,
  };
};

const previousButton = () =>
  screen.getByRole("button", {
    name: "Previous",
  });

const nextButton = () =>
  screen.getByRole("button", {
    name: "Next",
  });

describe("Pagination", () => {
  it("displays the current page and reading range", () => {
    renderPagination();

    expect(
      screen.getByText("Showing 21–40 of 45 readings")
    ).toBeInTheDocument();

    expect(
      screen.getByText("2 / 3")
    ).toBeInTheDocument();
  });

  it("calls onPageChange when navigation buttons are clicked", async () => {
    const { user, onPageChange } = renderPagination();

    await user.click(previousButton());
    await user.click(nextButton());

    expect(onPageChange).toHaveBeenNthCalledWith(1, 1);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 3);
  });

  it("disables Previous on the first page", () => {
    renderPagination({
      pagination: {
        ...defaultPagination,
        page: 1,
      },
    });

    expect(previousButton()).toBeDisabled();
    expect(nextButton()).toBeEnabled();
  });

  it("disables Next on the last page", () => {
    renderPagination({
      pagination: {
        ...defaultPagination,
        page: 3,
      },
    });

    expect(previousButton()).toBeEnabled();
    expect(nextButton()).toBeDisabled();

    expect(
      screen.getByText("Showing 41–45 of 45 readings")
    ).toBeInTheDocument();
  });

  it("disables navigation during loading", () => {
    renderPagination({
      loading: true,
    });

    expect(previousButton()).toBeDisabled();
    expect(nextButton()).toBeDisabled();
  });

  it("hides pagination when no readings exist", () => {
    const { container } = render(
      <Pagination
        pagination={{
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
        }}
        onPageChange={vi.fn()}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });
});