import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  FindOptionsWhere,
  In,
  LessThan,
  MoreThan,
  Not,
  Repository,
} from 'typeorm';
import { User } from '../user/entities/user.entity.js';
import { UserRole } from '../user/enums/user-role.enum.js';
import { CreateBookingInput } from './dto/create-booking.input.js';
import { FilterBookingsInput } from './dto/filter-bookings.input.js';
import { UpdateBookingInput } from './dto/update-booking.input.js';
import { Booking } from './entities/booking.entity.js';
import { BookingStatus } from './enums/booking-status.enum.js';

/** Estados que ocupan la agenda del tutor. */
const ACTIVE_STATUSES = [BookingStatus.PENDING, BookingStatus.CONFIRMED];

interface TimeRange {
  startAt: Date;
  endAt: Date;
}

@Injectable()
export class BookingService {
  constructor(
    @InjectRepository(Booking)
    private readonly bookingRepository: Repository<Booking>,
    private readonly dataSource: DataSource,
  ) {}

  create(student: User, input: CreateBookingInput) {
    this.assertValidRange(input);

    return this.dataSource.transaction(async (manager) => {
      const tutor = await this.lockAvailableTutor(manager, input.tutorId);
      this.assertNotSelfBooking(student.id, tutor.id);
      await this.assertNoOverlap(manager, tutor.id, input, ACTIVE_STATUSES);

      const repository = manager.getRepository(Booking);
      const booking = repository.create({
        student,
        tutor,
        subjectName: input.subjectName,
        startAt: input.startAt,
        endAt: input.endAt,
        status: BookingStatus.PENDING,
      });
      const { id } = await repository.save(booking);
      return this.findByIdOrFail(id, manager);
    });
  }

  /** Reservas donde el usuario participa como estudiante o como tutor. */
  findMine(user: User, { status, limit = 10, skip = 0 }: FilterBookingsInput) {
    const byStatus = status ? { status } : {};
    return this.findMany(
      [
        { ...byStatus, student: { id: user.id } },
        { ...byStatus, tutor: { id: user.id } },
      ],
      limit,
      skip,
    );
  }

  /** Listado global, reservado al admin desde el resolver. */
  findAll({ status, limit = 10, skip = 0 }: FilterBookingsInput) {
    return this.findMany(status ? { status } : {}, limit, skip);
  }

  async findOne(id: string, user: User) {
    const booking = await this.findByIdOrFail(id);
    this.assertParticipant(booking, user);
    return booking;
  }

  /** El estudiante dueño (o un admin) edita la reserva mientras está PENDING. */
  update(id: string, input: UpdateBookingInput, user: User) {
    if (Object.values(input).every((value) => value === undefined)) {
      throw new BadRequestException('Send at least one field to update');
    }

    return this.dataSource.transaction(async (manager) => {
      const booking = await this.lockBooking(manager, id);
      this.assertStudentOwner(booking, user);
      this.assertStatus(
        booking,
        [BookingStatus.PENDING],
        'Only PENDING bookings can be updated',
      );

      const range: TimeRange = {
        startAt: input.startAt ?? booking.startAt,
        endAt: input.endAt ?? booking.endAt,
      };
      this.assertValidRange(range);

      const tutor = await this.lockAvailableTutor(
        manager,
        input.tutorId ?? booking.tutor.id,
      );
      this.assertNotSelfBooking(booking.student.id, tutor.id);
      await this.assertNoOverlap(manager, tutor.id, range, ACTIVE_STATUSES, id);

      Object.assign(booking, range, {
        tutor,
        subjectName: input.subjectName ?? booking.subjectName,
      });
      await manager.save(booking);
      return this.findByIdOrFail(id, manager);
    });
  }

  confirm(id: string, user: User) {
    return this.dataSource.transaction(async (manager) => {
      const booking = await this.lockBooking(manager, id);
      this.assertTutorOwner(booking, user);
      this.assertStatus(
        booking,
        [BookingStatus.PENDING],
        'Only PENDING bookings can be confirmed',
      );

      // Se revalida el cruce: otra reserva pudo confirmarse entretanto
      await this.lockUser(manager, booking.tutor.id);
      await this.assertNoOverlap(
        manager,
        booking.tutor.id,
        booking,
        [BookingStatus.CONFIRMED],
        id,
      );

      return this.changeStatus(manager, booking, BookingStatus.CONFIRMED);
    });
  }

  cancel(id: string, user: User) {
    return this.dataSource.transaction(async (manager) => {
      const booking = await this.lockBooking(manager, id);
      this.assertParticipant(booking, user);
      this.assertStatus(
        booking,
        ACTIVE_STATUSES,
        'Only PENDING or CONFIRMED bookings can be cancelled',
      );
      return this.changeStatus(manager, booking, BookingStatus.CANCELLED);
    });
  }

  complete(id: string, user: User) {
    return this.dataSource.transaction(async (manager) => {
      const booking = await this.lockBooking(manager, id);
      this.assertTutorOwner(booking, user);
      this.assertStatus(
        booking,
        [BookingStatus.CONFIRMED],
        'Only CONFIRMED bookings can be completed',
      );
      return this.changeStatus(manager, booking, BookingStatus.COMPLETED);
    });
  }

