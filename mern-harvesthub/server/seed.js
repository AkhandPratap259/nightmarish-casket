const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Farm = require('./models/Farm');
const Box = require('./models/Box');
const Order = require('./models/Order');
const PASS = 'HarvestHub123!';
function isoDaysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}
function mondayOfThisWeek() {
  const d = new Date();
  const day = d.getDay(); // 0 Sun .. 6 Sat
  const diff = (day + 6) % 7; // days since Monday
  d.setDate(d.getDate() - diff);
  return d.toISOString().slice(0, 10);
}
async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash(PASS, 10);
  const [demo, farmer, ravi, ada, priya, arjun, meera, kabir] = await User.create([
    { name: 'Demo Customer', email: 'customer@harvesthub.example', passwordHash: hash, role: 'customer', area: 'Unnao' },
    { name: 'Demo Farmer', email: 'farmer@harvesthub.example', passwordHash: hash, role: 'farmer', area: 'Unnao' },
    { name: 'Ravi Farmer', email: 'ravi@harvesthub.example', passwordHash: hash, role: 'farmer', area: 'Lucknow' },
    { name: 'Ada Admin', email: 'admin@harvesthub.example', passwordHash: hash, role: 'admin', area: 'Unnao' },
    { name: 'Priya Customer', email: 'priya@harvesthub.example', passwordHash: hash, role: 'customer', area: 'Lucknow' },
    { name: 'Arjun Customer', email: 'arjun@harvesthub.example', passwordHash: hash, role: 'customer', area: 'Kanpur' },
    { name: 'Meera Customer', email: 'meera@harvesthub.example', passwordHash: hash, role: 'customer', area: 'Unnao' },
    { name: 'Kabir Customer', email: 'kabir@harvesthub.example', passwordHash: hash, role: 'customer', area: 'Lucknow' }
  ]);
  const [greenAcres, riverside, sunnyvale] = await Farm.create([
    { name: 'Green Acres Farm', area: 'Unnao', distanceKm: 12, farming: 'natural', description: 'A 6-acre family farm growing winter greens without chemical fertiliser.', owner: farmer._id },
    { name: 'Riverside Organics', area: 'Lucknow', distanceKm: 48, farming: 'organic', description: 'Certified-organic beds along the Gomti, growing salad veg and orchard fruit.', owner: ravi._id },
    { name: 'Sunnyvale Kitchen Garden', area: 'Kanpur', distanceKm: 85, farming: 'natural', description: 'Millets, grains and kitchen herbs from a small holding outside Kanpur.', owner: ravi._id }
  ]);
  const week = mondayOfThisWeek();
  // Stocks below already reflect the seeded orders underneath.
  const boxes = await Box.create([
    { name: 'Winter Greens Box', farm: greenAcres._id, week, harvestDate: isoDaysAgo(1),
      items: [{ name: 'Spinach', qty: '500 g', inSeason: true }, { name: 'Methi', qty: '250 g', inSeason: true }, { name: 'Green peas', qty: '500 g', inSeason: true }, { name: 'Coriander', qty: '100 g', inSeason: true }],
      price: 349, marketPrice: 420, stock: 5, serves: 4, description: 'The week\u2019s cut of winter leafy greens, picked yesterday morning.', tags: ['leafy', 'winter'], createdBy: farmer._id },
    { name: 'Root Veg Basket', farm: greenAcres._id, week, harvestDate: isoDaysAgo(2),
      items: [{ name: 'Carrots', qty: '1 kg', inSeason: true }, { name: 'Beetroot', qty: '500 g', inSeason: true }, { name: 'Radish', qty: '500 g', inSeason: true }, { name: 'Sweet potato', qty: '1 kg', inSeason: true }],
      price: 299, marketPrice: 350, stock: 10, serves: 4, description: 'Earthy roots that store well — soups, sabzi and salads for the week.', tags: ['roots', 'storage'], createdBy: farmer._id },
    { name: 'Desi Salad Crate', farm: riverside._id, week, harvestDate: isoDaysAgo(0),
      items: [{ name: 'Cucumber', qty: '1 kg', inSeason: true }, { name: 'Tomato', qty: '1 kg', inSeason: true }, { name: 'Onion', qty: '1 kg', inSeason: true }, { name: 'Lemon', qty: '4 pcs', inSeason: true }, { name: 'Green chilli', qty: '100 g', inSeason: true }],
      price: 399, marketPrice: 460, stock: 3, serves: 4, description: 'Picked this morning — everything a desi salad needs, nothing it doesn\u2019t.', tags: ['salad', 'fresh today'], createdBy: ravi._id },
    { name: 'Fruit Orchard Box', farm: riverside._id, week, harvestDate: isoDaysAgo(1),
      items: [{ name: 'Banana', qty: '1 dozen', inSeason: true }, { name: 'Guava', qty: '1 kg', inSeason: true }, { name: 'Papaya', qty: '1 pc', inSeason: true }, { name: 'Orange', qty: '1 kg', inSeason: true }, { name: 'Apple', qty: '500 g', inSeason: false }],
      price: 549, marketPrice: 640, stock: 5, serves: 4, description: 'Orchard fruit from the riverside trees; the apples are cold-stored, the rest is fresh.', tags: ['fruit', 'orchard'], createdBy: ravi._id },
    { name: 'Everyday Essentials', farm: greenAcres._id, week, harvestDate: isoDaysAgo(2),
      items: [{ name: 'Potato', qty: '2 kg', inSeason: true }, { name: 'Onion', qty: '2 kg', inSeason: true }, { name: 'Tomato', qty: '1 kg', inSeason: true }, { name: 'Garlic', qty: '250 g', inSeason: true }, { name: 'Ginger', qty: '250 g', inSeason: true }],
      price: 499, marketPrice: 560, stock: 6, serves: 5, description: 'The pantry backbone — the five things every Indian kitchen runs out of first.', tags: ['pantry', 'staples'], createdBy: farmer._id },
    { name: 'Millet & Grain Hamper', farm: sunnyvale._id, week, harvestDate: isoDaysAgo(4),
      items: [{ name: 'Bajra', qty: '1 kg', inSeason: true }, { name: 'Jowar', qty: '1 kg', inSeason: true }, { name: 'Ragi', qty: '1 kg', inSeason: true }, { name: 'Chana dal', qty: '1 kg', inSeason: true }],
      price: 649, marketPrice: 700, stock: 3, serves: 4, description: 'Stone-ground millets and dal from last month\u2019s threshing — hearty winter grains.', tags: ['millets', 'grains'], createdBy: ravi._id },
    { name: 'Herb & Spice Pouch', farm: sunnyvale._id, week, harvestDate: isoDaysAgo(3),
      items: [{ name: 'Tulsi', qty: '1 bunch', inSeason: true }, { name: 'Mint', qty: '1 bunch', inSeason: true }, { name: 'Curry leaves', qty: '1 bunch', inSeason: true }, { name: 'Dried red chilli', qty: '100 g', inSeason: true }],
      price: 199, marketPrice: 260, stock: 12, serves: 2, description: 'Small but mighty — fresh herbs and sun-dried chillies for the tadka.', tags: ['herbs', 'spices'], createdBy: ravi._id },
    { name: 'Sunday Brunch Box', farm: riverside._id, week, harvestDate: isoDaysAgo(0),
      items: [{ name: 'Sweet corn', qty: '4 pcs', inSeason: true }, { name: 'Capsicum', qty: '500 g', inSeason: true }, { name: 'Mushroom', qty: '200 g', inSeason: true }, { name: 'Baby corn', qty: '250 g', inSeason: false }],
      price: 449, marketPrice: 520, stock: 2, serves: 4, description: 'Brunch veg picked at dawn — corn, capsicum and mushrooms for a slow Sunday.', tags: ['brunch', 'fresh today'], createdBy: ravi._id }
  ]);
  await Order.create([
    { box: boxes[0]._id, user: demo._id, qty: 1, unitPrice: 349, total: 349, status: 'ordered', address: 'Unnao', deliveryDay: 'Saturday' },
    { box: boxes[2]._id, user: priya._id, qty: 1, unitPrice: 399, total: 399, status: 'packed', address: 'Lucknow', deliveryDay: 'Saturday' },
    { box: boxes[4]._id, user: arjun._id, qty: 2, unitPrice: 499, total: 998, status: 'delivered', address: 'Kanpur', deliveryDay: 'Wednesday' }
  ]);
  return true;
}
module.exports = seed;
