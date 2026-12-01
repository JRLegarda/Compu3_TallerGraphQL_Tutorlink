import { Field, GraphQLISODateTime, ID, ObjectType } from '@nestjs/graphql';
import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../user/entities/user.entity.js';
import { BookingStatus } from '../enums/booking-status.enum.js';

/**
 * Reserva de tutoría (entidad principal del taller).
 * A diferencia del REST, estudiante y tutor son directamente `User` y la
 * materia es texto: TutorProfile y Subject no se portaron a este repo.
 */
@Entity('booking')
@ObjectType()
export class Booking {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field(() => User)
  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE', eager: true })
  student: User;

  @Field(() => User)
  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE', eager: true })
  tutor: User;

  @Field(() => String)
  @Column('text')
  subjectName: string;

  @Field(() => GraphQLISODateTime)
  @Column('timestamptz')
  startAt: Date;

  @Field(() => GraphQLISODateTime)
  @Column('timestamptz')
  endAt: Date;

  @Field(() => BookingStatus)
  @Column({ type: 'enum', enum: BookingStatus, default: BookingStatus.PENDING })
  status: BookingStatus;

  @Field(() => GraphQLISODateTime)
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
