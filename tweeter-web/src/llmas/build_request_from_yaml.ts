// Partially written by AI.

import { parse } from "yaml";
import { isPlainObject } from "./is_plain_object";
import { configuredLlmasUrl } from "./vite_environment";

export async function buildRequestFromYaml(
  yamlPath: string | URL,
  runtimeInput: unknown,
  serverUrl: string = configuredLlmasUrl(),
): Promise<Request> {
  const yamlResponse = await fetch(yamlPath);
  if (!yamlResponse.ok) {
    throw new Error(`Unable to load YAML file: ${yamlResponse.status}.`);
  }

  const specification: unknown = parse(await yamlResponse.text()) ?? null;
  if (!isPlainObject(specification)) {
    throw new Error("The LLMAS YAML file must contain an object.");
  }

  const payload = {
    ...specification,
    input:
      runtimeInput === undefined
        ? (specification.input ?? null)
        : runtimeInput,
  };

  return new Request(`${serverUrl}/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}
