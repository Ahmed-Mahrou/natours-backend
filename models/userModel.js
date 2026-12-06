const mongoose = require('mongoose');
const validator = require('validator');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

/** @type {import("mongoose").SchemaDefinition} */

const userSchemaDefination = {
  name: {
    type: String,
    required: [true, 'Please tell us your name'],
  },
  email: {
    type: String,
    required: [true, 'Please provide your email'],
    unique: true,
    lowercase: true, //convert email to lower case
    validate: [validator.isEmail, 'please provide a valid email'],
  },
  password: {
    type: String,
    required: [true, 'please provide a password'],
    minLength: [8, 'password must be at least 8 characters'],
    select: false,
  },
  confirmPassword: {
    type: String,
    required: [true, 'Confirm password is required'],
    validate: {
      validator: function (val) {
        return val === this.password;
      },
      message: 'confirm password must be equal to password',
    },
  },
  changePasswordAt: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  role: {
    type: String,
    enum: ['user', 'admin', 'guide', 'lead-guide'],
    default: 'user',
  },
  photo: {
    type: String,
    default: 'default.jpg',
  },
  photoPublicId: String,
  active: {
    type: Boolean,
    default: true,
    select: false,
  },
  loginAttepmts: {
    type: Number,
    default: 0,
    select: false,
  },
  loginAgainAfter: {
    type: Date,
    select: false,
  },
};
const userSchema = new mongoose.Schema(userSchemaDefination);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
  this.confirmPassword = undefined;
});
userSchema.pre('save', function () {
  if (!this.isModified('password') || this.isNew) return;
  this.changePasswordAt = Date.now() - 1000;
});
userSchema.pre(/^find/, function () {
  this.find({ active: { $ne: false } });
});

userSchema.methods.correctPassword = async function (
  candidatePass,
  userPassword,
) {
  return await bcrypt.compare(candidatePass, userPassword);
};

userSchema.methods.changePasswordAfter = function (JWTTimestamp) {
  if (this.changePasswordAt) {
    return parseInt(this.changePasswordAt.getTime() / 1000, 10) > JWTTimestamp;
  }
  return false;
};

userSchema.methods.createPasswordResetToken = function () {
  const resetToken = crypto.randomBytes(32).toString('hex');
  this.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000;
  return resetToken;
};

module.exports = mongoose.model('User', userSchema);
