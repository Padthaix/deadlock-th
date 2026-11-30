/** Error ที่รู้ HTTP status code ของตัวเอง ใช้ throw จาก controller */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export const notFound = (what: string): HttpError => new HttpError(404, `${what} not found`);
