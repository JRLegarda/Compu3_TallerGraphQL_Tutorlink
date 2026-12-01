import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { isUUID } from 'class-validator';
import { Repository } from 'typeorm';
import { PaginationInput } from '../common/dto/pagination.input.js';
import { CreateUserInput } from './dto/create-user.input.js';
import { Login } from './dto/login.input.js';
import { Register } from './dto/register.input.js';
import { UpdateRolesInput } from './dto/update-roles.input.js';
import { UpdateUserInput } from './dto/update-user.input.js';
import { User } from './entities/user.entity.js';
import { UserRole } from './enums/user-role.enum.js';
import { JwtPayload } from './interfaces/jwt.interface.js';

@Injectable()
export class UserService {
  private readonly logger = new Logger('UserService');

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

  async create(registerDto: Register) {
    const { password, fullName, email } = registerDto;

    try {
      const user = this.userRepository.create({
        email: email.toLowerCase().trim(),
        fullName: fullName.trim(),
        password: this.encryptPassword(password),
        roles: [UserRole.STUDENT],
        tokenVersion: 0,
      });

      await this.userRepository.save(user);
      return this.authResponse(user);
    } catch (error) {
      this.handleException(error);
    }
  }

  async login(loginDto: Login) {
    const { email, password } = loginDto;

    const user = await this.userRepository.findOne({
      where: { email: email.toLowerCase().trim() },
      select: {
        id: true,
        email: true,
        password: true,
        fullName: true,
        isActive: true,
        roles: true,
        tokenVersion: true,
      },
    });

    if (!user?.password || !bcrypt.compareSync(password, user.password)) {
      throw new UnauthorizedException('Email or password incorrect');
    }
    if (!user.isActive) throw new UnauthorizedException('User is not active');

    return this.authResponse(user);
  }

  async logout(id: string) {
    await this.findOne(id);
    await this.userRepository.increment({ id }, 'tokenVersion', 1);
    return { message: 'Session closed' };
  }

  encryptPassword(password: string) {
    return bcrypt.hashSync(password, 10);
  }

  findAll({ limit = 10, skip = 0 }: PaginationInput) {
    return this.userRepository.find({
      take: limit,
      skip,
      order: { fullName: 'ASC' },
    });
  }

  async findOne(id: string) {
    this.assertUuid(id);
    const user = await this.userRepository.findOneBy({ id });
    if (!user) throw new NotFoundException(`User with id ${id} not found`);
    return user;
  }

  async updateRoles(id: string, { roles }: UpdateRolesInput, currentUser: User) {
    if (id === currentUser.id && !roles.includes(UserRole.ADMIN)) {
      throw new BadRequestException('You cannot remove your own admin role');
    }

    await this.findOne(id);
    await this.userRepository.update(id, { roles });
    return this.findOne(id);
  }

  /** Alta hecha por un admin: no devuelve token y permite elegir roles. */
  async createByAdmin({ email, password, fullName, roles }: CreateUserInput) {
    try {
      const user = this.userRepository.create({
        email: email.toLowerCase().trim(),
        fullName: fullName.trim(),
        password: this.encryptPassword(password),
        roles: roles ?? [UserRole.STUDENT],
        tokenVersion: 0,
      });
      const { id } = await this.userRepository.save(user);
      return this.findOne(id);
    } catch (error) {
      this.handleException(error);
    }
  }

  async update(id: string, input: UpdateUserInput, currentUser: User) {
    if (id === currentUser.id && input.isActive === false) {
      throw new BadRequestException('You cannot deactivate yourself');
    }

    const { email, password, fullName, isActive } = input;
    const changes = {
      ...(email !== undefined && { email: email.toLowerCase().trim() }),
      ...(password !== undefined && {
        password: this.encryptPassword(password),
      }),
      ...(fullName !== undefined && { fullName: fullName.trim() }),
      ...(isActive !== undefined && { isActive }),
    };
    if (Object.keys(changes).length === 0) {
      throw new BadRequestException('Send at least one field to update');
    }

    await this.findOne(id);
    try {
      await this.userRepository.update(id, changes);
    } catch (error) {
      this.handleException(error);
    }

    // Cambiar la contraseña o desactivar invalida las sesiones abiertas
    if (password !== undefined || isActive === false) {
      await this.userRepository.increment({ id }, 'tokenVersion', 1);
    }
    return this.findOne(id);
  }

  async deactivate(id: string, currentUser: User) {
    if (id === currentUser.id) {
      throw new BadRequestException('You cannot deactivate yourself');
    }

    const user = await this.findOne(id);
    await this.userRepository.update(id, { isActive: false });
    await this.userRepository.increment({ id }, 'tokenVersion', 1);
    return { message: `User ${user.email} deactivated` };
  }

  private authResponse(user: User) {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      isActive: user.isActive,
      roles: user.roles,
      token: this.getJwtToken({
        id: user.id,
        email: user.email,
        tokenVersion: user.tokenVersion ?? 0,
      }),
    };
  }

  private getJwtToken(payload: JwtPayload) {
    return this.jwtService.sign(payload);
  }

  private assertUuid(id: string) {
    if (!isUUID(id)) {
      throw new BadRequestException('id must be a valid UUID');
    }
  }

  private handleException(error: any): never {
    if (error.code === '23505') {
      throw new ConflictException(
        error.detail ?? 'A user with this email already exists',
      );
    }
    this.logger.error(error);
    throw new InternalServerErrorException(
      'Unexpected error, check server logs',
    );
  }
}
