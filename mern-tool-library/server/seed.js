const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Tool = require('./models/Tool');
const Loan = require('./models/Loan');
const Repair = require('./models/Repair');
const PASS = 'ToolShed123!';
async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash(PASS, 10);
  const [demoMember, leo, rosa, ada] = await User.create([
    { name: 'Demo Member', email: 'member@toolshed.example', passwordHash: hash, role: 'member', neighbourhood: 'Cedar Close' },
    { name: 'Leo Lender', email: 'lender@toolshed.example', passwordHash: hash, role: 'lender', neighbourhood: 'Market Square', skills: ['DIY'] },
    { name: 'Rosa Repairer', email: 'repairer@toolshed.example', passwordHash: hash, role: 'repairer', neighbourhood: 'Mill Lane', skills: ['Electronics', 'Power Tools', 'DIY'] },
    { name: 'Ada Admin', email: 'admin@toolshed.example', passwordHash: hash, role: 'admin', neighbourhood: 'High Street' }
  ]);
  const tools = await Tool.create([
    { name: 'Cordless Drill 18V', category: 'Power Tools', description: 'Drill-driver with two batteries and a bit set.', condition: 'excellent', deposit: 10, owner: leo._id, zone: 'Power Tools', x: 18, y: 22, tags: ['drill', 'battery'] },
    { name: 'Circular Saw', category: 'Power Tools', description: '165mm saw with rip guide. Ear protection in the case.', condition: 'good', deposit: 15, owner: leo._id, zone: 'Power Tools', x: 34, y: 18, tags: ['saw'] },
    { name: 'Lawn Mower', category: 'Garden', description: 'Electric mower, 34cm cut. Bring it back charged.', condition: 'good', deposit: 10, owner: leo._id, zone: 'Garden', x: 78, y: 24, tags: ['garden', 'mower'] },
    { name: 'Hedge Trimmer', category: 'Garden', description: 'Cordless trimmer, 51cm blade.', condition: 'fair', deposit: 5, owner: leo._id, zone: 'Garden', x: 86, y: 44, tags: ['garden'] },
    { name: 'Stand Mixer', category: 'Kitchen', description: 'Planetary mixer with dough hook and whisk.', condition: 'excellent', deposit: 10, owner: leo._id, zone: 'Kitchen', x: 20, y: 62, tags: ['baking'] },
    { name: 'Pressure Washer', category: 'Cleaning', description: '130 bar washer for patios and bikes.', condition: 'good', deposit: 15, owner: leo._id, zone: 'Cleaning', x: 58, y: 70, tags: ['patio'] },
    { name: 'Soldering Kit', category: 'Electronics', description: 'Iron, solder, helping hands and a multimeter.', condition: 'good', deposit: 5, owner: rosa._id, zone: 'Electronics', x: 44, y: 36, tags: ['electronics', 'repair'] },
    { name: 'Sewing Machine', category: 'Sewing', description: 'Straight-stitch machine with spare bobbins.', condition: 'excellent', deposit: 10, owner: rosa._id, zone: 'Sewing', x: 66, y: 58, tags: ['sewing', 'clothes'] },
    { name: 'Extension Ladder 3m', category: 'DIY', description: 'Aluminium ladder, two sections. Check the feet first.', condition: 'good', deposit: 10, owner: leo._id, zone: 'DIY', x: 12, y: 84, tags: ['ladder', 'height'] },
    { name: 'Family Camping Tent', category: 'Outdoor', description: 'Four-person tent with groundsheet and pegs.', condition: 'good', deposit: 20, owner: leo._id, zone: 'Outdoor', x: 88, y: 80, tags: ['camping'] }
  ]);
  const drill = tools[0], mower = tools[2];
  const past = new Date(Date.now() - 12 * 86400000), pastEnd = new Date(Date.now() - 5 * 86400000);
  await Loan.create({ tool: drill._id, borrower: demoMember._id, lender: leo._id, startDate: past, endDate: pastEnd, status: 'returned', conditionOut: 'excellent', conditionIn: 'excellent', returnedAt: pastEnd, lateDays: 0, fine: 0 });
  await Loan.create({ tool: mower._id, borrower: demoMember._id, lender: leo._id, startDate: new Date(), endDate: new Date(Date.now() + 3 * 86400000), status: 'approved' });
  await Tool.findByIdAndUpdate(mower._id, { status: 'borrowed', borrowCount: 1 });
  await Repair.create([
    { itemName: 'Toaster — won’t pop up', category: 'Electronics', issue: 'Lever sticks down and the bread burns.', skillNeeded: 'Electronics', owner: demoMember._id, status: 'queued', matchScore: 82 },
    { itemName: 'Wooden chair — wobbly leg', category: 'DIY', issue: 'One leg is loose at the joint; glue has failed.', skillNeeded: 'DIY', owner: demoMember._id, status: 'queued', matchScore: 74 },
    { itemName: 'Kettle — slow to boil', category: 'Electronics', issue: 'Element is scaled up; needs a descale and a check.', skillNeeded: 'Electronics', owner: demoMember._id, repairer: rosa._id, status: 'fixed', outcome: 'Descaled and tested — boils in 3 minutes now.', matchScore: 88 }
  ]);
  return true;
}
module.exports = seed;
