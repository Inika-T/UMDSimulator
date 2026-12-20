-- where the player stood and where their camera pointed (src/spot.js); null on reports from before this
ALTER TABLE feedback ADD COLUMN spot TEXT;
