import { Router } from 'express';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { RESOURCES, listResource, getResource, createResource, updateResource, deleteResource, dashboard, salesReport, updateOrder, decideReturn } from '../controllers/admin.controller.js';

const router = Router();
router.use(requireAuth);

function permissionFor(method, resource) {
  const config = RESOURCES[resource];
  const action = method === 'GET' ? 'read' : method === 'DELETE' ? 'delete' : 'write';
  return `${config.permission}:${action}`;
}

router.use('/:resource', (req, res, next) => {
  if (!RESOURCES[req.params.resource]) return next();
  return requirePermission(permissionFor(req.method, req.params.resource))(req, res, next);
});

router.get('/dashboard', requirePermission('analytics:read'), dashboard);
router.get('/reports/sales', requirePermission('analytics:read'), salesReport);
router.patch('/orders/:id', requirePermission('order:write'), updateOrder);
router.patch('/returns/:id', requirePermission('return:write'), decideReturn);

router.get('/:resource', listResource);
router.get('/:resource/:id', getResource);
router.post('/:resource', createResource);
router.patch('/:resource/:id', updateResource);
router.delete('/:resource/:id', deleteResource);

export default router;
