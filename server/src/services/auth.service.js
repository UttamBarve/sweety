import bcrypt from "bcrypt";
import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";
import { generateToken } from "../utils/jwt.js";

const publicUserFields = {
  id: true,
  name: true,
  email: true,
};

export const registerUser = async ({ name, email, password }) => {
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError("Email is already registered.", 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    return await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
      },
      select: publicUserFields,
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw new AppError("Email is already registered.", 409);
    }

    throw error;
  }
};

export const loginUser = async ({ email, password }) => {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      ...publicUserFields,
      passwordHash: true,
    },
  });

  if (!user) {
    throw new AppError("Invalid email or password.", 401);
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!isPasswordValid) {
    throw new AppError("Invalid email or password.", 401);
  }

  const token = generateToken(user.id);

  const { passwordHash, ...safeUser } = user;

  return {
    token,
    user: safeUser,
  };
};

export const getCurrentUser = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: publicUserFields,
  });

  if (!user) {
    throw new AppError("User no longer exists.", 401);
  }

  return user;
};