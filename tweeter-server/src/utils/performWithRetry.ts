// Partially written by AI.
export interface RetryStrategy<TResult> {
  shouldRetry(result: TResult): boolean;
  prepareForRetry(
    result: TResult,
    failedAttemptCount: number,
  ): Promise<void> | void;
  createFailure(result: TResult): Error;
}

export async function performWithRetry<TResult>(
  operation: () => Promise<TResult>,
  strategy: RetryStrategy<TResult>,
  maxAttempts: number,
): Promise<TResult> {
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
    throw new RangeError("maxAttempts must be a positive integer");
  }

  let failedAttemptCount = 0;
  while (true) {
    const result = await operation();
    if (!strategy.shouldRetry(result)) {
      return result;
    }

    failedAttemptCount += 1;
    if (failedAttemptCount >= maxAttempts) {
      throw strategy.createFailure(result);
    }
    await strategy.prepareForRetry(result, failedAttemptCount);
  }
}
