import { hash } from "bcryptjs";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export class RegisterError extends Error {
  constructor(
    message: string,
    public readonly httpStatus: number,
  ) {
    super(message);
    this.name = "RegisterError";
  }
}

export type RegisterInput = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

export async function registerResident(input: RegisterInput) {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (!firstName) throw new RegisterError("Imię jest wymagane", 400);
  if (!lastName) throw new RegisterError("Nazwisko jest wymagane", 400);
  if (!email) throw new RegisterError("E-mail jest wymagany", 400);
  if (password.length < 8) {
    throw new RegisterError("Hasło musi mieć co najmniej 8 znaków", 400);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new RegisterError("Ten adres e-mail jest już zajęty", 409);

  const passwordHash = await hash(password, 12);

  return prisma.user.create({
    data: {
      email,
      passwordHash,
      firstName,
      lastName,
      role: Role.RESIDENT,
    },
    select: { id: true, email: true, role: true },
  });
}