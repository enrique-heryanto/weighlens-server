import { PrismaClient, Prisma, ReadingType } from '@prisma/client';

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
   * Get readings for export
   * @param userId - The ID of the user
   * @param types - Array of reading types to filter by (optional)
   * @param startDate - Start date for filtering (optional)
   * @param endDate - End date for filtering (optional)
   * @returns Array of readings
   */
  public async getReadingsForExport(userId: string, types?: ReadingType[], startDate?: Date, endDate?: Date) {
    const whereClause: Prisma.ReadingWhereInput = {
      device: {
        userId: userId,
      },
      ...(types && types.length > 0 && { type: { in: types } }),
      ...(startDate && endDate && {
        timestamp: {
          gte: startDate,
          lte: endDate,
        },
      }),
    };

    const readings = await this.db.reading.findMany({
      where: whereClause,
      orderBy: {
        timestamp: 'desc',
      },
      select: {
        id: true,
        type: true,
        weight: true,
        weightDelta: true,
        timestamp: true,
        deviceId: true,
      }
    });

    return readings;
  }

  /**
   * Get all readings for a user from all their devices with pagination and filtering
   * @param userId - The ID of the user
   * @param page - The page number (default: 1)
   * @param limit - The number of items per page (default: 10)
   * @param type - The reading type to filter by (optional)
   * @returns An object containing readings and pagination info
   */
  public async getAllReadingsForUser(userId: string, page: number = 1, limit: number = 10, type?: ReadingType) {
    const skip = (page - 1) * limit;
    
    const whereClause: Prisma.ReadingWhereInput = {
      device: {
        userId: userId,
      },
      ...(type && { type: type }),
    };

    const [readings, total] = await Promise.all([
      this.db.reading.findMany({
        where: whereClause,
        orderBy: {
          timestamp: 'desc',
        },
        skip,
        take: limit,
      }),
      this.db.reading.count({
        where: whereClause,
      }),
    ]);

    return {
      readings,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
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
      MILK: { readingType: 'MILK' as ReadingType, density: 0.92 },
      SYRUP: { readingType: 'SYRUP' as ReadingType, density: 1.31 },
      OIL: { readingType: 'OIL' as ReadingType, density: 0.88 },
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
