require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Post = require('./models/Post');
const Comment = require('./models/Comment');
const Follow = require('./models/Follow');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/plume';

const users = [
{ username: 'mira', displayName: 'Mira Okafor', email: 'mira@plume.test', password: 'password123', bio: 'Type designer in Lagos. Letterforms, light, and small weather observations.', avatarUrl: 'https://picsum.photos/seed/mira-av/200/200', bannerUrl: 'https://picsum.photos/seed/mira-banner/1200/400' },
{ username: 'theo', displayName: 'Theo Vance', email: 'theo@plume.test', password: 'password123', bio: 'Cooking, mostly vegetables. Writing a slow book about salt.', avatarUrl: 'https://picsum.photos/seed/theo-av/200/200', bannerUrl: 'https://picsum.photos/seed/theo-banner/1200/400' },
{ username: 'june', displayName: 'June Park', email: 'june@plume.test', password: 'password123', bio: 'Sound engineer. Field recordings and complaints about coffee.', avatarUrl: 'https://picsum.photos/seed/june-av/200/200', bannerUrl: 'https://picsum.photos/seed/june-banner/1200/400' },
{ username: 'felix', displayName: 'Felix Brandt', email: 'felix@plume.test', password: 'password123', bio: 'Architect, lapsed. Drawing rooms no one asked for.', avatarUrl: 'https://picsum.photos/seed/felix-av/200/200', bannerUrl: 'https://picsum.photos/seed/felix-banner/1200/400' },
{ username: 'noor', displayName: 'Noor Haddad', email: 'noor@plume.test', password: 'password123', bio: 'Astronomy PhD, third year. Mostly clouds.', avatarUrl: 'https://picsum.photos/seed/noor-av/200/200', bannerUrl: 'https://picsum.photos/seed/noor-banner/1200/400' },
];

const posts = [
{ author: 'mira', text: 'Spent the morning re-cutting the descender on the lowercase g. Small thing — but the whole page breathes differently now.', imageUrl: 'https://picsum.photos/seed/glyph/800/600' },
{ author: 'theo', text: 'Hot take: salt is the most undervalued ingredient in home cooking. Not as seasoning — as a medium. Try cooking a whole carrot buried in coarse salt sometime.', imageUrl: '' },
{ author: 'june', text: 'Field recording from the train station this morning. The way the announcements layer with the departures board hum is genuinely musical.', imageUrl: '' },
{ author: 'noor', text: 'Cloud cover ruined tonight\'s observation run, again. Third week in a row. Time to write the paper that doesn\'t need new data, I guess.', imageUrl: 'https://picsum.photos/seed/observatory/800/500' },
{ author: 'felix', text: 'Drawing a reading nook into a corner that\'s only 1.4m wide. The constraint is the whole point — it forces a kind of intimacy a bigger room never gets.', imageUrl: '' },
{ author: 'mira', text: 'Reminder for myself: a typeface is a long argument with your past self. Be kind to both of them.' },
{ author: 'theo', text: 'Three things I always have in the pantry: anchovies, capers, a jar of good mustard. With those, dinner is never more than ten minutes away.' },
{ author: 'june', text: 'Coffee complaint #847: why does every café in this city pull shots into cold ceramic? It shocks the crema. Warm the cup, people.', imageUrl: '' },
{ author: 'noor', text: 'The Andromeda Galaxy is 2.5 million light years away. The light hitting your eye tonight started its journey before humans existed. Sit with that for a second.' },
{ author: 'felix', text: 'Unpopular opinion: most open-plan renovations are an admission that you didn\'t know what the room was for.', imageUrl: '' },
{ author: 'mira', text: 'Working on a serif where the terminals curl inward — like a hand closing. Not sure if it reads as warmth or tension yet.', imageUrl: 'https://picsum.photos/seed/terminals/800/520' },
{ author: 'theo', text: 'If you only make one thing this weekend, make the salt-baked carrots. I will not be taking questions.' },
];

async function run() {
await mongoose.connect(MONGODB_URI);
await Promise.all([User.deleteMany({}), Post.deleteMany({}), Comment.deleteMany({}), Follow.deleteMany({})]);
console.log('Cleared existing data.');

const userMap = {};
for (const u of users) {
const passwordHash = await bcrypt.hash(u.password, 12);
const doc = await User.create({ ...u, passwordHash });
userMap[u.username] = doc;
}
console.log(`Created ${users.length} users.`);

const postDocs = [];
for (const p of posts) {
const doc = await Post.create({ author: userMap[p.author]._id, text: p.text, imageUrl: p.imageUrl || '' });
postDocs.push(doc);
}
console.log(`Created ${posts.length} posts.`);

// Some likes
await Post.findByIdAndUpdate(postDocs[0]._id, { $push: { likes: { $each: [userMap.theo._id, userMap.june._id, userMap.noor._id] } } });
await Post.findByIdAndUpdate(postDocs[1]._id, { $push: { likes: { $each: [userMap.mira._id, userMap.felix._id] } } });
await Post.findByIdAndUpdate(postDocs[8]._id, { $push: { likes: { $each: [userMap.mira._id, userMap.theo._id, userMap.june._id, userMap.felix._id] } } });

// Some comments with nesting
const c1 = await Comment.create({ post: postDocs[1]._id, author: userMap.mira._id, text: 'Salt-baked carrots changed how I think about texture. The crust is almost ceramic.' });
const c2 = await Comment.create({ post: postDocs[1]._id, author: userMap.noor._id, parentComment: c1._id, text: 'Wait does the salt stay dry? Always assumed it got soupy.' });
const c3 = await Comment.create({ post: postDocs[1]._id, author: userMap.theo._id, parentComment: c2._id, text: 'Stays dry — the carrot gives up moisture but the salt holds it. You crack it like a shell.' });
const c4 = await Comment.create({ post: postDocs[1]._id, author: userMap.felix._id, text: 'Saving this. Tried it with beets once and the earthiness went somewhere strange.' });

await Comment.create({ post: postDocs[8]._id, author: userMap.felix._id, text: 'I needed this today. Thank you.' });
await Comment.create({ post: postDocs[8]._id, author: userMap.theo._id, text: 'Putting this on the kitchen wall.' });

// Follow relationships
await Follow.create({ follower: userMap.mira._id, following: userMap.theo._id });
await Follow.create({ follower: userMap.mira._id, following: userMap.june._id });
await Follow.create({ follower: userMap.mira._id, following: userMap.noor._id });
await Follow.create({ follower: userMap.theo._id, following: userMap.mira._id });
await Follow.create({ follower: userMap.june._id, following: userMap.mira._id });
await Follow.create({ follower: userMap.june._id, following: userMap.noor._id });
await Follow.create({ follower: userMap.noor._id, following: userMap.felix._id });
await Follow.create({ follower: userMap.felix._id, following: userMap.mira._id });
await Follow.create({ follower: userMap.felix._id, following: userMap.theo._id });
console.log('Created comments + follows.');

console.log('\nSeed complete. Demo logins:');
console.log(' mira@plume.test / password123');
console.log(' theo@plume.test / password123');
console.log(' june@plume.test / password123');
console.log(' felix@plume.test / password123');
console.log(' noor@plume.test / password123');
await mongoose.disconnect();
}

run().catch(e => { console.error(e); process.exit(1); });
