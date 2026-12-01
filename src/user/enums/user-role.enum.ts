import { registerEnumType } from '@nestjs/graphql';

/**
 * Roles de TutorLink.
 * - admin ≈ superadmin del enunciado GraphQL
 * - student ≈ usuario regular
 * - tutor se mantiene por el dominio de tutorías
 */
export enum UserRole {
  STUDENT = 'student',
  TUTOR = 'tutor',
  ADMIN = 'admin',
}

registerEnumType(UserRole, {
  name: 'UserRole',
  description:
    'Roles de TutorLink (admin ≈ superadmin; student ≈ usuario regular)',
});
