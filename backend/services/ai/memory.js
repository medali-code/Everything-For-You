const sessions = {};

exports.getSession = (userId) => {
  if (!sessions[userId]) sessions[userId] = [];
  return sessions[userId];
};

exports.addMessage = (userId, msg) => {
  sessions[userId].push(msg);
};