  /**
   * El estudiante dueño solo elimina reservas PENDING o CANCELLED (no puede
   * borrar historial ni compromisos confirmados). El admin elimina cualquiera.
   */
  remove(id: string, user: User) {
    return this.dataSource.transaction(async (manager) => {
      const booking = await this.lockBooking(manager, id);
      this.assertStudentOwner(booking, user);
      if (!this.isAdmin(user)) {
        this.assertStatus(
          booking,
          [BookingStatus.PENDING, BookingStatus.CANCELLED],
          'Only PENDING or CANCELLED bookings can be deleted',
        );
      }
      await manager.delete(Booking, id);
      return { message: `Booking ${id} deleted` };
    });
  }

  private findMany(
    where: FindOptionsWhere<Booking> | FindOptionsWhere<Booking>[],
    take: number,
    skip: number,
  ) {
    return this.bookingRepository.find({
      where,
      take,
      skip,
      order: { startAt: 'ASC' },
    });
  }

  private async findByIdOrFail(
    id: string,
    manager: EntityManager = this.dataSource.manager,
  ) {
    const booking = await manager.findOne(Booking, { where: { id } });
    if (!booking) {
      throw new NotFoundException(`Booking with id ${id} not found`);
    }
    return booking;
  }

  /**
   * Bloquea la fila para que dos transiciones simultáneas no se pisen.
   * El lock va en una consulta sin joins porque PostgreSQL no permite
   * FOR UPDATE sobre el lado opcional de un LEFT JOIN.
   */
  private async lockBooking(manager: EntityManager, id: string) {
    await manager
      .createQueryBuilder(Booking, 'booking')
      .setLock('pessimistic_write')
      .where('booking.id = :id', { id })
      .getOne();
    return this.findByIdOrFail(id, manager);
  }

  /** Serializa las operaciones que tocan la agenda de un mismo tutor. */
  private lockUser(manager: EntityManager, id: string) {
    return manager.findOne(User, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
  }

  private async lockAvailableTutor(manager: EntityManager, tutorId: string) {
    const tutor = await this.lockUser(manager, tutorId);
    if (!tutor) {
      throw new NotFoundException(`Tutor with id ${tutorId} not found`);
    }
    if (!tutor.roles.includes(UserRole.TUTOR)) {
      throw new BadRequestException('The selected user is not a tutor');
    }
    if (!tutor.isActive) {
      throw new BadRequestException('The tutor is not active');
    }
    return tutor;
  }

  /** Dos rangos se cruzan si cada uno empieza antes de que termine el otro. */
  private async assertNoOverlap(
    manager: EntityManager,
    tutorId: string,
    { startAt, endAt }: TimeRange,
    statuses: BookingStatus[],
    excludedId?: string,
  ) {
    const overlaps = await manager.exists(Booking, {
      where: {
        ...(excludedId && { id: Not(excludedId) }),
        tutor: { id: tutorId },
        status: In(statuses),
        startAt: LessThan(endAt),
        endAt: MoreThan(startAt),
      },
    });
    if (overlaps) {
      throw new ConflictException(
        'The tutor already has an active booking in that time range',
      );
    }
  }

  private async changeStatus(
    manager: EntityManager,
    booking: Booking,
    status: BookingStatus,
  ) {
    await manager.update(Booking, booking.id, { status });
    return Object.assign(booking, { status });
  }

  private assertValidRange({ startAt, endAt }: TimeRange) {
    if (endAt <= startAt) {
      throw new BadRequestException('endAt must be after startAt');
    }
    if (startAt <= new Date()) {
      throw new BadRequestException('startAt must be in the future');
    }
  }

  private assertStatus(
    booking: Booking,
    allowed: BookingStatus[],
    message: string,
  ) {
    if (!allowed.includes(booking.status)) {
      throw new BadRequestException(message);
    }
  }

  private assertNotSelfBooking(studentId: string, tutorId: string) {
    if (studentId === tutorId) {
      throw new BadRequestException('You cannot book a session with yourself');
    }
  }

  private isAdmin(user: User) {
    return user.roles.includes(UserRole.ADMIN);
  }

  private assertParticipant(booking: Booking, user: User) {
    const participates = [booking.student.id, booking.tutor.id].includes(
      user.id,
    );
    if (!participates && !this.isAdmin(user)) {
      throw new ForbiddenException('You do not have access to this booking');
    }
  }

  private assertStudentOwner(booking: Booking, user: User) {
    if (booking.student.id !== user.id && !this.isAdmin(user)) {
      throw new ForbiddenException(
        'Only the student who created this booking can do this',
      );
    }
  }

  private assertTutorOwner(booking: Booking, user: User) {
    if (booking.tutor.id !== user.id && !this.isAdmin(user)) {
      throw new ForbiddenException(
        'Only the tutor of this booking can do this',
      );
    }
  }
}
