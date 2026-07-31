export class InvalidJsonBodyError extends Error {}

export class JsonBodyTooLargeError extends Error {}

/**
 * Reads and parses JSON without ever retaining more than `maxBytes` from the
 * request stream. `Content-Length` is only an early-rejection hint; callers
 * must use this reader to enforce the real limit.
 */
export async function readBoundedJsonBody(
  request: Request,
  maxBytes: number,
): Promise<unknown> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new RangeError('maxBytes must be a positive safe integer.');
  }

  const reader = request.body?.getReader();
  if (!reader) throw new InvalidJsonBodyError('Request body is empty.');

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      if (value.byteLength > maxBytes - totalBytes) {
        void reader.cancel('JSON request body exceeded its byte limit.').catch(() => {});
        throw new JsonBodyTooLargeError('JSON request body is too large.');
      }

      chunks.push(value);
      totalBytes += value.byteLength;
    }
  } catch (error) {
    if (error instanceof JsonBodyTooLargeError) throw error;
    throw new InvalidJsonBodyError('Could not read the request body.');
  } finally {
    reader.releaseLock();
  }

  if (totalBytes === 0) {
    throw new InvalidJsonBodyError('Request body is empty.');
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return JSON.parse(json) as unknown;
  } catch {
    throw new InvalidJsonBodyError('Request body is not valid UTF-8 JSON.');
  }
}
