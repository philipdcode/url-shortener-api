const router = require('express').Router();
const controller = require('../controllers/urlController');
const validate = require('../middleware/validate');
const schemas = require('../validations/schemas');
const { protect } = require('../middleware/auth');

const checkId = validate(schemas.idParam, 'params');

router.use(protect); // every route below needs a login

router.post('/', validate(schemas.createUrl), controller.create);
router.get('/', validate(schemas.listUrls, 'query'), controller.list);
router.get('/:id', checkId, controller.getOne);
router.patch('/:id', checkId, validate(schemas.updateUrl), controller.update);
router.delete('/:id', checkId, controller.remove);
router.get('/:id/stats', checkId, controller.stats);

module.exports = router;
