/** @jest-environment node */ // Partially written by AI.

import { buildRequestFromYaml } from "../../src/llmas/build_request_from_yaml";

describe("buildRequestFromYaml", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("builds a generate request and replaces the example input", async () => {
    jest.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        [
          "llmas_type: backend",
          "input_path: POST /example",
          "description: Example operation.",
          "input:",
          "  example: value",
          "output_schema:",
          "  type: object",
        ].join("\n"),
        { status: 200 },
      ),
    );

    const runtimeInput = { example: "runtime value" };
    const request = await buildRequestFromYaml(
      new URL("https://app.test/schema/example.yaml"),
      runtimeInput,
      "http://llmas.test:42781",
    );

    expect(request.url).toBe("http://llmas.test:42781/generate");
    expect(request.method).toBe("POST");
    expect(request.headers.get("Content-Type")).toBe("application/json");
    expect(await request.json()).toEqual({
      llmas_type: "backend",
      input_path: "POST /example",
      description: "Example operation.",
      input: runtimeInput,
      output_schema: { type: "object" },
    });
  });

  it("uses the specification input only when runtime input is undefined", async () => {
    jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response("input:\n  example: default\n", { status: 200 }),
      );

    const request = await buildRequestFromYaml(
      "https://app.test/schema/example.yaml",
      undefined,
      "http://llmas.test",
    );

    expect((await request.json()).input).toEqual({ example: "default" });
  });

  it("rejects a schema asset that cannot be loaded", async () => {
    jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 404 }));

    await expect(
      buildRequestFromYaml(
        "https://app.test/schema/missing.yaml",
        {},
        "http://llmas.test",
      ),
    ).rejects.toThrow("Unable to load YAML file: 404.");
  });

  it("rejects a YAML document whose root is not an object", async () => {
    jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("- one\n- two\n", { status: 200 }));

    await expect(
      buildRequestFromYaml(
        "https://app.test/schema/list.yaml",
        {},
        "http://llmas.test",
      ),
    ).rejects.toThrow("The LLMAS YAML file must contain an object.");
  });
});
