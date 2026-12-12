import assert from 'node:assert/strict';
import { test } from 'node:test';
import mongoose from 'mongoose';
import Cart from '../src/models/cartModel.js';
import Product from '../src/models/productModel.js';
import { addToCart, updateCartItem } from '../src/controllers/cartController.js';

const invalid = [0, -1, 1.5, '2', null, true, {}, Number.MAX_SAFE_INTEGER + 1];
const id = new mongoose.Types.ObjectId().toString();

test('invalid quantities are rejected before database access', async (t) => {
  const product = t.mock.method(Product, 'findById', () => { throw new Error('unexpected product lookup'); });
  const cart = t.mock.method(Cart, 'findOne', () => { throw new Error('unexpected cart lookup'); });
  for (const handler of [addToCart, updateCartItem]) {
    for (const quantity of invalid) {
      const error = await new Promise(resolve => handler(
        { body: { productId: id, quantity }, params: { productId: id }, user: { id } },
        {}, resolve
      ));
      assert.equal(error.statusCode, 400);
    }
  }
  assert.equal(product.mock.callCount(), 0);
  assert.equal(cart.mock.callCount(), 0);
});

test('update requires an explicit quantity', async () => {
  const error = await new Promise(resolve => updateCartItem(
    { body: {}, params: { productId: id }, user: { id } }, {}, resolve
  ));
  assert.equal(error.statusCode, 400);
});

test('adding to an existing cart rejects integer overflow', async (t) => {
  t.mock.method(Product, 'findById', async () => ({ price: 10 }));
  const item = { product: id, quantity: Number.MAX_SAFE_INTEGER };
  t.mock.method(Cart, 'findOne', async () => ({ items: [item] }));
  const error = await new Promise(resolve => addToCart(
    { body: { productId: id, quantity: 1 }, user: { id } }, {}, resolve
  ));
  assert.equal(error.statusCode, 400);
  assert.equal(item.quantity, Number.MAX_SAFE_INTEGER);
});

test('cart model rejects fractional quantities', () => {
  const cart = new Cart({ user: id, items: [{ product: id, quantity: 1.5, price: 10 }] });
  assert.ok(cart.validateSync()?.errors['items.0.quantity']);
});
