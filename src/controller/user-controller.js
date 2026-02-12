/**
 *
 */
export class UserController {
  /**
   *
   * @param {object} authService
   */
  constructor (authService) {
    this.authService = authService
  }

  /**
   * Sign in user (register).
   *
   * @param {object} req the request object.
   * @param {object} res the respone object.
   * @param {Function} next the next function.
   */
  async Register (req, res, next) {
    try {
      await this.authService.register({
        username: req.body.user,
        password: req.body.password,
        mail: req.body.mail
      })

      res.status(201).json({
        message: 'succsess'
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Login the user.
   *
   * @param {object} req the request object.
   * @param {object }res responese object.
   * @param  {Function} next the next function.
   */
  async login (req, res, next) {
    try {
      const token = await this.authService.login({
        username: req.body.user,
        password: req.body.password
      })

      res.status(201).json({
        accsess_token: token
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Connect to minecraft account.
   *
   * @param {object} req request object.
   * @param {object} res response object.
   * @param {Function} next next funtion.
   */
  async connectToMinecraftAccount (req, res, next) {
    try {
      const token = await this.authService.connectToMinecraftAccount({
        token: req.body.token,
        username: req.body.username,
        sub: req.body.sub,
        verifyCode: req.body.verifyCode
      })

      res.status(201).json({
        access_token: token
      })
    } catch (error) {
      next(error)
    }
  }
}

export { UserController as UserContoller }
