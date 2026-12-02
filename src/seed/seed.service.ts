import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { User } from '../user/entities/user.entity.js';
import { UserRole } from '../user/enums/user-role.enum.js';
import { UserService } from '../user/user.service.js';
import { seedStudents, seedTutors } from './data/seed.data.js';

@Injectable()
export class SeedService {
  private readonly logger = new Logger('SeedService');

  constructor(
    private readonly dataSource: DataSource,
    private readonly userService: UserService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async runSeed() {
    await this.deleteAll();

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminFullName = process.env.ADMIN_FULL_NAME;
    if (!adminEmail || !adminPassword || !adminFullName) {
      throw new InternalServerErrorException(
        'ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_FULL_NAME must be set',
      );
    }

    const admin = this.userRepository.create({
      email: adminEmail,
      password: this.userService.encryptPassword(adminPassword),
      fullName: adminFullName,
      isActive: true,
      roles: [UserRole.ADMIN],
      tokenVersion: 0,
    });
    await this.userRepository.save(admin);

    for (const data of seedStudents) {
      const student = this.userRepository.create({
        email: data.email,
        password: this.userService.encryptPassword(data.password),
        fullName: data.fullName,
        isActive: true,
        roles: [UserRole.STUDENT],
        tokenVersion: 0,
      });
      await this.userRepository.save(student);
    }

    for (const data of seedTutors) {
      const tutor = this.userRepository.create({
        email: data.email,
        password: this.userService.encryptPassword(data.password),
        fullName: data.fullName,
        isActive: true,
        roles: [UserRole.TUTOR],
        tokenVersion: 0,
      });
      await this.userRepository.save(tutor);
    }

    this.logger.log('SEED EXECUTED');
    return {
      message: 'SEED EXECUTED',
      admin: adminEmail,
      students: seedStudents.length,
      tutors: seedTutors.length,
    };
  }

  /** Borra en orden de llaves foráneas: primero lo que depende de user. */
  private async deleteAll() {
    await this.dataSource.query('DELETE FROM "review"');
    await this.dataSource.query('DELETE FROM "booking"');
    await this.dataSource.query('DELETE FROM "user"');
  }
}
