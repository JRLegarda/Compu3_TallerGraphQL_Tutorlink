import {
  Field,
  GraphQLISODateTime,
  ID,
  Int,
  ObjectType,
} from '@nestjs/graphql';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Booking } from '../../booking/entities/booking.entity.js';
import { User } from '../../user/entities/user.entity.js';

/** Reseña (comentario + calificación) de una reserva completada. */
@Entity('review')
@ObjectType()
export class Review {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field(() => Int)
  @Column('int')
  rating: number;

  @Field(() => String)
  @Column('text')
  comment: string;

  // Una reseña por reserva: la relación 1:1 crea un índice único.
  // El campo GraphQL se resuelve en ReviewResolver porque tiene permisos propios.
  @OneToOne(() => Booking, {
    nullable: false,
    onDelete: 'CASCADE',
    eager: true,
  })
  @JoinColumn()
  booking: Booking;

  @Field(() => User)
  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE', eager: true })
  student: User;

  @Field(() => GraphQLISODateTime)
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Field(() => GraphQLISODateTime)
  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
