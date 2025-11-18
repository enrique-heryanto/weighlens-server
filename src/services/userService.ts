import { PrismaClient, Prisma, ReadingType, ReadingConfig } from '@prisma/client';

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
      orderBy: {
        timestamp: 'desc',
      },
    });

    return readings;
  }

  /**
   * Get user reading configurations
   * @param userId - The ID of the user
   * @returns An array of reading configurations
   */
  public async getUserReadingConfigurations(userId: string) {
    const types: ReadingType[] = ['MILK', 'SYRUP', 'OIL'];

    // Default configurations for each type
    const defaultConfigs: Record<string, { readingType: ReadingType; density: number }> = {
      MILK: { readingType: 'MILK' as ReadingType, density: 1.03 },
      SYRUP: { readingType: 'SYRUP' as ReadingType, density: 1.37 },
      OIL: { readingType: 'OIL' as ReadingType, density: 0.92 },
    };

    // Get existing user configurations
    const existingConfigurations = await this.db.readingConfig.findMany({
      where: {
        userId: userId,
        readingType: {
          in: types,
        },
      },
    });

    // Create a map of existing configurations by type
    const existingConfigMap = new Map(
      existingConfigurations.map(config => [config.readingType, config])
    );

    // Build final configurations array
    const configurations = types.map(type => {
      const existingConfig = existingConfigMap.get(type);
      if (existingConfig) {
        return existingConfig;
      }
      
      // Return default configuration with user ID and timestamps
      const defaultConfig = defaultConfigs[type];
      return {
        id: `default-${type.toLowerCase()}`,
        userId: userId,
        readingType: defaultConfig.readingType,
        density: defaultConfig.density,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    });

    return configurations;
  }
}

export default UserService;
