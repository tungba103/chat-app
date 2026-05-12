import { WebSocket, WebSocketServer } from 'ws';
import { MongoClient } from 'mongodb';

const wss = new WebSocketServer({ port: 8080 });
const mongo = new MongoClient('mongodb://localhost:27017');

let latestGroupId = 0;

const GROUP_MEMBER_SIZE = 2;

const groups = new Map();

let db;
let messagesCollection;

(async () => {
  try {
    await mongo.connect();

    db = mongo.db('chat_app');

    messagesCollection = db.collection('messages');
    // intentionally NO INDEXES

    console.log('Mongo connected');
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();

const getAvailableGroup = () => {
  const group = groups.get(latestGroupId);

  if (!group || group.size >= GROUP_MEMBER_SIZE) {
    latestGroupId++;
    console.log('Init group', latestGroupId);

    groups.set(latestGroupId, new Set());

    return latestGroupId;
  }

  return latestGroupId;
};

wss.on('connection', (ws) => {
  const groupId = getAvailableGroup();

  const members = groups.get(groupId);

  members.add(ws);

  const meta = {
    groupId,
  };

  ws.on('message', async (rawMessage) => {
    const groupMembers = groups.get(meta.groupId);

    const message = JSON.parse(rawMessage);

    // // #TODO: Fix using Batch
    await messagesCollection.insertOne({
      from: meta.userId,
      groupId: meta.groupId,
      text: message.text,
      createdAt: new Date(),
    });

    // #TODO: Fix Event Loop Blocking
    for (const member of groupMembers) {
      if (member === ws) continue;

      if (member.readyState !== WebSocket.OPEN) continue;

      if (member.bufferedAmount > 256 * 1024) {
        // #TODO: Handle at-least-once delivery
        console.warn('Skipping slow client');
        continue;
      }

      member.send(rawMessage);
    }
  });

  ws.on('close', () => {
    // console.log('Client disconnected');
    // #TODO: Remove Memory Leak
    // const members = groups.get(meta.groupId);
    // if (!members) return;
    // members.delete(ws);
    // if (members.size === 0) {
    //   groups.delete(meta.groupId);
    // }
  });
});
