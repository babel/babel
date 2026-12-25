const logger = {
  log(...args) {
    return args;
  },
};
const args = 1;

expect(logger.log()).toEqual([]);
expect(logger.log(1, 2, 3)).toEqual([1, 2, 3]);
expect(args).toBe(1);
