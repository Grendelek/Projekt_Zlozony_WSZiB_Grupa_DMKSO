import { describe, expect, it } from "vitest";
import {
  buildAdminTicketPatch,
  getAdminTicketStatusOptions,
} from "./admin-ticket-actions.logic";

describe("getAdminTicketStatusOptions", () => {
  it("pozwala przejść z NEW tylko do IN_PROGRESS", () => {
    expect(getAdminTicketStatusOptions("NEW")).toEqual(["NEW", "IN_PROGRESS"]);
  });

  it("pozwala przejść z IN_PROGRESS do RESOLVED albo REJECTED", () => {
    expect(getAdminTicketStatusOptions("IN_PROGRESS")).toEqual([
      "IN_PROGRESS",
      "RESOLVED",
      "REJECTED",
    ]);
  });

  it("pozwala ponownie otworzyć zgłoszenie ze statusu RESOLVED do IN_PROGRESS", () => {
    expect(getAdminTicketStatusOptions("RESOLVED")).toEqual([
      "RESOLVED",
      "IN_PROGRESS",
    ]);
  });

  it("pozwala ponownie otworzyć zgłoszenie ze statusu REJECTED do IN_PROGRESS", () => {
    expect(getAdminTicketStatusOptions("REJECTED")).toEqual([
      "REJECTED",
      "IN_PROGRESS",
    ]);
  });
});

describe("buildAdminTicketPatch", () => {
  it("wysyła sam status, gdy zmienił się tylko status", () => {
    expect(
      buildAdminTicketPatch(
        { status: "NEW", priority: "MEDIUM" },
        { status: "IN_PROGRESS", priority: "MEDIUM" }
      )
    ).toEqual({ status: "IN_PROGRESS" });
  });

  it("wysyła sam priorytet, gdy zmienił się tylko priorytet", () => {
    expect(
      buildAdminTicketPatch(
        { status: "NEW", priority: "MEDIUM" },
        { status: "NEW", priority: "URGENT" }
      )
    ).toEqual({ priority: "URGENT" });
  });

  it("wysyła status i priorytet, gdy zmieniły się oba", () => {
    expect(
      buildAdminTicketPatch(
        { status: "IN_PROGRESS", priority: "LOW" },
        { status: "RESOLVED", priority: "HIGH" }
      )
    ).toEqual({ status: "RESOLVED", priority: "HIGH" });
  });

  it("zwraca pusty patch, gdy nic się nie zmieniło", () => {
    expect(
      buildAdminTicketPatch(
        { status: "NEW", priority: "MEDIUM" },
        { status: "NEW", priority: "MEDIUM" }
      )
    ).toEqual({});
  });
});
