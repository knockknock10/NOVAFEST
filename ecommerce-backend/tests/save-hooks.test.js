import assert from 'node:assert/strict';
import { test } from 'node:test';
import mongoose from 'mongoose';
import User from '../src/models/userModel.js';
import Cart from '../src/models/cartModel.js';

test('user save hashes a new password without callback middleware', async (t) => {
  t.mock.method(User.collection, 'insertOne', async () => ({ acknowledged: true }));
  t.mock.method(User.collection, 'updateOne', async () => ({ acknowledged: true, matchedCount: 1, modifiedCount: 1 }));
  const user = new User({ name: 'Test User', email: 'test@example.com', password: 'test-password' });
  await user.save();
  assert.notEqual(user.password, 'test-password');
  assert.equal(await user.correctPassword('test-password', user.password), true);
  const hash = user.password;
  user.name = 'Updated User';
  await user.save();
  assert.equal(user.password, hash);
});

test('cart save recalculates total without callback middleware', async (t) => {
  t.mock.method(Cart.collection, 'insertOne', async () => ({ acknowledged: true }));
  const cart = new Cart({
    user: new mongoose.Types.ObjectId(),
    items: [{ product: new mongoose.Types.ObjectId(), quantity: 3, price: 12 }]
  });
  await cart.save();
  assert.equal(cart.totalPrice, 36);
});
