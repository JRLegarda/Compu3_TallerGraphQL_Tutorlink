import { applyDecorators, UseGuards } from '@nestjs/common';
import { UserRole } from '../enums/user-role.enum.js';
import { GraphQlAuthGuard } from '../guards/graph-auth.guard.js';
import { UserRoleGuard } from '../guards/user-role.guard.js';
import { RoleProtected } from './role-protected.decorator.js';

// Orden: GraphQlAuthGuard llena request.user; UserRoleGuard valida roles
export function Auth(...roles: UserRole[]) {
  return applyDecorators(
    RoleProtected(...roles),
    UseGuards(GraphQlAuthGuard, UserRoleGuard),
  );
}
