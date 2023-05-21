import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { UserContoller } from '../src/controller/user-controller.js' 

import { Mcuser } from '../src/models/mcuser.js'

const userController = new UserContoller()

let mongoServer

beforeAll(async () => {
    mongoServer = new MongoMemoryServer()
    
    await mongoServer.start()
    const mongoUri = await mongoServer.getUri()

    await mongoose.connect(mongoUri, {
        useNewUrlParser: true,
        useUnifiedTopology: true
    })
})

afterAll(async () => {
    await mongoose.disconnect()
    await mongoServer.stop()
})

describe('checkIfMcExist', () => {
    beforeEach(async () => {
        const mcuser = new Mcuser({ 

            mcname: 'Testuser124',
            webname: 'testWebname12345',  
            uuid: '1394458295983980-1048820-1048',  

        })
        await mcuser.save()
    })

    afterEach(async () => {
        await Mcuser.deleteMany()
    })

    it('should return true if the mc user exists', async () => {
        const result = await userController.checkIfMcExist('Testuser124')
        expect(result).toBe(true)
    })

    it('should return false if the  mc user does not exist', async () => {
        const result = await userController.checkIfMcExist('nonexistentuser')
        expect(result).toBe(false)
    })
})