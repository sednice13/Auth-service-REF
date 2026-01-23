import { User } from '../models/user.js'
import { Mcuser } from '../models/mcuser.js'

export class UserRepository {
  /**
   *
   * @param {object} userModel
   */
  constructor (userModel = User) {
    this.User = userModel
  }

  async createUser ({ username, password, mailadress }) {
    const user = new this.User({
      username,
      password,
      mailadress
    })

    await user.save()
    return user
  }

  async authenticate (username, password) {
    return this.User.authenticate(username, password)
  }

  async findByMail (mail) {
    return this.User.findOne({ mailadress: mail })
  }

  async findByUsername (username) {
    return this.User.findOne({ username })
  }

  async findMcByWebname (webname) {
    return Mcuser.findOne({ webname })
  }

  async findMcByName (mcname) {
    return Mcuser.findOne({ mcname })
  }

  async createMcuser ({ mcname, uuid, webname }) {
    const mcuser = new Mcuser({
      mcname,
      uuid,
      webname
    })

    await mcuser.save()
    return mcuser
  }
}
