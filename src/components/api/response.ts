import axios from 'axios';
import { isObject, type Decoder } from '../../domain';

type JsonObject = Record<string, unknown>;
type Failure = { success: false; message: string; isExpired: boolean };
type ApiResult<T extends object> = Failure | ({ success: true; message: string } & T);

export const dataPayload = <T>(decode: Decoder<T>) => (value: JsonObject) => ({ data: decode(value.data) });

export function parseApi<T extends object>(input: unknown, decode: (value: JsonObject) => T): ApiResult<T> {
  const message = isObject(input) && typeof input.message === 'string' ? input.message : '';
  if (isObject(input) && input.success === false) {
    return { success: false, message: message || 'Request failed.', isExpired: input.isExpired === true };
  }
  if (!isObject(input) || input.success !== true) throw new Error('Unexpected API response.');
  return { ...decode(input), success: true, message };
}

export const parseMessage = (input: unknown) => parseApi(input, () => ({}));

async function json(response: Response): Promise<unknown> {
  return response.json();
}

export async function readApi<T extends object>(response: Response, decode: (value: JsonObject) => T) {
  return parseApi(await json(response), decode);
}

export async function readMessage(response: Response) {
  return parseMessage(await json(response));
}

export function errorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<unknown>(error)) {
    const data = error.response?.data;
    if (isObject(data) && typeof data.message === 'string') return data.message;
  }
  return error instanceof Error ? error.message : fallback;
}
