import { PrismaClient } from "@prisma/client";

class DeviceService {
    constructor(private prisma: PrismaClient) {}
    
    public async getDeviceById(deviceId: string) {
        return this.prisma.device.findUnique({
            where: { id: deviceId },
        });
    }
}

export default DeviceService;