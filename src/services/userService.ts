import { PrismaClient, Prisma } from '@prisma/client';

interface UserCreateInput {
  name: string;
  username: string;
  email: string;
  password: string;
}

class UserService {
  constructor(private db: PrismaClient) {}

  /**
   * Finds a user by their username
   * @param username - The username of the user
   * @returns The user object if found, null otherwise
   */
  public async findByUsername(username: string) {
    const user = await this.db.user.findUnique({
      where: {
        username: username,
      },
    });

    return user;
  }

  /**
   * Finds a user by their email
   * @param email - The email of the user
   * @returns The user object if found, null otherwise
   */
  public async findByEmail(email: string) {
    const user = await this.db.user.findUnique({
      where: {
        email: email,
      },
    });

    return user;
  }

  /**
   * Creates a new user
   * @param data - The user data
   * @param tx - The Prisma transaction client (optional)
   * @returns The created user object
   */
  public async create(data: UserCreateInput, tx?: Prisma.TransactionClient) {
    const client = tx || this.db;
    const user = await client.user.create({
      data: {
        ...data,
      },
    });

    return user;
  }

  /**
   * Get all readings for a user from all their devices
   * @param userId - The ID of the user
   * @returns An array of readings
   */
  public async getAllReadingsForUser(userId: string) {
    const readings = await this.db.reading.findMany({
      where: {
        device: {
          userId: userId,
        },
      },
    });

    return readings;
  }
}

export default UserService;
