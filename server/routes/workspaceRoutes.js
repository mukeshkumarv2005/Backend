const router = require('express').Router();
const ctrl = require('../controllers/workspaceController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createWorkspaceRules, inviteMemberRules, workspaceIdRule } = require('../validators/workspaceValidators');

router.use(authenticate);
router.post('/', validate(createWorkspaceRules), ctrl.createWorkspace);
router.get('/', ctrl.getWorkspaces);
router.get('/:id', validate(workspaceIdRule), ctrl.getWorkspace);
router.patch('/:id', validate(workspaceIdRule), ctrl.updateWorkspace);
router.post('/:id/invite', validate([...workspaceIdRule, ...inviteMemberRules]), ctrl.inviteMember);
router.delete('/:id/members/:memberId', ctrl.removeMember);
router.post('/join/:code', ctrl.joinByInviteCode);

module.exports = router;
