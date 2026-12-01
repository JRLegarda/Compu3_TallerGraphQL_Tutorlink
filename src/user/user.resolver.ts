import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { PaginationInput } from '../common/dto/pagination.input.js';
import { Auth } from './decorators/auth.decorator.js';
import { GetUser } from './decorators/get-user.decorator.js';
import { AuthResponse } from './dto/auth-response.type.js';
import { CreateUserInput } from './dto/create-user.input.js';
import { Login } from './dto/login.input.js';
import { MessageResponse } from './dto/message-response.type.js';
import { Register } from './dto/register.input.js';
import { UpdateRolesInput } from './dto/update-roles.input.js';
import { UpdateUserInput } from './dto/update-user.input.js';
import { User } from './entities/user.entity.js';
import { UserRole } from './enums/user-role.enum.js';
import { UserService } from './user.service.js';

@Resolver(() => User)
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  @Mutation(() => AuthResponse, { name: 'signup' })
  signup(@Args('signupInput') signupInput: Register) {
    return this.userService.create(signupInput);
  }

  @Mutation(() => AuthResponse, { name: 'login' })
  login(@Args('loginInput') loginInput: Login) {
    return this.userService.login(loginInput);
  }

  @Query(() => User, { name: 'me' })
  @Auth()
  me(@GetUser() user: User) {
    return user;
  }

  @Mutation(() => MessageResponse, { name: 'logout' })
  @Auth()
  logout(@GetUser() user: User) {
    return this.userService.logout(user.id);
  }

  @Query(() => [User], { name: 'users' })
  @Auth()
  users(
    @Args('paginationInput', { nullable: true })
    paginationInput: PaginationInput = {},
  ) {
    return this.userService.findAll(paginationInput);
  }

  @Query(() => User, { name: 'user' })
  @Auth()
  user(@Args('id', { type: () => ID }) id: string) {
    return this.userService.findOne(id);
  }

  @Mutation(() => User, { name: 'createUser' })
  @Auth(UserRole.ADMIN)
  createUser(@Args('createUserInput') createUserInput: CreateUserInput) {
    return this.userService.createByAdmin(createUserInput);
  }

  @Mutation(() => User, { name: 'updateUser' })
  @Auth(UserRole.ADMIN)
  updateUser(
    @Args('id', { type: () => ID }) id: string,
    @Args('updateUserInput') updateUserInput: UpdateUserInput,
    @GetUser() admin: User,
  ) {
    return this.userService.update(id, updateUserInput, admin);
  }

  @Mutation(() => User, { name: 'updateUserRoles' })
  @Auth(UserRole.ADMIN)
  updateUserRoles(
    @Args('id', { type: () => ID }) id: string,
    @Args('updateRolesInput') updateRolesInput: UpdateRolesInput,
    @GetUser() admin: User,
  ) {
    return this.userService.updateRoles(id, updateRolesInput, admin);
  }

  @Mutation(() => MessageResponse, { name: 'deactivateUser' })
  @Auth(UserRole.ADMIN)
  deactivateUser(
    @Args('id', { type: () => ID }) id: string,
    @GetUser() admin: User,
  ) {
    return this.userService.deactivate(id, admin);
  }
}
