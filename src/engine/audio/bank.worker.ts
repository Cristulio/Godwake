import { attempt, type Order } from './maker';

self.onmessage = ({ data }: MessageEvent<Order>) => {
  const made = attempt(data);
  const transfer = Array.isArray(made) ? made.flatMap((z) => z.channels.map((c) => c.buffer as ArrayBuffer)) : [];
  self.postMessage(made, { transfer });
};
