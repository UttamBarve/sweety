import { verifyToken } from "../utils/jwt.js";
import { AppError } from "../utils/AppError.js";

export const authenticate = (req, res, next) => {
  const authorization = req.headers.authorization;

  const match = authorization?.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return next(
      new AppError("Authentication required.", 401)
    );
  }

  try {
    const token = match[1];
    const decoded = verifyToken(token);

    if (
      typeof decoded !== "object" ||
      typeof decoded.sub !== "string" ||
      !decoded.sub
    ) {
      throw new Error("Invalid token payload");
    }

    req.user = {
      id: decoded.sub,
    };

    next();
  } catch {
    next(new AppError("Invalid or expired token.", 401));
  }
};