const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const ctrl = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const validate = require('../middleware/validate');
const { signupRules, loginRules, updateProfileRules } = require('../validators/authValidators');

const upload = multer({
  dest: path.join(__dirname, '..', 'uploads'),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'), false);
  },
});

router.post('/signup', authLimiter, validate(signupRules), ctrl.signup);
router.post('/login', authLimiter, validate(loginRules), ctrl.login);
router.post('/logout', authenticate, ctrl.logout);
router.post('/refresh', ctrl.refreshToken);
router.get('/me', authenticate, ctrl.getMe);
router.patch('/profile', authenticate, validate(updateProfileRules), ctrl.updateProfile);
router.post('/avatar', authenticate, upload.single('avatar'), ctrl.uploadAvatar);

module.exports = router;
