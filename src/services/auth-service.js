import jwt from 'jsonwebtoken'
import createError from 'http-errors'
import fetch from 'node-fetch'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

export class AuthService {
  /**
   *
   * @param {object} userRepository
   */
  constructor (userRepository) {
    this.userRepository = userRepository
  }

  resolveKey (envName) {
    const raw = process.env[envName]
    if (!raw) {
      throw createError(500, `Missing ${envName}`)
    }

    let value = raw.trim()

    // Support using a direct file path in .env (absolute or relative).
    const candidatePath = path.isAbsolute(value) ? value : path.resolve(process.cwd(), value)
    if (!value.includes('BEGIN') && existsSync(candidatePath)) {
      value = readFileSync(candidatePath, 'utf8').trim()
    }

    // Support both \n and \\n formatting in env values.
    value = value
      .replace(/\\\\n/g, '\n')
      .replace(/\\n/g, '\n')
      .trim()

    if (!value.includes('BEGIN') || !value.includes('END')) {
      throw createError(500, `${envName} is not a valid PEM key`)
    }

    return value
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

    const privateKey = this.resolveKey('ACCESS_TOKEN_SECRET')

    const mcuser = await this.userRepository.findMcByWebname(username)

    if (mcuser) {
      const payload = await this.mcpayload({
        mcname: mcuser.mcname,
        webname: user.username
      })

   

      return jwt.sign(payload, privateKey, {
        algorithm: 'RS256',
        expiresIn: process.env.ACCESS_TOKEN_LIFE
      })
    }

    const payload = await this.signPayload(user)
    return jwt.sign(payload, privateKey, {
      algorithm: 'RS256',
      expiresIn: process.env.ACCESS_TOKEN_LIFE
    })
  }

  async connectToMinecraftAccount ({ token, username, sub, verifyCode }) {
    if (!token) {
      throw createError(401)
    }

    const publicKey = this.resolveKey('ACCESS_TOKEN_PUBLIC')

    try {
      jwt.verify(token, publicKey, { algorithms: ['RS256'] })
    } catch (error) {
      throw createError(401)
    }

    if (await this.userRepository.findMcByName(username)) {
      throw createError(409)
    }

    const created = await this.createMinecraftUser(username, sub, verifyCode)
    if (!created) {
      throw createError(409, 'Verification failed or minecraft account is not available.')
    }

    const mcinfo = {
      mcname: username,
      webname: sub
    }

    const privateKey = this.resolveKey('ACCESS_TOKEN_SECRET')

    const payload = await this.mcpayload(mcinfo)

    return jwt.sign(payload, privateKey, {
      algorithm: 'RS256',
      expiresIn: process.env.ACCESS_TOKEN_LIFE
    })
  }

  async createMinecraftUser (username, webname, verifyCode) {
    try {
      const parsedCode = Number(verifyCode)
      if (!Number.isInteger(parsedCode) || parsedCode < 100000 || parsedCode > 999999) {
        return false
      }

      const senddata = {
        playername: username,
        verifyCode: parsedCode
      }

      const verifyUrl = process.env.MC_BACKEND_VERIFY_URL || 'http://146.59.212.161:9308/mc/verify-connect'
      const request = await fetch(verifyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(senddata)
      })

      if (!request.ok) {
        return false
      }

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
