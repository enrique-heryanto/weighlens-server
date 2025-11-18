import { PrismaClient, Prisma, ReadingType } from "@prisma/client";

class ReadingConfigService {
    constructor(private db: PrismaClient) {}

    /**
     * Update or create reading configurations for a user
     * 
     * @param userId 
     * @param configsToUpdate 
     * @param tx 
     */
    public async updateReadingConfigurations(userId: string, configsToUpdate: Record<ReadingType, any>, tx?: Prisma.TransactionClient) {

    }
}

export default ReadingConfigService;