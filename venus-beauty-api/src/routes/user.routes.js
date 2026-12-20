const router = require('express').Router();
const ctrl = require('../controllers/user.controller');
const validate = require('../middlewares/validate.middleware');
const { protect } = require('../middlewares/auth.middleware');
const { updateProfileRules, changePasswordRules } = require('../validators/auth.validator');

router.use(protect);
router.get('/me', ctrl.getProfile);
router.put('/me', validate(updateProfileRules), ctrl.updateProfile);
router.patch('/me/password', validate(changePasswordRules), ctrl.changePassword);

module.exports = router;
