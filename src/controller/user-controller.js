import { User } from '../models/user.js'
import { Mcuser } from '../models/mcuser.js'
import jwt from 'jsonwebtoken'
import createError from 'http-errors'
import fs from 'fs'
import fetch from 'node-fetch'

/**
 *
 */
export class UserContoller {
    /**
     * Sign in user (register).
     *
     * @param {object} req the request object.
     * @param {object} res the respone object.
     * @param {Function} next the next function.
     */
    async Register(req, res, next) {
        try {
            const user = new User({

                username: req.body.user,
                password: req.body.password,
                mailadress: req.body.mail

            })

            if (!await this.checkIfUserExist(user.mailadress)) {

                await user.save()



            }
            else {

                next(createError(409))

            }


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
    async login(req, res, next) {
        try {
            const user = await User.authenticate(req.body.user, req.body.password)
            const privatekey = fs.readFileSync(process.env.ACCESS_TOKEN_SECRET)

            const mcuser = await Mcuser.findOne({webname: req.body.user})

            if(mcuser) {
                const mcinfo = {
                    mcname: mcuser.mcname,
                    webname: user.username
                }
                const accsesstoken = jwt.sign(await this.mcpayload(mcinfo), privatekey, {
                    algorithm: 'RS256',
                    expiresIn: process.env.ACCESS_TOKEN_LIFE
                })

                res.status(201).json({
                    accsess_token: accsesstoken
                })

            } else {

                const accsesstoken = jwt.sign(await this.signPayload(user), privatekey, {
                    algorithm: 'RS256',
                    expiresIn: process.env.ACCESS_TOKEN_LIFE
                })
    
                res.status(201).json({
                    accsess_token: accsesstoken
                })

            }
        } catch (error) {
            error = createError(401)
            next(error)
        }
    }

    /**
     * Check if user exist.
     *
     * @param {object} mail the request object.
     */
    async checkIfUserExist(mail) {
        const mailadress = await User.findOne({ mailadress: mail })

        if (mailadress) {
            return true
        } else {
            return false
        }
    }


    async connectToMinecraftAccount(req, res, next) {
        try {
            
            const refreshToken = req.body.token
            if (!refreshToken) {
                throw createError(401)
            }


            const publicKey = fs.readFileSync(process.env.ACCESS_TOKEN_PUBLIC)
            jwt.verify(refreshToken, publicKey, async (err) => {
                if (err) throw createError(401)

                if (await this.checkIfMcExist(req.body.username)) {

                }
                else {

                    if (await this.createMinecraftUser(req.body.username, req.body.sub)) {

                        const mcinfo = {
                            mcname: req.body.username,
                            webname: req.body.sub
                            
                        }


                        const privatekey = fs.readFileSync(process.env.ACCESS_TOKEN_SECRET)

                        const newAccessToken = jwt.sign(await this.mcpayload(mcinfo), privatekey, {
                            algorithm: 'RS256',
                            expiresIn: process.env.ACCESS_TOKEN_LIFE
                        });


                        res.status(201).json({
                            access_token: newAccessToken
                        });
                    }


                }



            });
        } catch (error) {
            error = createError(401);
            next(error);
        }

    }


    async createMinecraftUser(username, webname) {

        try {
            const senddata = {
                playername: username
            }

            const request = await fetch('http://146.59.212.161:9308/connectuser', {
                method: 'POST',
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(senddata),
            })



            const data = await request.json();


            if (data.uuid) {

                const mcuser = new Mcuser({

                    mcname: data.playername,
                    uuid: data.uuid,
                    webname: webname


                })

                await mcuser.save()

                return true;

            }

            else {
                return false
            }


        } catch (error) {
            res.status(500).json({ message: 'Server error' })
        }
    }

    async checkIfMcExist(playername) {

        const minecraftname = await Mcuser.findOne({ mcname: playername })

        if (minecraftname) {
            return true
        } else {
            return false
        }
    }

    async mcpayload(mcinfo) {

        const minecraftinfo = await Mcuser.findOne({ mcname: mcinfo.mcname})
        const user = await User.findOne({ username: mcinfo.webname })
        const payload = {
            sub: user.username,
            mail: user.mailadress,
            mcname: minecraftinfo.mcname,
            uuid: minecraftinfo.uuid
        }

        return payload

    }

    async signPayload(user) {
    
        const payload = {
            sub: user.username,
            mail: user.mailadress

        }
        return payload

    }

}




