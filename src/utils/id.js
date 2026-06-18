function newJobId() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `J${timestamp}${rand}`;
}

function newWatchId() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `W${timestamp}${rand}`;
}

module.exports = {
  newJobId,
  newWatchId
};
