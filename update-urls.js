const fs = require('fs');

// Load your existing badges-data.js file
const CREDLY_DATA = require('./badges-data.js');

// Update all badge URLs
CREDLY_DATA.badges = CREDLY_DATA.badges.map(badge => ({
  ...badge,
  url: `https://www.credly.com/badges/${badge.id}`
}));

// Write the updated data back to the file
fs.writeFileSync('./badges-data.js', 
  'const CREDLY_DATA = ' + JSON.stringify(CREDLY_DATA, null, 2) + ';\n',
  'utf8'
);

console.log('✅ All badge URLs updated successfully!');
