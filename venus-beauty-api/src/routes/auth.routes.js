const router = require('express').Router();
const ctrl = require('../controllers/auth.controller');
const validate = require('../middlewares/validate.middleware');
const { protect } = require('../middlewares/auth.middleware');
const { authLimiter } = require('../middlewares/rateLimit.middleware');
const { registerRules, loginRules } = require('../validators/auth.validator');

router.post('/register', authLimiter, validate(registerRules), ctrl.register);
router.post('/login', authLimiter, validate(loginRules), ctrl.login);
router.post('/admin/login', authLimiter, validate(loginRules), ctrl.adminLogin);
router.get('/me', protect, ctrl.me);

module.exports = router;
