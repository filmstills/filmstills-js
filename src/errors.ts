/** Base of every error of this package. */
export class FilmstillsError extends Error {
    constructor(message: string, options?: ErrorOptions) {
        super(message, options);
        this.name = new.target.name;
    }
}

/** The API could not be reached, or did not answer in time. */
export class APIConnectionError extends FilmstillsError {}

/** The clip could not be made, or was not ready in time. */
export class ClipError extends FilmstillsError {}

/** The API answered with an error: `code` is stable and meant for programs, `message` is for people. */
export class APIError extends FilmstillsError {
    constructor(
        readonly status: number,
        readonly code: string,
        message: string,
        readonly details: Record<string, unknown>,
        /** Seconds to wait before another try, when the API said so. */
        readonly retryAfter: number | null,
    ) {
        super(message);
    }
}

/** 400, 409 or 422: something in the request is wrong; `details.field` names it when known. */
export class InvalidRequestError extends APIError {}

/** 401: no API key, or the key is wrong or revoked. */
export class AuthenticationError extends APIError {}

/** 403: the account may not do this. */
export class PermissionDeniedError extends APIError {}

/** 404 or 410: there is no such shot, film, clip or folder, or it was removed. */
export class NotFoundError extends APIError {}

/** 429: too many requests; `retryAfter` says how long to wait. */
export class RateLimitError extends APIError {}

/** 429 quota_exceeded: the plan's calls, searches, downloads or clips are used up until `details.resets_at`. */
export class QuotaExceededError extends RateLimitError {}

/** 5xx: a problem on our side. */
export class ServerError extends APIError {}

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/** @internal */
export function errorFrom(status: number, body: unknown, retryAfter: number | null): APIError {
    const error = isObject(body) && isObject(body.error) ? body.error : {};
    const code = typeof error.code === 'string' ? error.code : 'unexpected_response';
    const message = typeof error.message === 'string' ? error.message : `The API answered ${status}.`;
    const details = isObject(error.details) ? error.details : {};
    const Kind = code === 'quota_exceeded' ? QuotaExceededError
        : status === 401 ? AuthenticationError
        : status === 403 ? PermissionDeniedError
        : status === 404 || status === 410 ? NotFoundError
        : status === 400 || status === 409 || status === 422 ? InvalidRequestError
        : status === 429 ? RateLimitError
        : status >= 500 ? ServerError
        : APIError;
    return new Kind(status, code, message, details, retryAfter);
}
