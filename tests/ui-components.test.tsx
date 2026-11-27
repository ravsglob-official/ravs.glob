import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import InnovationLabSuite from "@/components/simulations/InnovationLabSuite";
import ProjectsBrowser from "@/components/sections/ProjectsBrowser";
import { PUBLIC_PROJECTS } from "@/data/projects";

describe("RAVS TECH Interactive UI Components", () => {
  it("renders Innovation Lab with mandatory simulation badge and interactive simulation switching", () => {
    render(<InnovationLabSuite />);

    expect(
      screen.getAllByText(/SIMULATION — NOT LIVE TELEMETRY/i).length
    ).toBeGreaterThan(0);

    // Switch to Smart City Control Centre
    fireEvent.click(screen.getByRole("tab", { name: /Smart City Control Centre/i }));
    expect(
      screen.getByText(/Simulation 2: Smart City Control Centre/i)
    ).toBeInTheDocument();

    // Switch to Brake Temp Monitor
    fireEvent.click(screen.getByRole("tab", { name: /Brake Temp Monitor/i }));
    expect(
      screen.getByText(/Simulation 6: Brake Temperature Monitoring/i)
    ).toBeInTheDocument();
  });

  it("filters engineering projects by search query and status", () => {
    render(<ProjectsBrowser projects={PUBLIC_PROJECTS} />);

    expect(screen.getByText("AURA DX")).toBeInTheDocument();
    expect(screen.getByText("FactoryGuardian AI")).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/Search projects/i);
    fireEvent.change(searchInput, { target: { value: "Brake" } });

    expect(
      screen.getByText("IoT Brake Monitoring and Brake Fade Warning")
    ).toBeInTheDocument();
    expect(screen.queryByText("AURA DX")).not.toBeInTheDocument();
  });
});
