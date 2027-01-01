import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { Portfolio } from "@/components/site/Portfolio";
import { beforeAfter, portfolio } from "@/content/siteContent";

it("filters the gallery and keeps the original photos and comparisons accessible", () => {
  const view = render(<Portfolio />);
  try {
    const filters = within(
      screen.getByRole("group", { name: "Filtry portfolio" }),
    );
    expect(screen.getAllByRole("img")).toHaveLength(portfolio.length);
    fireEvent.click(filters.getByText("Rzęsy"));
    expect(
      screen.getAllByRole("img").map((img) => img.getAttribute("src")),
    ).toEqual(
      portfolio
        .filter((item) => item.category === "rzesy")
        .map((item) => item.src),
    );
    fireEvent.click(filters.getByText("Paznokcie"));
    fireEvent.click(
      screen.getByRole("button", { name: "Powiększ: Manicure hybrydowy" }),
    );
    expect(screen.getByRole("dialog")).toHaveAccessibleName(
      "Manicure hybrydowy",
    );
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(filters.getByText("Przed i po"));
    const sliders = screen.getAllByRole("slider");
    expect(sliders).toHaveLength(beforeAfter.length);
    const slider = screen.getByRole("slider", { name: /Manicure hybrydowy/ });
    fireEvent.change(slider, { target: { value: "25" } });
    expect(slider).toHaveValue("25");
  } finally {
    view.unmount();
  }
});
