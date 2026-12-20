const router = require('express').Router();
const ctrl = require('../controllers/feedback.controller');
const validate = require('../middlewares/validate.middleware');
const { optionalAuth } = require('../middlewares/auth.middleware');
const { feedbackRules } = require('../validators/shop.validator');

router.post('/', optionalAuth, validate(feedbackRules), ctrl.create);

module.exports = router;
