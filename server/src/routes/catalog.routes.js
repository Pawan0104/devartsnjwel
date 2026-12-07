import { Router } from 'express';
import {
  getCategoryTree, getCategory, listProducts, getProduct, quote, listReviews,
  searchSuggest, listCollections, getCollection, listOptions,
} from '../controllers/catalog.controller.js';
import { validate, quoteSchema } from '../utils/validators.js';

const router = Router();

router.get('/categories/tree', getCategoryTree);
router.get('/categories/:slug', getCategory);
router.get('/categories', getCategoryTree);
router.get('/collections', listCollections);
router.get('/collections/:slug', getCollection);
router.get('/gemstones', (req, res, next) => { req.params.resource = 'gemstones'; next(); }, listOptions);
router.get('/metals', (req, res, next) => { req.params.resource = 'metals'; next(); }, listOptions);
router.get('/purities', (req, res, next) => { req.params.resource = 'purities'; next(); }, listOptions);
router.get('/option-sets', (req, res, next) => { req.params.resource = 'option-sets'; next(); }, listOptions);
router.get('/search/suggest', searchSuggest);

router.get('/products', listProducts);
router.post('/products/:id/quote', validate(quoteSchema), quote);
router.get('/products/:slug/reviews', listReviews);
router.get('/products/:slug', getProduct);

export default router;
