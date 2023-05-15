import mongoose from 'mongoose'
import bcrypt from 'bcrypt'

const schema = new mongoose.Schema({

  mcname: {

    type: String,
    required: true,
    minlength: 3
  },

  uuid: {
    type: String,
    required: true,
    minlength: 1

  },

  webname: {

    type: String,
    required: true,
    minlength: 3
  },



}

)


export const Mcuser = mongoose.model('Mcuser', schema)
