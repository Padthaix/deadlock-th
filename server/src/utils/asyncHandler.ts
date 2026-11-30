import type { NextFunction, Request, RequestHandler, Response } from "express";

/** ห่อ async controller ให้ส่ง error ต่อไปที่ errorHandler อัตโนมัติ */
export function asyncHandler<P = Record<string, string>>(
  fn: (req: Request<P>, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler<P> {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}
