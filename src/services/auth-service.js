import jwt from 'jsonwebtoken'
import createError from 'http-errors'
import fs from 'fs'
import fetch from 'node-fetch'

export class AuthService {
  /**
   *
   * @param {object} userRepository
   */
  constructor (userRepository) {
    this.userRepository = userRepository
  }

  async register ({ username, password, mail }) {
    if (await this.userRepository.findByMail(mail)) {
      throw createError(409, 'User already exists.')
    }

    await this.userRepository.createUser({
      username,
      password,
      mailadress: mail
    })
  }

  async login ({ username, password }) {
    let user
    try {
      user = await this.userRepository.authenticate(username, password)
    } catch (error) {
      throw createError(401, 'Invalid username or password.')
    }

    const privatekey = fs.readFileSync(process.env.ACCESS_TOKEN_SECRET)
    const mcuser = await this.userRepository.findMcByWebname(username)

    if (mcuser) {
      const payload = await this.mcpayload({
        mcname: mcuser.mcname,
        webname: user.username
      })

      return jwt.sign(payload, privatekey, {
        algorithm: 'RS256',
        expiresIn: process.env.ACCESS_TOKEN_LIFE
      })
    }

    const payload = await this.signPayload(user)
    return jwt.sign(payload, privatekey, {
      algorithm: 'RS256',
      expiresIn: process.env.ACCESS_TOKEN_LIFE
    })
  }

  async connectToMinecraftAccount ({ token, username, sub }) {
    if (!token) {
      throw createError(401)
    }

    const publicKey = fs.readFileSync(process.env.ACCESS_TOKEN_PUBLIC)
    try {
      jwt.verify(token, publicKey, { algorithms: ['RS256'] })
    } catch (error) {
      throw createError(401)
    }

    if (await this.userRepository.findMcByName(username)) {
      throw createError(409)
    }

    const created = await this.createMinecraftUser(username, sub)
    if (!created) {
      throw createError(409, 'Already connected.')
    }

    const mcinfo = {
      mcname: username,
      webname: sub
    }

    const privatekey = fs.readFileSync(process.env.ACCESS_TOKEN_SECRET)
    const payload = await this.mcpayload(mcinfo)

    return jwt.sign(payload, privatekey, {
      algorithm: 'RS256',
      expiresIn: process.env.ACCESS_TOKEN_LIFE
    })
  }

  async createMinecraftUser (username, webname) {
    try {
      const senddata = {
        playername: username
      }

      const request = await fetch('http://146.59.212.161:9308/connectuser', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(senddata)
      })

      const data = await request.json()

      if (!data.uuid) {
        return false
      }

      await this.userRepository.createMcuser({
        mcname: data.playername,
        uuid: data.uuid,
        webname
      })

      return true
    } catch (error) {
      throw createError(502, 'Failed to connect Minecraft user.')
    }
  }

  async mcpayload (mcinfo) {
    const minecraftinfo = await this.userRepository.findMcByName(mcinfo.mcname)
    const user = await this.userRepository.findByUsername(mcinfo.webname)

    return {
      sub: user.username,
      mail: user.mailadress,
      mcname: minecraftinfo.mcname,
      uuid: minecraftinfo.uuid
    }
  }

  async signPayload (user) {
    return {
      sub: user.username,
      mail: user.mailadress
    }
  }
}
