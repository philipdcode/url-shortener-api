const router = require('express').Router();
const controller = require('../controllers/authController');
const validate = require('../middleware/validate');
const schemas = require('../validations/schemas');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');

router.post('/register', authLimiter, validate(schemas.register), controller.register);
router.post('/login', authLimiter, validate(schemas.login), controller.login);
router.get('/me', protect, controller.me);

module.exports = router;
