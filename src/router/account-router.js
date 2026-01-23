import express from 'express'
import { buildContainer } from '../container/container.js'
export const router = express.Router()

const { userController } = buildContainer()

router.post('/register', (req, res, next) => userController.Register(req, res, next))

router.post('/login', (req, res, next) => userController.login(req, res, next))

router.post('/mcconnect', (req, res, next) => userController.connectToMinecraftAccount(req, res, next))
