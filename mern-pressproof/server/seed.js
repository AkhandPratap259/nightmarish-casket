const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Story = require('./models/Story');
const Claim = require('./models/Claim');

const DEMO_PASSWORD = 'Pressproof123!';

async function seed() {
  if (await User.countDocuments()) return false;

  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const [editor, reporter, reader] = await User.create([
    { name: 'Mara Voss', email: 'editor@pressproof.example', passwordHash: hash, role: 'editor', beat: 'Civic' },
    { name: 'Dev Anand', email: 'reporter@pressproof.example', passwordHash: hash, role: 'reporter', beat: 'Transport' },
    { name: 'Rita Sen', email: 'reader@pressproof.example', passwordHash: hash, role: 'reader', followedTopics: ['Civic', 'Health'] }
  ]);

  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 3600000);

  const stories = await Story.create([
    {
      title: 'Night bus route 7B returns after three-year gap',
      summary: 'The city transport office confirms the overnight service resumes on Monday, with two buses an hour until 2am.',
      body: 'The transport office published the revised timetable on Thursday. Route 7B was withdrawn in 2023 after ridership fell below the operating threshold. Officials say a new funding line covers the service for twelve months, after which it will be reviewed against passenger counts.',
      topic: 'Transport', location: 'City Centre', status: 'published',
      submittedBy: reporter._id, assignee: reporter._id, editorConfirmed: true,
      publishedAt: hoursAgo(30), createdAt: hoursAgo(96), updatedAt: hoursAgo(30),
      evidence: [
        { label: 'Revised timetable, transport office', sourceType: 'primary-document', stance: 'supporting' },
        { label: 'Statement from the transport commissioner', sourceType: 'official-statement', stance: 'supporting' },
        { label: 'Commuter who rode the first bus', sourceType: 'eyewitness', stance: 'supporting' }
      ],
      history: [
        { status: 'received', at: hoursAgo(96), by: reader._id },
        { status: 'triaging', at: hoursAgo(90), by: editor._id },
        { status: 'verifying', at: hoursAgo(72), by: reporter._id },
        { status: 'verified', at: hoursAgo(40), by: editor._id },
        { status: 'published', at: hoursAgo(30), by: editor._id }
      ]
    },
    {
      title: 'Clinic on Mill Road to open Sunday hours',
      summary: 'The walk-in clinic adds Sunday morning appointments from next month, citing a six-week waiting list.',
      body: 'The clinic trust says the extra sessions are funded by a winter-pressures grant. Appointments open two weeks ahead and the trust expects the waiting list to fall within a quarter.',
      topic: 'Health', location: 'Mill Road', status: 'published',
      submittedBy: reader._id, assignee: reporter._id, editorConfirmed: true,
      publishedAt: hoursAgo(50), createdAt: hoursAgo(120), updatedAt: hoursAgo(50),
      evidence: [
        { label: 'Clinic trust board minutes', sourceType: 'primary-document', stance: 'supporting' },
        { label: 'Interview with the clinic manager', sourceType: 'expert', stance: 'supporting' }
      ],
      history: [
        { status: 'received', at: hoursAgo(120), by: reader._id },
        { status: 'verifying', at: hoursAgo(100), by: reporter._id },
        { status: 'verified', at: hoursAgo(60), by: editor._id },
        { status: 'published', at: hoursAgo(50), by: editor._id }
      ]
    },
    {
      title: 'Riverfront market traders ask for winter pitches',
      summary: 'Stallholders want the council to keep the Saturday market running through winter instead of closing in November.',
      body: 'Traders say footfall held through last winter when the market stayed open for a trial month. The council markets team says it will decide after reviewing the trial figures.',
      topic: 'Markets', location: 'Riverfront', status: 'verified',
      submittedBy: reporter._id, assignee: reporter._id, editorConfirmed: true,
      createdAt: hoursAgo(48),
      evidence: [
        { label: 'Trader petition with 140 signatures', sourceType: 'primary-document', stance: 'supporting' },
        { label: 'Council markets team response', sourceType: 'official-statement', stance: 'supporting' },
        { label: 'Stallholder at pitch 12', sourceType: 'eyewitness', stance: 'supporting' }
      ],
      history: [
        { status: 'received', at: hoursAgo(48), by: reporter._id },
        { status: 'verifying', at: hoursAgo(30), by: reporter._id },
        { status: 'verified', at: hoursAgo(10), by: editor._id }
      ]
    },
    {
      title: 'School library fund reaches its target',
      summary: 'Parents and former pupils raised the full amount for new shelving and a reading corner at Northgate Primary.',
      body: 'The fundraising group says the final total came in just above target. Orders for shelving are placed and the reading corner opens after the half-term break.',
      topic: 'Education', location: 'Northgate', status: 'verifying',
      submittedBy: reader._id, assignee: reporter._id, createdAt: hoursAgo(20),
      evidence: [
        { label: 'Fundraising page total', sourceType: 'secondary-report', stance: 'supporting' },
        { label: 'Parent organiser', sourceType: 'eyewitness', stance: 'supporting' }
      ],
      history: [
        { status: 'received', at: hoursAgo(20), by: reader._id },
        { status: 'verifying', at: hoursAgo(8), by: reporter._id }
      ]
    },
    {
      title: 'Rumour: library on Station Road is closing',
      summary: 'A post circulating online claims the branch library will shut at Christmas. The council has not announced any closure.',
      body: 'The claim appears to trace back to a single social post. The library service says its opening hours are unchanged and no closure decision exists. The desk is checking the council budget papers before ruling.',
      topic: 'Civic', location: 'Station Road', status: 'triaging',
      submittedBy: reader._id, createdAt: hoursAgo(6),
      evidence: [
        { label: 'Viral social post making the claim', sourceType: 'social-post', stance: 'contested' }
      ],
      history: [
        { status: 'received', at: hoursAgo(6), by: reader._id },
        { status: 'triaging', at: hoursAgo(3), by: editor._id }
      ]
    },
    {
      title: 'Pothole cluster reported on Elm Avenue',
      summary: 'Residents report a run of deep potholes near the Elm Avenue junction after last week’s heavy rain.',
      body: 'Photos from three residents show damage across both lanes. The highways team has been notified and a repair crew is expected this week.',
      topic: 'Transport', location: 'Elm Avenue', status: 'received',
      submittedBy: reader._id, createdAt: hoursAgo(2),
      evidence: [],
      history: [{ status: 'received', at: hoursAgo(2), by: reader._id }]
    },
    {
      title: 'Community garden harvest festival set for Saturday',
      summary: 'The Elmfield community garden holds its annual harvest festival with produce stalls and a seed swap.',
      body: 'Organisers expect around two hundred visitors. Entry is free and the seed swap runs all afternoon.',
      topic: 'Culture', location: 'Elmfield', status: 'published',
      submittedBy: reporter._id, assignee: reporter._id, editorConfirmed: true,
      publishedAt: hoursAgo(80), createdAt: hoursAgo(140), updatedAt: hoursAgo(80),
      evidence: [
        { label: 'Festival programme', sourceType: 'primary-document', stance: 'supporting' },
        { label: 'Garden coordinator interview', sourceType: 'expert', stance: 'supporting' }
      ],
      history: [
        { status: 'received', at: hoursAgo(140), by: reporter._id },
        { status: 'verified', at: hoursAgo(90), by: editor._id },
        { status: 'published', at: hoursAgo(80), by: editor._id }
      ]
    },
    {
      title: 'Recycling collections missed on two streets',
      summary: 'Bins on Cedar Close and Birch Lane were not collected on the scheduled day, residents say.',
      body: 'The waste contractor blames a vehicle breakdown. A catch-up collection is scheduled for tomorrow morning.',
      topic: 'Environment', location: 'Cedar Close', status: 'debunked',
      submittedBy: reader._id, createdAt: hoursAgo(70),
      evidence: [
        { label: 'Contractor service update', sourceType: 'official-statement', stance: 'supporting' },
        { label: 'Resident photo of uncollected bins', sourceType: 'eyewitness', stance: 'contested' }
      ],
      history: [
        { status: 'received', at: hoursAgo(70), by: reader._id },
        { status: 'debunked', at: hoursAgo(60), by: editor._id }
      ]
    }
  ]);

  await Claim.create([
    {
      statement: 'The city council plans to close the Station Road library at Christmas.',
      speaker: 'A viral social post',
      context: 'Shared widely in local groups this week.',
      verdict: 'false',
      summary: 'The library service says no closure decision exists and hours are unchanged. The claim traces to a single unverified post.',
      topic: 'Civic',
      checkedBy: editor._id,
      evidence: [
        { label: 'Library service statement', sourceType: 'official-statement', stance: 'supporting' },
        { label: 'Council budget papers — no closure line', sourceType: 'primary-document', stance: 'supporting' },
        { label: 'The viral post itself', sourceType: 'social-post', stance: 'contested' }
      ],
      verdictHistory: [{ verdict: 'unverified', by: editor._id }, { verdict: 'false', by: editor._id }]
    },
    {
      statement: 'Night bus route 7B is coming back with two buses an hour until 2am.',
      speaker: 'Transport office timetable',
      context: 'Announced with the revised winter timetable.',
      verdict: 'true',
      summary: 'The published timetable and the commissioner’s statement both confirm the service and its frequency.',
      topic: 'Transport',
      story: stories[0]._id,
      checkedBy: editor._id,
      evidence: [
        { label: 'Revised timetable', sourceType: 'primary-document', stance: 'supporting' },
        { label: 'Commissioner statement', sourceType: 'official-statement', stance: 'supporting' }
      ],
      verdictHistory: [{ verdict: 'unverified', by: editor._id }, { verdict: 'true', by: editor._id }]
    },
    {
      statement: 'The Mill Road clinic waiting list is six weeks long.',
      speaker: 'Clinic trust',
      context: 'Given as the reason for new Sunday hours.',
      verdict: 'mostly-true',
      summary: 'The trust’s own figures show a median wait of five weeks; six weeks is the longest current wait, not the typical one.',
      topic: 'Health',
      story: stories[1]._id,
      checkedBy: editor._id,
      evidence: [
        { label: 'Clinic waiting-time figures', sourceType: 'primary-document', stance: 'supporting' },
        { label: 'Clinic manager interview', sourceType: 'expert', stance: 'supporting' }
      ],
      verdictHistory: [{ verdict: 'unverified', by: editor._id }, { verdict: 'mostly-true', by: editor._id }]
    },
    {
      statement: 'The Saturday market lost money all last winter.',
      speaker: 'A market trader',
      context: 'Raised during the winter-pitches debate.',
      verdict: 'unverified',
      summary: 'No accounts have been shared. The council says it will publish the trial figures before deciding.',
      topic: 'Markets',
      checkedBy: editor._id,
      evidence: [],
      verdictHistory: [{ verdict: 'unverified', by: editor._id }]
    }
  ]);

  return true;
}

module.exports = seed;
