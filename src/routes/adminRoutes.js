const router = require('express').Router();
const controller = require('../controllers/adminController');
const validate = require('../middleware/validate');
const schemas = require('../validations/schemas');
const { protect, allowRoles } = require('../middleware/auth');

router.use(protect, allowRoles('admin')); // admins only

router.get('/users', validate(schemas.listUsers, 'query'), controller.listUsers);
router.get('/urls', validate(schemas.listUrls, 'query'), controller.listUrls);
router.patch(
  '/urls/:id/status',
  validate(schemas.idParam, 'params'),
  validate(schemas.setStatus),
  controller.setUrlStatus
);

module.exports = router;
