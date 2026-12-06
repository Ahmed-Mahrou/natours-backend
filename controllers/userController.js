const multer = require('multer');
const sharp = require('sharp');
const User = require('../models/userModel');
const AppError = require('../util/appError');
const factoryController = require('./factoryController');
const uploadToCloudinary = require('../config/cloudinary');

// const multerStorage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     cb(null, `public/img/users`);
//   },
//   filename: (req, file, cb) => {
//     const ext = file.mimetype.split('/')[1];
//     cb(null, `user-${req.user._id}-${Date.now()}.${ext}`);
//   },
// });
const multerStorage = multer.memoryStorage();

const multerFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image')) {
    cb(null, true);
  } else {
    cb(new AppError('you can only upload images', 400), false);
  }
};
const upload = multer({
  storage: multerStorage,
  fileFilter: multerFilter,
  limits: {
    fileSize: 4 * 1024 * 1024,
    files: 1,
  },
});

exports.uploadUserPhoto = upload.single('photo');

// exports.resizeImage = async (req, res, next) => {
//   if (!req.file) return next();
//   req.file.filename = `user-${req.user._id}-${Date.now()}.jpeg`;
//   await sharp(req.file.buffer)
//     .resize(500, 500)
//     .toFormat('jpeg')
//     .jpeg({ quality: 90 })
//     .toBuffer();
//   next();
// };

exports.upadatME = async (req, res, next) => {
  if (!req.body) {
    return res.status(200).json({
      status: 'success',
      data: {
        user: req.user,
      },
    });
  }
  if (req.body.password || req.body.confirmPassword) {
    throw new AppError("you can't update password here", 400);
  }
  let result;
  if (req.file) {
    const metadata = await sharp(req.file.buffer).metadata();
    if (!['jpeg', 'png', 'webp'].includes(metadata.format)) {
      throw new AppError('Invalid image format', 400);
    }
    const processedImage = await sharp(req.file.buffer)
      .rotate()
      .resize({
        width: 1200,
        height: 1200,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 80 })
      .toBuffer();
    result = await uploadToCloudinary(processedImage, 'natours/users');
  }

  const userUpdates = {
    photo: req.file
      ? {
          url: result.secure_url,
          publicId: result.public_id,
        }
      : req.user.photo,
    name: req.body.name || req.user.name,
    email: req.body.email || req.user.email,
  };
  const updatedUser = await User.findByIdAndUpdate(req.user._id, userUpdates, {
    returnDocument: 'after',
    runValidators: true,
  });
  res.status(200).json({
    status: 'success',
    data: {
      user: updatedUser,
    },
  });
};

exports.deleteMe = async (req, res, next) => {
  await User.findByIdAndUpdate(req.user._id, { active: false });
  res.status(204).json({
    status: 'success',
    data: null,
  });
};

exports.getMe = (req, res, next) => {
  req.params.id = req.user._id;
  next();
};

exports.getUsers = factoryController.findMany(User);

exports.getUserById = factoryController.findOne(User);

//don't update a password there will be an error
exports.updatedUser = factoryController.updateOne(User);

exports.deleteUser = factoryController.deleteOne(User);
