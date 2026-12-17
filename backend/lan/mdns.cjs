// Single-record responder for a paired phone. Ignore all unrelated LAN queries.
const dgram = require('node:dgram');
const group = '224.0.0.251';

function answer(data, port, name, address) {
  const qname = name.split('.').map(s => String.fromCharCode(s.length) + s).join('') + '\0';
  const end = 12 + qname.length;
  if (data.length < end + 4 || data.readUInt16BE(2) & 0xf800 || !data.readUInt16BE(4)
      || data.toString('latin1', 12, end).toLowerCase() !== qname) return;
  const type = data.readUInt16BE(end);
  const cls = data.readUInt16BE(end + 2);
  if (![1, 255].includes(type) || (cls & 32767) !== 1) return;
  const legacy = port !== 5353;
  const unicast = legacy || !!(cls & 32768);
  const header = Buffer.alloc(12);
  header.writeUInt16BE(0x8400, 2);
  header.writeUInt16BE(1, 6);
  if (legacy) {
    data.copy(header, 0, 0, 2);
    header.writeUInt16BE(1, 4);
  }
  const body = Buffer.concat([header, legacy ? data.subarray(12, end + 4) : Buffer.alloc(0),
    Buffer.from(qname, 'latin1'), Buffer.from([0,1,legacy ? 0 : 128,1,0,0,0,10,0,4,...address.split('.').map(Number)])]);
  return { body, unicast };
}

function advertise({ address, phone, name }) {
  const socket = dgram.createSocket({ type: 'udp4', reuseAddr: true });
  socket.on('message', (msg, peer) => {
    if (peer.address !== phone) return;
    const reply = answer(msg, peer.port, name, address);
    if (reply) socket.send(reply.body, peer.port, reply.unicast ? phone : group);
  });
  socket.bind(5353, () => {
    socket.addMembership(group, address);
    socket.setMulticastInterface(address);
    socket.setMulticastTTL(255);
  });
  return socket;
}
module.exports = { answer, advertise };
