import personalDataRepository from '../repositories/personalDataRepository.js';
import personalDataMapper from '../dto/personalDataMapper.js';
import { AppError } from '../middleware/errorHandler.js';

class AdminPersonalDataService {
  async getPersonalDataById(personalDataId: number): Promise<any> {
    const personalData =
      await personalDataRepository.findPersonalDataById(personalDataId);

    if (!personalData) {
      throw new AppError('Personal data not found', 404);
    }

    return personalDataMapper.toDetailDTO(personalData);
  }
}

export default new AdminPersonalDataService();
