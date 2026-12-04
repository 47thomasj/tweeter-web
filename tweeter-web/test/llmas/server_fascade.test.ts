/** @jest-environment node */ // Partially written by AI.

import * as requestBuilder from "../../src/llmas/build_request_from_yaml";
import { LlmasServerFascade } from "../../src/llmas/server_fascade";

function jsonResponse(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: { "Content-Type": "application/json" },
  });
}

describe("LlmasServerFascade", () => {
  const request = new Request("http://llmas.test/generate", {
    method: "POST",
  });

  beforeEach(() => {
    jest
      .spyOn(requestBuilder, "buildRequestFromYaml")
      .mockResolvedValue(request);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("executes the built request and returns parsed JSON", async () => {
    const result = { value: "generated" };
    const fetchMock = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(result));

    await expect(
      new LlmasServerFascade().generate(
        "https://app.test/schema/example.yaml",
        { id: 1 },
      ),
    ).resolves.toEqual(result);
    expect(fetchMock).toHaveBeenCalledWith(request);
  });

  it("uses the structured error message from an unsuccessful response", async () => {
    jest.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      jsonResponse(
        { error: { message: "Generated operation failed." } },
        { status: 422 },
      ),
    );

    await expect(
      new LlmasServerFascade().generate(
        "https://app.test/schema/example.yaml",
        {},
      ),
    ).rejects.toThrow("Generated operation failed.");
  });

  it("falls back to the HTTP status for a non-JSON error", async () => {
    jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response("Service unavailable", { status: 503 }),
      );

    await expect(
      new LlmasServerFascade().generate(
        "https://app.test/schema/example.yaml",
        {},
      ),
    ).rejects.toThrow("LLMAS returned 503.");
  });
});
