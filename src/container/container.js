import { User } from "../models/user.js"
import { UserRepository } from "../repositories/user-repository.js"
import { AuthService } from "../services/auth-service.js"
import { UserController } from "../controller/user-controller.js"

export function buildContainer() {
  const userRepository = new UserRepository(User)
  const authService = new AuthService(userRepository)
  const userController = new UserController(authService)

  return {
    userController
  }
}
