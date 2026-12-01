import { Field, ID, ObjectType } from '@nestjs/graphql';
import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserRole } from '../enums/user-role.enum.js';

@Entity()
@ObjectType()
export class User {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field(() => String)
  @Column({ type: 'text', unique: true })
  email: string;

  // No se expone en GraphQL. select:false evita que viaje en finds normales.
  @Column({ type: 'text', select: false })
  password?: string;

  @Field(() => String)
  @Column({ type: 'text' })
  fullName: string;

  @Field(() => Boolean)
  @Column('bool', { default: true })
  isActive: boolean;

  // Sube en cada logout. El JWT lleva este número; si no coincide, la sesión murió.
  @Column({ type: 'int', default: 0, select: false })
  tokenVersion?: number;

  @Field(() => [UserRole])
  @Column({ type: 'text', array: true, default: [UserRole.STUDENT] })
  roles: UserRole[];

  @BeforeInsert()
  @BeforeUpdate()
  checkEmailBeforeChanges() {
    if (this.email) this.email = this.email.toLowerCase().trim();
  }
}
