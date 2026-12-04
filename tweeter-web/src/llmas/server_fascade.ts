// Partially written by AI.

import { buildRequestFromYaml } from "./build_request_from_yaml";
import { isPlainObject } from "./is_plain_object";

export class LlmasServerFascade {
  public async generate(
    yamlPath: string | URL,
    input: unknown,
  ): Promise<unknown> {
    const request = await buildRequestFromYaml(yamlPath, input);
    const response = await fetch(request);

    if (!response.ok) {
      throw new Error(await llmasErrorMessage(response));
    }

    return response.json();
  }
}

async function llmasErrorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (
      isPlainObject(body) &&
      isPlainObject(body.error) &&
      typeof body.error.message === "string"
    ) {
      return body.error.message;
    }
  } catch {
    // The status fallback below is authoritative for non-JSON errors.
  }
  return `LLMAS returned ${response.status}.`;
}

export const llmasServer = new LlmasServerFascade();
