const express = require('express');

const router = express.Router();

const authController = require('../controllers/authController');
const userController = require('../controllers/userController');

router.post('/signup', authController.signup);
router.post('/login', authController.login);
router.post('/forgetPassword', authController.forgetPassword);
router.patch('/resetPassword/:token', authController.resetPassword);

//protect all routes after these routes
router.use(authController.protect);

router.get('/logout', authController.logout);
router.patch('/changeMyPassword', authController.changePassword);
router.patch(
  '/updateMe',
  userController.uploadUserPhoto,
  userController.upadatME,
);
router.delete('/deleteMe', userController.deleteMe);
router.get('/me', userController.getMe, userController.getUserById);

// restrict to only admin
router.use(authController.restrictTo('admin', 'lead-guid'));

router.route('/').get(userController.getUsers);
router
  .route('/:id')
  .get(userController.getUserById)
  .delete(userController.deleteUser)
  .patch(userController.updatedUser);

module.exports = router;
