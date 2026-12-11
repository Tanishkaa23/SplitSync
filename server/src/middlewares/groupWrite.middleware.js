const queues = new Map();

export const groupWrite = (req, res, next) => {
  const key = String(req.params.groupId).toLowerCase();
  const previous = queues.get(key) || Promise.resolve();
  let release;
  const done = new Promise((resolve) => {
    release = resolve;
  });
  const tail = previous.then(() => done);
  queues.set(key, tail);
  previous.then(() => {
    const finish = () => {
        release();
        if (queues.get(key) === tail) queues.delete(key);
    };
    if (res.destroyed) return finish();
    res.once("finish", finish);
    res.once("close", finish);
    next();
}).catch(next);
};
